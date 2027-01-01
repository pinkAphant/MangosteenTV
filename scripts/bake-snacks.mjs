// Run with node scripts/bake-snacks.mjs. Props face the studio camera (+Z).
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { Group, Mesh, MeshStandardMaterial, Box3, Vector3 } from 'three'
import { ellipseProfile, roundedRectProfile, extrudeProfileGeometry, analyzeGeometry } from '@pinkaphant/kolmo/cad'
import { exportKhrGlb } from '@khr3/core'
import { validateKhrGlb } from '@khr3/core/glb'
import { loadKhrGlb } from '@khr3/core/bundle'
import { build as buildDesign } from '../parts-lab/build.mjs'
import { labProps } from '../src/engine/emojiStory.ts'
import RAPIER from '@pinkaphant/rapier3d-simd-compat'

await RAPIER.init()
const cream = 0xffefad,
  gold = 0xffb02a,
  crust = 0xc96224,
  pink = 0xff5696
const red = 0xeb302b,
  cocoa = 0x592338,
  green = 0x7ebd26,
  mint = 0x26cba4
const oval = (x, y, w, h = w) => ellipseProfile(w, h, [x, y], w >= 80 ? 32 : 12)
const recipes = {
  pizza() {
    part(
      [
        [-295, 223],
        [0, -300],
        [295, 223],
      ],
      crust,
      0,
      68,
    )
    part(
      [
        [-260, 200],
        [0, -263],
        [260, 200],
      ],
      gold,
      38,
      18,
    )
    rect(0, 213, 600, 84, 42, 44, crust, 40)
    for (const [x, y] of [
      [-125, 111],
      [80, 81],
      [-24, -68],
    ]) {
      dot(x, y, 58, 54, red)
      dot(x - 14, y + 13, 11, 64, 0xff9160)
    }
    for (const [x, y] of [
      [-21, 134],
      [90, -9],
      [-108, 22],
    ])
      rect(x, y, 31, 20, 55, 14, green)
  },
  burger() {
    rect(0, 120, 568, 215, 0, 350, gold, 105)
    rect(0, -165, 540, 120, 0, 345, crust, 55)
    rect(0, -79, 584, 110, 0, 365, cocoa, 54)
    rect(0, -9, 600, 50, 0, 372, green)
    rect(0, 35, 540, 42, 0, 360, red)
    part(
      [
        [-217, 14],
        [10, -102],
        [148, 14],
      ],
      gold,
      189,
      15,
    )
    for (const [x, y] of [
      [-160, 147],
      [-65, 103],
      [25, 165],
      [149, 110],
    ])
      rect(x, y, 37, 17, 179, 15, cream)
  },
  donut() {
    for (const [r, z, d, color] of [
      [298, 0, 142, crust],
      [282, 77, 28, pink],
    ])
      part(oval(0, 0, r), color, z, d, [oval(0, 0, 99)])
    sprinkles(193, 100)
  },
  cookie() {
    dot(0, 0, 295, 0, crust, 95)
    dot(0, 0, 274, 47, 0xeaa14e, 28)
    for (const [x, y] of [
      [-149, 137],
      [87, 176],
      [174, 10],
      [50, -158],
      [-172, -85],
      [-14, 22],
    ])
      dot(x, y, 39, 65, cocoa)
  },
  cake() {
    rect(0, -94, 576, 326, 0, 323, pink, 42)
    for (const y of [-188, -58]) rect(0, y, 568, 65, 0, 330, cream)
    rect(0, 60, 596, 88, 0, 352, 0xfffaf0, 44)
    for (const x of [-152, 0, 152]) {
      rect(x, 155, 35, 114, 0, 40, mint)
      part(
        [
          [x - 25, 243],
          [x, 304],
          [x + 25, 243],
          [x, 217],
        ],
        gold,
        0,
        34,
      )
    }
  },
  fries() {
    for (let i = -3; i <= 3; i++) rect(i * 68, 70, 61, 392 + Math.cos(i * 4) * 65, 0, 90, i % 2 ? gold : cream)
    part(
      [
        [-274, 59],
        [-208, -268],
        [208, -268],
        [274, 59],
      ],
      red,
      0,
      175,
    )
    dot(0, -94, 90, 90, gold)
    rect(0, -94, 111, 32, 100, 15, cream)
  },
  watermelon() {
    for (const [r, z, color] of [
      [303, 0, green],
      [274, 23, cream],
      [253, 44, red],
    ]) {
      part(
        Array.from({ length: 25 }, (_, i) => [
          -r * Math.cos((i * Math.PI) / 24),
          144 - r * Math.sin((i * Math.PI) / 24),
        ]),
        color,
        z,
        48,
      )
    }
    for (const x of [-145, -75, 0, 75, 145]) part(oval(x, x % 2 ? 68 : 4, 13, 25), cocoa, 70, 14)
  },
  chocolate() {
    rect(0, 0, 427, 576, 0, 76, cocoa)
    for (const x of [-135, 0, 135]) for (const y of [210, 72, -66, -204]) rect(x, y, 119, 122, 49, 58, 0x913f2b)
    rect(0, -167, 448, 258, 0, 176, 0x7142be)
    rect(0, -39, 455, 47, 0, 182, cream)
    dot(0, -165, 71, 94, gold)
  },
  lollipop() {
    rect(0, -120, 43, 383, 0, 43, cream)
    for (let i = 0; i < 5; i++)
      dot(0, 83, 228 - i * 47, i ? 79 + i * 15 : 37, [pink, cream, mint, cream, red][i], i ? 20 : 106)
  },
  sandwich() {
    rect(0, 0, 497, 453, 0, 280, crust, 55)
    rect(0, 160, 563, 208, 0, 280, crust, 99)
    rect(0, 0, 453, 410, 140, 26, cream, 36)
    rect(0, 159, 516, 164, 140, 26, cream, 80)
    rect(0, -105, 552, 47, 155, 24, green)
    rect(0, -56, 528, 52, 155, 24, red)
    part(
      [
        [-159, -28],
        [56, -147],
        [193, -28],
      ],
      gold,
      172,
      16,
    )
  },
  pancakes() {
    for (let i = 0; i < 3; i++) {
      rect(0, i * 115 - 130, 565, 129, 0, 330, crust, 60)
      rect(0, i * 115 - 115, 571, 85, 0, 338, 0xffc664, 42)
    }
    rect(0, 157, 488, 49, 0, 355, 0x98401b)
    for (const x of [-143, 59]) rect(x, 105, 49, x < 0 ? 150 : 202, 177, 25, 0x98401b)
    rect(-30, 212, 152, 75, 0, 144, cream)
  },
  apple() {
    rect(0, 201, 39, 165, 0, 61, cocoa)
    part(
      [
        [9, 213],
        [78, 286],
        [179, 284],
        [121, 216],
        [47, 190],
      ],
      green,
      0,
      51,
    )
    for (const x of [-85, 85]) part(oval(x, -34, 184, 218), red, x / 10, 241)
    part(oval(-151, 67, 32, 59), cream, 119, 15)
  },
  avocado() {
    for (const [w, z, color] of [
      [223, 0, 0x235639],
      [199, 27, green],
      [172, 52, 0xe8ef78],
    ]) {
      part(
        Array.from({ length: 36 }, (_, i) => {
          const a = (i * Math.PI) / 18
          return [w * Math.cos(a) * (1 - 0.27 * Math.sin(a)), 1.28 * w * Math.sin(a)]
        }),
        color,
        z,
        88,
      )
    }
    dot(0, -64, 108, 99, 0x843524, 62)
    dot(-34, -30, 26, 130, crust)
  },
  carrot() {
    for (const x of [-128, 0, 128])
      part(
        [
          [0, 78],
          [x - 41, 252],
          [x, 294],
          [x + 41, 252],
        ],
        x ? green : mint,
        0,
        48,
      )
    part(
      [
        [-181, 137],
        [181, 137],
        [27, -256],
        [0, -290],
        [-27, -256],
      ],
      0xff7221,
      0,
      150,
    )
    for (const [x, y] of [
      [-81, 65],
      [69, -22],
      [-25, -117],
    ])
      rect(x, y, 80, 22, 79, 12, crust)
  },
  strawberry() {
    part(
      [
        [-248, 83],
        [-194, 177],
        [194, 177],
        [248, 83],
        [211, -59],
        [53, -248],
        [0, -270],
        [-53, -248],
        [-211, -59],
      ],
      red,
      0,
      189,
    )
    part(
      [
        [-201, 215],
        [-62, 208],
        [0, 287],
        [62, 208],
        [201, 215],
        [125, 94],
        [0, 151],
        [-125, 94],
      ],
      green,
      85,
      54,
    )
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4 - i; j++) part(oval((j - (3 - i) / 2) * 99, 45 - 95 * i, 14, 24), cream, 98, 14)
  },
  cheese() {
    part(
      [
        [-286, -176],
        [284, -176],
        [284, 210],
        [-286, -36],
      ],
      gold,
      0,
      249,
    )
    for (const [x, y, r] of [
      [-157, -89, 39],
      [18, -24, 56],
      [197, 88, 40],
      [155, -91, 57],
    ])
      dot(x, y, r, 128, 0xe37116)
    rect(0, -173, 576, 34, 0, 262, crust)
  },
  egg() {
    part(oval(0, 0, 300, 230), 0xfffaf0, 0, 65)
    dot(27, 7, 135, 50, 0xffa216, 67)
    dot(27, 7, 119, 84, gold)
    dot(-14, 51, 30, 93, cream)
  },
  popcorn() {
    part(
      [
        [-223, 101],
        [223, 101],
        [160, -274],
        [-160, -274],
      ],
      red,
      0,
      200,
    )
    for (const x of [-116, 0, 116]) rect(x, -80, 49, 372, 105, 16, 0xfffaf0)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 5 - i; j++)
        dot((j - (4 - i) / 2) * 94, 93 + i * 72, 68, 116 - i * 28, (j + i) % 2 ? cream : gold, 65)
    rect(0, 88, 471, 43, 139, 23, red)
  },
  cupcake() {
    part(
      [
        [-216, 5],
        [216, 5],
        [152, -245],
        [-152, -245],
      ],
      0x8754d4,
      0,
      190,
    )
    for (const x of [-115, -38, 38, 115]) rect(x, -128, 31, 201, 98, 20, 0xc390fc)
    for (let i = 0; i < 3; i++) rect(0, 30 + i * 77, 500 - i * 114, 115, 0, 234, i === 1 ? cream : pink, 54)
    dot(0, 263, 52, 0, red, 99)
    for (const x of [-142, 68, 141]) rect(x, 29, 30, 15, 121, 12, mint)
  },
  candy() {
    for (const side of [-1, 1])
      part(
        [
          [side * 100, 0],
          [side * 279, 135],
          [side * 256, 0],
          [side * 279, -135],
        ],
        mint,
        0,
        86,
      )
    dot(0, 0, 193, 0, pink, 162)
    for (const x of [-102, 0, 102]) rect(x, 0, 43, x ? 293 : 377, 83, 20, cream)
  },
  pretzel() {
    for (const x of [-113, 113]) part(oval(x, 30, 175, 157), crust, x / 10, 90, [oval(x, 30, 92, 77)])
    rect(0, -114, 418, 92, 29, 99, crust, 44)
    for (const side of [-1, 1])
      part(
        [
          [side * -36, 53],
          [side * 42, 106],
          [side * 178, -114],
          [side * 93, -142],
        ],
        0xe78b35,
        side * 19 + 91,
        45,
      )
    for (const x of [-180, -106, 0, 106, 180]) rect(x, x === 0 ? 0 : 125, 22, 15, x === 0 ? 140 : 60, 16, cream)
  },
  pineapple() {
    for (const x of [-155, 0, 155])
      part(
        [
          [-33, 105],
          [x, x ? 244 : 319],
          [52, 112],
        ],
        x ? green : mint,
        0,
        80,
      )
    rect(0, -70, 402, 454, 0, 233, gold, 165)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * 103,
          y = 68 - i * 91
        part(
          [
            [x - 31, y],
            [x, y - 24],
            [x + 31, y],
            [x, y + 24],
          ],
          crust,
          120,
          17,
        )
      }
  },
  bread() {
    rect(0, -63, 441, 387, 0, 204, crust, 49)
    rect(0, 133, 555, 269, 0, 204, crust, 130)
    rect(0, -55, 377, 338, 104, 22, cream, 33)
    rect(0, 133, 491, 205, 104, 22, cream, 100)
    rect(0, 23, 141, 109, 120, 38, gold, 25)
  },
  sushi() {
    rect(0, 0, 575, 466, 0, 297, 0x173b40, 161)
    rect(0, 0, 514, 410, 152, 34, 0xfff9de, 136)
    rect(-64, 0, 151, 212, 174, 24, 0xff7044)
    rect(80, 0, 124, 208, 174, 24, green)
    for (const y of [-55, 12, 75]) rect(-64, y, 146, 17, 186, 12, cream)
  },
}

let root
// Recipes use millimetres. Center each extrusion on its specified depth.
function part(profile, color, z, depth, holes = []) {
  const metres = (points) => points.map(([x, y]) => [x / 1000, y / 1000])
  const geometry = extrudeProfileGeometry(metres(profile), holes.map(metres), depth / 1000, 'XY', 0, {
    snapToLattice: false,
    sharedVertices: true,
  })
  const report = analyzeGeometry(geometry)
  assert(
    report.finite &&
      report.triangleCount &&
      !report.degenerateTriangleCount &&
      !report.boundaryEdgeKeys.length &&
      !report.nonManifoldEdgeKeys.length,
    root.name,
  )
  geometry.computeBoundingBox()
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ color, roughness: 0.65 }))
  mesh.position.z = z / 1000 - geometry.boundingBox.getCenter(new Vector3()).z
  root.add(mesh)
}
function rect(x, y, w, h, z, d, color, r = 12) {
  part(roundedRectProfile(w, h, Math.min(r, w / 2 - 1, h / 2 - 1), [x, y], 2), color, z, d)
}
function dot(x, y, r, z, color, d = 16) {
  part(oval(x, y, r), color, z, d)
}
function sprinkles(r, z) {
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    rect(
      r * Math.cos(a),
      r * Math.sin(a),
      i % 2 ? 51 : 22,
      i % 2 ? 22 : 51,
      z,
      22,
      [cream, mint, cocoa, gold][i % 4],
    )
  }
}

// Record a vertical drop against a fixed stand. One sample per physics step
// makes reverse seeking as cheap as forward playback.
function drop(size, mass, restitution) {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  const [x, y, z] = size.map((n) => n / 2)
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(1, 0.1, 1).setTranslation(0, -0.1, 0).setRestitution(restitution),
  )
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(0, y + 1.25, 0)
      .lockRotations(),
  )
  world.createCollider(RAPIER.ColliderDesc.cuboid(x, y, z).setMass(mass).setRestitution(restitution), body)
  const frames = Array.from({ length: 151 }, () => {
    const height = body.translation().y
    world.step()
    return +height.toFixed(4)
  })
  world.free()
  assert(Math.abs(frames.at(-1) - y) < 0.01)
  return frames
}

// Use exactly the reviewed design geometry, including the original material colors.
for (const name of Object.values(labProps)) {
  const path = new URL('../parts-lab/runs/wild-' + name + '/v1.json', import.meta.url)
  const { recipe } = JSON.parse(await readFile(path, 'utf8'))
  recipes[name] = () => {
    const { group, report } = buildDesign(recipe)
    assert.deepEqual(report.warnings, [])
    root.add(...group.children.slice())
  }
}

for (const [name, build] of Object.entries(recipes)) {
  if (process.argv.includes('--wildlife') && !Object.values(labProps).includes(name)) continue
  root = new Group()
  root.name = name
  build()
  const bounds = new Box3().setFromObject(root)
  const center = bounds.getCenter(new Vector3())
  for (const mesh of root.children) mesh.position.sub(center)
  const size = bounds.getSize(new Vector3()).toArray()
  const mass = 0.3,
    restitution = 0.52
  root.userData.drop = drop(size, mass, restitution)
  const bytes = await exportKhrGlb(root, [
    { nodeName: name, motion: { mass }, collider: { shape: { type: 'box', size }, restitution } },
  ])
  const report = validateKhrGlb(bytes)
  assert(report.valid, report.issues.join(', '))
  const asset = await loadKhrGlb(bytes)
  assert.equal(asset.bodies.length, 1)
  assert.equal(asset.scene.getObjectByName(name).userData.drop.length, 151)
  await writeFile(new URL('../public/snacks/' + name + '.glb', import.meta.url), new Uint8Array(bytes))
  console.log(name, bytes.byteLength)
}
