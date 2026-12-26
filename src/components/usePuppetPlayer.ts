import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { busCrossing } from './subtitleBus'
import { snackStage } from './snackStage'
import { makeLongLine } from './longLine'
import { pictureStyleSignal, readHandoff } from './pictureStyle'
import { getPixelSets, paintPixel } from './pixelArt'
import type { CableChannelSpec } from '../engine/interdimensionalCable'
import { cableAudio } from '../engine/cableAudio'
import type { SpeechLine } from '../engine/speech'
import {
  type Anim, type Cue, type Emote, type SetName, type Show,
  profileFor, scriptFromBrief, validateMovie, validateShow, delivery, writeShow,
} from '../engine/showScript'
import { writeWithModel } from '../engine/modelWriter'
import { FILMS, loadFilm, peekFilm } from '../engine/films'
import { library, loadShowScript, peekShowScript } from '../engine/series'
import { shotsOf } from '../engine/camera'
import { timeline, locate } from '../engine/timeline'
import { playback, puppetState, setProgramTitle, showBus } from '../engine/showBus'
import { MOODS, reactionTo, type Mood } from './faces'
import { animatePuppet, frameCloseUp, makePuppet, makeSet, type Feeling, type Puppet } from './puppetRig'
import { paintHud, patchHud, type HudState } from './puppetHud'
import { createPixelLayer, createRig, type Rig } from './puppetStageRig'

export { buildStudioEnv } from './puppetStageRig'

const clampTurn = (v: number) => Math.min(0.6, Math.max(-0.6, v))

interface Actor {
  id: string
  index: number
  puppet: Puppet
  yaw: number
  feel: Feeling & { since: number }
  action?: { anim: Anim; t0: number }
}

function describeVoice(o: ReturnType<typeof delivery>) {
  const style = Object.entries(typeof o.style === 'string' ? { [o.style]: 1 } : o.style)
    .filter(([, w]) => w > 0.15)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([n]) => n)
    .join('+')
  const st = Math.round(o.pitchSemitones ?? 0)
  return `${o.voice} ${style || 'neutral'} ${st >= 0 ? '+' : ''}${st}st`
}

// Runs the broadcast: picks and plays episodes/movies, animates puppets, and renders
// the 640x480 picture into an offscreen MSAA target for the CRT glass.
export function usePuppetPlayer(channel: CableChannelSpec, crt: RefObject<THREE.ShaderMaterial | null>) {
  const gl = useThree((state) => state.gl)
  const rigRef = useRef<Rig | null>(null)
  const params = useMemo(() => new URLSearchParams(window.location.search), [])
  const modelWriter = params.get('writer') === 'model'
  const isFilm = channel.kind === 'film'
  const brief = params.get('brief')
  const home = useMemo(() => library.filter((e) => e.json.title === channel.title), [channel.title])

  const state = useRef({
    snacks: undefined as ReturnType<typeof snackStage> | undefined,
    garland: undefined as ReturnType<typeof makeLongLine> | undefined,
    sunObj: undefined as THREE.Object3D | undefined,
    lightAt: Infinity,
    accum: 1,
    repaint: true,
    pauseLocked: false,
    slug: '',
    following: [] as SpeechLine[],
    elapsed: 0,
    epoch: 0,
    episode: 0,
    starts: [0],
    shots: [] as string[],
    fraction: 0,
    initial: true,
    lastTick: 0,
    show: null as Show | null,
    set: null as ReturnType<typeof makeSet> | null,
    actors: [] as Actor[],
    actorById: new Map<string, Actor>(),
    i: 0,
    cueT: 0,
    cueStarted: -1,
    gap: 0,
    lead: { who: '', emote: 'neutral' as Emote, t0: 0, heard: false, variant: 0 },
    smoothEnv: 0,
    voiceWarm: false,
    camLook: new THREE.Vector3(0, 0.95, 0),
    camShot: 'wide',
    queued: null as Show | null,
    writing: false,
    writerStatus: '',
    loadReq: 0,
    hudPatch: {} as Partial<HudState>,
  })

  function clearStage(rig: Rig) {
    const s = state.current
    for (let i = 0; i < s.actors.length; i++) {
      const { puppet } = s.actors[i]
      rig.scene.remove(puppet.group)
      puppet.dispose()
    }
    s.actors.length = 0
    s.actorById.clear()
    s.snacks?.dispose()
    s.snacks = undefined
    s.garland?.dispose()
    s.garland = undefined
    s.sunObj = undefined
    if (s.set) {
      rig.scene.remove(s.set.group)
      s.set.dispose()
      s.set = null
    }
  }

  function stage(rig: Rig, show: Show, set: SetName, ids: string[], index = -1) {
    const s = state.current
    clearStage(rig)
    while (index >= 0 && show.cues[index]?.do !== 'set') index--
    const scene = index >= 0 ? show.cues[index] : show.cues.find((c) => c.do === 'set')
    const setColor = scene?.do === 'set' ? scene.color : undefined
    puppetState.set = set
    puppetState.cast = [...ids]
    s.set = makeSet(set, setColor)
    s.sunObj = s.set.group.getObjectByName('sun')
    rig.scene.add(s.set.group)
    rig.applySet(s.set)

    if (show.food?.length || show.prop) {
      const drop = show.cues.findIndex((c) => c.do === 'fx')
      const nextSet = show.cues.findIndex((c, i) => i > index && c.do === 'set')
      if (drop !== -1 && (nextSet === -1 || drop < nextSet)) {
        s.snacks = snackStage(show.food ?? [], s.starts[drop], () => { s.repaint = true }, show.prop)
        rig.scene.add(s.snacks.group)
      }
    }
    s.lightAt = Infinity
    if (scene?.do === 'set' && scene.garland) {
      s.garland = makeLongLine(s.set.group)
      s.lightAt = scene.garland === 'lit' ? -Infinity : Infinity
      if (scene.garland === 'spark') {
        for (let j = index + 1; j < show.cues.length && show.cues[j].do !== 'set'; j++) {
          if (show.cues[j].do === 'fx') { s.lightAt = s.starts[j]; break }
        }
      }
    }

    const spacing = Math.min(
      show.food?.length === 2 ? 2.42 : show.food?.length || show.prop ? 1.86 : 1.5,
      5.6 / Math.max(1, ids.length),
    )
    for (let n = 0; n < ids.length; n++) {
      const id = ids[n]
      const puppet = makePuppet(show.cast[id])
      const x = (n - (ids.length - 1) / 2) * spacing
      const mark = s.set.marks?.(n, ids.length) || { x, y: 0, z: 0, ry: -x * 0.1 }
      puppet.group.position.set(mark.x, mark.y, mark.z)
      puppet.group.rotation.y = mark.ry
      rig.scene.add(puppet.group)
      const actor: Actor = { id, index: n, puppet, yaw: mark.ry, feel: { mood: 'neutral', age: 9, toward: 0, since: s.elapsed } }
      s.actors.push(actor)
      s.actorById.set(id, actor)
    }
    s.lead.who = ''
  }

  function frameCamera(rig: Rig, shot: string) {
    const s = state.current
    const cam = rig.camera
    const target = s.actorById.get(shot)?.puppet
    puppetState.shot = shot
    s.camShot = shot
    if (!target) {
      s.camLook.set(0, 0.95, 0)
      cam.position.set(0, 1.35, 4.4 + s.actors.length * 0.35)
      cam.lookAt(s.camLook)
    } else {
      frameCloseUp(cam, target)
      const { x, y, z } = target.group.position
      s.camLook.set(x, y + target.height * target.aim, z)
    }
  }

  function takeLead(who: string, emote: Emote, now: number, heard: boolean, variant = state.current.i) {
    const { lead } = state.current
    lead.who = who
    lead.emote = emote
    lead.t0 = now
    lead.heard = heard
    lead.variant = variant
  }

  function moodOf(actor: Actor, now: number): Mood {
    const { lead } = state.current
    if (!lead.who) return 'neutral'
    if (actor.id === lead.who) return lead.emote
    return lead.heard ? reactionTo(lead.emote, lead.variant + actor.index, now - lead.t0) : 'neutral'
  }

  function loadShow(rig: Rig, show: Show, slug = '', preservePause = false) {
    const s = state.current
    patchHud(rig.hud, { caption: '', speaker: '' })
    cableAudio.stopDialogue()
    s.repaint = true
    s.show = show
    s.starts = timeline(show)
    s.shots = shotsOf(show.cues, playback.followSpeaker)
    if (!preservePause) playback.paused = false
    s.pauseLocked = false
    playback.ready = true
    s.fraction = 0
    playback.duration = s.starts[s.starts.length - 1]
    playback.time = 0
    s.slug = slug
    puppetState.slug = slug
    puppetState.line = puppetState.speaker = puppetState.voice = puppetState.action = ''
    puppetState.cue = 0
    s.smoothEnv = 0
    stage(rig, show, show.set, show.opening ?? Object.keys(show.cast))
    frameCamera(rig, 'wide')
    s.i = 0
    s.cueT = 0
    s.cueStarted = -1
    s.gap = 0
    s.epoch++
    puppetState.emoji = show.emoji ?? ''
    const url = new URL(window.location.href)
    if (show.emoji) {
      url.searchParams.delete('show')
      url.searchParams.set('emoji', show.emoji)
    } else {
      url.searchParams.delete('emoji')
      if (!slug) url.searchParams.delete('show')
    }
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url)
    setProgramTitle(show.title + (show.episode ? ' - ' + show.episode : ''))

    if (modelWriter && home.length && !s.writing && !s.queued) {
      s.writing = true
      const premise = params.get('premise') ?? brief?.split(':').pop()?.trim() ?? 'everybody argues about who stole the last snack'
      const basePromise = brief ? Promise.resolve(scriptFromBrief(brief, 47)) : loadShowScript(home[0].slug).then((raw) => validateShow(raw))
      basePromise
        .then((baseShow) => writeWithModel(baseShow, premise, Date.now() >>> 0, (t) => (s.writerStatus = t)))
        .then((next) => {
          s.queued = next
          s.writerStatus = 'WRITER READY'
          puppetState.writer = 'ready: ' + next.cues.length + ' cues'
        })
        .catch((e) => {
          console.warn('[puppet writer]', e)
          s.writerStatus = 'WRITER FAILED, PLAYING SERIES'
          puppetState.writer = String(e)
        })
        .finally(() => (s.writing = false))
    }
  }

  function resolveSelection(): { show: Show; slug?: string } | { slug: string } {
    const s = state.current
    const initial = s.initial
    s.initial = false
    const list = isFilm ? FILMS : home
    const pick = showBus.tune?.channel === channel.id ? showBus.tune : null
    if (pick) {
      showBus.tune = null
      s.pauseLocked = false
    }
    const wanted = pick?.slug ?? (initial ? params.get('show') : null)
    const index = list.findIndex((e) => e.slug === wanted)
    if (index >= 0) s.episode = index
    const emoji = params.get('emoji')
    if (!isFilm && initial && emoji && index < 0) return { show: scriptFromBrief(emoji) }
    if (!pick && initial && params.has('draft')) {
      const draft = JSON.parse(localStorage.getItem('mangosteen.writersRoom.draft') ?? 'null')
      if (draft) return { show: isFilm ? validateMovie(draft) : validateShow(draft) }
    }
    if (!isFilm && initial && brief && index < 0) return { show: scriptFromBrief(brief, Date.now() >>> 0) }
    const url = new URL(window.location.href)
    if (pick) {
      url.searchParams.delete('draft')
      url.searchParams.delete('brief')
    }
    const slug = list[s.episode].slug
    url.searchParams.set('show', slug)
    window.history.replaceState(window.history.state, '', url)
    if (isFilm) {
      const cached = peekFilm(slug)
      return cached ? { show: cached, slug } : { slug }
    }
    const raw = peekShowScript(slug)
    return raw !== undefined ? { show: validateShow(raw), slug } : { slug }
  }

  function requestShow(rig: Rig, onLoaded?: (slug: string | undefined) => void) {
    const s = state.current
    const req = ++s.loadReq
    const fallback = (error: unknown) => {
      console.warn('[puppet] could not load the next show, using mad-lib', error)
      loadShow(rig, writeShow(Date.now() >>> 0))
    }
    let selection: ReturnType<typeof resolveSelection>
    try {
      selection = resolveSelection()
    } catch (error) {
      fallback(error)
      onLoaded?.(undefined)
      return
    }
    if ('show' in selection) {
      loadShow(rig, selection.show, selection.slug ?? '', s.pauseLocked)
      onLoaded?.(selection.slug)
      return
    }
    const { slug } = selection
    playback.ready = false
    const pending = isFilm
      ? loadFilm(slug).then((show) => {
          if (!show) throw new Error(`Movie ${slug} failed to validate`)
          return show
        })
      : loadShowScript(slug).then((raw) => validateShow(raw))
    void pending
      .then((show) => {
        if (s.loadReq !== req || rigRef.current !== rig) return
        loadShow(rig, show, slug, s.pauseLocked)
        onLoaded?.(slug)
      })
      .catch((error) => {
        if (s.loadReq !== req || rigRef.current !== rig) return
        fallback(error)
        onLoaded?.(undefined)
      })
  }

  function advance(rig: Rig, direction: number, automatic = false) {
    const s = state.current
    if (automatic && s.queued) {
      const queued = s.queued
      s.queued = null
      s.loadReq++
      loadShow(rig, queued)
      return
    }
    const count = isFilm ? FILMS.length : home.length
    s.episode = (s.episode + direction + count) % count
    requestShow(rig)
  }

  function seek(rig: Rig, seconds: number) {
    const s = state.current
    if (!s.show || !Number.isFinite(seconds)) return
    const { i, offset, set, cast, shot } = locate(s.show, s.starts, seconds, s.shots)
    cableAudio.stopDialogue()
    stage(rig, s.show, set, cast, i)
    frameCamera(rig, shot)
    patchHud(rig.hud, { caption: '', speaker: '' })
    puppetState.line = ''
    s.epoch++
    s.i = i
    s.cueStarted = -1
    s.repaint = true
    s.cueT = offset
    s.lastTick = s.elapsed = s.starts[i] + offset
    for (let k = i; k >= 0; k--) {
      const c = s.show.cues[k]
      if (c.do === 'set') break
      if (c.do === 'act' && s.elapsed - s.starts[k] < 1.2) {
        const actor = s.actorById.get(c.who)
        if (actor && !actor.action) actor.action = { anim: c.anim, t0: s.starts[k] }
      }
      if ((c.do === 'say' || c.do === 'face') && !s.lead.who) {
        takeLead(c.who, c.emote ?? 'neutral', s.starts[k], c.do === 'say', k)
      }
      if (s.lead.who && s.elapsed - s.starts[k] > 1.2) break
    }
    s.gap = s.smoothEnv = 0
    const span = s.starts[i + 1] - s.starts[i]
    s.fraction = span > 0 ? offset / span : 0
    playback.time = s.starts[i] + offset
  }

  function renderLayers(rig: Rig, show: Show, cue: Cue | undefined) {
    const s = state.current
    const { hud } = rig
    const prevTarget = gl.getRenderTarget()
    const prevAuto = gl.autoClear
    gl.autoClear = false
    try {
      if (pictureStyleSignal.peek() === 'pixel') {
        const pixels = (rig.pixels ??= createPixelLayer())
        pixels.atlasReady = getPixelSets().naturalWidth > 0
        paintPixel(pixels.ctx, show, puppetState, cue, s.elapsed, s.cueT)
        pixels.texture.needsUpdate = true
        hud.scene.background = pixels.texture
      } else {
        hud.scene.background = null
        rig.postParams.focus = Math.max(0.5, rig.camera.position.distanceTo(s.camLook))
        rig.post.render(gl, rig.scene, rig.camera, rig.fbo, rig.postParams)
      }
      gl.setRenderTarget(rig.fbo)
      gl.render(hud.scene, hud.camera)
    } finally {
      gl.autoClear = prevAuto
      gl.setRenderTarget(prevTarget)
    }
  }

  useEffect(() => {
    const rig = createRig(gl)
    rigRef.current = rig
    if (crt.current) crt.current.uniforms.map.value = rig.fbo.texture
    playback.ready = false
    const applyHandoff = (loadedSlug: string | undefined) => {
      const slug = loadedSlug ?? (isFilm ? FILMS : home)[state.current.episode]?.slug
      const handoff = readHandoff(params, slug)
      if (handoff) {
        if (handoff.time) seek(rig, handoff.time)
        playback.paused = handoff.paused
      }
      if (params.has('t') || params.has('paused')) {
        const url = new URL(window.location.href)
        url.searchParams.delete('t')
        url.searchParams.delete('paused')
        window.history.replaceState(window.history.state, '', url)
      }
    }
    if (state.current.show) {
      loadShow(rig, state.current.show, state.current.slug)
      applyHandoff(state.current.slug || undefined)
    } else {
      requestShow(rig, applyHandoff)
    }
    const onPause = (paused: boolean) => {
      const s = state.current
      if (!playback.ready) s.pauseLocked = paused
      if (paused === playback.paused) return
      playback.paused = paused
      if (paused && s.show?.cues[s.i]?.do === 'say' && s.cueStarted === s.i) {
        s.fraction = cableAudio.dialogueProgress(s.elapsed)
        playback.time = s.starts[s.i] + s.fraction * (s.starts[s.i + 1] - s.starts[s.i])
      }
      if (paused) cableAudio.stopDialogue()
    }
    const onFollow = (enabled: boolean) => {
      const s = state.current
      playback.followSpeaker = enabled
      if (s.show) {
        s.shots = shotsOf(s.show.cues, enabled)
        const shot = s.shots[s.i]
        if (shot && shot !== s.camShot && s.show.cues[s.i]?.do !== 'set') frameCamera(rig, shot)
      }
      s.repaint = true
    }
    const onSkip = (direction: number) => advance(rig, direction)
    const onSeek = (seconds: number) => seek(rig, seconds)
    playback.pause = onPause
    playback.setFollowSpeaker = onFollow
    playback.skip = onSkip
    playback.seek = onSeek
    return () => {
      if (playback.pause === onPause) playback.pause = undefined
      if (playback.setFollowSpeaker === onFollow) playback.setFollowSpeaker = undefined
      if (playback.skip === onSkip) playback.skip = undefined
      if (playback.seek === onSeek) playback.seek = undefined
      playback.paused = playback.ready = false
      puppetState.slug = ''
      clearStage(rig)
      rig.dispose()
      if (crt.current) crt.current.uniforms.map.value = null
      rigRef.current = null
      cableAudio.stopDialogue()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl])

  useFrame((_, dt) => {
    const rig = rigRef.current
    if (!rig) return
    const s = state.current
    if (crt.current && crt.current.uniforms.map.value !== rig.fbo.texture) {
      crt.current.uniforms.map.value = rig.fbo.texture
    }
    const tuning = showBus.tune?.channel === channel.id
    const pending = !isFilm ? showBus.pending : null
    if (playback.paused && !s.repaint && !tuning && !pending) {
      const pixel = pictureStyleSignal.peek() === 'pixel'
      const changed = pixel !== !!rig.hud.scene.background
      const decoded = pixel && !rig.pixels?.atlasReady && getPixelSets().naturalWidth > 0
      if ((changed || decoded) && s.show) renderLayers(rig, s.show, s.show.cues[s.i])
      return
    }
    const clamped = playback.paused ? 0 : Math.min(dt, 0.1)
    if (crt.current) crt.current.uniforms.time.value += clamped
    s.elapsed += clamped
    s.accum += clamped
    if (tuning) {
      requestShow(rig)
      return
    }
    if (pending) {
      showBus.pending = null
      s.loadReq++
      loadShow(rig, pending)
    }
    if (!s.show) return

    const step = 1 / channel.fps
    if (s.accum < step && !s.repaint && !playback.paused) return
    s.accum %= step
    s.repaint = false

    const show = s.show
    const now = s.elapsed
    const tick = Math.min(0.5, now - s.lastTick)
    s.lastTick = now
    if (s.gap <= 0) s.cueT += tick

    const hud = rig.hud
    let caption = hud.state.caption
    let speaker = hud.state.speaker
    let loading = false
    let speaking = ''
    let env = 0
    let hudTitle: HudState['title']

    let cue = show.cues[s.i]
    while (s.gap <= 0 && cue?.do === 'cam' && !cue.hold) {
      cue = show.cues[++s.i]
      s.cueT = 0
    }
    const current = s.i
    puppetState.action = cue?.do === 'act' ? cue.anim : ''
    if (cue && s.gap <= 0 && s.shots[s.i] !== s.camShot && cue.do !== 'set') frameCamera(rig, s.shots[s.i])

    if (!cue) {
      s.gap += tick
      if (s.gap > 1.5) advance(rig, 1, true)
    } else if (s.gap > 0) {
      s.gap -= tick
    } else if (cue.do === 'title') {
      hudTitle = { text: cue.text, sub: cue.sub }
      if (s.cueT >= cue.hold) { s.i++; s.cueT = 0 }
    } else if (cue.do === 'cam') {
      if (s.cueT >= cue.hold!) { s.i++; s.cueT = 0 }
    } else if (cue.do === 'act') {
      if (s.cueStarted !== s.i) {
        s.cueStarted = s.i
        const actor = s.actorById.get(cue.who)
        if (actor) actor.action = { anim: cue.anim, t0: now - s.cueT }
      }
      if (s.cueT >= (cue.hold ?? 0.8)) { s.i++; s.cueT = 0 }
    } else if (cue.do === 'face') {
      if (s.cueStarted !== s.i) {
        s.cueStarted = s.i
        takeLead(cue.who, cue.emote, now - s.cueT, false)
      }
      if (s.cueT >= (cue.hold ?? 1.2)) { s.i++; s.cueT = 0 }
    } else if (cue.do === 'set') {
      stage(rig, show, cue.name, cue.cast, s.i)
      frameCamera(rig, 'wide')
      s.i++
      s.cueT = 0
    } else if (cue.do === 'hold') {
      if (s.cueT >= cue.hold) { s.i++; s.cueT = 0 }
    } else if (cue.do === 'fx') {
      if (s.cueStarted !== s.i) {
        s.cueStarted = s.i
        s.set?.fx?.(now - s.cueT)
      }
      if (s.cueT >= (cue.hold ?? 1)) { s.i++; s.cueT = 0 }
    } else if (cue.do === 'say') {
      const member = show.cast[cue.who]
      const key = `${show.title}:${s.epoch}:${s.i}`
      if (s.cueStarted !== s.i) {
        s.cueStarted = s.i
        takeLead(cue.who, cue.emote ?? 'neutral', now - s.cueT, true)
        s.following.length = 0
        for (let j = s.i + 1; j < show.cues.length; j++) {
          const next = show.cues[j]
          if (next.do !== 'say') continue
          s.following.push({ text: next.text, options: delivery(show, next) })
          if (s.following.length === 2 || !next.seconds || next.seconds >= 2.5) break
        }
      }
      const opts = delivery(show, cue)
      speaking = cue.who
      if (!playback.paused) env = cableAudio.stepDialogue(key, cue.text, profileFor(member), now, false, opts, s.fraction, s.following, cue.seconds)
      caption = cue.text
      puppetState.line = cue.text
      speaker = member.name
      puppetState.voice = describeVoice(opts)
      if (env > 0) s.voiceWarm = true
      loading = !s.voiceWarm && s.cueT > 0.3 && cableAudio.isVoicePending()
      if (cableAudio.isDialogueDone(key, now)) {
        s.i++
        s.cueT = 0
        s.gap = cue.seconds ? 0 : 0.22
        caption = ''
        cableAudio.stepDialogue('', '', 'anchor', now, true)
      }
    }

    const activeShow = s.show
    if (!activeShow) return

    if (cue && activeShow === show && !playback.paused) {
      if (current !== s.i) s.fraction = 0
      const start = s.starts[current]
      const duration = s.starts[current + 1] - start
      playback.time = current !== s.i ? s.starts[s.i] : start + (s.gap > 0 ? 0 :
        cue.do === 'say' ? cableAudio.dialogueProgress(now) * duration : Math.min(duration, s.cueT))
    }
    if (!speaking) env = cableAudio.stepDialogue('', '', 'anchor', now, true)

    const rate = 1 - Math.exp(-(env > s.smoothEnv ? 28 : 16) * tick)
    s.smoothEnv += (env - s.smoothEnv) * rate
    puppetState.cue = s.i
    puppetState.speaker = speaking
    puppetState.mouthOpen = s.smoothEnv > 0.16

    const leadActor = s.lead.who ? s.actorById.get(s.lead.who) : undefined
    const turnBlend = 1 - Math.exp(-6.5 * tick)
    for (let idx = 0; idx < s.actors.length; idx++) {
      const actor = s.actors[idx]
      const { id, puppet, feel, yaw } = actor
      const talking = id === speaking
      const action = actor.action
      const t = action ? now - action.t0 : 0
      if (action && t > 1.2) actor.action = undefined
      const mood = moodOf(actor, now)
      if (mood !== feel.mood) { feel.mood = mood; feel.since = now }
      feel.age = now - feel.since
      const aside = leadActor && leadActor !== actor ? leadActor.puppet.group.position.x - puppet.group.position.x : 0
      const targetToward = aside ? clampTurn(Math.sign(aside) * 0.55 - yaw * 0.6) : 0
      feel.toward += (targetToward - feel.toward) * turnBlend
      animatePuppet(puppet, action && t <= 1.2 ? action.anim : null, t, talking, now + puppet.group.position.x, s.set?.walk, feel)
      const spec = MOODS[mood]
      const rawOpen = talking ? Math.max(0, Math.min(1, (s.smoothEnv - 0.1) / 0.85)) : 0
      const smoothOpen = rawOpen * rawOpen * (3 - 2 * rawOpen)
      puppet.jaw.rotation.x = talking ? smoothOpen * 0.42 * (spec.jaw ?? 1) : (spec.gape ?? 0)
      puppet.group.rotation.y += yaw
    }

    if (s.sunObj) s.sunObj.rotation.y = now * 0.6
    s.set?.tick?.(now)
    s.snacks?.update(playback.time)
    s.garland?.update(playback.time, playback.time - s.lightAt)

    const patch = s.hudPatch
    patch.caption = caption
    patch.speaker = speaker
    patch.loading = loading
    patch.busX = busCrossing(activeShow, s.starts, playback.time)
    patch.muted = !cableAudio.isEnabled()
    patch.askSound = !cableAudio.gestureSeen
    patch.writer = s.writerStatus
    patch.title = hudTitle
    patchHud(hud, patch)
    paintHud(hud, channel.code, now)

    renderLayers(rig, activeShow, activeShow.cues[s.i])
  })
}
