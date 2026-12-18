import type { RainHarp } from './cradle/harp'

// The R3F root commits independently of the React DOM tuner.
export const glass = {
  channel: -1,
  capture: null as null | (() => Promise<unknown>),
  frame: null as null | { channel: number; canvas: HTMLCanvasElement; harp: RainHarp | null },
  marks: new Map<'you' | 'agent', { channel: number; x: number; y: number; until: number }>(),
}

export function mark(who: 'you' | 'agent', x: number, y: number) {
  glass.marks.set(who, { channel: glass.channel, x, y, until: performance.now() + 5000 })
}

// Same-tab session controls. Only the viewer changes these preferences.
export const collaboration = new EventTarget()
export const session = { ready: false, paused: false, pointing: false }

export function updateSession(change: Partial<typeof session>) {
  Object.assign(session, change)
  collaboration.dispatchEvent(new Event('change'))
}
