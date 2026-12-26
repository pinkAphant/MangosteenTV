// Shared by the offline trainer and the TV. Images are reduced from 32x24
// to 8x6 RGB and centered per frame to ignore the station's overall exposure.
export function imageInput(pixels: ArrayLike<number>, stride: 3 | 4) {
  const x = new Float32Array(8 * 6 * 3)
  let mean = 0
  for (let p = 0; p < 32 * 24; p++) {
    const cell = (Math.floor(p / 128) * 8 + Math.floor((p % 32) / 4)) * 3
    for (let c = 0; c < 3; c++) {
      const value = pixels[p * stride + c]
      mean += value
      x[cell + c] += value / 16
    }
  }
  mean /= 32 * 24 * 3
  let norm = 0
  for (let i = 0; i < x.length; i++) {
    x[i] -= mean
    norm += x[i] ** 2
  }
  const scale = 5 / Math.max(Math.sqrt(norm), 1e-6)
  for (let i = 0; i < x.length; i++) x[i] *= scale
  return x
}

// Three preceding letters plus the meal's 20 latent activations. Zero
// doubles as left padding and an end-of-word token.
export const alphabet = '.ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export function letterInput(word: string, latent: ArrayLike<number>) {
  const x = new Float32Array(3 * alphabet.length + 20)
  for (let i = 0; i < 3; i++) {
    const letter = word[word.length - i - 1] ?? '.'
    x[i * alphabet.length + alphabet.indexOf(letter)] = 1
  }
  for (let i = 0; i < 20; i++) x[3 * alphabet.length + i] = latent[i] * 0.24
  return x
}

export interface Net {
  w: Float32Array
  b: Float32Array
  out: Float32Array
  bias: Float32Array
}

export function forward(net: Net, input: Float32Array, hidden: Float32Array, scores: Float32Array) {
  hidden.set(net.b)
  for (let i = 0; i < input.length; i++) {
    if (!input[i]) continue
    for (let j = 0; j < hidden.length; j++) hidden[j] += input[i] * net.w[i * hidden.length + j]
  }
  scores.set(net.bias)
  for (let j = 0; j < hidden.length; j++) {
    hidden[j] = Math.tanh(hidden[j])
    for (let k = 0; k < scores.length; k++) scores[k] += hidden[j] * net.out[j * scores.length + k]
  }
  return scores
}
