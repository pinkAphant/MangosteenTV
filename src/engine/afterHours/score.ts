// Print sixteen beats to a mono tape on tune-in. No oscillators or note queues in the render loop.
const { sin, PI, exp, floor } = Math
const wave = (cycles: number) => sin(2 * PI * cycles)
const saw = (cycles: number) => (cycles % 1) * 2 - 1
const square = (cycles: number) => (cycles % 1 < 0.5 ? 1 : -1)
const scale = [0, 4, 7, 12, 9, 7, 4, 2, 0, 3, 7, 10, 14, 10, 7, 3]
const walk = [0, 4, 7, 9, 5, 9, 12, 13, 14, 12, 11, 9, 7, 5, 4, 2]
const roots = [0, -3, 5, 7]
const pitch = Array.from({ length: 64 }, (_, i) => 110 * 2 ** ((i - 12) / 12))
export function record(ctx: AudioContext, id: number, bpm: number) {
  const rate = 16000,
    spb = 60 / bpm
  const tape = ctx.createBuffer(1, Math.round(rate * 16 * spb), rate)
  const samples = tape.getChannelData(0)
  let low = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate,
      b = t / spb,
      j = floor(b),
      u = b % 1,
      h = b % 0.5,
      q = b % 0.25,
      bar = b % 4
    const white = Math.random() * 2 - 1
    low += 0.09 * (white - low)
    const root = pitch[12 + roots[j >> 2]],
      lead = pitch[24 + scale[floor(b * 2) % 16]]
    const kick = wave(56 * u * spb + 2 * (1 - exp(-32 * u))) * exp(-10 * u)
    const snare = white * exp(-14 * u),
      hat = white * exp(-58 * h)
    const drums = (j % 2 ? snare * 0.65 : kick) + hat * 0.23
    const note = wave(lead * h * spb) * exp(-6 * h)
    const chord = wave(root * t * 2) + wave(root * t * 2.5) + wave(root * t * 3)
    let v = 0
    switch (id) {
      case 100:
        v =
          t % 8 < 6
            ? (0.21 * white + 0.32 * wave(120 * t)) * (0.62 + 0.38 * wave(5 * t))
            : wave(910 * ((t % 8) - 6)) * exp(-5 * ((t % 8) - 6))
        break
      case 101:
        v = low * 0.52 + 0.25 * wave(1200 * u + 450 * u * u) * exp(-8 * u) * (j % 4 === 1 ? 1 : 0)
        break
      case 102:
        v =
          drums * 0.58 +
          0.28 * saw(lead * h * spb * 2) * exp(-4 * h) +
          0.33 * saw(121 * t + 19 * wave((t * 156) / 480)) +
          0.23 * saw(root * h * spb)
        break
      case 103:
        v =
          (chord + wave(root * t) + 0.25 * wave(root * t * 6)) * 0.31 * sin((PI * bar) / 4) ** 0.45
        break
      case 104:
        v = (wave(lead * u * spb * 2) + 0.3 * wave(lead * u * spb * 5.7)) * exp(-6 * u)
        break
      case 105:
        v = 0.46 * drums + 0.55 * sin(4 * wave(lead * h * spb)) * sin(2 * PI * h) ** 2
        break
      case 106:
        v = 0.8 * saw(root * u * spb) * exp(-3 * u) + 0.38 * drums
        break
      case 107:
        v = 0.48 * wave(72 * t + 2 * wave(t * 0.5)) + 0.36 * low + 0.15 * wave(217 * t + wave(t))
        break
      case 108:
        v = 0.23 * wave(120 * t) + 0.09 * wave(359 * t) + low * 0.25 + (j === 7 ? 0.16 * white : 0)
        break
      case 109:
        v =
          0.26 * chord * sin((PI * bar) / 4) +
          0.45 * note +
          0.17 * wave(lead * t * 2 + 0.03 * wave(5 * t)) * sin(2 * PI * h)
        break
      case 110:
        v =
          0.9 * drums +
          0.68 * wave(root * u * spb) * exp(-3 * u) +
          (bar > 3.5 ? 0.35 * snare : 0) +
          0.13 * note
        break
      case 111:
        v =
          kick +
          0.29 * hat +
          (0.36 * saw(root * t) + 0.27 * saw(lead * t) + 0.23 * saw(lead * t * 1.5)) *
            Math.min(1, u * 3)
        break
      case 112: {
        const clave = Math.min(b % 8, (b + 6.5) % 8, (b + 5) % 8, (b + 3) % 8, (b + 2) % 8)
        v =
          wave(1750 * clave) * exp(-35 * clave) +
          0.42 * (wave(540 * u) + wave(803 * u)) * exp(-12 * u) +
          0.28 * hat +
          0.48 * note
        break
      }
      case 114:
        v =
          white * (0.13 + 0.55 * (wave(j * 13.1 + floor(u * 8) * 0.3) > 0.4 ? 1 : 0)) +
          0.18 * square(t * lead + low)
        break
      case 115:
        v =
          0.27 *
            (saw(root * t) + saw(root * t * 1.009) + saw(root * t * 1.5)) *
            sin((PI * bar) / 4) +
          0.26 * drums +
          0.21 * note
        break
      case 116: {
        const p = pitch[12 + walk[j]] * u * spb
        v = (wave(p) + 0.44 * wave(p * 2)) * exp(-2 * u) + 0.22 * hat + 0.21 * chord * exp(-9 * h)
        break
      }
      case 117:
        v =
          0.58 *
            Math.tanh(
              6 * (saw(j % 4 < 2 ? 110 * t : 147 * t) + saw(j % 4 < 2 ? 165 * t : 220 * t)),
            ) *
            exp(-2 * h) +
          0.65 * drums
        break
      case 118:
        v =
          0.45 * square(pitch[24 + scale[floor(4 * b) % 16]] * q * spb) * exp(-4 * q) +
          0.27 * square(root * t) +
          0.22 * hat
        break
      case 119:
        v =
          0.48 * wave(144 * t + 0.8 * wave(t / 10)) +
          0.38 * wave(216 * t + wave(t / 5)) +
          0.28 * wave(289 * t) * wave(t / 20)
        break
      case 120:
        v =
          (j % 2 ? 0.28 * chord : wave(root * u * spb)) * exp(-4 * u) +
          0.64 * wave(lead * h * spb * 2 + 0.16 * exp(-20 * h)) * exp(-8 * h)
        break
      case 121:
        v =
          0.87 * wave((root * t) / 2) * exp(-2 * u) +
          0.3 * chord * (exp(-16 * ((b + 0.5) % 1)) + 0.38 * exp(-16 * ((b + 0.125) % 1))) +
          0.28 * drums
        break
      case 122:
        v = low * 0.6 + 0.36 * wave(620 * u) * exp(-16 * u) * (j % 4 === 0 ? 1 : 0)
        break
      case 123:
        v = 0.22 * chord * exp(-2 * u) + 0.36 * note + 0.21 * hat
        break
      case 124:
        v = 0.46 * wave(360 * u + 1400 * u * u) * exp(-19 * u) + 0.3 * low
        break
      case 125:
        v = 0.45 * drums + 0.49 * note + 0.12 * chord
        break
      case 126:
        v =
          j % 4 === 1
            ? 0.5 * saw(138 * u + 8 * wave(2 * u) + 0.03 * white) * sin(PI * u)
            : 0.44 * low
        break
      case 127:
        v = 0.68 * drums + 0.21 * white * sin(PI * u) ** 6
        break
      case 128:
        v = 0.42 * square((880 - 90 * (j % 8)) * u) * exp(-10 * u) + 0.46 * kick
        break
      case 129:
        v = 0.36 * wave(440 * t + 24 * wave(0.5 * t)) * wave(3 * t) + low
        break
      case 130:
        v = white * 0.44 * sin(PI * u) ** 16 + 0.36 * note
        break
      case 131:
        v = (white + 0.4 * wave(640 * q)) * exp(-92 * q) + 0.2 * wave(110 * t)
        break
      case 132:
        v =
          low +
          wave(104 * t) * 0.34 +
          (0.6 * white + 0.55 * wave(260 * u)) * exp(-31 * Math.min(u, (u + 0.77) % 1))
        break
      case 133:
        v = 0.55 * wave(lead * u * spb * 2 + 0.7 * wave(lead * u * spb * 3)) * exp(-4 * u)
        break
      case 134:
        v = 0.38 * low * sin(PI * u) ** 2 + 0.18 * chord * sin((PI * bar) / 4)
        break
      case 135:
        v =
          bar < 2
            ? 0.35 * note
            : bar < 3
              ? 0.46 * saw(127 * t) * exp(-4 * u)
              : 0.31 * chord * exp(-4 * h)
        break
      case 136:
        v = 0.57 * wave((j % 4 === 0 ? 990 : 550) * u) * exp(-10 * u) + 0.24 * wave(82 * t)
        break
      case 137:
        v = bar < 2 ? 0.53 * wave((j % 2 ? 660 : 880) * u * spb) * exp(-4 * u) : 0.34 * low
        break
      case 138:
        v = 0.6 * low + 0.29 * wave(60 * t) + (white > 0.997 ? 0.9 : 0)
        break
      case 139:
        v = 0.22 * wave(1000 * t)
        break
    }
    samples[i] = v * 0.19 * Math.min(1, i / 64, (samples.length - i) / 64)
  }
  return tape
}
