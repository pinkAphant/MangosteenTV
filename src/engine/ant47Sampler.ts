import type { Ant47BreakfastEntry } from './ant47Model'

// A Gaussian fitted to the menu's 20-dimensional codes. Sampling in the
// span of the centered rows keeps correlations between ingredients intact.
// Xᵀg / sqrt(n-1) has covariance XᵀX / (n-1) for independent normal g.
export class PlateSampler {
  private readonly mean: Float32Array
  private readonly rows: Float32Array[]

  constructor(plates: Ant47BreakfastEntry[]) {
    const mean = this.mean = new Float32Array(plates[0].latent.length)
    for (const { latent } of plates) {
      for (let i = 0; i < mean.length; i++) mean[i] += latent[i] / plates.length
    }
    const scale = 1 / Math.sqrt(plates.length - 1)
    this.rows = plates.map(({ latent }) =>
      Float32Array.from(latent, (value, i) => (value - mean[i]) * scale))
  }

  sample(parent?: Float32Array, variation = 1): Float32Array {
    const z = this.mean.slice()
    if (parent) {
      const inherited = Math.sqrt(1 - variation * variation)
      for (let i = 0; i < z.length; i++) z[i] += inherited * (parent[i] - this.mean[i])
    }
    for (const row of this.rows) {
      const g = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random())
      for (let i = 0; i < z.length; i++) z[i] += variation * g * row[i]
    }
    for (let i = 0; i < z.length; i++) z[i] = Math.max(-1, Math.min(1, z[i]))
    return z
  }
}
