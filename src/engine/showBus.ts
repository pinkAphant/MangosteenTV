import { signal } from '@preact/signals-core'
import { MOVIE_FORMAT, scriptFromBrief, validateMovie, validateShow, type Show } from './showScript'

export const puppetState = {
  slug: '', emoji: '', set: '', cast: [] as string[], shot: 'wide', action: '', writer: '', line: '', show: '', cue: 0, speaker: '', mouthOpen: false, voice: '', buffer: '640x480',
}

export const programTitleSignal = signal('')

export function setProgramTitle(title: string) {
  puppetState.show = title
  programTitleSignal.value = title
}

// Address the specific station so an outgoing player cannot consume a pick during channel switches.
export const showBus = {
  pending: null as Show | null,
  tune: null as { readonly channel: number; readonly slug: string } | null,
}

export function playShow(input: unknown, seed = Date.now() >>> 0): Show {
  const show = typeof input === 'string' ? scriptFromBrief(input, seed) :
    input && typeof input === 'object' && 'format' in input && input.format === MOVIE_FORMAT ?
      validateMovie(input) : validateShow(input)
  showBus.pending = show
  return show
}

if (typeof window !== 'undefined') {
  Object.assign(window as object, { __puppetState: puppetState, mangosteenShow: { play: playShow } })
}

export const playback = {
  ready: false,
  time: 0, duration: 0, paused: false,
  followSpeaker: false,
  setFollowSpeaker: undefined as undefined | ((enabled: boolean) => void),
  pause: undefined as undefined | ((paused: boolean) => void),
  skip: undefined as undefined | ((direction: number) => void),
  seek: undefined as undefined | ((seconds: number) => void),
}
