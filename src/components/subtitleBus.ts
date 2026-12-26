import type { Show } from '../engine/showScript'

// Bind the crossing to the actual lines so voice lengths, pause and seeking
// all move the bus and the caption together. Other broadcasts have no road.
export function busCrossing(show: Show, starts: number[], time: number) {
  if (show.episode !== 'S1E7 The Sky Has Been Patched' || show.title !== 'TECHNICALLY BEARS') return
  const from = show.cues.findIndex(c => c.do === 'say' && c.text.startsWith('All right, little bus'))
  const end = show.cues.findIndex(c => c.do === 'say' && c.text.startsWith('small house'))
  if (from < 0 || end <= from || time < starts[from] || time >= starts[end + 1]) return
  return Math.round(-88 + 744 * (time - starts[from]) / (starts[end + 1] - starts[from]))
}

export function drawBus(c: CanvasRenderingContext2D, x: number, road: number) {
  c.save()
  c.fillStyle = '#1c1839'
  c.fillRect(0, road - 9, 640, 9)
  c.fillStyle = '#fdd976'
  for (let i = 0; i < 640; i += 28) c.fillRect(i, road - 5, 16, 2)
  c.translate(x, road - 6)
  c.fillStyle = '#231733'
  c.beginPath()
  c.roundRect(0, -40, 84, 35, 8)
  c.fill()
  c.fillStyle = '#ffae29'
  c.beginPath()
  c.roundRect(2, -38, 80, 31, 6)
  c.fill()
  c.fillStyle = '#bd3921'
  c.fillRect(2, -17, 80, 4)
  for (let i = 6; i <= 66; i += 15) {
    c.fillStyle = '#332559'
    c.fillRect(i, -33, 12, 14)
    c.fillStyle = '#fff8b1'
    c.fillRect(i + 2, -25, 2, 3)
    c.fillRect(i + 7, -25, 2, 3)
  }
  for (const i of [17, 64]) {
    c.fillStyle = '#120d23'
    c.beginPath()
    c.arc(i, -7, 8, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#fae4b7'
    c.fillRect(i - 3, -10, 6, 6)
  }
  c.fillStyle = '#fffdbf'
  c.fillRect(78, -16, 7, 6)
  c.restore()
}
