// Stateless random access to the on-air program. A TV may join at any time.
// A stride coprime to the deck size visits every story once before reruns.
function gcd(a: number, b: number): number {
  while (b) {
    const r = a % b
    a = b
    b = r
  }
  return a
}

export function mix(value: number): number {
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d)
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b)
  return (value ^ (value >>> 16)) >>> 0
}

export function programIndex(seed: number, channel: number, slot: number, count: number) {
  if (count <= 1) return 0
  const key = mix(Math.imul(seed, channel * 2 + 1))
  // Keep an anchor at the season boundary so the finale cannot repeat as the opener.
  const season = Math.floor(slot / count)
  let stride = 1 + (mix(key ^ season) % (count - 1))
  while (gcd(stride, count) !== 1) stride++
  return (key % count + (slot % count) * stride) % count
}
