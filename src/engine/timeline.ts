import { shotsOf } from './camera.ts'
import { cueSeconds, type Show } from './showScript.ts'

// Use measured speech lengths when present and the guide estimate for unmeasured tapes.
export function timeline(show: Show) {
  const starts = [0]
  for (const cue of show.cues) {
    starts.push(starts[starts.length - 1] + cueSeconds(cue))
  }
  return starts
}

export function locate(show: Show, starts: number[], seconds: number, shots = shotsOf(show.cues)) {
  const time = Math.max(0, Math.min(seconds, starts[starts.length - 1] - 0.001))
  let set = show.set, cast = show.opening ?? Object.keys(show.cast)
  let i = 0
  for (; i < show.cues.length; i++) {
    const cue = show.cues[i]
    if (cue.do === 'set') {
      set = cue.name
      cast = cue.cast
    }
    if (starts[i + 1] > time) break
  }
  return { i, offset: time - starts[i], set, cast, shot: shots[i] ?? 'wide' }
}
