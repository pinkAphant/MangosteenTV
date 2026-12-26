import type { makeRenderer } from './view.ts'

// Fit the predicted proportions in the same calibrated two camera views.
// The base width comes from the user and sets the absolute scale.
export function refine(
  canvas: HTMLCanvasElement,
  seed: string,
  render: ReturnType<typeof makeRenderer>['render'],
) {
  const { width, height } = canvas
  const pixels = (c: HTMLCanvasElement) =>
    c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, width, height).data
  const input = pixels(canvas)
  const rows = seed.split('\n').map((line) => line.split(' '))
  const recipe = () => rows.map((row) => row.join(' ')).join('\n')
  const error = () => {
    const candidate = pixels(render(recipe()))
    let sum = 0
    for (let i = 0; i < input.length; i += 4) {
      sum +=
        Math.abs(input[i] - candidate[i]) +
        Math.abs(input[i + 1] - candidate[i + 1]) +
        Math.abs(input[i + 2] - candidate[i + 2])
    }
    return sum
  }
  let best = error()
  const base = Number(rows[0][2])
  // A ball has no remaining shape parameters after fixing width. Compare
  // that silhouette too, since a foreshortened circular rim can fool the net.
  let ballLoss = Infinity
  const ball = ['ball', rows[0][1], String(base)]
  if (rows.length === 1 && rows[0][0] !== 'ball') {
    const predicted = rows[0]
    rows[0] = ball
    ballLoss = error()
    rows[0] = predicted
    if (ballLoss === 0) return ball.join(' ')
  }
  for (const fraction of [0.12, 0.06, 0.03, 0.015, 0.01]) {
    if (!best) break
    const step = Math.max(1, Math.round(base * fraction))
    for (const [layer, row] of rows.entries()) {
      for (let i = layer === 0 ? 3 : 2; i < row.length; i++) {
        const current = Number(row[i])
        const max = i === 2 ? base : i === 4 && row[0] === 'washer' ? base - 1 : 999
        let winner = current
        for (const next of [current - step, current + step]) {
          if (next < 1 || next > max) continue
          row[i] = String(next)
          const loss = error()
          if (loss < best) {
            best = loss
            winner = next
          }
        }
        row[i] = String(winner)
      }
    }
  }
  return ballLoss < best ? ball.join(' ') : recipe()
}
