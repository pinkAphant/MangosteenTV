import { CONFETTI, scene } from '../../setKit'

const XMAS_BULBS = ['#ff3a4a', '#ffe14d', '#3ad86a', '#4aa8ff', '#ff8ad8'] as const

export function theater() {
  const s = scene('#3a1428')
  s.plane(18, 8, s.kit.toon('#8fc8e8'), 0, 3, -3.4)
  s.floor('#4a2030', -0.2)
  s.box('#c98a52', [0, -0.1, -1], [5, 0.1, 2.3], { line: 0.025 })
  for (let i = -6; i <= 6; i++) s.box('#b07640', [i * 0.72, 0.003, -1], [0.012, 0.003, 2.3], { line: 0 })
  // Painted scenery, held up by optimism
  for (const [x, w] of [[-2, 1.6], [1.2, 1.9]]) s.ball('#6ab85a', [x, 0.1, -3.2], [w, 0.9, 0.04], { line: 0.025 })
  s.ball('#ffe14d', [1.7, 2.6, -3.3], [0.42, 0.42, 0.03], { line: 0.025 })
  s.puff(-1.2, 2.8, -3.28, 0.5)
  s.box('#a8703f', [-2.3, 0.5, -2.9], [0.09, 0.5, 0.02])
  s.ball('#3f9a4a', [-2.3, 1.35, -2.9], [0.55, 0.55, 0.03], { line: 0.025 })
  // Curtains and swag
  for (const d of [-1, 1]) for (let i = 0; i < 5; i++) s.tube(i % 2 ? '#b01f3c' : '#d42a4a', [d * (3 + i * 0.36), 2.2, -1.3], [0.22, 2.4, 0.2], { line: 0 })
  for (let i = -4; i <= 4; i++) s.ball('#d42a4a', [i * 0.95, 3.75, -1.2], [0.62, 0.55, 0.14], { line: 0.02 })
  for (let i = -4; i <= 4; i++) s.ball('#ffd23e', [i * 0.95, 3.2, -1.1], [0.07, 0.1, 0.06], { line: 0.012 })
  for (let i = -4; i <= 4; i++) s.ball('#fff2a0', [i * 0.8, 0.03, 1.22], [0.13, 0.09, 0.07], { glow: true, line: 0.016 })
  return s.finish({ sun: '#fff0d0', fx: s.burst(['#ff5f6a', '#ff8fb8', '#ffffff', '#58b14c'], 0, 3.4, 0.2, 4, 0.6) })
}

export function stadium() {
  const s = scene('#a8d8f4')
  s.sky(['#5aa8ec', '#7cbef0', '#a8d8f4', '#cce8f4'])
  s.floor('#62b050')
  s.box('#d8643c', [0, 0.005, -1.6], [12, 0.005, 1.5], { line: 0 })
  for (const z of [-3, -2.1, -1.2, -0.3]) s.box('#fff4e8', [0, 0.012, z], [12, 0.003, 0.025], { line: 0 })
  // Stands full of round people
  const fans: { m: ReturnType<typeof s.ball>; y: number }[] = []
  for (let r = 0; r < 4; r++) {
    s.box(r % 2 ? '#8a94b8' : '#9aa4c8', [0, 0.45 + r * 0.45, -5.4 - r * 0.6], [8, 0.45 + r * 0.45, 0.32], { line: 0.02 })
    for (let i = 0; i < 15; i++) {
      const y = 1.06 + r * 0.9
      fans.push({ m: s.ball(['#f2b54a', '#8fa6c8', '#f4a0b5', '#58b14c', '#f7f3ea', '#e2572b'][(i * 5 + r * 2) % 6], [-6.3 + i * 0.9 + (r % 2) * 0.4, y, -5.35 - r * 0.6], [0.21, 0.23, 0.18], { line: 0.016 }), y })
    }
  }
  let cheer = -9
  s.tick((now) => {
    const big = now - cheer < 2
    for (const f of fans) f.m.position.y = f.y + Math.max(0, Math.sin(now * (big ? 12 : 2.2) - f.m.position.x * 0.8)) * (big ? 0.34 : 0.14)
  })
  for (const x of [-3.4, 3.4]) s.tube('#f4f8fa', [x, 1.5, -3.9], [0.05, 1.5, 0.05])
  s.sign('FINISH, PROBABLY', 0, 2.9, -3.85, 6.4, '#17121f', '#ffe14d', '#ffffff')
  const pop = s.burst(CONFETTI, 0, 1, -3, 5, 4.8)
  return s.finish({ fx: (now) => { cheer = now; pop(now) } })
}

export function carnival() {
  const s = scene('#4a3478')
  s.sky(['#1e1848', '#34246a', '#5a3a8a', '#a0508c', '#f08a7a'], s.stars('#ffe9f4', 40))
  s.floor('#8a7a9a')
  // Ferris wheel
  const wheel = s.at(-2.4, 3, -8)
  const cars = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2
    s.box('#f4e8ff', [Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0], [1.1, 0.035, 0.03], { in: wheel, rot: [0, 0, a], line: 0.014 })
    s.box('#ffe14d', [Math.cos(a + 0.39) * 2.05, Math.sin(a + 0.39) * 2.05, 0], [0.82, 0.04, 0.03], { in: wheel, glow: true, rot: [0, 0, a + 0.39 + Math.PI / 2] })
    const g = s.at(Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0.15, 0, wheel)
    s.ball(CONFETTI[i % 4], [0, -0.2, 0], [0.3, 0.26, 0.22], { in: g })
    return g
  })
  s.tick((now) => {
    wheel.rotation.z = now * 0.22
    for (const c of cars) c.rotation.z = -wheel.rotation.z
  })
  for (const d of [-1, 1]) s.tube('#c8b8e8', [-2.4 + d * 0.7, 1.4, -8.2], [0.08, 1.7, 0.08], { rot: [0, 0, d * 0.45] })
  // Striped tent
  for (let i = 0; i < 9; i++) s.box(i % 2 ? '#ffffff' : '#e23b4e', [2 + i * 0.36, 0.8, -5], [0.18, 0.8, 0.5], { line: 0 })
  s.cone('#e23b4e', [3.45, 2.25, -5], [2, 0.72, 1], { line: 0.03 })
  s.box('#ffe14d', [3.6, 3.2, -5], [0.18, 0.1, 0.01])
  s.box('#2b1440', [3.44, 0.6, -4.46], [0.36, 0.6, 0.02], { line: 0.02 })
  // Snack cart
  s.box('#ff8fb8', [-3.6, 0.5, -2.6], [0.6, 0.36, 0.34], { line: 0.025 })
  s.tube('#5b5f78', [-3.9, 0.18, -2.22], [0.18, 0.04, 0.18], { rot: [Math.PI / 2, 0, 0] })
  for (const [x, c] of [[-3.85, '#ffc0e0'], [-3.4, '#a8e0ff']] as const) {
    s.tube('#fff4e0', [x, 1, -2.6], [0.02, 0.16, 0.02], { line: 0 })
    s.ball(c, [x, 1.28, -2.6], [0.2, 0.2, 0.18])
  }
  const bulbs = Array.from({ length: 16 }, (_, i) => s.ball(i % 2 ? '#ffe14d' : '#ff8fb8', [-5 + i * 0.67, 2.75 - Math.sin((i / 15) * Math.PI * 3) ** 2 * 0.3, -3.2], [0.08, 0.1, 0.08], { glow: true, line: 0.014 }))
  s.tick((now) => bulbs.forEach((b, i) => b.scale.setScalar(Math.floor(now * 3 + i) % 2 ? 0.09 : 0.065)))
  return s.finish({ ambient: '#cdb8ff', sun: '#ffe0c0', fx: s.burst(CONFETTI, 0, 0.5, -2.4, 4.4, 5) })
}

export function diner() {
  const s = scene('#f4d8dc')
  s.room('#bfe8dc', s.checks('#fff8ec', '#2c2838', 18), '#e2483f')
  s.box('#e2483f', [0, 1.35, -3.14], [9, 0.08, 0.04], { line: 0 })
  // Retro booth + counter + red stools
  s.box('#e2483f', [-2.8, 0.78, -2.55], [1.1, 0.78, 0.3], { line: 0.025 })
  s.box('#fff8ec', [-2.8, 0.65, -2.05], [0.95, 0.06, 0.42], { line: 0.02 })
  s.box('#d8e4ea', [2.2, 0.56, -2.55], [1.8, 0.56, 0.42], { line: 0.025 })
  s.box('#ff8fb8', [2.2, 1.14, -2.5], [1.86, 0.06, 0.48], { line: 0.02 })
  for (const x of [1.1, 2.2, 3.3]) {
    s.tube('#c5d0d8', [x, 0.32, -1.95], [0.05, 0.32, 0.05])
    s.tube('#e2483f', [x, 0.66, -1.95], [0.22, 0.06, 0.22])
  }
  // Glass cake dome with spinning cherry pie
  const pie = s.at(2.2, 1.28, -2.48)
  s.tube('#e2b878', [0, 0, 0], [0.3, 0.08, 0.3], { in: pie })
  s.ball('#e23b4e', [0, 0.1, 0], [0.1, 0.09, 0.1], { in: pie, line: 0.012 })
  s.tick((now) => (pie.rotation.y = now * 0.9))
  s.window(0.2, 2.2, -3.12, 0.95, 0.55, '#ffd8a8', '#e2483f')
  const neon = s.sign('PIE OR CRY', 2.4, 2.65, -3.08, 2.1, '#ff5fa2', '#241038', '#7ef9e0')
  s.tick((now) => (neon.visible = Math.floor(now * 5) % 14 !== 13))
  return s.finish({ sun: '#fff4e0', fx: s.burst(['#ff5fa2', '#fff8ec', '#e23b4e', '#ffe14d'], 2.2, 1.4, -2.2, 3.2, 4.2, 0.09) })
}

export function bakery() {
  const s = scene('#f8dcd8')
  s.room('#ffeef0', s.checks('#fff8ec', '#f4c8d0', 18), '#d4869a')
  // Glass pastry counter & colorful cupcakes
  s.box('#f4c8d0', [-1.1, 0.5, -2.5], [2, 0.5, 0.42], { line: 0.025 })
  s.box('#e8fbff', [-1.1, 1.25, -2.5], [1.96, 0.25, 0.38], { glow: true, line: 0.02 })
  for (let i = 0; i < 5; i++) {
    s.tube('#c8925a', [-2.3 + i * 0.6, 1.12, -2.5], [0.12, 0.08, 0.12], { line: 0.012 })
    s.ball(['#ff8fb8', '#ffe14d', '#7ef9e0', '#b08cff', '#ff9a2e'][i], [-2.3 + i * 0.6, 1.26, -2.5], [0.14, 0.12, 0.14], { line: 0.012 })
  }
  // Glowing brick oven
  const brick = s.blocks('#d87860', '#a85240', 4, 3)
  s.box('#d87860', [2.9, 1.1, -2.75], [1.1, 1.1, 0.42], { map: brick, line: 0.028 })
  s.box('#2b1820', [2.9, 0.92, -2.31], [0.55, 0.38, 0.04], { line: 0.02 })
  s.flame(2.9, 0.6, -2.26, 1.1)
  s.sign('CRUMB ZONE', -1, 2.7, -3.08, 2.1, '#fff0d0', '#7a3e4e', '#ffe14d')
  s.motes('#fff8ec', 10, 0.035, 0.25, 3.4)
  return s.finish({ sun: '#fff4e8', fx: s.burst(['#fff8ec', '#ff8fb8', '#ffe14d', '#ffd0a0'], -1, 1.5, -2.2, 3.4, 4, 0.1) })
}

export function arcade() {
  const s = scene('#1c143c')
  const carpet = s.paint(16, 16, (c) => {
    c.fillStyle = '#261a52'
    c.fillRect(0, 0, 16, 16)
    c.fillStyle = '#ff5fa2'
    c.fillRect(2, 3, 2, 2)
    c.fillStyle = '#7ef9e0'
    c.fillRect(10, 11, 2, 2)
    c.fillStyle = '#ffe14d'
    c.fillRect(12, 2, 1, 1)
  }, [12, 8])
  s.room('#2a1c5a', carpet, '#ff5fa2')
  // Row of glowing retro cabinets
  const colors = ['#ff5fa2', '#7ef9e0', '#ffe14d', '#8577ee', '#ff9a2e']
  const screens = colors.map((c, i) => {
    const x = -3.4 + i * 1.7
    s.box(i % 2 ? '#3a2c70' : '#4a3488', [x, 1, -2.65], [0.58, 1, 0.36], { line: 0.025 })
    s.box(c, [x, 1.85, -2.26], [0.5, 0.14, 0.04], { glow: true, line: 0.014 })
    return s.box(c, [x, 1.25, -2.27], [0.42, 0.32, 0.02], { glow: true, line: 0.02 })
  })
  s.tick((now) => screens.forEach((m, i) => (m.visible = Math.floor(now * 3.5 + i * 1.3) % 5 !== 0)))
  s.sign('INSERT SNACK', 0, 2.85, -3.08, 2.6, '#7ef9e0', '#180e34', '#ff5fa2')
  s.motes('#ff8fe0', 10, 0.035, 0.2, 3.6)
  return s.finish({ ambient: '#b8a8ff', sun: '#f4e0ff', fx: s.burst(['#ffe14d', '#7ef9e0', '#ff5fa2', '#ffffff'], 0, 1.5, -2.2, 3.8, 4.4, 0.09) })
}

export function bowling() {
  const s = scene('#242048')
  s.room('#343066', s.planks('#d8a868', '#be8e52', 6, 8), '#ff5fa2')
  // Lane oil strip + gutters
  for (const x of [-1.85, 1.85]) s.box('#2c2840', [x, 0.02, -1.6], [0.22, 0.02, 2.6], { line: 0 })
  const chevrons = [0, 1, 2].map((i) => s.cone('#7ef9e0', [0, 0.02, -1.2 - i * 0.65], [0.25, 0.16, 0.03], { rot: [-Math.PI / 2, 0, 0], glow: true, line: 0 }))
  s.tick((now) => chevrons.forEach((c, i) => (c.visible = Math.floor(now * 4) % 3 === i)))
  // Triangle of bowling pins with stateful scatter fx
  const pinCoords: [number, number][] = [
    [0, -2.25], [-0.28, -2.48], [0.28, -2.48], [-0.56, -2.72], [0, -2.72], [0.56, -2.72],
  ]
  const pins = pinCoords.map(([x, z]) => {
    const g = s.at(x, 0, z)
    s.tube('#ffffff', [0, 0.34, 0], [0.1, 0.34, 0.1], { in: g, line: 0.018 })
    s.tube('#e23b4e', [0, 0.5, 0], [0.105, 0.045, 0.105], { in: g, line: 0 })
    s.ball('#ffffff', [0, 0.68, 0], [0.09, 0.11, 0.09], { in: g, line: 0.016 })
    return { g, x, z }
  })
  let hit = -9
  s.tick((now) => {
    const t = now - hit
    pins.forEach(({ g, x, z }, i) => {
      if (t >= 0 && t < 2.2) {
        const k = Math.min(1, t * 2.4)
        g.position.set(x + Math.cos(i * 1.3 + 0.4) * k * 1.1, Math.max(0, Math.sin(k * Math.PI) * 0.7), z + Math.sin(i * 1.7) * k * 0.4)
        g.rotation.set(k * (i % 2 ? 1.5 : -1.5), 0, k * (i - 2.5) * 0.7)
      } else {
        g.position.set(x, 0, z)
        g.rotation.set(0, 0, 0)
      }
    })
  })
  s.ball('#5a6fd0', [-2.9, 0.24, -2.1], [0.24, 0.24, 0.24], { line: 0.02 })
  s.ball('#ff5fa2', [2.9, 0.24, -2.1], [0.24, 0.24, 0.24], { line: 0.02 })
  s.sign('NO GUTTER CRY', 0, 2.75, -3.08, 2.6, '#ffe14d', '#1c1836', '#7ef9e0')
  const pop = s.burst(CONFETTI, 0, 0.8, -2.3, 3.8, 4.4, 0.09)
  return s.finish({ fx: (now) => { hit = now; pop(now) } })
}

export function laundromat() {
  const s = scene('#c8ece8')
  s.room('#a8e2dc', s.checks('#f0faf8', '#b8dcd8', 20), '#5fa8a0')
  // Row of 4 front-loading washers with spinning colorful laundry
  const loads = ['#ff5fa2', '#ffe14d', '#5a6fd0', '#ff9a2e'].map((c, i) => {
    const x = -2.7 + i * 1.8
    s.box('#f8fbff', [x, 0.88, -2.65], [0.76, 0.88, 0.42], { line: 0.025 })
    s.tube('#8aa4b0', [x, 0.9, -2.2], [0.46, 0.05, 0.46], { rot: [Math.PI / 2, 0, 0], line: 0.02 })
    const g = s.at(x, 0.9, -2.14)
    s.ball(c, [0.16, 0.08, 0], [0.17, 0.14, 0.08], { in: g, line: 0.014 })
    s.ball('#7ef9e0', [-0.14, -0.1, 0], [0.13, 0.12, 0.08], { in: g, line: 0.014 })
    return g
  })
  s.tick((now) => loads.forEach((g, i) => (g.rotation.z = now * (2.6 + (i % 2) * 1.2))))
  // Detergent shelf
  s.box('#5fa8a0', [0, 1.92, -2.95], [3.6, 0.05, 0.22])
  for (const [x, c] of [[-2.4, '#ff6f61'], [-1.8, '#ffe14d'], [1.9, '#8577ee'], [2.5, '#ff8fb8']] as const) {
    s.box(c, [x, 2.15, -2.92], [0.18, 0.2, 0.14], { line: 0.014 })
  }
  s.sign('SOCK PORTAL', 0, 2.75, -3.08, 2.3, '#ffffff', '#2f6a66', '#ffe14d')
  s.motes('#e8fbff', 12, 0.06, 0.45, 3.6, 0.012)
  return s.finish({ sun: '#ffffff', fx: s.burst(['#d8fbff', '#ffffff', '#ff8fb8', '#7ef9e0'], 0, 1.2, -2.1, 3.8, 4.4, 0.11) })
}

export function saloon() {
  const s = scene('#7a4e36')
  s.room('#b87848', s.planks('#a0683c', '#82502c', 6, 6), '#5a3220')
  // Swinging batwing doors
  const doorL = s.at(-0.55, 0.85, -2.95)
  const doorR = s.at(0.55, 0.85, -2.95)
  s.box('#c8884c', [0.24, 0, 0], [0.24, 0.52, 0.05], { in: doorL, line: 0.02 })
  s.box('#c8884c', [-0.24, 0, 0], [0.24, 0.52, 0.05], { in: doorR, line: 0.02 })
  s.tick((now) => {
    doorL.rotation.y = Math.sin(now * 2) * 0.25
    doorR.rotation.y = -Math.sin(now * 2) * 0.25
  })
  // Bar counter + bottle shelf
  s.box('#7a4428', [2.8, 0.56, -2.45], [1.4, 0.56, 0.36], { line: 0.025 })
  s.box('#5a3220', [2.8, 1.14, -2.42], [1.48, 0.05, 0.42], { line: 0.02 })
  s.shelf(2.8, -2.95, 1.2, 2, '#5a3220', ['#ff9a2e', '#7cc957', '#4f9ae0', '#e2483f'])
  // Upright piano on left
  s.box('#4a281c', [-2.8, 0.72, -2.55], [1.05, 0.72, 0.38], { line: 0.025 })
  s.box('#fff8ec', [-2.8, 0.68, -2.14], [0.85, 0.1, 0.08], { line: 0.014 })
  s.sign('NO HORSEPLAY', 0, 2.75, -3.05, 2.4, '#ffe14d', '#4a281c', '#d9a441')
  return s.finish({ sun: '#ffe0b0', fx: s.burst(['#ffe14d', '#f28a2e', '#fff8ec', '#e2483f'], 0, 1.6, -2.2, 3.8, 4.4, 0.09) })
}

export function aquarium() {
  const s = scene('#102a4a')
  s.room('#1a3a64', '#243450', '#4a7098')
  // Giant glowing cyan viewing tank behind the cast
  s.box('#2c9ec8', [0, 1.85, -3.06], [4.4, 1.65, 0.08], { glow: true, line: 0.03 })
  // Kelp stalks gently swaying inside the glass
  const kelp = [-3.2, -1.6, 1.5, 3.3].map((x, i) => {
    const g = s.at(x, 0.25, -2.98)
    s.box(i % 2 ? '#3fa05a' : '#58c070', [0, 0.9, 0], [0.14, 0.9, 0.04], { in: g, glow: true, line: 0 })
    return g
  })
  s.tick((now) => kelp.forEach((k, i) => (k.rotation.z = Math.sin(now * 1.1 + i) * 0.14)))
  // Swimming colorful fish silhouettes inside the tank
  const fish = [
    ['#ffb03a', 2.2, 0.45], ['#ff6f91', 1.5, -0.38], ['#ffe14d', 2.8, 0.3],
  ].map(([c, y, v], i) => {
    const g = s.at(0, y as number, -2.92)
    s.ball(c as string, [0, 0, 0], [0.28, 0.16, 0.06], { in: g, glow: true, line: 0.014 })
    s.cone(c as string, [(v as number) > 0 ? -0.34 : 0.34, 0, 0], [0.14, 0.14, 0.04], { in: g, rot: [0, 0, (v as number) > 0 ? -Math.PI / 2 : Math.PI / 2], glow: true, line: 0 })
    return { g, v: v as number, i }
  })
  s.tick((now) => fish.forEach(({ g, v, i }) => (g.position.x = ((((now * v * 2 + i * 3 + 4.4) % 8.8) + 8.8) % 8.8) - 4.4)))
  s.sign('NO TAP GLASS', 0, 3.0, -2.98, 2.4, '#7ef9e0', '#0e2240', '#ff5fa2')
  s.motes('#d8fbff', 14, 0.055, 0.5, 3.6, 0.012)
  return s.finish({ ambient: '#8fd0f0', sun: '#d8f8ff', fx: s.burst(['#d8fbff', '#7fd0ea', '#ffffff'], 0, 1.4, -2.4, 3.8, 4.4, 0.12) })
}

export function pizzeria() {
  const s = scene('#f0ccb0')
  const wall = s.blocks('#fff0d8', '#e6cfb0', 6, 4)
  s.room('#fff0d8', s.checks('#e23b4e', '#fff8ec', 18), '#7a3e2e', wall)
  // Glowing brick pizza oven with flickering flame
  const brick = s.blocks('#c85a40', '#963c2c', 4, 3)
  s.box('#c85a40', [-2.6, 1.15, -2.75], [1.18, 1.15, 0.45], { map: brick, line: 0.028 })
  s.box('#241214', [-2.6, 0.92, -2.28], [0.58, 0.4, 0.04], { line: 0.02 })
  s.flame(-2.6, 0.58, -2.24, 1.2)
  // Prep counter with giant spinning cheese pizza
  s.box('#fff8ec', [1.8, 0.56, -2.5], [1.9, 0.56, 0.42], { line: 0.025 })
  const za = s.at(1.8, 1.18, -2.48)
  s.tube('#e2b878', [0, 0, 0], [0.64, 0.06, 0.64], { in: za, line: 0.018 })
  s.tube('#ffe14d', [0, 0.04, 0], [0.54, 0.04, 0.54], { in: za, line: 0 })
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    s.tube('#e23b4e', [Math.cos(a) * 0.3, 0.07, Math.sin(a) * 0.3], [0.09, 0.02, 0.09], { in: za, line: 0 })
  }
  s.tick((now) => (za.rotation.y = now * 0.8))
  // Red/white/green pennant garland
  for (let i = 0; i < 9; i++) {
    s.cone(['#e23b4e', '#fff8ec', '#4fa84c'][i % 3], [-3.6 + i * 0.9, 3.05, -2.85], [0.22, 0.22, 0.03], { rot: [Math.PI, 0, 0], line: 0.012 })
  }
  s.sign('SLICE OF LUCK', 2, 2.5, -3.05, 2.5, '#ffe14d', '#245834', '#e23b4e')
  return s.finish({ sun: '#fff0d4', fx: s.burst(['#ffe14d', '#e23b4e', '#e2b878', '#4fa84c'], 1.8, 1.3, -2.2, 3.6, 4.4, 0.1) })
}

export function workshop() {
  const s = scene('#6a3a2a')
  const paper = s.paint(16, 16, (c) => {
    c.fillStyle = '#f6ead4'
    c.fillRect(0, 0, 16, 16)
    c.fillStyle = '#c8303c'
    c.fillRect(0, 0, 5, 16)
    c.fillStyle = '#3a8a52'
    c.fillRect(9, 0, 1, 16)
  }, [18, 3])
  s.room('#f6ead4', s.planks('#a86a3e', '#8a5430'), '#2f7a4a', paper)
  // Conveyor belt at shoulder height, presents riding along it
  s.box('#3a3550', [0, 1.88, -2.75], [4.8, 0.06, 0.3], { surf: 'metal', line: 0.02 })
  s.box('#22202c', [0, 1.95, -2.75], [4.8, 0.012, 0.26], { surf: 'leather', line: 0 })
  for (const x of [-4.2, -1.4, 1.4, 4.2]) s.box('#5a5670', [x, 0.92, -2.85], [0.06, 0.92, 0.12], { surf: 'metal' })
  const gifts = (['#d42a3c', '#3ab85a', '#4aa8ff', '#ffe14d'] as const).map((c, i) => {
    const g = s.at(0, 2.12, -2.75)
    const ribbon = i % 2 ? '#ffe14d' : '#fbf6ee'
    s.box(c, [0, 0, 0], [0.17, 0.16, 0.17], { in: g, surf: 'cloth' })
    s.box(ribbon, [0, 0, 0], [0.18, 0.17, 0.035], { in: g, surf: 'cloth', line: 0 })
    s.box(ribbon, [0, 0, 0], [0.035, 0.17, 0.18], { in: g, surf: 'cloth', line: 0 })
    s.ball(ribbon, [0, 0.19, 0], [0.06, 0.04, 0.06], { in: g, surf: 'cloth' })
    return g
  })
  s.tick((now) => gifts.forEach((g, i) => (g.position.x = ((now * 0.55 + i * 2.4) % 9.6) - 4.8)))
  // Workbench with a toy train and a spinning top
  s.table(-3.1, -1.9, 0.8, 0.62, 0.36, '#a8703f')
  s.box('#d42a3c', [-3.4, 0.82, -1.9], [0.18, 0.12, 0.1], { surf: 'gloss' })
  s.tube('#2a2a3a', [-3.32, 1.0, -1.9], [0.04, 0.08, 0.04], { surf: 'metal' })
  s.box('#4aa8ff', [-3.05, 0.78, -1.9], [0.12, 0.08, 0.1], { surf: 'gloss' })
  for (const x of [-3.5, -3.28, -3.05]) s.tube('#2a2a3a', [x, 0.7, -1.79], [0.05, 0.015, 0.05], { rot: [Math.PI / 2, 0, 0], surf: 'metal', line: 0 })
  const top = s.at(-2.6, 0.67, -1.9)
  s.cone('#ffe14d', [0, 0.12, 0], [0.13, 0.12, 0.13], { in: top, rot: [Math.PI, 0, 0], surf: 'gloss' })
  s.cone('#3ab85a', [0, 0.26, 0], [0.13, 0.04, 0.13], { in: top, surf: 'gloss' })
  s.tick((now) => (top.rotation.y = now * 9))
  // Shelves of finished toys, candy-cane pillars, a garland and the list
  s.shelf(3.2, -2.95, 0.85, 3, '#8a5430', ['#d42a3c', '#3ab85a', '#ffe14d', '#4aa8ff', '#fbf6ee'])
  for (const x of [-4.45, 4.45]) {
    s.tube('#fbf6ee', [x, 1.9, -2.95], [0.13, 1.9, 0.13], { surf: 'gloss' })
    for (let i = 0; i < 6; i++) s.tube('#d42a3c', [x, 0.35 + i * 0.62, -2.95], [0.135, 0.09, 0.135], { surf: 'gloss', line: 0 })
  }
  const bulbs: { visible: boolean }[] = []
  for (let i = 0; i < 25; i++) {
    const x = -4.2 + i * 0.35
    const y = 3.55 - Math.sin(((i % 8) / 8) * Math.PI) * 0.22
    s.ball('#2a7a48', [x, y, -3.05], [0.22, 0.12, 0.1], { surf: 'felt', line: 0 })
    if (i % 2 === 0) bulbs.push(s.ball(XMAS_BULBS[(i / 2) % XMAS_BULBS.length], [x, y - 0.14, -2.98], [0.05, 0.07, 0.05], { glow: true }))
  }
  s.tick((now) => bulbs.forEach((b, i) => (b.visible = (Math.floor(now * 2.4) + i) % 3 !== 0)))
  s.sign('NICE ENOUGH', 0, 2.82, -3.05, 2.0, '#fff4d0', '#245834', '#d42a3c')
  return s.finish({ ambient: '#e8c8b0', sun: '#ffe4c0', fx: s.burst(['#d42a3c', '#3ab85a', '#ffe14d', '#ffffff'], 0, 1.4, -2.4, 3.8, 4.2, 0.1) })
}

export function candyworks() {
  const s = scene('#724669')
  s.room('#73407d', '#ba6181', '#472655')
  const sweets = ['#ff638c', '#fbd349', '#72eed2', '#b992ff']
  for (const x of [-2.8,2.8]) {
    s.tube('#46afa9',[x,1.3,-2.6],[0.65,1.29,0.56],{surf:'metal'})
    for(const y of [0.25,2.45]) s.tube('#ffe597',[x,y,-2.6],[0.71,0.1,0.61])
    s.tube('#fc7198',[x,3.3,-2.6],[0.23,0.8,0.23])
    for(let i=0;i<3;i++) s.tube('#fff2c7',[x,2.8+i*.4,-2.6],[.24,.1,.24])
    const wheel=s.at(x,1.86,-1.98)
    s.ball('#401846',[0,0,0],[.45,.45,.09],{in:wheel})
    for(let k=0;k<8;k++)s.ball(sweets[k%4],[.31*Math.cos(k*Math.PI/4),.31*Math.sin(k*Math.PI/4),.09],[.106,.106,.05],{in:wheel})
    s.tick(t=>{wheel.rotation.z=t*x*.28})
  }
  s.sign('SUGAR SPIN',0,2.9,-3,2.65,'#ffef84','#6d276f','#ff6498')
  s.box('#321e55',[0,.85,-1.84],[4.6,.14,.36])
  for(let i=0;i<16;i++){
    const gum=s.ball(sweets[i%4],[0,1.21,-1.84],[.21,.22,.21],{surf:'gloss'})
    s.tick(t=>{gum.position.x=(i*.55+t*.64)%8.8-4.4})
  }
  return s.finish({fx:s.burst(sweets,0,2,-1,3,4,.06)})
}

export function nightcafe() {
  const s = scene('#321d49')
  s.sky(['#171434', '#39205b', '#bd4883', '#281434'])
  s.ground(s.kit.toon('#ffffff',s.checks('#2f254c','#49305c',16)))
  for(let i=0;i<12;i++) {
    const x=i*1.24-6.8, h=1.9+(i*2.81)%2.5
    s.box(i%2?'#262153':'#191838',[x,h/2,-8],[.58,h/2,.5])
    for(let j=0;j<7;j++)
      s.box(j%3===0?'#ffad79':'#8589f3',[x+(j%3-1)*.31,h-.38-Math.floor(j/3)*.48,-7.45],[.075,.115,.01],{glow:true})
  }
  for(let i=0;i<36;i++) {
    const rain=s.box('#837eb8',[(i*2.31)%9-4.5,0,-4.15],[.008,.12,.008],{rot:[0,0,-.18],glow:true})
    s.tick(t=>{rain.position.y=4.5-(i*1.71+t*(3+i%3))%4.5})
  }
  for(const x of [-4.5,-1.52,1.52,4.5])
    s.box('#18152e',[x,2,-3.4],[.065,2,.1])
  s.box('#18152e',[0,.52,-3.4],[7,.52,.1])
  s.box('#f24690',[0,1,-3.21],[7,.04,.04],{glow:true})
  s.sign('24 HRS',0,2.4,-3,1.86,'#89fffc','#2b1540','#fd598d')
  for(const x of [-2.85,2.85]) {
    s.box('#853050',[x,.55,-2.78],[1.25,.55,.25],{surf:'cloth',line:.025})
    s.box('#e05771',[x,.27,-2.38],[1.25,.21,.45],{surf:'cloth'})
    s.table(x,-1.92,.83,.73,.37,'#d48b64')
    s.tube('#fff1c5',[x,.92,-1.92],[.12,.12,.12])
    s.tube('#19152a',[x,3.18,-2],[.018,.66,.018])
    s.cone('#ec5770',[x,2.48,-2],[.41,.25,.41])
    s.ball('#ffce81',[x,2.26,-2],[.19,.15,.19],{glow:true})
  }
  return s.finish({ambient:'#c9c2ff',sun:'#ffc995'})
}
