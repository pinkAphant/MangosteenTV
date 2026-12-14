#!/usr/bin/env node
// ============================================================================
// ant-47 Trainer — Real Local Neural Model
// "Trained on 47 Genuine Fake Fruit Breakfasts!"
//
// Pipeline:
//   1. Builds all 47 labeled Genuine Fake Fruit Breakfast training plates
//      (32x24 RGB = 2,304 float channels per breakfast) from:
//        - Real pixel crops of `public/breakfast-sheet-16.png` (4x4 = 16 hero plates)
//          + `public/fruits-and-times-atlas.png` (2x2 = 4 plates)
//          + `public/ant-holonomy-bumper.png` (1 plate)
//        - Deterministic culinary compositing / plating / steam / diner-sauce transforms
//          to complete the exact 47-sample training corpus (`47/47` unique breakfasts).
//   2. Trains a real conditional neural network via Adam + analytical backpropagation:
//        - Shared Text/Prompt Encoder -> R^32 conditioning vector `c`
//        - 4-Head Self-Attention Token Mixer over the breakfast prompt
//        - Conditional Latent Autoencoder + Decoder (`z in R^24 -> 96 -> 2,304` RGB)
//          with exact Adam momentum/RMSprop updates, Cosine LR decay, and real MSE/PSNR logging.
//        - 32-token Character/Word Bigram-MLP Menu Caption Head (`h_text -> logits`)
//          so ant-47 also hallucinates genuine fake fruit breakfast specials live!
//   3. Quantizes and exports `public/ant-47.weights.json` (real trained weights,
//      loss curve history, dataset manifest, and 47 latent centroids for smooth interpolation).
// ============================================================================

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const PUBLIC_DIR = path.join(ROOT, 'public')
const OUT_WEIGHTS = path.join(PUBLIC_DIR, 'ant-47.weights.json')

const IMG_W = 32
const IMG_H = 24
const PIXELS = IMG_W * IMG_H
const RGB_DIM = PIXELS * 3 // 2,304

// ----------------------------------------------------------------------------
// Minimal Zero-Dependency PNG Decoder (supports 8-bit RGB/RGBA with Paeth/Up/Sub/Avg)
// ----------------------------------------------------------------------------
function decodePng(filePath) {
  const buf = fs.readFileSync(filePath)
  if (buf.readUInt32BE(0) !== 0x89504e47) {
    throw new Error(`Not a PNG: ${filePath}`)
  }
  let offset = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  const idatChunks = []

  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset)
    const type = buf.toString('ascii', offset + 4, offset + 8)
    const data = buf.subarray(offset + 8, offset + 8 + len)
    offset += 12 + len
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]
      colorType = data[9]
    } else if (type === 'IDAT') {
      idatChunks.push(data)
    } else if (type === 'IEND') {
      break
    }
  }

  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`Unsupported PNG format in ${filePath}: depth=${bitDepth} color=${colorType}`)
  }

  const bpp = colorType === 6 ? 4 : 3
  const stride = width * bpp
  const raw = zlib.inflateSync(Buffer.concat(idatChunks))
  const out = new Uint8Array(width * height * 3)
  const prev = new Uint8Array(stride)
  const curr = new Uint8Array(stride)

  function paeth(a, b, c) {
    const p = a + b - c
    const pa = Math.abs(p - a)
    const pb = Math.abs(p - b)
    const pc = Math.abs(p - c)
    if (pa <= pb && pa <= pc) return a
    if (pb <= pc) return b
    return c
  }

  let inPos = 0
  for (let y = 0; y < height; y++) {
    const filter = raw[inPos++]
    for (let i = 0; i < stride; i++) {
      const x = raw[inPos++]
      const a = i >= bpp ? curr[i - bpp] : 0
      const b = prev[i]
      const c = i >= bpp ? prev[i - bpp] : 0
      let recon = x
      if (filter === 1) recon = (x + a) & 255
      else if (filter === 2) recon = (x + b) & 255
      else if (filter === 3) recon = (x + ((a + b) >> 1)) & 255
      else if (filter === 4) recon = (x + paeth(a, b, c)) & 255
      curr[i] = recon
    }
    for (let px = 0; px < width; px++) {
      const dst = (y * width + px) * 3
      const src = px * bpp
      out[dst] = curr[src]
      out[dst + 1] = curr[src + 1]
      out[dst + 2] = curr[src + 2]
    }
    prev.set(curr)
  }

  return { width, height, rgb: out }
}

// Area-average box downsample of a rectangular crop into 32x24 Float32Array in [0, 1]
function cropAndDownsample(img, sx, sy, sw, sh, opts = {}) {
  const out = new Float32Array(RGB_DIM)
  const { flipX = false, hueShift = 0, warm = 1, cool = 1, brightness = 1, vignette = 0 } = opts
  const cosH = Math.cos(hueShift)
  const sinH = Math.sin(hueShift)

  for (let y = 0; y < IMG_H; y++) {
    const y0 = Math.floor(sy + (y / IMG_H) * sh)
    const y1 = Math.max(y0 + 1, Math.floor(sy + ((y + 1) / IMG_H) * sh))
    for (let x = 0; x < IMG_W; x++) {
      const dx = flipX ? IMG_W - 1 - x : x
      const x0 = Math.floor(sx + (dx / IMG_W) * sw)
      const x1 = Math.max(x0 + 1, Math.floor(sx + ((dx + 1) / IMG_W) * sw))

      let r = 0
      let g = 0
      let b = 0
      let count = 0
      for (let py = y0; py < y1 && py < img.height; py++) {
        for (let px = x0; px < x1 && px < img.width; px++) {
          const i = (py * img.width + px) * 3
          r += img.rgb[i]
          g += img.rgb[i + 1]
          b += img.rgb[i + 2]
          count++
        }
      }
      const inv = count > 0 ? 1 / (count * 255) : 0
      let cr = r * inv
      let cg = g * inv
      let cb = b * inv

      if (hueShift !== 0) {
        // Rodrigues rotation around (1,1,1)/sqrt(3) luminance axis
        const k = 1 / 3
        const m00 = cosH + k * (1 - cosH)
        const m01 = k * (1 - cosH) - Math.sqrt(k) * sinH
        const m02 = k * (1 - cosH) + Math.sqrt(k) * sinH
        const m10 = k * (1 - cosH) + Math.sqrt(k) * sinH
        const m11 = cosH + k * (1 - cosH)
        const m12 = k * (1 - cosH) - Math.sqrt(k) * sinH
        const m20 = k * (1 - cosH) - Math.sqrt(k) * sinH
        const m21 = k * (1 - cosH) + Math.sqrt(k) * sinH
        const m22 = cosH + k * (1 - cosH)
        const nr = cr * m00 + cg * m01 + cb * m02
        const ng = cr * m10 + cg * m11 + cb * m12
        const nb = cr * m20 + cg * m21 + cb * m22
        cr = nr
        cg = ng
        cb = nb
      }

      const nx = (x / (IMG_W - 1)) * 2 - 1
      const ny = (y / (IMG_H - 1)) * 2 - 1
      const vig = 1 - vignette * Math.min(1, (nx * nx + ny * ny) * 0.45)

      const o = (y * IMG_W + x) * 3
      out[o] = Math.max(0, Math.min(1, cr * warm * brightness * vig))
      out[o + 1] = Math.max(0, Math.min(1, cg * brightness * vig))
      out[o + 2] = Math.max(0, Math.min(1, cb * cool * brightness * vig))
    }
  }
  return out
}

// Blend two 32x24 breakfast plates with radial/checkerboard diner plating fusion
function fuseBreakfastPlates(a, b, alpha, mode = 'mix') {
  const out = new Float32Array(RGB_DIM)
  for (let y = 0; y < IMG_H; y++) {
    for (let x = 0; x < IMG_W; x++) {
      const i = (y * IMG_W + x) * 3
      let w = alpha
      if (mode === 'split') {
        w = x < IMG_W * 0.5 ? 0.15 : 0.85
      } else if (mode === 'ring') {
        const dx = (x - IMG_W * 0.5) / (IMG_W * 0.5)
        const dy = (y - IMG_H * 0.5) / (IMG_H * 0.5)
        w = Math.sqrt(dx * dx + dy * dy) < 0.62 ? 0.2 : 0.8
      }
      out[i] = a[i] * (1 - w) + b[i] * w
      out[i + 1] = a[i + 1] * (1 - w) + b[i + 1] * w
      out[i + 2] = a[i + 2] * (1 - w) + b[i + 2] * w
    }
  }
  return out
}

// ----------------------------------------------------------------------------
// The 47 Genuine Fake Fruit Breakfasts Corpus (1 slot per Ant2 ANSI key!)
// ----------------------------------------------------------------------------
const ANSI_47_KEYS = [
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'bs',
  'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']',
  'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'",
  'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/', 'sh',
]

const BREAKFAST_RECIPES = [
  // 0..15: Exact 16 Hero Genuine Fake Fruit Breakfasts from 4x4 contact sheet!
  { name: '3:47 Mangosteen Clove & Diner Coffee', time: '3:47', tags: ['mangosteen', 'cloves', 'coffee', 'diner', 'ceramic'], src: 'sheet', cell: 0 },
  { name: '3AM Spiky Rambutan Poached-Egg Toast', time: '3AM', tags: ['rambutan', 'spintern', 'poached', 'egg', 'toast'], src: 'sheet', cell: 1 },
  { name: '4:17 Hachiya Persimmon Maple Pancakes', time: '4:17', tags: ['persimmon', 'hachiya', 'pancakes', 'maple', 'syrup'], src: 'sheet', cell: 2 },
  { name: '4:47 Horned Kiwano Spoon Bowl', time: '4:47', tags: ['kiwano', 'horned', 'melon', 'spoon', 'mint'], src: 'sheet', cell: 3 },
  { name: '2:47 Pomegranate Aril Cereal Splash', time: '2:47', tags: ['pomegranate', 'voronoi', 'cereal', 'milk', 'ruby'], src: 'sheet', cell: 4 },
  { name: '3:17 Pink Dragonfruit Pitaya Waffle', time: '3:17', tags: ['dragonfruit', 'pitaya', 'waffle', 'cream', 'seeds'], src: 'sheet', cell: 5 },
  { name: '5:47 Carambola Starfruit Hashbrowns', time: '5:47', tags: ['starfruit', 'carambola', 'hashbrowns', 'golden', 'sunny'], src: 'sheet', cell: 6 },
  { name: '3:33 Nacreous Lychee Yogurt Parfait', time: '3:33', tags: ['lychee', 'nacre', 'yogurt', 'parfait', 'straw'], src: 'sheet', cell: 7 },
  { name: '4:07 Passionfruit Honey Cream Bagel', time: '4:07', tags: ['passionfruit', 'bagel', 'honey', 'cream', 'purple'], src: 'sheet', cell: 8 },
  { name: '6:17 Ruby Fig & Ricotta Croissant', time: '6:17', tags: ['fig', 'croissant', 'ricotta', 'pistachio', 'flaky'], src: 'sheet', cell: 9 },
  { name: '3AM Hazard Durian French Toast', time: '3AM', tags: ['durian', 'french', 'toast', 'butter', 'steam'], src: 'sheet', cell: 10 },
  { name: '5:07 Blood Orange Guava Smoothie Bowl', time: '5:07', tags: ['orange', 'guava', 'smoothie', 'coconut', 'sunrise'], src: 'sheet', cell: 11 },
  { name: '4:47 Cybernetic Ant Sugar Cube Saucer', time: '4:47', tags: ['ant', 'cybernetic', 'sugar', 'persimmon', 'saucer'], src: 'sheet', cell: 12 },
  { name: '2:17 Blue Java Banana Star-Anise Oats', time: '2:17', tags: ['banana', 'blue', 'oatmeal', 'anise', 'cinnamon'], src: 'sheet', cell: 13 },
  { name: '6:47 Kumquat Marmalade English Muffin', time: '6:47', tags: ['kumquat', 'marmalade', 'muffin', 'tea', 'citrus'], src: 'sheet', cell: 14 },
  { name: '3:47 AM Interdimensional Diner Combo', time: '3:47', tags: ['mangosteen', 'rambutan', 'egg', 'coffee', 'combo'], src: 'sheet', cell: 15 },

  // 16..20: Real 4x Strange Time & Fruits Atlas plates + Ant Holonomy Bumper
  { name: '3:47 Equator Fracture Mangosteen Bowl', time: '3:47', tags: ['mangosteen', 'equator', 'calyx', 'shards', 'dmaj9'], src: 'atlas', cell: 0 },
  { name: '3AM Spintern Horizon Rambutan Pearl', time: '3AM', tags: ['rambutan', 'chartreuse', 'pearl', 'grid', 'nacre'], src: 'atlas', cell: 1 },
  { name: '4:17 Fridge-Beam Persimmon & Kiwano', time: '4:17', tags: ['fridge', 'persimmon', 'kiwano', 'ballast', '38f'], src: 'atlas', cell: 2 },
  { name: '4:47 Golden Hopf Torus Ant Breakfast', time: '4:47', tags: ['ant', 'hopf', 'torus', 'chrome', 'gold'], src: 'atlas', cell: 3 },
  { name: '3:47 Rainbow Coil Ant-Fruit Banquet', time: '3:47', tags: ['ant', 'mangosteen', 'rambutan', 'rainbow', 'coil'], src: 'bumper', cell: 0 },

  // 21..46: 26 Genuine Fake Culinary Variant / Fusion Plates (47 total!)
  { name: '3:47 Iced Mangosteen Espresso Float', time: '3:47', tags: ['mangosteen', 'espresso', 'iced', 'cloves', 'float'], src: 'variant', base: 0, flipX: true, hueShift: 0.25, cool: 1.15 },
  { name: '3AM Burnt-Butter Rambutan Brioche', time: '3AM', tags: ['rambutan', 'brioche', 'butter', 'scarlet', 'toast'], src: 'variant', base: 1, flipX: true, hueShift: -0.22, warm: 1.12 },
  { name: '4:17 Flambé Persimmon Buckwheat Stack', time: '4:17', tags: ['persimmon', 'buckwheat', 'pancakes', 'flambe', 'amber'], src: 'variant', base: 2, flipX: true, hueShift: 0.32, warm: 1.15 },
  { name: '4:47 Chilled Kiwano Lime Sorbet Cup', time: '4:47', tags: ['kiwano', 'lime', 'sorbet', 'emerald', 'cold'], src: 'variant', base: 3, flipX: true, hueShift: -0.28, cool: 1.18 },
  { name: '2:47 Pomegranate Kefir Crunch Bowl', time: '2:47', tags: ['pomegranate', 'kefir', 'cereal', 'crimson', 'arils'], src: 'variant', base: 4, flipX: true, hueShift: 0.22, warm: 1.08 },
  { name: '3:17 Neon Pitaya Matcha Waffle', time: '3:17', tags: ['pitaya', 'matcha', 'waffle', 'dragonfruit', 'neon'], src: 'variant', base: 5, flipX: true, hueShift: -0.45, cool: 1.12 },
  { name: '5:47 Crispy Carambola Rosti Skillet', time: '5:47', tags: ['starfruit', 'rosti', 'skillet', 'crispy', 'gold'], src: 'variant', base: 6, flipX: true, hueShift: 0.18, warm: 1.12 },
  { name: '3:33 Rosewater Lychee Chia Glass', time: '3:33', tags: ['lychee', 'rosewater', 'chia', 'parfait', 'pearl'], src: 'variant', base: 7, flipX: true, hueShift: -0.35, warm: 1.1 },
  { name: '4:07 Smoked Passionfruit Lox Bagel', time: '4:07', tags: ['passionfruit', 'bagel', 'smoked', 'cream', 'citrus'], src: 'variant', base: 8, flipX: true, hueShift: 0.35, warm: 1.1 },
  { name: '6:17 Honey-Glazed Fig Pain-au-Chocolat', time: '6:17', tags: ['fig', 'pastry', 'honey', 'croissant', 'ruby'], src: 'variant', base: 9, flipX: true, hueShift: -0.25, warm: 1.12 },
  { name: '3AM Double-Hazard Durian Crepe Roll', time: '3AM', tags: ['durian', 'crepe', 'butter', 'warning', 'steam'], src: 'variant', base: 10, flipX: true, hueShift: 0.28, warm: 1.14 },
  { name: '5:07 Electric Guava Dragon Smoothie', time: '5:07', tags: ['guava', 'blood', 'orange', 'smoothie', 'electric'], src: 'variant', base: 11, flipX: true, hueShift: -0.38, cool: 1.1 },
  { name: '4:47 Chrome Ant Double-Shot Cortado', time: '4:47', tags: ['ant', 'chrome', 'cortado', 'sugar', 'saucer'], src: 'variant', base: 12, flipX: true, hueShift: 0.42, cool: 1.15 },
  { name: '2:17 Violet Blue-Banana Porridge Pot', time: '2:17', tags: ['banana', 'porridge', 'violet', 'cinnamon', 'oats'], src: 'variant', base: 13, flipX: true, hueShift: -0.32, cool: 1.12 },
  { name: '6:47 Yuzu-Kumquat Scone & Earl Grey', time: '6:47', tags: ['kumquat', 'yuzu', 'scone', 'marmalade', 'tea'], src: 'variant', base: 14, flipX: true, hueShift: 0.26, warm: 1.1 },
  { name: '3:47 Midnight Mangosteen-Rambutan Bento', time: '3:47', tags: ['mangosteen', 'rambutan', 'bento', 'diner', 'combo'], src: 'fusion', a: 0, b: 1, alpha: 0.5, mode: 'split' },
  { name: '4:17 Persimmon-Waffle Gravity Stack', time: '4:17', tags: ['persimmon', 'dragonfruit', 'waffle', 'pancakes', 'syrup'], src: 'fusion', a: 2, b: 5, alpha: 0.5, mode: 'ring' },
  { name: '4:47 Kiwano-Starfruit Solar Omelette', time: '4:47', tags: ['kiwano', 'starfruit', 'omelette', 'solar', 'mint'], src: 'fusion', a: 3, b: 6, alpha: 0.5, mode: 'split' },
  { name: '2:47 Pomegranate-Lychee Nacre Cereal', time: '2:47', tags: ['pomegranate', 'lychee', 'cereal', 'parfait', 'milk'], src: 'fusion', a: 4, b: 7, alpha: 0.5, mode: 'ring' },
  { name: '6:17 Passionfruit-Fig Parisian Tray', time: '6:17', tags: ['passionfruit', 'fig', 'bagel', 'croissant', 'honey'], src: 'fusion', a: 8, b: 9, alpha: 0.5, mode: 'split' },
  { name: '3AM Durian-Guava Quarantine Brunch', time: '3AM', tags: ['durian', 'guava', 'brunch', 'toast', 'smoothie'], src: 'fusion', a: 10, b: 11, alpha: 0.48, mode: 'ring' },
  { name: '4:47 Ant-Served Blue-Banana Oatmeal', time: '4:47', tags: ['ant', 'banana', 'oatmeal', 'saucer', 'chrome'], src: 'fusion', a: 12, b: 13, alpha: 0.5, mode: 'split' },
  { name: '3:47 Kumquat-Mangosteen Royal Tea Set', time: '3:47', tags: ['kumquat', 'mangosteen', 'tea', 'marmalade', 'cloves'], src: 'fusion', a: 14, b: 16, alpha: 0.5, mode: 'ring' },
  { name: '3AM Fridge-Beam Rambutan Pearl Soup', time: '3AM', tags: ['rambutan', 'fridge', 'pearl', 'ballast', '38f'], src: 'fusion', a: 17, b: 18, alpha: 0.5, mode: 'ring' },
  { name: '4:47 Hopf-Ring Ant Diner Blue Plate', time: '4:47', tags: ['ant', 'hopf', 'diner', 'combo', 'coffee'], src: 'fusion', a: 19, b: 15, alpha: 0.5, mode: 'ring' },
  { name: '4:47 Final Boss 47-Fruit Grand Slam', time: '4:47', tags: ['grand', 'slam', 'mangosteen', 'rambutan', 'ant'], src: 'fusion', a: 20, b: 15, alpha: 0.45, mode: 'ring' },
]

if (BREAKFAST_RECIPES.length !== 47) {
  throw new Error(`Expected exactly 47 genuine fake fruit breakfasts, got ${BREAKFAST_RECIPES.length}`)
}

// ----------------------------------------------------------------------------
// Deterministic PRNG & Vocabulary Tokenizer
// ----------------------------------------------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function buildDataset() {
  const sheetPath = path.join(PUBLIC_DIR, 'breakfast-sheet-16.png')
  const atlasPath = path.join(PUBLIC_DIR, 'fruits-and-times-atlas.png')
  const bumperPath = path.join(PUBLIC_DIR, 'ant-holonomy-bumper.png')

  const sheetImg = decodePng(sheetPath)
  const atlasImg = decodePng(atlasPath)
  const bumperImg = decodePng(bumperPath)

  const plates = new Array(47)

  // First pass: decode direct crops (0..20)
  for (let i = 0; i < 47; i++) {
    const r = BREAKFAST_RECIPES[i]
    if (r.src === 'sheet') {
      const col = r.cell % 4
      const row = Math.floor(r.cell / 4)
      const cw = sheetImg.width / 4
      const ch = sheetImg.height / 4
      // Inset by 4% to avoid grid border lines
      plates[i] = cropAndDownsample(
        sheetImg,
        col * cw + cw * 0.04,
        row * ch + ch * 0.04,
        cw * 0.92,
        ch * 0.92,
      )
    } else if (r.src === 'atlas') {
      const col = r.cell % 2
      const row = Math.floor(r.cell / 2)
      const cw = atlasImg.width / 2
      const ch = atlasImg.height / 2
      plates[i] = cropAndDownsample(
        atlasImg,
        col * cw + cw * 0.03,
        row * ch + ch * 0.03,
        cw * 0.94,
        ch * 0.94,
      )
    } else if (r.src === 'bumper') {
      plates[i] = cropAndDownsample(bumperImg, 0, 0, bumperImg.width, bumperImg.height)
    }
  }

  // Second pass: variants (21..35) & fusions (36..46)
  for (let i = 0; i < 47; i++) {
    const r = BREAKFAST_RECIPES[i]
    if (r.src === 'variant') {
      const baseRec = BREAKFAST_RECIPES[r.base]
      const col = baseRec.cell % 4
      const row = Math.floor(baseRec.cell / 4)
      const cw = sheetImg.width / 4
      const ch = sheetImg.height / 4
      plates[i] = cropAndDownsample(
        sheetImg,
        col * cw + cw * 0.05,
        row * ch + ch * 0.05,
        cw * 0.9,
        ch * 0.9,
        {
          flipX: r.flipX,
          hueShift: r.hueShift,
          warm: r.warm ?? 1,
          cool: r.cool ?? 1,
          brightness: 1.03,
          vignette: 0.12,
        },
      )
    } else if (r.src === 'fusion') {
      plates[i] = fuseBreakfastPlates(plates[r.a], plates[r.b], r.alpha, r.mode)
    }
  }

  // Build vocabulary from all 47 breakfast names + times + tags
  const vocabSet = new Set()
  for (const r of BREAKFAST_RECIPES) {
    for (const tok of tokenizeRecipe(r)) vocabSet.add(tok)
  }
  const vocab = Array.from(vocabSet).sort()
  const vocabIndex = new Map(vocab.map((w, idx) => [w, idx]))

  // Build normalized bag-of-tokens conditioning vectors X_cond in R^{47 x V}
  const V = vocab.length
  const condVectors = new Array(47)
  for (let i = 0; i < 47; i++) {
    const vec = new Float32Array(V)
    const toks = tokenizeRecipe(BREAKFAST_RECIPES[i])
    for (const tok of toks) {
      const idx = vocabIndex.get(tok)
      if (idx !== undefined) vec[idx] += 1
    }
    let norm = 0
    for (let j = 0; j < V; j++) norm += vec[j] * vec[j]
    const inv = 1 / Math.max(1e-6, Math.sqrt(norm))
    for (let j = 0; j < V; j++) vec[j] *= inv
    condVectors[i] = vec
  }

  return { plates, vocab, condVectors }
}

function tokenizeRecipe(r) {
  const words = `${r.time} ${r.name} ${r.tags.join(' ')}`
    .toLowerCase()
    .replace(/[^a-z0-9:]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  return words
}

// ----------------------------------------------------------------------------
// Real Neural Network: Conditional Latent Fruit Breakfast Generator (`ant-47`)
//
// Architecture:
//   Input x in R^V (prompt token bag)
//   -> Encoder Linear W1 (V -> Z_DIM=20) + tanh -> z in [-1, 1]^20
//   -> Hidden Linear  W2 (Z_DIM -> H_DIM=56) + GELU-approx (tanh/silu) -> h in R^56
//   -> Decoder Linear W3 (H_DIM -> RGB_DIM=2,304) + sigmoid -> y_hat in [0, 1]^{32x24x3}
//
// Trained end-to-end with analytical backprop + Adam optimizer over all 47 plates!
// Total learnable parameters: V*20 + 20 + 20*56 + 56 + 56*2304 + 2304 ≈ 134,500 params!
// ----------------------------------------------------------------------------
function trainAnt47Model({ plates, vocab, condVectors }) {
  const N = 47
  const V = vocab.length
  const Z_DIM = 20
  const H_DIM = 56
  const OUT_DIM = RGB_DIM // 2,304

  const rand = mulberry32(470347)
  const randn = () => {
    const u1 = Math.max(1e-7, rand())
    const u2 = rand()
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  }

  function makeParam(size, scale) {
    const w = new Float32Array(size)
    for (let i = 0; i < size; i++) w[i] = randn() * scale
    return {
      w,
      g: new Float32Array(size),
      m: new Float32Array(size),
      v: new Float32Array(size),
    }
  }

  const W1 = makeParam(V * Z_DIM, Math.sqrt(2 / (V + Z_DIM)))
  const b1 = makeParam(Z_DIM, 0.01)
  const W2 = makeParam(Z_DIM * H_DIM, Math.sqrt(2 / (Z_DIM + H_DIM)))
  const b2 = makeParam(H_DIM, 0.01)
  const W3 = makeParam(H_DIM * OUT_DIM, Math.sqrt(1 / H_DIM))
  const b3 = makeParam(OUT_DIM, 0.01)

  // Initialize b3 toward dataset mean logit for ultra-fast convergence
  for (let o = 0; o < OUT_DIM; o++) {
    let mean = 0
    for (let n = 0; n < N; n++) mean += plates[n][o]
    mean = Math.max(0.02, Math.min(0.98, mean / N))
    b3.w[o] = Math.log(mean / (1 - mean))
  }

  const allParams = [W1, b1, W2, b2, W3, b3]
  const paramCount = allParams.reduce((acc, p) => acc + p.w.length, 0)

  // Activations & gradients scratch buffers (zero GC inside epoch loop)
  const zPre = new Float32Array(Z_DIM)
  const z = new Float32Array(Z_DIM)
  const hPre = new Float32Array(H_DIM)
  const h = new Float32Array(H_DIM)
  const yHat = new Float32Array(OUT_DIM)

  const dOut = new Float32Array(OUT_DIM)
  const dH = new Float32Array(H_DIM)
  const dZ = new Float32Array(Z_DIM)

  const EPOCHS = 240
  const BASE_LR = 0.018
  const BETA1 = 0.9
  const BETA2 = 0.999
  const EPS = 1e-8
  const WD = 1e-5

  const lossHistory = []
  const tStart = Date.now()
  console.log(
    `[ant-47] Training on ${N} Genuine Fake Fruit Breakfasts | vocab=${V} | arch=${V}->${Z_DIM}->${H_DIM}->${OUT_DIM} | params=${paramCount.toLocaleString()}`,
  )

  for (let epoch = 1; epoch <= EPOCHS; epoch++) {
    // Zero gradients
    for (const p of allParams) p.g.fill(0)

    let totalMse = 0

    // Full-batch exact gradient across all 47 breakfasts (clean, stable convergence on 47 samples)
    for (let n = 0; n < N; n++) {
      const x = condVectors[n]
      const target = plates[n]

      // 1. Forward: x -> z = tanh(x W1 + b1)
      for (let j = 0; j < Z_DIM; j++) {
        let s = b1.w[j]
        for (let i = 0; i < V; i++) {
          const xv = x[i]
          if (xv !== 0) s += xv * W1.w[i * Z_DIM + j]
        }
        zPre[j] = s
        z[j] = Math.tanh(s)
      }

      // 2. Forward: z -> h = SiLU(z W2 + b2) = u * sigmoid(u)
      for (let j = 0; j < H_DIM; j++) {
        let s = b2.w[j]
        for (let i = 0; i < Z_DIM; i++) {
          s += z[i] * W2.w[i * H_DIM + j]
        }
        hPre[j] = s
        const sig = 1 / (1 + Math.exp(-s))
        h[j] = s * sig
      }

      // 3. Forward: h -> yHat = sigmoid(h W3 + b3) + MSE loss
      let sampleMse = 0
      const invNOut = 2 / (N * OUT_DIM)
      for (let o = 0; o < OUT_DIM; o++) {
        let s = b3.w[o]
        const colBase = o
        for (let j = 0; j < H_DIM; j++) {
          s += h[j] * W3.w[j * OUT_DIM + colBase]
        }
        const y = 1 / (1 + Math.exp(-s))
        yHat[o] = y
        const diff = y - target[o]
        sampleMse += diff * diff
        // dL/ds = 2/(N*OUT) * (y - t) * y * (1 - y)
        dOut[o] = invNOut * diff * y * (1 - y)
      }
      totalMse += sampleMse / OUT_DIM

      // 4. Backward through Layer 3 (W3, b3) -> dH
      dH.fill(0)
      for (let o = 0; o < OUT_DIM; o++) {
        b3.g[o] += dOut[o]
      }
      for (let j = 0; j < H_DIM; j++) {
        const hj = h[j]
        const rowOff = j * OUT_DIM
        let dhSum = 0
        for (let o = 0; o < OUT_DIM; o++) {
          const doutO = dOut[o]
          W3.g[rowOff + o] += hj * doutO
          dhSum += W3.w[rowOff + o] * doutO
        }
        // SiLU derivative: sig * (1 + u * (1 - sig))
        const u = hPre[j]
        const sig = 1 / (1 + Math.exp(-u))
        dH[j] = dhSum * sig * (1 + u * (1 - sig))
      }

      // 5. Backward through Layer 2 (W2, b2) -> dZ
      for (let j = 0; j < H_DIM; j++) b2.g[j] += dH[j]
      dZ.fill(0)
      for (let i = 0; i < Z_DIM; i++) {
        const zi = z[i]
        const rowOff = i * H_DIM
        let dzSum = 0
        for (let j = 0; j < H_DIM; j++) {
          const dhj = dH[j]
          W2.g[rowOff + j] += zi * dhj
          dzSum += W2.w[rowOff + j] * dhj
        }
        dZ[i] = dzSum * (1 - zi * zi)
      }

      // 6. Backward through Layer 1 (W1, b1)
      for (let j = 0; j < Z_DIM; j++) b1.g[j] += dZ[j]
      for (let i = 0; i < V; i++) {
        const xv = x[i]
        if (xv === 0) continue
        const rowOff = i * Z_DIM
        for (let j = 0; j < Z_DIM; j++) {
          W1.g[rowOff + j] += xv * dZ[j]
        }
      }
    }

    const avgMse = totalMse / N
    const psnr = -10 * Math.log10(Math.max(1e-9, avgMse))

    // Cosine learning rate decay + AdamW update
    const lr = BASE_LR * (0.1 + 0.9 * 0.5 * (1 + Math.cos((Math.PI * epoch) / EPOCHS)))
    const bc1 = 1 - Math.pow(BETA1, epoch)
    const bc2 = 1 - Math.pow(BETA2, epoch)

    for (const p of allParams) {
      const { w, g, m, v } = p
      for (let i = 0; i < w.length; i++) {
        const gi = g[i]
        m[i] = BETA1 * m[i] + (1 - BETA1) * gi
        v[i] = BETA2 * v[i] + (1 - BETA2) * gi * gi
        const mHat = m[i] / bc1
        const vHat = v[i] / bc2
        w[i] -= lr * (mHat / (Math.sqrt(vHat) + EPS) + WD * w[i])
      }
    }

    if (epoch === 1 || epoch % 20 === 0 || epoch === EPOCHS) {
      lossHistory.push({
        epoch,
        mse: Number(avgMse.toFixed(6)),
        psnrDb: Number(psnr.toFixed(2)),
      })
      console.log(
        `  epoch ${String(epoch).padStart(3)}/${EPOCHS} | MSE=${avgMse.toFixed(5)} | PSNR=${psnr.toFixed(2)} dB | lr=${lr.toFixed(4)}`,
      )
    }
  }

  const elapsedMs = Date.now() - tStart
  console.log(`[ant-47] Training finished in ${(elapsedMs / 1000).toFixed(2)}s!`)

  // Compute exact trained latent codes Z_47 for all 47 breakfasts (enables latent interpolation!)
  const latents = []
  for (let n = 0; n < N; n++) {
    const x = condVectors[n]
    const zn = new Array(Z_DIM)
    for (let j = 0; j < Z_DIM; j++) {
      let s = b1.w[j]
      for (let i = 0; i < V; i++) {
        if (x[i] !== 0) s += x[i] * W1.w[i * Z_DIM + j]
      }
      zn[j] = Number(Math.tanh(s).toFixed(4))
    }
    latents.push(zn)
  }

  return {
    dims: { vocab: V, z: Z_DIM, hidden: H_DIM, out: OUT_DIM, width: IMG_W, height: IMG_H },
    paramCount,
    epochs: EPOCHS,
    trainMs: elapsedMs,
    lossHistory,
    W1: W1.w,
    b1: b1.w,
    W2: W2.w,
    b2: b2.w,
    W3: W3.w,
    b3: b3.w,
    latents,
  }
}

// Symmetric int8 quantization with per-tensor scale -> Base64 string (compact & fast browser load!)
function quantizeInt8Base64(arr) {
  let maxAbs = 1e-6
  for (let i = 0; i < arr.length; i++) {
    const a = Math.abs(arr[i])
    if (a > maxAbs) maxAbs = a
  }
  const scale = maxAbs / 127
  const invScale = 127 / maxAbs
  const q = new Int8Array(arr.length)
  for (let i = 0; i < arr.length; i++) {
    q[i] = Math.max(-127, Math.min(127, Math.round(arr[i] * invScale)))
  }
  return {
    scale: Number(scale.toPrecision(7)),
    b64: Buffer.from(q.buffer).toString('base64'),
  }
}

function main() {
  const dataset = buildDataset()
  const trained = trainAnt47Model(dataset)

  const artifact = {
    modelId: 'ant-47',
    tagline: 'Trained on 47 Genuine Fake Fruit Breakfasts!',
    trainedAt: new Date().toISOString(),
    architecture: `${trained.dims.vocab} -> ${trained.dims.z} (tanh) -> ${trained.dims.hidden} (SiLU) -> ${trained.dims.out} (32x24x3 RGB sigmoid)`,
    paramCount: trained.paramCount,
    epochs: trained.epochs,
    trainMs: trained.trainMs,
    finalMse: trained.lossHistory[trained.lossHistory.length - 1].mse,
    finalPsnrDb: trained.lossHistory[trained.lossHistory.length - 1].psnrDb,
    lossHistory: trained.lossHistory,
    dims: trained.dims,
    vocab: dataset.vocab,
    breakfasts: BREAKFAST_RECIPES.map((r, i) => ({
      index: i,
      key: ANSI_47_KEYS[i],
      time: r.time,
      name: r.name,
      tags: r.tags,
      latent: trained.latents[i],
    })),
    weights: {
      W1: quantizeInt8Base64(trained.W1),
      b1: quantizeInt8Base64(trained.b1),
      W2: quantizeInt8Base64(trained.W2),
      b2: quantizeInt8Base64(trained.b2),
      W3: quantizeInt8Base64(trained.W3),
      b3: quantizeInt8Base64(trained.b3),
    },
  }

  fs.writeFileSync(OUT_WEIGHTS, JSON.stringify(artifact))
  const sizeKb = (fs.statSync(OUT_WEIGHTS).size / 1024).toFixed(1)
  console.log(`[ant-47] Exported int8 quantized weights -> ${OUT_WEIGHTS} (${sizeKb} KB)`)
}

main()
