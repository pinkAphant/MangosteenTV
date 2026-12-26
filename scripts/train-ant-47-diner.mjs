// npm run train:diner (Node 22.6+). Reuses the original PNG crops and
// latent coordinates without overwriting the existing image generator.
import { readFileSync, writeFileSync } from 'node:fs'
import { buildDataset, mulberry32, quantizeInt8Base64 } from './train-ant-47.mjs'
import { imageInput, letterInput, alphabet, forward } from '../src/engine/ant47DinerNet.ts'

const rand = mulberry32(470041)
const { plates } = buildDataset()
const { breakfasts } = JSON.parse(readFileSync(new URL('../public/ant-47.weights.json', import.meta.url)))
const images = []
const letters = []
for (const { index, name, tags, latent } of breakfasts) {
  images.push([imageInput(plates[index], 3), index])
  const words = [name, ...tags].join(' ').normalize('NFD').toUpperCase().match(/[A-Z]{3,}/g)
  for (const word of new Set(words)) {
    for (let i = 0; i <= word.length; i++) {
      letters.push([letterInput(word.slice(0, i), latent), alphabet.indexOf(word[i] ?? '.')])
    }
  }
}

// Online SGD, cross entropy. Both networks share the exact browser forward pass.
function train(samples, width, classes, epochs, rate) {
  const matrix = (n, m) => Float32Array.from({ length: n * m }, () =>
    (rand() * 2 - 1) * Math.sqrt(6 / (n + m)))
  const net = {
    w: matrix(samples[0][0].length, width), b: new Float32Array(width),
    out: matrix(width, classes), bias: new Float32Array(classes),
  }
  const hidden = new Float32Array(width)
  const scores = new Float32Array(classes)
  const delta = new Float32Array(width)
  let loss
  for (let epoch = 0; epoch < epochs; epoch++) {
    const lr = rate * (1 - 0.9 * epoch / epochs)
    loss = 0
    for (let n = samples.length - 1; n >= 0; n--) {
      const pick = Math.floor(rand() * (n + 1))
      const [x, label] = samples[pick]
      samples[pick] = samples[n]
      samples[n] = [x, label]
      forward(net, x, hidden, scores)
      let total = 0
      for (let k = 0; k < classes; k++) total += scores[k] = Math.exp(scores[k])
      loss -= Math.log(scores[label] / total)
      for (let k = 0; k < classes; k++) {
        scores[k] = scores[k] / total - Number(k === label)
        net.bias[k] -= lr * scores[k]
      }
      for (let j = 0; j < width; j++) {
        let d = 0
        for (let k = 0; k < classes; k++) {
          const at = j * classes + k
          d += scores[k] * net.out[at]
          net.out[at] -= lr * scores[k] * hidden[j]
        }
        delta[j] = lr * d * (1 - hidden[j] ** 2)
        net.b[j] -= delta[j]
      }
      for (let i = 0; i < x.length; i++) {
        if (!x[i]) continue
        for (let j = 0; j < width; j++) net.w[i * width + j] -= x[i] * delta[j]
      }
    }
  }
  const packed = {}
  for (const [key, values] of Object.entries(net)) {
    const tensor = packed[key] = quantizeInt8Base64(values)
    const bytes = new Int8Array(Buffer.from(tensor.b64, 'base64'))
    net[key] = Float32Array.from(bytes, b => b * tensor.scale)
  }
  let correct = 0
  for (const [x, label] of samples) {
    forward(net, x, hidden, scores)
    if (scores.indexOf(Math.max(...scores)) === label) correct++
  }
  console.log('Training loss', (loss / samples.length).toFixed(4), 'int8 training accuracy', correct, '/', samples.length)
  return packed
}

const vision = train(images, 64, breakfasts.length, 260, 0.055)
const spelling = train(letters, 64, alphabet.length, 45, 0.045)
writeFileSync(new URL('../src/engine/ant47Diner.weights.json', import.meta.url), JSON.stringify({ vision, spelling }))
