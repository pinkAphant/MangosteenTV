import * as T from 'three'
import { resolveHost } from './host.mjs'
import { makeCritter } from '../src/components/critterRig.ts'
import { animatePuppet } from '../src/components/puppetRig.ts'
import { scene } from '../src/components/setKit.ts'
import { build } from './build.mjs'
import { aim, propOnly } from './views.mjs'

function dressSet(s) {
  const kit = scene('#9c89af')
  const sky = {
    day: ['#51b1ff', '#fff8d8'],
    dusk: ['#201749', '#704596', '#fa8a86', '#ffd882'],
    night: ['#100b31', '#272056', '#503f91', '#9c85c9'],
  }
  kit.sky(sky[s.sky], s.sky === 'day' ? undefined : kit.stars())
  kit.floor(s.ground)
  kit.hills(s.hills ?? '#45607e', -7, 2)
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 2
    if (s.backdrop === 'mountains') kit.peak(x, -6, 1.6, 1.45 + (i % 3) * 0.48, s.hills, '#e4eeff')
    if (s.backdrop === 'village') kit.house(x, -5.4, '#ffca89', s.hills, 0.75, i * 0.2 - 0.4)
    if (s.backdrop === 'forest') kit.pine(x, -4, 1.8 + (i % 3) * 0.43)
    if (s.backdrop === 'clouds') kit.puff(x, 1.6 + (i % 2) * 0.65, -5, 0.76, '#ffedd5')
  }
  for (const [i, key] of [s.left, s.right].entries()) {
    const size = { crate: 0.45, rock: 0.76, mushroom: 1.25, palm: 1.9 }[key] ?? 2.28
    kit[key](i ? 2.22 : -2.38, -1.95, size)
  }
  if (s.trim === 'fence') kit.fence(-3, 3, -2.8, '#dfb880', 0.27)
  for (let i = 0; i < 14; i++) {
    const x = (i % 2 ? 1 : -1) * (1.28 + Math.floor(i / 2) * 0.19)
    const z = -0.12 - (i % 4) * 0.34
    if (s.trim === 'flowers') kit.flower(x, z, i % 3 ? '#fff3a8' : '#f398bc', 0.21 + 0.04 * (i % 4))
    if (s.trim === 'stones') kit.rock(x, z, 0.13 + 0.05 * (i % 3))
    if (s.trim === 'mushrooms') kit.mushroom(x, z, 0.15 + 0.07 * (i % 3), i % 3 ? '#e05042' : '#ffab49')
  }
  kit.sign(
    s.sign,
    0.73,
    2.18,
    -1.52,
    1.91,
    s.signInk ?? '#ffe785',
    s.signBack ?? '#301d54',
    s.signEdge ?? '#ff7963',
  )
  if (s.pedestal === 'table') kit.table(0.68, -0.04, 0.6, 0.672, 0.4, '#a16041')
  else if (s.pedestal === 'podium') {
    kit.box(s.signBack, [0.68, 0.34, -0.04], [0.46, 0.34, 0.32])
    kit.box(s.signEdge, [0.68, 0.68, -0.04], [0.54, 0.04, 0.37])
    kit.box(s.signEdge, [0.68, 0.06, -0.04], [0.49, 0.06, 0.35])
  } else kit.crate(0.68, -0.04, 0.36)
  return kit.finish()
}

export function tableau(input) {
  const { design, group, report } = build(input)
  const { host: h, set: s } = design
  const { member, species } = resolveHost(h)
  const puppet = makeCritter(member, species)
  puppet.group.position.x = -0.62
  group.position.set(0.68, 0.72, -0.04)
  group.rotation.y = -0.19
  const set = dressSet(s)
  const world = new T.Scene()
  const key = new T.DirectionalLight(0xffefd8, 2.05)
  key.position.set(3, 5, 4)
  const rim = new T.DirectionalLight(0xdbeaff, 1.8)
  rim.position.set(-3, 4, -3)
  world.add(puppet.group, group, set.group, new T.HemisphereLight(0xffeeef, 0xffc9bd, 1.65), key, rim)
  const camera = new T.PerspectiveCamera(39, 4 / 3, 0.05, 60)
  function draw(renderer, view = 'front', time = 0) {
    const close = propOnly(view)
    set.group.visible = puppet.group.visible = !close
    world.background = new T.Color(close ? '#3c3857' : '#75608a')
    if (!aim(camera, view, group)) {
      const yaw = view === 'angle' ? 0.36 : 0
      camera.position.set(Math.sin(yaw) * 3.96, 1.43, Math.cos(yaw) * 3.96)
      camera.lookAt(0, 1.01, 0)
      if (close) {
        camera.position.set(1.19, 1.56, 1.99)
        camera.lookAt(0.68, 1.22, 0)
      }
    }
    animatePuppet(puppet, 'wave', 0.34 + (time % 4), true, 1.12 + time)
    puppet.group.rotation.y += 0.18
    set.tick?.(time)
    renderer.render(world, camera)
  }
  function dispose() {
    set.dispose()
    puppet.dispose()
    group.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose()
        o.material.dispose()
      }
    })
  }
  return { draw, dispose, report }
}
