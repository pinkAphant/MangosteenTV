import { cueSeconds, type Cue } from './showScript.ts'

// Works out one shot per cue from the script alone, so playing, seeking and testing always agree.
//
//   auto   the camera runs itself for the rest of the show
//   wide   everyone, until the next camera cue or scene
//   <id>   one puppet, until the next camera cue or scene
//
// On auto a scene opens wide, then each turn gets a close-up of whoever has it.
// Effects and turns too quick to read play wide, and a long speech breaks to a wide now and then.
const GLANCE = 1.5
const SETTLE = 2
const LINGER = 12

// A viewer can override the framing without changing the tape or its timing.
export function shotsOf(cues: readonly Cue[], followSpeaker = false): string[] {
  let home = followSpeaker ? 'auto' : 'wide', mode = home, shot = 'wide', held = 0
  return cues.map((cue, i) => {
    const last = shot
    if (cue.do === 'set') (mode = home, shot = 'wide', held = 0)
    else if (cue.do === 'cam' && !followSpeaker) {
      mode = cue.shot
      if (mode === 'auto') home = mode
      else shot = mode
    } else if (mode === 'auto') {
      const who = 'who' in cue ? cue.who : ''
      if (cue.do === 'fx' || cue.do === 'title' || (who === shot && held >= LINGER)) shot = 'wide'
      else if (who && who !== shot && (shot !== 'wide' || held >= SETTLE)) shot = quick(cues, i, who, followSpeaker) ? 'wide' : who
    }
    if (shot !== last) held = 0
    held += cueSeconds(cue)
    return shot
  })
}

// Whether the turn starting here is spoken and over in a glance. A silent reaction always earns its close-up.
function quick(cues: readonly Cue[], i: number, who: string, followSpeaker: boolean) {
  let seconds = 0, spoken = false
  for (; i < cues.length; i++) {
    const cue = cues[i]
    if (followSpeaker && cue.do === 'cam' && !cue.hold) continue
    if (!('who' in cue) || cue.who !== who) break
    seconds += cueSeconds(cue)
    spoken ||= cue.do === 'say'
  }
  return spoken && seconds < GLANCE
}
