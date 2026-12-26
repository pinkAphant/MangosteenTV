// Dev-only contact sheets: every look, every face, every scene. Open /gallery.html while
// `npm run dev` is running. `vite build` only bundles index.html, so this never ships.
import * as THREE from 'three'
import { MOODS, type Mood } from './components/faces'
import { animatePuppet, frameCloseUp, makePuppet, makeSet, type Puppet } from './components/puppetRig'
import { createPost, POST_LOOK, type PostParams } from './components/puppetPost'
import { buildStudioEnv } from './components/usePuppetPlayer'
import { isCritter, SPECIES } from './engine/critters'
import { EMOTE_NAMES, LOOKS, PRESETS, SETS, type CastMember, type Look, type SetName } from './engine/showScript'

const params = new URLSearchParams(location.search)
const view = params.get('view') ?? 'looks'
const look = (params.get('look') ?? 'dog') as Look
const only = params.get('only')?.split(',')
const still = params.get('t') // freeze the clock at t seconds, for screenshots
const anim = params.get('fx') !== null

const member = (l: Look): CastMember =>
  Object.values(PRESETS).find((p) => p.look === l) ?? { name: l, look: l, color: isCritter(l) ? SPECIES[l].color : '#c98b4a', voice: { voice: 'am_michael', style: {} } }

interface Cell { label: string; scene: THREE.Scene; camera: THREE.PerspectiveCamera; lens: PostParams; step: (now: number) => void }

function cell(label: string, set: SetName | null, cast: { who: CastMember; mood: Mood; talk?: boolean }[], close: boolean): Cell {
  const scene = new THREE.Scene()
  scene.environment = sharedEnv.texture
  scene.environmentIntensity = 0.45
  const s = set && makeSet(set)
  scene.background = new THREE.Color(s ? s.background : '#4d5488')
  if (s) {
    scene.add(s.group)
    scene.fog = new THREE.Fog(s.fog, 9.5, 27)
  }
  const ambCol = new THREE.Color(s?.ambient ?? '#c9c3ff')
  const sunCol = new THREE.Color(s?.sun ?? '#fff2d2')
  const hemi = new THREE.HemisphereLight(ambCol, ambCol.clone().multiplyScalar(0.38), 0.72)
  const sun = new THREE.DirectionalLight(sunCol, 1.65)
  sun.position.set(3.2, 6.2, 4.4)
  sun.castShadow = true
  sun.shadow.mapSize.set(512, 512)
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 22
  sun.shadow.camera.left = -6
  sun.shadow.camera.right = 6
  sun.shadow.camera.top = 5.5
  sun.shadow.camera.bottom = -2.2
  sun.shadow.bias = -0.0008
  sun.shadow.normalBias = 0.025
  const rim = new THREE.DirectionalLight(ambCol.clone().lerp(new THREE.Color('#ffffff'), 0.35), 0.65)
  rim.position.set(-4.2, 4.4, -4.6)
  const fill = new THREE.PointLight(sunCol.clone().lerp(new THREE.Color('#ffd4a8'), 0.4), 0.45, 14, 2)
  fill.position.set(-2.6, 2.2, 3.6)
  scene.add(hemi, sun, rim, fill)

  const spacing = Math.min(1.5, 5.6 / cast.length)
  const puppets = cast.map(({ who, mood, talk }, i) => {
    const p: Puppet = makePuppet(who)
    const x = (i - (cast.length - 1) / 2) * spacing
    const m = s?.marks?.(i, cast.length) ?? { x, y: 0, z: 0, ry: -x * 0.1 }
    p.group.position.set(m.x, m.y, m.z)
    scene.add(p.group)
    return { p, ry: m.ry, feel: { mood, age: 2, toward: 0 }, talk: !!talk }
  })
  const camera = new THREE.PerspectiveCamera(45, 4 / 3, 0.1, 60)
  const aim = new THREE.Vector3(0, 0.95, 0)
  if (close) {
    const p = puppets[0].p
    frameCloseUp(camera, p)
    aim.set(p.group.position.x, p.group.position.y + p.height * p.aim, p.group.position.z)
  } else {
    camera.position.set(0, 1.35, 4.4 + cast.length * 0.35)
    camera.lookAt(aim)
  }
  // Same lens as the broadcast (usePuppetPlayer): focus on the subject, haze toward the set's fog.
  const lens: PostParams = {
    focus: camera.position.distanceTo(aim),
    ...POST_LOOK,
    haze: s ? POST_LOOK.haze : 0,
    hazeColor: new THREE.Color(s ? s.fog : '#4d5488'),
  }
  if (anim) s?.fx?.(0)
  return {
    label, scene, camera, lens,
    step(now) {
      s?.tick?.(now)
      for (const { p, ry, feel, talk } of puppets) {
        animatePuppet(p, null, 0, talk, now + p.group.position.x, s?.walk, feel, talk ? 0.7 : 0)
        p.jaw.rotation.x = talk ? 0.42 * (MOODS[feel.mood].jaw ?? 1) : MOODS[feel.mood].gape ?? 0
        p.group.rotation.y += ry
      }
    },
  }
}

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.02
const sharedEnv = buildStudioEnv(renderer)

const trio: [Look, Look, Look][] = [['dog', 'bug', 'bear'], ['gator', 'donkey', 'bunny'], ['lion', 'penguin', 'frog'], ['elephant', 'cat', 'toad']]
const residents: Partial<Record<SetName, Look[]>> = {
  apiary: ['bee', 'monarch'],
  tidepool: ['lobster', 'jellyfish'],
}
const cells: Cell[] = view === 'scenes'
  ? SETS.filter((n) => !only || only.includes(n)).map((n, i) => cell(n, n, (residents[n] ?? trio[i % 4]).map((l) => ({ who: member(l), mood: 'neutral' as Mood })), false))
  : view === 'faces'
    ? (Object.keys(MOODS) as Mood[]).map((m) => cell(m, null, [{ who: member(look), mood: m, talk: (EMOTE_NAMES as readonly string[]).includes(m) && m !== 'neutral' && params.get('talk') !== null }], true))
    : LOOKS.filter((l) => !only || only.includes(l)).map((l) => cell(l, null, [{ who: member(l), mood: (params.get('mood') ?? 'neutral') as Mood }], true))

const nav = document.querySelector('nav')!
nav.innerHTML = '<a href="?view=looks">LOOKS</a><a href="?view=scenes">SCENES</a><a href="?view=faces">FACES</a>'
const pick = document.createElement('select')
pick.append(...LOOKS.map((l) => new Option(l, l, false, l === look)))
pick.onchange = () => (location.search = `?view=faces&look=${pick.value}`)
nav.append(pick)

const wall = document.querySelector<HTMLDivElement>('#wall')!
const cols = Number(params.get('cols')) || 4
const w = Math.floor(document.documentElement.clientWidth / cols)
const h = Math.floor((w * 3) / 4)
const rows = Math.ceil(cells.length / cols)
wall.style.height = `${rows * h}px`
renderer.domElement.style.cssText = 'position:fixed;left:0;top:0'
renderer.setSize(innerWidth, innerHeight)
renderer.setScissorTest(true)
renderer.info.autoReset = false
addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight))
const post = createPost(w, h)
wall.append(renderer.domElement)
const tags = cells.map((c, i) => {
  const tag = document.createElement('span')
  tag.textContent = c.label
  tag.style.cssText = `left:${(i % cols) * w}px;top:${Math.floor(i / cols) * h}px`
  wall.append(tag)
  return tag
})
renderer.setAnimationLoop((ms) => {
  const now = still === null ? ms / 1000 : Number(still)
  const top = wall.getBoundingClientRect().top
  cells.forEach((c, i) => {
    const y = top + Math.floor(i / cols) * h
    if (y > innerHeight || y + h < 0) return
    c.step(now)
    renderer.info.reset()
    const box = [(i % cols) * w, innerHeight - y - h, w, h] as const
    renderer.setViewport(...box)
    renderer.setScissor(...box)
    post.render(renderer, c.scene, c.camera, null, c.lens)
    const text = view === 'scenes' ? `${c.label} ${renderer.info.render.calls - 4} draws` : c.label
    if (tags[i].textContent !== text) tags[i].textContent = text
  })
})
