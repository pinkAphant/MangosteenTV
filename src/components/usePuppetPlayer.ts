import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import type { CableChannelSpec } from '../engine/interdimensionalCable'
import { cableAudio } from '../engine/cableAudio'
import {
  type Anim, type Show, type VoiceSpec,
  profileFor, randomVoice, scriptFromBrief, validateShow, voiceFor, writeShow,
} from '../engine/showScript'
import { writeWithModel } from '../engine/modelWriter'
import { labOptions, labShow, lab, LAB_LINES } from '../engine/voiceLab'
import { puppetState, showBus } from '../engine/showBus'
import { animatePuppet, makePuppet, makeSet, type Puppet } from './puppetRig'
import { createHud, H, paintHud, patchHud, W, type HudState, type HudView } from './puppetHud'

// Every episode dropped into src/shows/ airs automatically. ?show=<file name> picks one.
const library = Object.entries(
  import.meta.glob('../shows/*.json', { eager: true, import: 'default' }) as Record<string, unknown>,
)
  .map(([path, json]) => ({ slug: path.split('/').pop()!.replace(/\.json$/, ''), json }))
  .sort((a, b) => a.slug.localeCompare(b.slug))
const dogsAndBugs = library.find((e) => e.slug === 'dogs-and-bugs')!.json

export const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function describeVoice(o: ReturnType<typeof voiceFor>) {
  const style = Object.entries(typeof o.style === 'string' ? { [o.style]: 1 } : o.style)
    .filter(([, w]) => w > 0.15)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([n]) => n)
    .join('+')
  const st = Math.round(o.pitchSemitones ?? 0)
  return `${o.voice} ${style || 'neutral'} ${st >= 0 ? '+' : ''}${st}st`
}

// GPU resources the player owns. They are created inside the mount effect and disposed in its
// cleanup, so StrictMode's mount/unmount/mount gets a fresh set each time instead of reusing
// disposed ones. Nothing here lives in useMemo, which React may discard.
interface Rig {
  fbo: THREE.WebGLRenderTarget
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  hud: HudView
  lights: THREE.Light[]
}

function createRig(): Rig {
  const fbo = new THREE.WebGLRenderTarget(W, H, {
    magFilter: THREE.NearestFilter,
    minFilter: THREE.NearestFilter,
    generateMipmaps: false,
    depthBuffer: true,
  })
  fbo.texture.colorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  const ambient = new THREE.AmbientLight('#c9c3ff', 1.15)
  const sun = new THREE.DirectionalLight('#fff4d6', 2.1)
  sun.position.set(2.5, 5, 4)
  scene.add(ambient, sun)
  const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 60)
  camera.position.set(0, 1.4, 5)
  return { fbo, scene, camera, hud: createHud(), lights: [ambient, sun] }
}


// Runs the broadcast: picks and plays episodes, animates the puppets, and renders the 640x480
// picture into an offscreen target that the CRT material samples. The view stays declarative.
export function usePuppetPlayer(channel: CableChannelSpec, crt: RefObject<THREE.ShaderMaterial | null>) {
  const gl = useThree((state) => state.gl)
  const rigRef = useRef<Rig | null>(null)
  const params = useMemo(() => new URLSearchParams(window.location.search), [])
  const modelWriter = params.get('writer') === 'model'
  const isLab = channel.id === 46
  const brief = params.get('brief')

  // Plain mutable playback state. Nothing in it is a GPU resource.
  const state = useRef({
    accum: 1,
    elapsed: 0,
    epoch: 0,
    episode: 0,
    lastTick: 0,
    salt: 0,
    show: null as Show | null,
    set: null as ReturnType<typeof makeSet> | null,
    puppets: {} as Record<string, Puppet>,
    overrides: {} as Record<string, VoiceSpec>,
    i: 0,
    cueT: 0,
    cueStarted: -1,
    gap: 0,
    actions: {} as Record<string, { anim: Anim; t0: number } | undefined>,
    hintUntil: 6,
    speaker: '',
    mouthOpen: false,
    queued: null as Show | null,
    writing: false,
    writerStatus: '',
    labLook: '',
    labNonce: 0,
    labLine: '',
    labSaying: false,
  })

  function clearStage(rig: Rig) {
    const s = state.current
    for (const p of Object.values(s.puppets)) {
      rig.scene.remove(p.group)
      p.dispose()
    }
    s.puppets = {}
    if (s.set) {
      rig.scene.remove(s.set.group)
      s.set.dispose()
      s.set = null
    }
  }

  function loadShow(rig: Rig, show: Show) {
    const s = state.current
    clearStage(rig)
    s.show = show
    s.set = makeSet(show.set)
    rig.scene.add(s.set.group)
    rig.scene.background = new THREE.Color(s.set.background)
    rig.scene.fog = new THREE.Fog(s.set.fog, 9, 26)
    s.overrides = {}
    const ids = Object.keys(show.cast)
    const spacing = Math.min(1.5, 5.6 / Math.max(1, ids.length))
    ids.forEach((id, n) => {
      const p = makePuppet(show.cast[id])
      const x = isLab ? 1.45 : (n - (ids.length - 1) / 2) * spacing
      p.group.position.set(x, 0, 0)
      p.group.userData.baseRotY = -x * 0.1
      p.group.rotation.y = p.group.userData.baseRotY
      rig.scene.add(p.group)
      s.puppets[id] = p
    })
    s.i = 0
    s.cueT = 0
    s.cueStarted = -1
    s.gap = 0
    s.actions = {}
    s.epoch++
    puppetState.show = show.title + (show.episode ? ' - ' + show.episode : '')
    if (isLab) {
      // The panel covers the left 60% of the picture; the puppet lives in the right 40%.
      rig.camera.position.set(0.2, 1.3, 4.7)
      rig.camera.lookAt(0.2, 1.0, 0)
    }
    if (modelWriter && !isLab && !s.writing && !s.queued) {
      s.writing = true
      const premise = params.get('premise') ?? brief?.split(':').pop()?.trim() ?? 'the dogs and bugs argue about who stole the last snack from the yard'
      writeWithModel(brief ? scriptFromBrief(brief, 47) : validateShow(dogsAndBugs), premise, Date.now() >>> 0, (t) => (s.writerStatus = t))
        .then((next) => {
          s.queued = next
          s.writerStatus = 'WRITER READY'
          puppetState.writer = 'ready: ' + next.cues.length + ' cues'
        })
        .catch((e) => {
          console.warn('[puppet writer]', e)
          s.writerStatus = 'WRITER FAILED, USING MAD-LIB'
          puppetState.writer = String(e)
        })
        .finally(() => (s.writing = false))
    }
  }

  // One episode of Dogs and Bugs, then a freshly written one, forever.
  // The next show is picked inside the render loop, so it must never throw.
  function nextShow(): Show {
    try {
      return pickShow()
    } catch (error) {
      console.warn('[puppet] could not load the next show, using mad-lib', error)
      return writeShow(Date.now() >>> 0)
    }
  }

  function pickShow() {
    const s = state.current
    const n = s.episode
    const picked = library.find((e) => e.slug === params.get('show'))
    if (n === 0 && picked) return validateShow(picked.json)
    if (n === 0 && brief) return scriptFromBrief(brief, Date.now() >>> 0)
    // A finished model-written episode airs as soon as the current one ends.
    if (s.queued) {
      const queued = s.queued
      s.queued = null
      return queued
    }
    // Even episodes rotate through the hand-written library; odd ones are freshly written.
    // Note: the episode counter is per browser tab, so two viewers are not in sync.
    if (n % 2 === 0) return validateShow(library[(n / 2) % library.length].json)
    const slot = Math.floor(Date.now() / 120000) // seeds the writer; not a shared schedule
    return writeShow(slot + n)
  }

  function frameCamera(rig: Rig, shot: string) {
    const cam = rig.camera
    const target = state.current.puppets[shot]
    if (!target) {
      const n = Object.keys(state.current.puppets).length
      cam.position.set(0, 1.35, 4.4 + n * 0.35)
      cam.lookAt(0, 0.95, 0)
    } else {
      const x = target.group.position.x
      cam.position.set(x * 0.85 + 0.25, target.height * 0.8, 2.1)
      cam.lookAt(x, target.height * 0.68, 0)
    }
  }

  useEffect(() => {
    const rig = createRig()
    rigRef.current = rig
    if (crt.current) crt.current.uniforms.map.value = rig.fbo.texture
    state.current.accum = 1 // paint the first frame immediately
    loadShow(rig, isLab ? labShow() : nextShow())
    if (!isLab) frameCamera(rig, 'wide')
    return () => {
      clearStage(rig)
      rig.scene.background = null
      rig.fbo.dispose()
      rig.hud.dispose()
      if (crt.current) crt.current.uniforms.map.value = null
      rigRef.current = null
      cableAudio.stopDialogue()
    }
    // The rig is bound to the channel's lifetime; the helpers above only read refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useFrame((_, dt) => {
    const rig = rigRef.current
    if (!rig) return
    const clamped = Math.min(dt, 0.1)
    const s = state.current
    if (crt.current) crt.current.uniforms.time.value += clamped
    s.elapsed += clamped
    s.accum += clamped
    const step = 1 / channel.fps
    if (s.accum < step) return
    s.accum %= step
    if (!s.show) return
    if (showBus.pending && !isLab) {
      s.episode = Math.max(s.episode, 1)
      loadShow(rig, showBus.pending)
      showBus.pending = null
    }
    const show = s.show!
    const now = s.elapsed
    // Real elapsed time, so a busy CPU (model writing) slows the picture, not the story.
    const tick = Math.min(0.5, now - s.lastTick)
    s.lastTick = now
    s.cueT += tick
    s.hintUntil -= tick

    const hud = rig.hud
    let caption = hud.state.caption
    let speaker = hud.state.speaker
    let loading = false
    let speaking = ''
    let env = 0
    const cue = isLab ? undefined : show.cues[s.i]
    let hudTitle: HudState['title']
    if (isLab) {
      if (lab.look !== s.labLook) {
        s.labLook = lab.look
        loadShow(rig, labShow())
      }
      if (lab.nonce !== s.labNonce) {
        s.labNonce = lab.nonce
        s.labLine = LAB_LINES[lab.line % LAB_LINES.length]
        s.labSaying = true
      }
      if (s.labSaying) {
        const key = `lab:${lab.nonce}`
        speaking = 'lab'
        env = cableAudio.stepDialogue(key, s.labLine, profileFor({ name: 'LAB', look: lab.look, color: '#ffffff', voice: { voice: lab.voice, style: lab.style } }), now, false, labOptions())
        caption = s.labLine
        if (cableAudio.isDialogueDone(key, now)) {
          s.labSaying = false
          caption = ''
          cableAudio.stepDialogue('', '', 'anchor', now, true)
        }
      }
    } else if (!cue) {
      s.gap += tick
      if (s.gap > 1.5) {
        s.episode++
        loadShow(rig, nextShow())
      }
    } else if (s.gap > 0) {
      s.gap -= tick
    } else if (cue.do === 'title') {
      hudTitle = { text: cue.text, sub: cue.sub }
      if (s.cueT >= cue.hold) (s.i++, (s.cueT = 0))
    } else if (cue.do === 'cam') {
      frameCamera(rig, cue.shot)
      if (!cue.hold || s.cueT >= cue.hold) (s.i++, (s.cueT = 0))
    } else if (cue.do === 'act') {
      if (s.cueStarted !== s.i) {
        s.cueStarted = s.i
        s.actions[cue.who] = { anim: cue.anim, t0: now }
      }
      if (s.cueT >= (cue.hold ?? 0.8)) (s.i++, (s.cueT = 0))
    } else if (cue.do === 'say') {
      const member = show.cast[cue.who]
      const key = `${show.title}:${s.epoch}:${s.i}:${s.salt}`
      if (s.cueStarted !== s.i) s.cueStarted = s.i
      const opts = voiceFor({ ...member, voice: s.overrides[cue.who] ?? member.voice }, cue.emote, hash(key))
      speaking = cue.who
      env = cableAudio.stepDialogue(key, cue.text, profileFor(member), now, false, opts)
      caption = cue.text
      puppetState.line = cue.text
      speaker = member.name
      puppetState.voice = describeVoice(opts) // debug only; never drawn on the show
      loading = cableAudio.isEnabled() && env === 0 && s.cueT > 0.3 && !cableAudio.isDialogueDone(key, now) && s.cueT < 1.6
      if (cableAudio.isDialogueDone(key, now)) {
        s.i++
        s.cueT = 0
        s.gap = 0.22
        caption = ''
        cableAudio.stepDialogue('', '', 'anchor', now, true)
      }
    }
    if (!speaking) env = cableAudio.stepDialogue('', '', 'anchor', now, true)

    s.mouthOpen = env > 0.16
    puppetState.cue = s.i
    puppetState.speaker = speaking
    puppetState.mouthOpen = s.mouthOpen
    s.speaker = speaking

    for (const [id, p] of Object.entries(s.puppets)) {
      const action = s.actions[id]
      const t = action ? now - action.t0 : 0
      if (action && t > 1.2) s.actions[id] = undefined
      animatePuppet(p, action && t <= 1.2 ? action.anim : null, t, id === speaking, now + p.group.position.x)
      p.jaw.rotation.x = id === speaking && s.mouthOpen ? 0.42 : 0
      p.group.rotation.y += p.group.userData.baseRotY as number
    }
    const sun = s.set?.group.getObjectByName('sun')
    if (sun) sun.rotation.y = now * 0.6

    patchHud(hud, {
      caption, speaker, loading,
      muted: !cableAudio.isEnabled(),
      askSound: !cableAudio.gestureSeen,
      hint: s.hintUntil > 0,
      writer: s.writerStatus,
      lab: isLab,
      title: hudTitle,
    })
    paintHud(hud, channel.code, now)

    const prevTarget = gl.getRenderTarget()
    const prevAuto = gl.autoClear
    gl.setRenderTarget(rig.fbo)
    gl.autoClear = false
    gl.clear()
    gl.render(rig.scene, rig.camera)
    gl.render(hud.scene, hud.camera)
    gl.autoClear = prevAuto
    gl.setRenderTarget(prevTarget)
  })

  return {
    isLab,
    // Tap on a show: re-roll the voice of whoever is talking (or the next puppet in line).
    rerollVoice() {
      const s = state.current
      s.salt++
      puppetState.rerolls = s.salt
      s.hintUntil = 0
      const ids = Object.keys(s.puppets)
      const id = s.speaker || ids[s.salt % ids.length]
      s.overrides[id] = randomVoice(hash(`${id}:${s.salt}:${Date.now() >> 10}`))
    },
  }
}
