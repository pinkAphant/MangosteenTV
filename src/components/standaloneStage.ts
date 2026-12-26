// WebGL edition of the portable player. The host owns the clock, controls,
// captions and sound. This adapter only paints the requested instant.
import * as THREE from 'three'
import type { Anim, CastMember, Emote, SetName } from '../engine/showScript'
import { MOODS, reactionTo } from './faces'
import { makeLongLine } from './longLine'
import { animatePuppet, frameCloseUp, makePuppet, makeSet, type Feeling, type Puppet } from './puppetRig'

interface Frame {
  start: number
  end: number
  set: SetName
  stageCast: string[]
  shot: string
  garland?: 'dark' | 'spark' | 'lit'
  cue: { do: string; who?: string; emote?: Emote; anim?: Anim; text?: string }
}
interface Program {
  cast: Record<string, Omit<CastMember, 'voice'>>
  frames: Frame[]
}
interface Actor {
  puppet: Puppet
  feel: Feeling
  yaw: number
  action?: Frame
}

// A small equirectangular softbox map for eye highlights and glossy materials.
function softbox() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const sky = ctx.createLinearGradient(0, 0, 0, 64)
  sky.addColorStop(0, '#c8d6ff')
  sky.addColorStop(0.45, '#fff3dc')
  sky.addColorStop(0.55, '#685870')
  sky.addColorStop(1, '#261e30')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 128, 64)
  for (const [x, y, color] of [[92, 18, '#fff8e1'], [28, 22, '#b4daff']] as const) {
    const light = ctx.createRadialGradient(x, y, 2, x, y, 21)
    light.addColorStop(0, color)
    light.addColorStop(1, color + '00')
    ctx.fillStyle = light
    ctx.fillRect(0, 0, 128, 64)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.mapping = THREE.EquirectangularReflectionMapping
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

// The portable player has captions rather than a neural speech envelope.
// Pose the mouth from each line's progress, closing at pauses and line endings.
function mouth(frame: Frame, time: number) {
  const text = frame.cue.text || ''
  const pos = (time - frame.start) / (frame.end - frame.start) * text.length
  const char = text[Math.floor(pos)]
  if (!char || /[\s,.!?;:]/.test(char)) return 0
  return (/[aeiouy]/i.test(char) ? 0.93 : 0.56) * (0.74 + 0.26 * Math.sin(pos * 2.2))
}

export function createStage(canvas: HTMLCanvasElement) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true })
  gl.setSize(640, 480, false)
  gl.toneMapping = THREE.ACESFilmicToneMapping
  gl.toneMappingExposure = 1.15
  gl.shadowMap.enabled = true
  gl.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene()
  if (gl.extensions.has('EXT_color_buffer_float')) scene.environment = softbox()
  scene.environmentIntensity = 0.45
  const camera = new THREE.PerspectiveCamera(45, 4 / 3, 0.1, 60)
  const position = new THREE.Vector3()
  const look = new THREE.Vector3()
  const hemi = new THREE.HemisphereLight('#c9c3ff', '#4a3c58', 0.72)
  const sun = new THREE.DirectionalLight('#fff2d2', 1.65)
  sun.position.set(3.2, 6.2, 4.4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { near: 1, far: 22, left: -6.5, right: 6.5, top: 5.5, bottom: -2.2 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.0008
  sun.shadow.normalBias = 0.025
  const rim = new THREE.DirectionalLight('#b8d6ff', 0.65)
  rim.position.set(-4.2, 4.4, -4.6)
  const fill = new THREE.PointLight('#ffdfbe', 0.45, 14, 2)
  fill.position.set(-2.6, 2.2, 3.6)
  scene.add(hemi, sun, rim, fill)

  const actors = new Map<string, Actor>()
  let set: ReturnType<typeof makeSet> | undefined
  let skySun: THREE.Object3D | undefined
  let garland: ReturnType<typeof makeLongLine> | undefined
  let program: Program | undefined
  let current: Frame | undefined
  let lead: Frame | undefined
  let variant = 0, cutAt = 0, lightAt = Infinity, close = false

  function clear() {
    for (const { puppet } of actors.values()) {
      scene.remove(puppet.group)
      puppet.dispose()
    }
    actors.clear()
    garland?.dispose()
    garland = undefined
    if (set) {
      scene.remove(set.group)
      set.dispose()
      set = undefined
    }
    skySun = current = program = lead = undefined
  }

  function stage(show: Program, frame: Frame) {
    clear()
    program = show
    set = makeSet(frame.set)
    scene.add(set.group)
    skySun = set.group.getObjectByName('sun')
    if (frame.garland) garland = makeLongLine(set.group)
    scene.background = new THREE.Color(set.background)
    scene.fog = new THREE.Fog(set.fog, 9.5, 27)
    hemi.color.set(set.ambient ?? '#c9c3ff')
    hemi.groundColor.copy(hemi.color).multiplyScalar(0.38)
    sun.color.set(set.sun ?? '#fff2d2')
    rim.color.copy(hemi.color).lerp(new THREE.Color('#ffffff'), 0.35)
    fill.color.copy(sun.color).lerp(new THREE.Color('#ffd4a8'), 0.4)
    const ids = frame.stageCast
    const spacing = Math.min(1.5, 5.6 / Math.max(1, ids.length))
    for (const [n, id] of ids.entries()) {
      const member = show.cast[id]
      if (!member || actors.has(id)) continue
      const puppet = makePuppet({ ...member, color: member.color || '#c98b4a', voice: { voice: 'am_michael', style: {} } })
      const x = (n - (ids.length - 1) / 2) * spacing
      const mark = set.marks?.(n, ids.length) || { x, y: 0, z: 0, ry: -x * 0.1 }
      puppet.group.position.set(mark.x, mark.y, mark.z)
      scene.add(puppet.group)
      actors.set(id, { puppet, yaw: mark.ry, feel: { mood: 'neutral', age: 9, toward: 0 } })
    }
  }

  // Reconstruct direction from the active scene on a cut or seek. Switching
  // renderers midway through a cue never needs a replay from the beginning.
  function direct(show: Program, frame: Frame) {
    if (program !== show || current?.stageCast !== frame.stageCast || current?.set !== frame.set) stage(show, frame)
    current = frame
    const target = actors.get(frame.shot)?.puppet
    close = !!target
    if (target) {
      frameCloseUp(camera, target)
      position.copy(camera.position)
      const { x, y, z } = target.group.position
      look.set(x, y + target.height * target.aim, z)
    } else {
      position.set(0, 1.35, 4.4 + actors.size * 0.35)
      look.set(0, 0.95, 0)
    }
    lead = undefined
    for (const actor of actors.values()) actor.action = undefined
    cutAt = frame.start
    lightAt = frame.garland === 'lit' ? -Infinity : Infinity
    let lastFx = -10, sameShot = true
    for (let i = show.frames.indexOf(frame); i >= 0; i--) {
      const f = show.frames[i]
      if (f.stageCast !== frame.stageCast || f.set !== frame.set) break
      if (f.shot !== frame.shot) sameShot = false
      if (sameShot) cutAt = f.start
      if (f.cue.do === 'fx') {
        if (lastFx < 0) lastFx = f.start
        if (frame.garland === 'spark') lightAt = f.start
      }
      if (!lead && (f.cue.do === 'say' || f.cue.do === 'face')) {
        lead = f
        variant = i
      }
      if (f.cue.do === 'act' && f.cue.who && frame.start - f.start < 1.2) {
        const actor = actors.get(f.cue.who)
        if (actor) actor.action ??= f
      }
    }
    set?.fx?.(lastFx)
  }

  function draw(_episode: unknown, show: Program, frame: Frame, time: number) {
    if (gl.getContext().isContextLost()) throw new Error('WebGL context lost')
    if (current !== frame || program !== show) direct(show, frame)
    const speaker = frame.cue.do === 'say' ? frame.cue.who : ''
    const leadId = lead?.cue.who || ''
    const focus = actors.get(leadId)?.puppet
    const age = lead ? Math.max(0, time - lead.start) : 9
    const emote = lead?.cue.emote ?? 'neutral'
    let n = 0
    for (const [id, { puppet, feel, yaw, action }] of actors) {
      const talking = id === speaker
      const env = talking ? mouth(frame, time) : 0
      const elapsed = action ? time - action.start : 0
      const anim = elapsed < 1.2 ? action?.cue.anim ?? null : null
      const x = puppet.group.position.x
      const dx = focus ? focus.group.position.x - x : 0
      feel.mood = id === leadId ? emote : lead?.cue.do === 'say' ? reactionTo(emote, variant + n, age) : 'neutral'
      feel.age = age
      feel.toward = dx ? THREE.MathUtils.clamp(Math.sign(dx) * 0.55 - yaw * 0.6, -0.6, 0.6) * (1 - Math.exp(-6.5 * age)) : 0
      animatePuppet(puppet, anim, elapsed, talking, time + x, set?.walk, feel, env)
      const mood = MOODS[feel.mood]
      const open = THREE.MathUtils.smoothstep(env, 0.1, 0.95)
      puppet.jaw.rotation.x = talking ? open * 0.42 * (mood.jaw ?? 1) : mood.gape ?? 0
      puppet.group.rotation.y += yaw
      n++
    }
    const push = Math.min(0.26, (time - cutAt) * (close ? 0.035 : 0.025))
    const dx = Math.sin(time * 0.55) * (close ? 0.035 : 0.075)
    const dy = Math.cos(time * 0.72) * (close ? 0.018 : 0.03) + (set?.walk ? Math.sin(time * 3.25) * 0.035 : 0)
    const punch = (emote === 'shout' || emote === 'furious') && age < 0.35 ? Math.sin(time * 52) * 0.024 : 0
    camera.position.set(position.x + dx + punch, position.y + dy, position.z - push)
    camera.lookAt(look.x + dx * 0.25, look.y + dy * 0.2, look.z)
    if (skySun) skySun.rotation.y = time * 0.6
    set?.tick?.(time)
    garland?.update(time, time - lightAt)
    gl.render(scene, camera)
  }

  function dispose() {
    clear()
    scene.environment?.dispose()
    sun.shadow.dispose()
    gl.dispose()
  }
  return { draw, dispose }
}
