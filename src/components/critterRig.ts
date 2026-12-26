import * as THREE from 'three'
import { SPECIES, type Critter, type Species } from '../engine/critters'
import type { CastMember } from '../engine/showScript'
import { makeFace } from './faces'
import { toonEye, type FaceEye } from './eyeRig'
import { makeMouth } from './mouthRig'
import type { Puppet } from './puppetRig'
import {
  CLAWED, HATS, HOOFED, INK, irisColorFor, LINE, shadeHex, speciesSurface, ToonKit, WEBBED, type Vec,
} from './critterKit'
import { addAntlers, blobShadow, dress, type WearAnchor } from './critterWardrobe'

export { blobShadow, dress, INK, ToonKit, type WearAnchor }

// A lab recipe can override proportions and features without mutating the species registry.
export function makeCritter(member: CastMember & { look: Critter }, s: Species = SPECIES[member.look]): Puppet {
  const kit = new ToonKit()
  const line = LINE
  const surf = speciesSurface(member.look)
  const color = kit.mat(member.color, surf)
  const colorRich = kit.mat(shadeHex(member.color, -0.14), surf)
  const accentHex = member.accent ?? s.accent
  const accent = kit.mat(accentHex, surf === 'scales' ? 'felt' : surf)
  const dark = kit.mat(s.dark, surf === 'feathers' ? 'leather' : surf)
  const leatherDark = kit.mat('#241c24', 'leather')
  const leatherNose = kit.gloss('#1c1620')
  const black = kit.flat('#17121f')
  const white = kit.gloss('#faf7f0')
  const limb = s.limbs === 'dark' ? dark : color
  const has = (m: Species['marks'][number]) => s.marks.includes(m)
  const irisHex = irisColorFor(member.color)

  const group = new THREE.Group()
  const body = new THREE.Group()
  const head = new THREE.Group()
  const jaw = new THREE.Group()
  const antennae: THREE.Object3D[] = []
  let tail: THREE.Group | undefined
  group.add(body)
  body.add(head)
  head.add(jaw)

  // ---- body: pear-weighted sculpted torso, clean full belly, articulated feet ----
  const [bw, bh, bd] = s.body
  const [hw, hh, hd] = s.head
  const bodyY = 0.1 + bh
  kit.part(body, 'egg', color, [0, bodyY, 0], s.body, { line })
  // Clean fuller belly patch (gives penguins a crisp tuxedo bib and critters a soft plush tummy)
  kit.part(body, 'egg', accent, [0, bodyY - 0.025, bd * 0.19], [bw * 0.81, bh * 0.82, bd * 0.89])
  if (member.look === 'gator' || member.look === 'dragon' || member.look === 'dino') {
    // Sculpted belly scute ribs
    for (let i = 0; i < 4; i++) {
      kit.part(body, 'bevelBox', kit.mat(shadeHex(accentHex, -0.08), 'leather'), [0, bodyY - bh * 0.42 + i * bh * 0.28, bd * 0.98], [bw * 0.44, 0.024, 0.028])
    }
  }

  // Feet with sculpted toes, hooves, claws, or webs
  const feetStyle = s.feet ?? (HOOFED.has(member.look) ? 'hoof' : WEBBED.has(member.look) ? 'web' : CLAWED.has(member.look) ? 'claw' : 'paw')
  const footMat = s.face === 'beak' ? kit.mat(s.dark, 'leather') : feetStyle === 'hoof' ? leatherDark : limb
  const feet = [-1, 1].map((x) => {
    const fg = new THREE.Group()
    fg.position.set(x * bw * 0.5, 0.095, 0.1)
    body.add(fg)
    const fz = s.face === 'wide' ? 0.22 : 0.18
    kit.part(fg, 'ball', footMat, [0, 0, 0], [0.135, 0.088, fz], { line })
    if (feetStyle === 'hoof') {
      kit.part(fg, 'tube', leatherDark, [0, -0.015, 0.06], [0.115, 0.075, 0.13])
      kit.part(fg, 'box', black, [0, -0.02, 0.185], [0.012, 0.05, 0.02], { shadow: false })
    } else if (feetStyle === 'web') {
      for (const tx of [-0.075, 0, 0.075]) {
        kit.part(fg, 'capsule', footMat, [tx, -0.02, fz * 0.72], [0.036, 0.07, 0.032], { rot: [Math.PI / 2, 0, tx * -1.4] })
      }
    } else if (feetStyle === 'claw') {
      for (const tx of [-0.06, 0, 0.06]) {
        kit.part(fg, 'cone', white, [tx, -0.01, fz * 0.94], [0.022, 0.048, 0.022], { rot: [Math.PI / 2.2, 0, 0] })
      }
    } else {
      // Plush toe knuckles
      for (const tx of [-0.06, 0, 0.06]) {
        kit.part(fg, 'ball', footMat, [tx, -0.015, fz * 0.78], [0.046, 0.044, 0.052])
      }
    }
    return fg
  })

  // ---- head ----
  const headY = bodyY + bh * 0.72 + hh * 0.82
  head.position.set(0, headY, 0.03)
  kit.part(head, 'ball', color, [0, 0, 0], s.head, { line })
  const front = (x: number, y: number) => hd * Math.sqrt(Math.max(0, 1 - (x / hw) ** 2 - (y / hh) ** 2))

  // Soft cheek tufts ONLY on feline/canine/squirrel species where they read naturally
  if (member.look === 'cat' || member.look === 'fox' || member.look === 'wolf' || member.look === 'redpanda') {
    for (const x of [-1, 1]) {
      kit.part(head, 'ball', accent, [x * hw * 0.88, -hh * 0.22, 0.02], [0.095, 0.068, 0.075], { rot: [0, 0, x * -0.25] })
    }
  }

  // Articulated hinged ears (every eared species gets lively ear bobbing & mood sway!)
  for (const x of [-1, 1]) {
    if (s.ears === 'point' && member.look === 'elf') {
      // Elf ears stick out sideways and tip up
      const ear = new THREE.Group()
      ear.position.set(x * hw * 0.9, 0.02, -0.02)
      ear.userData.sway = 0.06
      head.add(ear)
      antennae.push(ear)
      kit.part(ear, 'cone', color, [x * 0.15, 0.06, 0], [0.085, 0.2, 0.06], { rot: [0, 0, x * -1.15], line })
      kit.part(ear, 'cone', kit.mat('#f7a8a0', 'felt'), [x * 0.13, 0.06, 0.03], [0.045, 0.13, 0.03], { rot: [0, 0, x * -1.15] })
    } else if (s.ears === 'point') {
      const ear = new THREE.Group()
      ear.position.set(x * hw * 0.56, hh * 0.78, -0.01)
      ear.userData.sway = 0.08
      head.add(ear)
      antennae.push(ear)
      kit.part(ear, 'cone', color, [x * 0.05, 0.18, 0], [0.155, 0.22, 0.09], { rot: [0, 0, x * -0.28], line })
      kit.part(ear, 'cone', accent, [x * 0.045, 0.14, 0.055], [0.088, 0.14, 0.045], { rot: [0, 0, x * -0.28] })
      kit.part(ear, 'ball', accent, [x * 0.03, 0.05, 0.06], [0.055, 0.04, 0.03])
      if (s.limbs === 'dark') kit.part(ear, 'cone', dark, [x * 0.095, 0.31, 0], [0.066, 0.085, 0.045], { rot: [0, 0, x * -0.28], line })
    } else if (s.ears === 'round') {
      const ear = new THREE.Group()
      ear.position.set(x * hw * 0.72, hh * 0.78, -0.03)
      ear.userData.sway = 0.055
      head.add(ear)
      antennae.push(ear)
      kit.part(ear, 'ball', limb, [0, 0.04, 0], [0.155, 0.155, 0.09], { line })
      if (s.limbs !== 'dark') kit.part(ear, 'ball', accent, [0, 0.04, 0.055], [0.092, 0.092, 0.048])
      kit.part(ear, 'ball', colorRich, [0, 0.02, 0.065], [0.045, 0.04, 0.03])
    } else if (s.ears === 'fluffy') {
      const ear = new THREE.Group()
      ear.position.set(x * hw * 0.94, hh * 0.46, -0.04)
      ear.userData.sway = 0.09
      head.add(ear)
      antennae.push(ear)
      kit.part(ear, 'ball', color, [x * 0.08, 0.04, 0], [0.24, 0.23, 0.11], { line })
      kit.part(ear, 'ball', accent, [x * 0.1, 0.01, 0.06], [0.15, 0.145, 0.065])
      kit.part(ear, 'ball', accent, [x * 0.16, -0.09, 0.04], [0.09, 0.08, 0.055])
    } else if (s.ears === 'long') {
      const ear = new THREE.Group()
      ear.position.set(x * hw * 0.42, hh * 0.88, -0.02)
      ear.userData.sway = member.look === 'donkey' ? 0.13 : 0.11
      head.add(ear)
      antennae.push(ear)
      const lean = member.look === 'donkey' ? x * -0.46 : x < 0 ? 0.14 : -0.32
      kit.part(ear, 'capsule', color, [x * (member.look === 'donkey' ? 0.1 : 0.04), 0.26, 0], [0.11, 0.28, 0.075], { rot: [0, 0, lean], line })
      kit.part(ear, 'capsule', member.look === 'donkey' ? accent : dark, [x * (member.look === 'donkey' ? 0.1 : 0.04), 0.25, 0.042], [0.062, 0.21, 0.032], { rot: [0, 0, lean] })
    }
  }

  if (has('mask')) for (const x of [-1, 1]) kit.part(head, 'ball', accent, [x * 0.12, -0.04, hd * 0.34], [0.21, 0.24, hd * 0.71])
  if (has('cheeks')) for (const x of [-1, 1]) kit.part(head, 'ball', accent, [x * hw * 0.52, -0.12, hd * 0.36], [hw * 0.44, hh * 0.5, hd * 0.56])
  if (has('stripes')) for (const x of [-1, 0, 1]) {
    const y = hh * 0.72 - Math.abs(x) * 0.03
    kit.part(head, 'ball', dark, [x * 0.11, y, front(x * 0.11, y)], [0.028, 0.082, 0.044], { rot: [-0.8, 0, x * -0.15] })
  }
  if (has('warts')) for (const [x, y, r] of [[-0.3, 0.12, 0.048], [0.34, 0.08, 0.058], [0.05, 0.22, 0.042], [0.24, 0.17, 0.035], [-0.18, -0.02, 0.036]] as const) {
    kit.part(head, 'rock', dark, [x, y, front(x, y)], [r, r, r * 0.65])
  }
  if (has('spines')) {
    for (const [x, y, rz] of [
      [-bw * 0.95, 0.22, -0.9], [bw * 0.95, 0.22, 0.9],
      [-bw * 0.55, 0.38, -0.4], [bw * 0.55, 0.38, 0.4],
      [0, 0.46, 0], [-bw * 0.28, 0.34, -0.15], [bw * 0.28, 0.34, 0.15],
    ] as const) {
      kit.part(body, 'cone', dark, [x, bodyY + y, -bd * 0.15], [0.08, 0.22, 0.08], { rot: [-0.25, 0, rz], line })
    }
    for (const [x, lean] of [[-hw * 0.55, -0.55], [hw * 0.55, 0.55], [0, 0], [-hw * 0.22, -0.2], [hw * 0.22, 0.2]] as const) {
      kit.part(head, 'cone', dark, [x, hh * 0.95, -hd * 0.08], [0.06, 0.17, 0.06], { rot: [-0.15, 0, lean], line })
    }
  }

  // ---- Species hero silhouettes (sculpted with authentic materials) ----
  // Additional silhouettes share the same head hinge, clothing and talking jaw.
  const is = (...looks: Critter[]) => looks.includes(member.look)
  const oval = (parent: THREE.Object3D, mat: THREE.Material, pos: Vec, size: Vec, tilt = 0) =>
    kit.part(parent, 'ball', mat, pos, size, { rot: [0, 0, tilt] })
  const spike = (parent: THREE.Object3D, mat: THREE.Material, pos: Vec, size: Vec, tilt = 0) =>
    kit.part(parent, 'cone', mat, pos, size, { rot: [0, 0, tilt] })
  const spot = (x: number, y: number, r: number) =>
    oval(head, dark, [x * hw, y * hh, front(x * hw, y * hh)], [r, r, r * 0.72])
  if (is('swan')) {
    for (const x of [-1, 1]) for (let i = 0; i < 3; i++)
      oval(body, accent, [x * (bw + 0.055 * i), bodyY + i * 0.025, -0.08], [0.077, 0.24, 0.102], -x * 0.5)
  }
  if (is('sauropod')) {
    head.position.y += 0.14
    oval(body, color, [0, headY - 0.15, 0], [0.18, 0.31, 0.18])
    oval(body, accent, [0, headY - 0.15, 0.11], [0.128, 0.3, 0.09])
  }
  if (is('horse', 'unicorn', 'zebra', 'boar', 'mammoth', 'bison', 'orangutan', 'gorilla')) {
    for (let i = -2; i <= 2; i++)
      oval(head, dark, [i * 0.075, hh * 0.91, 0.04], [0.084, 0.11 - Math.abs(i) * 0.015, 0.13], -i * 0.26)
  }
  if (is('unicorn')) spike(head, kit.mat('#ffd56c', 'metal'), [0, hh + 0.09, 0.14], [0.068, 0.22, 0.068])
  if (is('rhino')) spike(head, white, [0, 0.054, hd + 0.12], [0.075, 0.155, 0.078])
  if (is('kangaroo')) oval(body, colorRich, [0, bodyY - 0.1, bd * 0.92], [bw * 0.65, 0.14, 0.1])
  if (is('camel', 'bactrian')) {
    for (const x of is('camel') ? [0] : [-0.16, 0.16])
      oval(body, colorRich, [x, bodyY + 0.1, -bd], [0.18, 0.27, 0.2])
  }
  if (is('eagle')) oval(body, kit.mat('#603832', 'feathers'), [0, bodyY, 0], [bw * 1.05, bh, bd * 1.11])
  if (is('dodo')) oval(head, dark, [0, -0.015, hd + 0.08], [0.135, 0.055, 0.11])
  if (is('rooster', 'turkey', 'chick', 'bird', 'phoenix', 'peacock')) {
    const plume = is('rooster', 'turkey') ? kit.mat('#ea3932', 'felt') : colorRich
    for (const i of [-1, 0, 1])
      oval(head, plume, [i * 0.075, hh, 0], [0.052, i ? 0.107 : 0.153, 0.063], -i * 0.45)
    if (is('turkey', 'rooster')) oval(head, plume, [0.09, -0.134, hd], [0.05, 0.103, 0.045])
  }
  if (is('peacock', 'turkey', 'phoenix', 'rooster')) {
    const fan = is('peacock') ? '#169887' : is('turkey') ? '#9f4524' : is('rooster') ? '#194a53' : '#ef4c19'
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.295
      const feather = new THREE.Group()
      body.add(feather)
      feather.position.set(0, bodyY - 0.06, -bd)
      feather.rotation.z = a
      const reach = (is('peacock') ? 1.18 : 0.92) - Math.abs(i) * 0.047
      oval(feather, kit.mat(fan, 'feathers'), [0, reach / 2, 0], [0.143, reach / 2, 0.048])
      oval(feather, dark, [0, reach - 0.14, 0.031], [0.087, 0.11, 0.03])
      if (is('peacock')) oval(feather, kit.gloss('#29398b'), [0, reach - 0.14, 0.053], [0.056, 0.075, 0.022])
    }
  }
  if (is('snake', 'worm', 'bee', 'tropicalfish')) {
    for (const i of [-1, 0, 1]) {
      const r = i ? 0.93 : 1.04
      oval(body, is('bee') || (is('tropicalfish') && !i) ? dark : accent, [0, bodyY + i * bh * 0.41, 0], [bw * r, bh * 0.16, bd * (r + 0.08)])
    }
  }
  if (is('snake')) oval(body, colorRich, [0, 0.16, 0], [0.42, 0.134, 0.31])
  if (is('sauropod', 'lizard', 'fish', 'tropicalfish', 'orca', 'dolphin', 'squid'))
    spike(head, is('squid') ? color : dark, [0, hh * 0.92, -0.07], is('squid') ? [hw * 0.91, 0.31, hd * 0.9] : [0.085, 0.19, 0.17])
  if (is('dolphin')) oval(head, color, [0, -0.046, hd], [0.113, 0.062, 0.2])
  if (is('jellyfish', 'oyster')) {
    oval(head, colorRich, [0, hh * 0.52, -0.02], [hw * 1.14, hh * 0.62, hd * 1.09])
    for (let i = -3; i <= 3; i++)
      oval(head, accent, [i * hw * 0.3, hh * 0.45, hd * (0.96 - i * i * 0.046)], [0.084, 0.068, 0.079])
    if (is('oyster')) oval(head, white, [0, hh, 0.09], [0.12, 0.12, 0.12])
  }
  if (is('snail')) {
    oval(body, dark, [0.27, bodyY, -bd], [0.39, 0.4, 0.29])
    for (let i = 0; i <= 24; i++) {
      const a = i * 0.42, r = 0.31 - 0.011 * i
      oval(body, accent, [0.27 + Math.cos(a) * r, bodyY + Math.sin(a) * r, -bd - 0.28 + r * 0.29], [0.052, 0.052, 0.048])
    }
  }
  if (is('scorpion')) {
    for (let i = 0; i < 7; i++)
      oval(body, dark, [0.17 + 0.42 * Math.sin(i * 0.38), bodyY + 0.106 * i, -bd], [0.11, 0.11, 0.11])
    spike(body, color, [0.4, bodyY + 0.72, -bd], [0.092, 0.17, 0.082], 1.22)
  }
  if (is('mosquito')) kit.part(head, 'cone', dark, [0, -0.04, hd + 0.108], [0.036, 0.18, 0.036], { rot: [1.74, 0, 0] })
  for (const x of [-1, 1]) {
    if (is('monkey', 'gorilla', 'orangutan')) {
      oval(head, color, [x * hw, 0, 0], [0.144, 0.158, 0.087])
      oval(head, accent, [x * hw, 0, 0.06], [0.103, 0.107, 0.051])
    }
    if (is('leopard', 'ladybug')) {
      spot(x * 0.23, 0.73, 0.052)
      spot(x * 0.65, 0.48, 0.042)
      spot(x * 0.83, -0.16, 0.049)
    }
    if (is('tiger', 'zebra'))
      for (const y of [0, -0.23]) oval(head, dark, [x * hw * 0.8, y * hh, hd * 0.49], [0.086, 0.024, 0.048], x * 0.26)
    if (is('ox', 'buffalo', 'bison', 'boar')) {
      const tusk = is('boar')
      spike(head, white, [x * (tusk ? 0.16 : hw * 0.76), tusk ? -0.088 : hh * 0.86, tusk ? hd * 1.17 : 0.125], [0.077, tusk ? 0.13 : 0.29, 0.075], -x * (tusk ? 0.35 : 0.83))
    }
    if (is('ram')) for (let i = 0; i < 13; i++) {
      const r = 0.16 - 0.009 * i, a = i * 0.49
      oval(head, dark, [x * (hw + r * Math.sin(a)), hh * 0.5 + r * Math.cos(a), 0.103 + i * 0.008], [0.079, 0.08, 0.07])
    }
    if (is('swan', 'goose')) oval(head, black, [x * 0.086, -0.04, hd * 0.93], [0.046, 0.046, 0.031])
    if (is('orca')) oval(head, white, [x * hw * 0.69, hh * 0.37, hd * 0.59], [0.1, 0.056, 0.05], x * 0.48)
    if (is('whale', 'dolphin', 'orca', 'fish', 'tropicalfish', 'pufferfish'))
      oval(body, colorRich, [x * 0.16, 0.23, -bd - 0.08], [0.23, 0.077, 0.15], x * 0.45)
    if (is('whale')) {
      const spray = kit.gloss('#7ee3ff')
      oval(head, spray, [x * 0.066, hh + 0.064, 0], [0.036, 0.15, 0.036], -x * 0.45)
      oval(head, spray, [x * 0.185, hh + 0.16, 0], [0.05, 0.082, 0.05], x * 0.87)
    }
    if (is('microbe', 'pufferfish', 'coral')) for (let i = -1; i <= 3; i++) {
      const a = i * 0.45
      const pos: Vec = [x * hw * Math.cos(a), hh * Math.sin(a), -0.04]
      if (is('pufferfish')) spike(head, dark, pos, [0.058, 0.13, 0.06], x * (a - 1.57))
      else {
        oval(head, colorRich, pos, [0.042, 0.15, 0.043], x * (a - 1.57))
        oval(head, accent, [pos[0] + x * 0.14 * Math.cos(a), pos[1] + 0.14 * Math.sin(a), 0], [0.06, 0.066, 0.061])
      }
    }
    if (is('bee', 'fly', 'mosquito', 'butterfly', 'monarch', 'ladybug', 'cricket', 'ant', 'cockroach', 'snail', 'shrimp', 'lobster')) {
      const feeler = new THREE.Group()
      feeler.position.set(x * hw * 0.45, hh * 0.75, -0.04)
      head.add(feeler)
      antennae.push(feeler)
      oval(feeler, dark, [x * 0.058, 0.124, 0], [0.019, 0.16, 0.019], -x * 0.44)
      oval(feeler, dark, [x * 0.126, 0.264, 0], [0.047, 0.05, 0.047])
    }
    if (is('butterfly', 'monarch')) {
      for (const i of [-1, 1]) {
        const wing = new THREE.Group()
        wing.position.set(x * (i > 0 ? 0.435 : 0.36), bodyY + i * 0.225, -bd * 0.66)
        wing.rotation.z = -x * i * 0.78
        body.add(wing)
        const h = i > 0 ? 0.446 : 0.303
        oval(wing, dark, [0, 0, 0], [0.238, h, 0.066])
        for (const side of [-1, 1]) oval(wing, color, [side * 0.091, 0, 0.035], [0.083, h * 0.76, 0.04])
        oval(wing, accent, [0, i * h * 0.67, 0.061], [0.056, 0.055, 0.028])
      }
    }
    if (is('bee', 'fly', 'mosquito', 'ladybug', 'cockroach'))
      oval(body, is('ladybug', 'cockroach') ? colorRich : kit.gloss('#c1effb'), [x * bw, bodyY + 0.09, -bd * 0.68], [0.151, 0.334, 0.063], -x * 0.85)
    if (is('spider', 'scorpion', 'ant', 'cricket', 'cockroach', 'shrimp', 'lobster'))
      for (let i = 0; i < (is('spider', 'scorpion') ? 2 : 1); i++) {
        const y = bodyY - i * 0.115
        oval(body, dark, [x * bw, y, 0], [0.042, 0.212, 0.042], -x * 1.22)
        oval(body, dark, [x * (bw + 0.21), y - 0.041, 0], [0.045, 0.155, 0.046], x * 0.35)
      }
  }
  if (member.look === 'penguin') {
    // Emperor-style warm golden-amber cheek patches
    const goldPatch = kit.mat('#ffb43a', 'feathers')
    for (const x of [-1, 1]) {
      kit.part(head, 'ball', goldPatch, [x * hw * 0.72, -0.06, hd * 0.32], [0.09, 0.135, 0.075], { rot: [0, x * 0.55, 0] })
    }
  }
  if (member.look === 'goat') {
    const horn = kit.mat('#5c4632', 'leather')
    for (const x of [-1, 1]) kit.part(head, 'cone', horn, [x * hw * 0.28, hh * 1.18, -0.02], [0.055, 0.21, 0.055], { rot: [-0.35, 0, x * 0.32], line })
    kit.part(jaw, 'cone', accent, [0, -0.14, 0.12], [0.06, 0.11, 0.05], { rot: [Math.PI, 0, 0] })
  }
  if (s.antlers) addAntlers(kit, head, s.head, s.antlers)
  if (member.look === 'deer') {
    for (const [x, y] of [[-bw * 0.35, 0.12], [bw * 0.28, 0.02], [0.02, 0.22], [-bw * 0.18, -0.12]] as const) {
      kit.part(body, 'ball', accent, [x, bodyY + y, bd * 0.65], [0.055, 0.045, 0.03])
    }
  }
  if (member.look === 'sheep') {
    for (const [x, y, z] of [[-bw * 0.7, 0.18, 0], [bw * 0.7, 0.18, 0], [0, 0.28, -bd * 0.55], [-bw * 0.35, 0.32, bd * 0.2], [bw * 0.35, 0.32, bd * 0.2]] as const) {
      kit.part(body, 'ball', accent, [x, bodyY + y, z], [0.16, 0.14, 0.14], { line })
    }
    kit.part(head, 'ball', accent, [0, hh * 0.88, 0.04], [0.16, 0.11, 0.14], { line })
  }
  if (member.look === 'cow') {
    kit.part(body, 'ball', dark, [-bw * 0.78, bodyY + 0.1, bd * 0.28], [0.16, 0.14, 0.1], { line })
    kit.part(body, 'ball', dark, [bw * 0.72, bodyY - 0.08, bd * 0.32], [0.14, 0.12, 0.09], { line })
    kit.part(head, 'ball', dark, [hw * 0.55, hh * 0.35, hd * 0.35], [0.12, 0.1, 0.07])
    for (const x of [-1, 1]) {
      kit.part(head, 'cone', kit.mat('#e8d8b0', 'leather'), [x * hw * 0.46, hh * 1.02, -0.02], [0.045, 0.13, 0.045], { rot: [0, 0, x * -0.4] })
    }
  }
  if (member.look === 'chicken') {
    const comb = kit.mat(s.dark, 'leather')
    kit.part(head, 'ball', comb, [0, hh * 0.94, 0.02], [0.08, 0.11, 0.05], { line })
    kit.part(head, 'ball', comb, [-0.075, hh * 0.84, 0.02], [0.052, 0.075, 0.042], { line })
    kit.part(head, 'ball', comb, [0.075, hh * 0.84, 0.02], [0.052, 0.075, 0.042], { line })
    kit.part(jaw, 'ball', comb, [0, -0.08, 0.06], [0.045, 0.065, 0.035])
  }
  if (member.look === 'turtle') {
    const shell = kit.mat(s.dark, 'scales')
    const rim = kit.mat(shadeHex(s.dark, -0.2), 'leather')
    kit.part(body, 'ball', shell, [0, bodyY + 0.14, -bd * 0.24], [bw * 1.22, bh * 0.9, bd * 1.16], { line })
    kit.part(body, 'tube', rim, [0, bodyY - 0.06, -bd * 0.2], [bw * 1.24, 0.055, bd * 1.12])
    kit.part(body, 'ball', accent, [0, bodyY + 0.16, -bd * 0.18], [bw * 0.82, bh * 0.46, bd * 0.78])
  }
  if (member.look === 'parrot') {
    kit.part(head, 'cone', kit.mat(s.dark, 'feathers'), [0, hh * 1.14, -0.02], [0.1, 0.24, 0.06], { rot: [-0.35, 0, 0], line })
    kit.part(head, 'cone', accent, [0.1, hh * 1.05, 0.02], [0.06, 0.18, 0.045], { rot: [-0.2, 0, 0.4], line })
    kit.part(head, 'cone', kit.mat('#38a8e8', 'feathers'), [-0.09, hh * 1.04, 0.0], [0.055, 0.16, 0.045], { rot: [-0.25, 0, -0.35] })
  }
  if (member.look === 'lion') {
    const maneDark = kit.mat(shadeHex(s.dark, -0.18), 'wool')
    const maneWarm = kit.mat(s.dark, 'wool')
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * Math.PI * 2 + Math.PI / 2
      kit.part(head, 'ball', i % 2 ? maneDark : maneWarm, [Math.cos(t) * hw * 1.05, Math.sin(t) * hh * 1.06 - 0.02, -0.1], [0.18, 0.18, 0.14], { line })
    }
    kit.part(head, 'cone', maneWarm, [0, hh * 1.0, 0.12], [0.11, 0.13, 0.075], { rot: [0.5, 0, 0], line })
    kit.part(jaw, 'cone', maneDark, [0, -0.12, 0.14], [0.07, 0.09, 0.05], { rot: [Math.PI, 0, 0] })
  }
  if (member.look === 'donkey') {
    const mane = kit.mat(s.dark, 'wool')
    for (const [y, z, r] of [[1.08, 0.1, 0.105], [1.14, -0.05, 0.125], [0.88, -0.25, 0.135], [0.52, -0.32, 0.12]] as const) {
      kit.part(head, 'ball', mane, [0, hh * y, z], [r * 0.72, r, r], { line })
    }
  }
  if (member.look === 'gator') {
    const scute = kit.mat(s.dark, 'leather')
    for (const [y, z, r] of [[0.54, -0.95, 0.105], [0.24, -1.08, 0.125], [-0.08, -1.1, 0.125]] as const) {
      kit.part(body, 'cone', scute, [0, bodyY + y, bd * z], [r, r * 1.18, r * 0.72], { rot: [-1, 0, 0], line })
    }
    // Articulated tail with dorsal scute ridges (wired to `tail` so it wags!)
    tail = new THREE.Group()
    tail.position.set(0, 0.22, -bd * 0.72)
    body.add(tail)
    for (const [i, [x, y, r]] of [[0.28, 0.0, 0.2], [0.54, -0.04, 0.155], [0.76, -0.02, 0.11], [0.92, 0.06, 0.07]].entries()) {
      kit.part(tail, 'ball', i % 2 ? dark : color, [x, y, 0], [r * 1.25, r, r], { line })
      kit.part(tail, 'cone', scute, [x, y + r * 0.95, 0], [r * 0.32, r * 0.55, r * 0.28])
    }
  }
  if (is('elephant', 'mammoth')) {
    for (const x of [-1, 1]) {
      const ear = new THREE.Group()
      ear.position.set(x * hw * 0.96, 0.06, -0.06)
      ear.userData.sway = 0.1
      head.add(ear)
      antennae.push(ear)
      kit.part(ear, 'ball', color, [x * 0.24, -0.02, 0], [0.3, 0.36, 0.068], { rot: [0, x * -0.28, x * 0.14], line })
      kit.part(ear, 'ball', dark, [x * 0.25, -0.04, 0.052], [0.21, 0.26, 0.036], { rot: [0, x * -0.28, x * 0.14] })
      kit.part(head, 'cone', kit.mat('#fff6dc', 'leather'), [x * 0.155, -hh * 0.62, hd * 0.88], [0.038, 0.095, 0.038], { rot: [2.45, 0, x * -0.15], line: line * 0.7 })
    }
    for (const [x, y, z, r] of [[0, -0.06, 1.0, 0.105], [0.05, -0.13, 1.24, 0.09], [0.14, -0.19, 1.36, 0.08], [0.24, -0.21, 1.36, 0.072], [0.33, -0.17, 1.32, 0.068], [0.37, -0.09, 1.3, 0.076]] as const) {
      kit.part(head, 'ball', color, [x, y, hd * z], [r, r, r], { line })
    }
  }
  if (member.look === 'squirrel') {
    kit.part(body, 'egg', color, [bw * 0.55, bodyY + 0.44, -bd * 0.95], [0.2, 0.36, 0.17], { rot: [0.2, 0, -0.55], line })
  }
  if (member.look === 'axolotl') {
    const gill = kit.mat(s.dark, 'felt')
    for (const x of [-1, 1]) {
      const frill = new THREE.Group()
      frill.position.set(x * (hw * 0.96), 0, -0.04)
      frill.userData.sway = 0.09
      head.add(frill)
      antennae.push(frill)
      for (const [y, rz] of [[0.15, -0.88], [-0.02, -1.35], [-0.18, -1.75]] as const) {
        kit.part(frill, 'cone', gill, [x * 0.09, y, 0], [0.058, 0.2, 0.045], { rot: [0, 0, x * rz], line })
      }
    }
  }
  if (member.look === 'bat') {
    for (const x of [-1, 1]) {
      kit.part(body, 'ball', kit.mat(s.dark, 'leather'), [x * (bw * 1.38), bodyY + 0.14, -bd * 0.2], [0.31, 0.18, 0.04], { rot: [0.12, x * -0.25, x * 0.45], line })
      kit.part(head, 'cone', white, [x * 0.07, -0.2, hd * 0.9], [0.02, 0.044, 0.018], { rot: [Math.PI, 0, 0], line: 0.006 })
    }
  }
  if (member.look === 'beaver') {
    const paddle = kit.mat(s.dark, 'scales')
    kit.part(body, 'bevelBox', paddle, [0.18, 0.22, -bd * 1.15], [0.2, 0.045, 0.24], { rot: [-0.25, 0.35, 0], line })
    kit.part(body, 'ball', paddle, [0.28, 0.18, -bd * 1.35], [0.19, 0.042, 0.14], { rot: [-0.25, 0.35, 0], line })
  }
  if (member.look === 'hippo') {
    // Broad hippo snout & tusks handled cleanly in the face section below so it never double-stacks
    for (const x of [-1, 1]) {
      kit.part(head, 'bevelBox', white, [x * 0.11, -0.21, hd * 0.98], [0.028, 0.042, 0.015], { line: 0.006 })
    }
  }
  if (member.look === 'giraffe') {
    for (const x of [-1, 1]) {
      kit.part(head, 'tube', color, [x * hw * 0.4, hh * 1.12, -0.02], [0.035, 0.14, 0.035], { rot: [0, 0, x * -0.18], line })
      kit.part(head, 'ball', dark, [x * (hw * 0.4 + 0.025), hh * 1.32, -0.02], [0.062, 0.062, 0.062], { line })
    }
    kit.part(body, 'ball', dark, [-bw * 0.56, bodyY + 0.14, bd * 0.44], [0.105, 0.095, 0.06])
    kit.part(body, 'ball', dark, [bw * 0.52, bodyY - 0.12, bd * 0.46], [0.11, 0.09, 0.06])
  }
  if (member.look === 'flamingo') {
    for (const x of [-1, 1]) kit.part(body, 'ball', accent, [x * bw * 0.88, bodyY + 0.06, -0.02], [0.09, 0.21, 0.17], { rot: [0, 0, x * -0.22], line })
    kit.part(head, 'cone', kit.mat(s.dark, 'leather'), [0, -0.11, hd + 0.17], [0.075, 0.12, 0.045], { rot: [2.6, 0, 0], line })
    kit.part(head, 'cone', kit.mat('#ff4f88', 'feathers'), [0, hh * 0.92, -hd * 0.55], [0.065, 0.21, 0.05], { rot: [-1.15, 0, 0], line })
  }
  if (member.look === 'pigeon') {
    kit.part(body, 'tube', kit.mat('#34b59a', 'metal'), [0, bodyY + bh * 0.66, 0.01], [bw * 0.74, 0.065, bd * 0.78], { line })
    kit.part(body, 'tube', kit.mat('#8b62b8', 'metal'), [0, bodyY + bh * 0.56, 0.01], [bw * 0.79, 0.042, bd * 0.82])
    for (const x of [-1, 1]) kit.part(body, 'ball', dark, [x * bw * 0.88, bodyY + 0.02, -0.02], [0.082, 0.2, 0.18], { rot: [0, 0, x * -0.18], line })
  }
  if (member.look === 'crow') {
    for (const x of [-1, 1]) {
      kit.part(body, 'cone', accent, [x * bw * 0.96, bodyY + 0.02, -0.08], [0.09, 0.28, 0.12], { rot: [-0.45, 0, x * -0.35], line })
      kit.part(body, 'cone', color, [x * 0.1, 0.22, -bd * 1.05], [0.1, 0.24, 0.05], { rot: [-1.15, 0, x * -0.25], line })
    }
  }
  if (member.look === 'moose' && s.antlers === undefined) {
    const antler = kit.mat('#d6be92', 'wood')
    for (const x of [-1, 1]) {
      kit.part(head, 'tube', antler, [x * hw * 0.78, hh * 0.9, -0.02], [0.045, 0.18, 0.045], { rot: [0, 0, x * -1.05], line })
      kit.part(head, 'ball', antler, [x * hw * 1.24, hh * 1.12, -0.02], [0.22, 0.13, 0.05], { rot: [0, 0, x * 0.45], line })
      kit.part(head, 'cone', antler, [x * hw * 1.48, hh * 1.32, -0.02], [0.055, 0.14, 0.045], { rot: [0, 0, x * -0.35], line })
    }
  }
  if (member.look === 'shark') {
    kit.part(body, 'cone', color, [0, bodyY + bh * 0.88, -bd * 0.75], [0.07, 0.35, 0.19], { rot: [-0.48, 0, 0], line })
    for (const y of [0.12, -0.06]) kit.part(body, 'cone', color, [0, 0.26 + y, -bd * 1.28], [0.05, 0.23, 0.13], { rot: [y > 0 ? -0.9 : -2.25, 0, 0], line })
    for (const tx of [-0.14, 0, 0.14]) kit.part(head, 'cone', white, [tx, -hh * 0.22, hd * 0.9], [0.032, 0.056, 0.02], { rot: [Math.PI, 0, 0], line: 0.006 })
  }
  if (member.look === 'dragon') {
    const horn = kit.mat(accentHex, 'metal')
    const wing = kit.mat(s.dark, 'leather')
    for (const x of [-1, 1]) {
      kit.part(head, 'cone', horn, [x * hw * 0.56, hh * 0.92, -0.08], [0.065, 0.25, 0.065], { rot: [-0.55, 0, x * -0.42], line })
      kit.part(body, 'cone', wing, [x * bw * 0.92, bodyY + 0.18, -bd * 0.38], [0.14, 0.33, 0.045], { rot: [-0.45, x * 0.3, x * -0.85], line })
    }
    kit.part(body, 'cone', wing, [0, bodyY + 0.3, -bd * 0.88], [0.058, 0.15, 0.07], { rot: [-0.7, 0, 0], line })
    kit.part(body, 'cone', wing, [0, bodyY + 0.05, -bd * 0.96], [0.058, 0.15, 0.07], { rot: [-0.95, 0, 0], line })
  }
  if (member.look === 'ghost') {
    for (const [x, z] of [[-0.26, 0.16], [0.26, 0.16], [-0.22, -0.22], [0.22, -0.22]] as const) {
      kit.part(body, 'ball', color, [x, 0.13, z], [0.17, 0.12, 0.16], { line })
    }
    kit.part(head, 'cone', color, [0, hh * 0.96, -hd * 0.5], [0.09, 0.2, 0.09], { rot: [-1.15, 0, 0], line })
  }
  if (is('octopus', 'squid', 'jellyfish')) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6
      kit.part(body, 'capsule', color, [Math.cos(a) * bw * 0.92, 0.11, Math.sin(a) * bd * 0.88], [0.11, 0.15, 0.11], { rot: [Math.PI / 2, 0, -a + Math.PI / 2], line })
    }
  }
  if (member.look === 'dino') {
    kit.part(body, 'cone', color, [0, 0.24, -bd * 1.18], [0.17, 0.37, 0.17], { rot: [-1.35, 0, 0], line })
    for (const [y, z, r] of [[0.38, -0.82, 0.078], [0.18, -0.98, 0.088], [-0.02, -1.16, 0.074]] as const) {
      kit.part(body, 'cone', dark, [0, bodyY + y, bd * z], [r * 0.72, r * 1.55, r], { rot: [-0.95, 0, 0], line })
    }
    kit.part(head, 'cone', dark, [0, hh * 0.62, -hd * 0.85], [0.056, 0.135, 0.07], { rot: [-0.85, 0, 0], line })
    kit.part(head, 'cone', dark, [0, hh * 0.25, -hd * 1.0], [0.056, 0.135, 0.07], { rot: [-1.2, 0, 0], line })
  }
  if (member.look === 'alpaca') {
    for (const [x, y, z, r] of [[0, hh * 0.88, -0.06, 0.155], [-0.14, hh * 0.8, -0.03, 0.125], [0.14, hh * 0.8, -0.03, 0.125]] as const) {
      kit.part(head, 'ball', accent, [x, y, z], [r, r * 0.78, r * 0.9], { line })
    }
    for (const x of [-1, 1]) kit.part(body, 'ball', accent, [x * bw * 0.56, bodyY + bh * 0.58, bd * 0.25], [0.155, 0.125, 0.13], { line })
  }
  if (member.look === 'reindeer') {
    kit.part(body, 'tube', kit.mat('#c8283a', 'leather'), [0, bodyY + bh * 0.66, 0.02], [bw * 0.92, 0.05, bd * 1.0], { line })
    kit.part(body, 'ball', kit.mat('#f4c442', 'metal'), [0, bodyY + bh * 0.54, bd * 1.02 + 0.03], [0.07, 0.07, 0.07], { line })
    kit.part(body, 'box', black, [0, bodyY + bh * 0.5, bd * 1.02 + 0.095], [0.035, 0.008, 0.008], { shadow: false })
  }
  if (member.look === 'snowman') {
    // Big bottom snowball, coal buttons
    kit.part(body, 'ball', color, [0, 0.29, 0], [bw * 1.3, 0.3, bd * 1.26], { line })
    const coal = kit.mat(s.dark, 'stone')
    for (const [y, z] of [[bodyY + 0.1, 0.42], [0.42, 0.44], [0.24, 0.48]] as const) {
      kit.part(body, 'rock', coal, [0, y, z], [0.05, 0.05, 0.04])
    }
  }
  if (member.look === 'gingerbread') {
    // Gumdrop buttons and icing cuffs
    const gums = ['#e8303e', '#3ab85a', '#e8303e']
    gums.forEach((g, i) => kit.part(body, 'dome', kit.gloss(g), [0, bodyY + 0.2 - i * 0.2, bd * 1.12], [0.055, 0.055, 0.05], { rot: [Math.PI / 2, 0, 0], line }))
    const icing = kit.mat(s.dark, 'plaster')
    for (const f of feet) kit.part(f, 'tube', icing, [0, 0.03, 0.04], [0.145, 0.018, 0.16])
  }
  if (member.look === 'yeti') {
    // Shaggy crest, shoulder tufts and little ivory horns
    for (const [x, lean] of [[-0.14, 0.4], [0, 0], [0.14, -0.4]] as const) {
      kit.part(head, 'cone', color, [x, hh * 0.98, -0.02], [0.1, 0.18, 0.1], { rot: [-0.2, 0, lean], line })
    }
    const horn = kit.mat('#f2e6c8', 'leather')
    for (const x of [-1, 1]) {
      kit.part(head, 'cone', horn, [x * hw * 0.72, hh * 0.82, -0.04], [0.05, 0.15, 0.05], { rot: [0, 0, x * -0.6], line })
      kit.part(body, 'ball', color, [x * bw * 0.86, bodyY + bh * 0.5, 0], [0.2, 0.18, 0.2], { line })
      kit.part(body, 'cone', color, [x * bw * 1.0, bodyY - bh * 0.2, -0.02], [0.12, 0.16, 0.12], { rot: [0, 0, x * 2.6], line })
    }
  }
  if (member.look === 'elf') {
    // Green tunic, red zigzag collar, belt, pointy hat with a bell
    const tunic = kit.mat(s.dark, 'felt')
    const red = kit.mat('#d42a3c', 'felt')
    kit.part(body, 'egg', tunic, [0, bodyY - 0.02, 0.02], [bw * 1.08, bh * 0.94, bd * 1.18], { line })
    kit.part(body, 'tube', kit.mat('#2a1e22', 'leather'), [0, bodyY - bh * 0.18, 0.02], [bw * 1.1, 0.05, bd * 1.24])
    kit.part(body, 'bevelBox', kit.mat('#f4c442', 'metal'), [0, bodyY - bh * 0.18, bd * 1.24 + 0.02], [0.06, 0.045, 0.012])
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      kit.part(body, 'cone', red, [Math.sin(a) * bw * 0.78, bodyY + bh * 0.62, Math.cos(a) * bd * 0.82], [0.075, 0.09, 0.04], { rot: [Math.PI, a, 0] })
    }
    if (!(member.wear ?? []).some((w) => HATS.has(w))) {
      kit.part(head, 'cone', tunic, [0, hh * 1.15, -0.04], [hw * 0.8, 0.42, hd * 0.8], { rot: [-0.35, 0, 0], line })
      kit.part(head, 'tube', red, [0, hh * 0.78, -0.01], [hw * 0.92, 0.055, hd * 0.92], { line })
      kit.part(head, 'ball', kit.mat('#f4c442', 'metal'), [0, 0.8, -0.19], [0.055, 0.055, 0.055], { line })
    }
  }

  // ---- eyes: glossy sculpted puppet eyes with colored iris & dual catchlights ----
  const eyes: FaceEye[] = []
  const eyeX = s.eyeSpacing ? hw * s.eyeSpacing : s.eyes === 'pop' ? hw * 0.52 : s.face === 'beak' ? 0.14 : hw * 0.42
  const eyeY = s.eyes === 'pop' ? hh * 0.95 : 0.06
  const eyeZ = s.eyes === 'pop' ? 0.13 : front(eyeX, eyeY)
  const defaultRadius = s.eyes === 'dot' ? 0.062 : s.eyes === 'pop' ? 0.115 : 0.088
  const eyeR = s.eyeSize ? Math.min(defaultRadius * s.eyeSize, eyeX * 0.66) : defaultRadius
  for (const x of [-1, 1]) {
    if (has('patches')) kit.part(head, 'ball', dark, [x * eyeX * 1.05, eyeY - 0.01, eyeZ - 0.03], [0.128, 0.155, 0.06], { rot: [0, x * 0.35, x * -0.45] })
    if (s.eyes === 'pop') kit.part(head, 'ball', color, [x * eyeX, eyeY, 0.03], [0.168, 0.168, 0.152], { line })
    eyes.push(toonEye(kit, head, x, [x * eyeX, eyeY, eyeZ], eyeR, s.eyes === 'dot', irisHex))
    if (has('blush')) kit.part(head, 'ball', kit.mat('#f48c9a', 'felt'), [x * hw * 0.66, -hh * 0.24, front(hw * 0.66, hh * 0.24) - 0.005], [0.068, 0.042, 0.025], { rot: [0, x * 0.7, 0], shadow: false })
    if (has('whiskers')) for (const y of [-0.08, -0.15]) {
      kit.part(head, 'tube', leatherDark, [x * 0.4, y, front(0.3, y)], [0.007, 0.12, 0.007], { rot: [0, x * 0.5, Math.PI / 2 + x * (y < -0.1 ? -0.12 : 0.1)], shadow: false })
    }
  }

  // ---- face: upper muzzle/beak on head, lower jaw on hinge ----
  const mouth = kit.flat('#4a0c1e')
  const tongue = kit.mat('#e8627a', 'leather')
  const nose = (y: number, z: number, w: number, h: number) => {
    const pinkNose = member.look === 'cat' || member.look === 'bunny' || member.look === 'mouse' || member.look === 'pig' || member.look === 'opossum'
    kit.part(head, 'ball', pinkNose ? kit.gloss('#eb6c86') : leatherNose, [0, y, z], [w, h, 0.052])
    kit.part(head, 'ball', kit.flat('#ffffff'), [w * 0.26, y + h * 0.42, z + 0.044], [w * 0.26, h * 0.2, 0.01], { shadow: false })
    // Subtle sculpted nostril dimples on larger noses
    if (w >= 0.06) {
      for (const nx of [-1, 1]) kit.part(head, 'ball', black, [nx * w * 0.36, y - h * 0.12, z + 0.045], [0.012, 0.014, 0.01], { shadow: false })
    }
  }
  const flushMouth = is(
    'butterfly', 'monarch', 'ant', 'bee', 'ladybug', 'cricket', 'cockroach',
    'spider', 'scorpion', 'mosquito', 'fly', 'worm', 'microbe',
    'snail', 'coral', 'jellyfish', 'oyster', 'squid',
  )
  if (flushMouth) {
    // Flush sculpted insect/invertebrate mouth seated cleanly inside the head contour (no giant frog jaw or protruding lip ring)
    const mouthY = -hh * 0.34
    const mouthZ = front(0, mouthY)
    const mw = hw * 0.2
    jaw.position.set(0, mouthY, mouthZ - 0.13)
    kit.part(head, 'ball', mouth, [0, mouthY - 0.02, mouthZ - 0.022], [mw, 0.02, 0.02], { shadow: false })
    kit.part(head, 'ball', tongue, [0, mouthY - 0.025, mouthZ - 0.018], [mw * 0.56, 0.009, 0.016], { shadow: false })
    kit.part(jaw, 'ball', color, [0, -0.02, 0.12], [mw * 1.32, 0.03, 0.028], { shadow: false })
  } else if (s.face === 'wide') {
    jaw.position.set(0, -hh * 0.3, -hd * 0.35)
    kit.part(jaw, 'ball', mouth, [0, hh * 0.2, hd * 0.35], [hw * 0.9, hh * 0.6, hd * 0.9], { shadow: false })
    kit.part(jaw, 'ball', accent, [0, -hh * 0.16, hd * 0.39], [hw * 0.93, hh * 0.46, hd * 0.95], { line })
    kit.part(jaw, 'ball', tongue, [0, hh * 0.12, hd * 0.9], [hw * 0.42, hh * 0.14, hd * 0.39], { shadow: false })
    for (const x of [-1, 1]) kit.part(head, 'ball', black, [x * 0.05, 0.04, front(0.05, 0.04)], [0.014, 0.018, 0.012], { shadow: false })
  } else if (s.face === 'beak') {
    const beakMat = kit.mat(s.dark, 'leather')
    jaw.position.set(0, -0.07, front(0, -0.07) - 0.05)
    kit.part(head, 'cone', beakMat, [0, -0.045, hd + 0.065], [0.12, 0.14, 0.055], { rot: [Math.PI / 2, 0, 0], line })
    kit.part(jaw, 'cone', beakMat, [0, -0.03, 0.1], [0.09, 0.105, 0.038], { rot: [Math.PI / 2, 0, 0], line })
    kit.part(jaw, 'ball', mouth, [0, 0.015, 0.05], [0.06, 0.02, 0.05], { shadow: false })
  } else if (member.look === 'gingerbread') {
    // Classic flat royal-icing smile hugging the cookie curve (no protruding snout or duck lips)
    const icing = kit.mat(s.dark, 'plaster')
    const mouthY = -0.1
    const mouthZ = front(0, mouthY)
    // Deep pivot so rotating +X drops the lower lip smoothly along the curved cookie face
    jaw.position.set(0, mouthY, mouthZ - 0.14)
    // Flat dark mouth cavity sitting flush with the cookie surface
    kit.part(head, 'ball', mouth, [0, mouthY - 0.026, mouthZ - 0.014], [0.058, 0.018, 0.014], { shadow: false })
    const smileGeo = kit.own(new THREE.TorusGeometry(0.072, 0.011, 8, 20, Math.PI))
    // Upper royal-icing smile arc
    const upperSmile = new THREE.Mesh(smileGeo, icing)
    upperSmile.position.set(0, mouthY + 0.008, mouthZ - 0.002)
    upperSmile.rotation.z = Math.PI
    upperSmile.scale.set(1.05, 0.3, 0.55)
    head.add(upperSmile)
    // Lower royal-icing smile arc on a cookie lid that covers the cavity until the jaw drops
    const lowerSmile = new THREE.Mesh(smileGeo, icing)
    lowerSmile.position.set(0, 0.004, 0.138)
    lowerSmile.rotation.z = Math.PI
    lowerSmile.scale.set(1.02, 0.62, 0.55)
    jaw.add(lowerSmile)
    kit.part(jaw, 'ball', color, [0, -0.026, 0.128], [0.066, 0.024, 0.018], { shadow: false })
    kit.part(head, 'ball', tongue, [0, mouthY - 0.032, mouthZ - 0.012], [0.032, 0.01, 0.014], { shadow: false })
  } else {
    const gator = member.look === 'gator'
    const trunk = member.look === 'elephant'
    const hippo = member.look === 'hippo'
    const cow = member.look === 'cow'
    const long = gator ? 0.33 : hippo ? 0.17 : s.face === 'snout' ? (s.ears === 'point' ? 0.19 : 0.13) : 0.07
    const w = gator ? 0.27 : hippo ? 0.26 : member.look === 'donkey' ? 0.245 : cow ? 0.22 : s.face === 'snout' && s.ears !== 'point' ? 0.2 : 0.16
    const y = trunk ? -0.22 : gator || hippo ? -0.08 : -0.13
    const z = front(0, y) - 0.04
    const tip = z + long
    const pink = cow && kit.mat('#f09ab0', 'felt')
    const at: Vec = [0, y, z], size: Vec = [w, hippo ? 0.125 : 0.1, long + 0.02]
    kit.part(head, 'ball', pink || (gator || hippo || trunk ? color : accent), at, size, { line: line * 0.7 })
    makeMouth(kit, jaw, { at, size, hinge: [0, y - 0.04, z - 0.06], lower: pink || (hippo ? color : accent) })
    if (trunk) { /* The trunk is the nose. */ } else if (member.look === 'snowman') {
      kit.part(head, 'cone', kit.mat('#ff8a24', 'felt'), [0, y + 0.1, tip + 0.1], [0.055, 0.17, 0.055], { rot: [Math.PI / 2, 0, 0], line })
    } else if (member.look === 'reindeer') {
      kit.part(head, 'ball', kit.glow('#ff2a3a', 1.1), [0, y + 0.065, tip], [0.075, 0.065, 0.065], { line })
    } else if (hippo) {
      for (const x of [-1, 1]) kit.part(head, 'ball', black, [x * 0.095, y + 0.045, tip - 0.01], [0.026, 0.028, 0.014], { shadow: false })
    } else if (cow) {
      for (const x of [-1, 1]) kit.part(head, 'ball', black, [x * 0.062, y + 0.025, tip - 0.01], [0.02, 0.024, 0.012], { shadow: false })
    } else if (gator) {
      for (const x of [-1, 1]) {
        kit.part(head, 'ball', color, [x * 0.07, y + 0.065, tip - 0.1], [0.058, 0.052, 0.062])
        kit.part(head, 'ball', black, [x * 0.06, y + 0.075, tip - 0.05], [0.022, 0.012, 0.012], { rot: [0, 0, x * 0.5], shadow: false })
        for (const [tx, tz] of [[0.11, 0.06], [0.2, 0.15]]) {
          kit.part(head, 'cone', white, [x * tx, y - 0.082, tip - tz], [0.028, 0.045, 0.028], { rot: [Math.PI, 0, 0], line: 0.008 })
        }
      }
    } else if (s.face === 'spoon') nose(y + 0.08, tip - 0.01, 0.085, 0.13)
    else if (member.look === 'pig') {
      kit.part(head, 'tube', kit.mat('#ef6e8a', 'leather'), [0, y + 0.04, tip + 0.01], [0.11, 0.05, 0.082], { rot: [Math.PI / 2, 0, 0], line: line * 0.6 })
      for (const x of [-1, 1]) kit.part(head, 'ball', black, [x * 0.036, y + 0.04, tip + 0.058], [0.017, 0.022, 0.012], { shadow: false })
    } else nose(y + 0.065, tip - 0.015, member.look === 'bear' || member.look === 'seal' ? 0.07 : 0.052, member.look === 'bear' ? 0.052 : 0.038)
    if (has('teeth')) for (const x of [-1, 1]) kit.part(head, 'bevelBox', white, [x * 0.027, y - 0.1, tip - 0.035], [0.023, 0.038, 0.012], { line: 0.006 })
  }

  // ---- articulated arms and tail ----
  const makeArm = (x: number) => {
    const arm = new THREE.Group()
    arm.position.set(x * bw * 0.82, bodyY + bh * 0.48, 0.05)
    body.add(arm)
    if (is('crab', 'lobster', 'scorpion')) {
      kit.part(arm, 'ball', limb, [x * 0.14, -0.02, 0.14], [0.16, 0.13, 0.12], { rot: [0, x * -0.25, x * 0.25], line })
      kit.part(arm, 'cone', dark, [x * 0.19, 0.12, 0.16], [0.06, 0.115, 0.05], { rot: [0, 0, x * 0.65], line })
      kit.part(body, 'cone', limb, [x * bw * 1.12, 0.2, 0], [0.05, 0.16, 0.05], { rot: [0, 0, x * -1.15], line })
    } else if (member.look === 'snowman') {
      const stick = kit.mat('#6a4428', 'wood')
      kit.part(arm, 'tube', stick, [x * 0.2, -0.02, 0.02], [0.022, 0.24, 0.022], { rot: [0, 0, x * -1.15], line })
      kit.part(arm, 'tube', stick, [x * 0.43, 0.15, 0.02], [0.015, 0.09, 0.015], { rot: [0, 0, x * -0.35] })
      kit.part(arm, 'tube', stick, [x * 0.5, 0.04, 0.02], [0.015, 0.08, 0.015], { rot: [0, 0, x * -1.9] })
    } else if (s.arms === 'flipper') {
      kit.part(arm, 'egg', limb, [x * 0.1, -0.22, 0], [0.068, 0.27, 0.13], { rot: [0, 0, x * 0.38], line })
    } else {
      kit.part(arm, 'capsule', limb, [x * 0.08, -0.15, 0.02], [0.095, 0.17, 0.095], { rot: [0, 0, x * 0.4], line })
      kit.part(arm, 'ball', feetStyle === 'hoof' ? leatherDark : limb, [x * 0.155, -0.3, 0.04], [0.102, 0.096, 0.102], { line })
      // Cute thumb / paw pad accent
      if (feetStyle !== 'hoof') {
        kit.part(arm, 'ball', accent, [x * 0.13, -0.305, 0.12], [0.052, 0.048, 0.024], { shadow: false })
      }
    }
    return arm
  }
  const armL = makeArm(-1)
  const armR = makeArm(1)
  if (member.look === 'gingerbread') {
    const icing = kit.mat(s.dark, 'plaster')
    for (const [arm, x] of [[armL, -1], [armR, 1]] as const) kit.part(arm, 'tube', icing, [x * 0.125, -0.22, 0.03], [0.1, 0.016, 0.1], { rot: [0, 0, x * 0.4] })
  }

  if (s.tail !== 'none') {
    tail = new THREE.Group()
    tail.position.set(0, 0.3, -bd * 0.8)
    body.add(tail)
    if (s.tail === 'puff') kit.part(tail, 'ball', s.limbs === 'dark' ? dark : accent, [0, 0, -0.06], [0.12, 0.12, 0.11], { line })
    else if (s.tail === 'brush') {
      kit.part(tail, 'egg', color, [0.28, 0.16, -0.14], [0.165, 0.33, 0.155], { rot: [0, 0, -0.75], line })
      kit.part(tail, 'ball', accent, [0.49, 0.37, -0.14], [0.115, 0.16, 0.115], { rot: [0, 0, -0.75], line })
    } else {
      for (const [i, [x, y]] of [[0.14, 0], [0.31, 0.06], [0.41, 0.22], [0.42, 0.4]].entries()) {
        kit.part(tail, 'capsule', i === 3 ? dark : color, [x, y, -0.08], [0.088, 0.105, 0.078], { rot: [0, 0, i < 2 ? 1.3 : 0.1], line })
      }
    }
  }

  dress(kit, {
    head, body, fit: s.eyes === 'pop' ? 0.72 : 1, top: hh,
    eyes: [eyeX, eyeY, eyeZ + 0.06],
    neck: [0, bodyY + bh * 0.66, 0.02], collar: [bw * 0.86, bd * 0.94],
  }, member.wear ?? [])

  const face = makeFace(kit, {
    head, eyes, r: eyeR, side: hw, top: s.eyes === 'pop' ? hh * 1.5 : member.look === 'elf' ? hh * 2.1 : hh,
    skin: has('patches') ? s.dark : has('mask') ? accentHex : member.color,
    cheek: [hw * 0.66, -hh * 0.24, front(hw * 0.66, hh * 0.24)],
    surface: surf,
  })
  blobShadow(kit, group, bw * 1.35, bd * 1.4)

  const scale = member.scale ?? 1
  group.scale.setScalar(scale)
  return { group, body, head, jaw, armL, armR, tail, antennae, face, feet, height: (is('kangaroo', 'horse', 'zebra', 'unicorn', 'cricket', 'sauropod') ? 1.94 : 1.72) * scale, aim: 0.475, dispose: () => kit.dispose() }
}

