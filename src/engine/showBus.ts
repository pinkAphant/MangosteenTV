import { scriptFromBrief, validateShow, type Show } from './showScript'

// Shared by the puppet channels, the agent tools and same-page scripts.
export const puppetState = {
  writer: '', line: '', show: '', cue: 0, speaker: '', mouthOpen: false, voice: '', rerolls: 0, buffer: '640x480',
}

export const showBus = { pending: null as Show | null }

// Queue an episode for CH 45. A string is a one-line brief ("dogs and bugs: fight over a
// snack"); an object is a full mangosteen-show/1 script.
export function playShow(input: unknown, seed = Date.now() >>> 0): Show {
  const show = typeof input === 'string' ? scriptFromBrief(input, seed) : validateShow(input)
  showBus.pending = show
  return show
}

if (typeof window !== 'undefined') {
  Object.assign(window as object, {
    __puppetState: puppetState,
    mangosteenShow: { play: playShow },
  })
}
