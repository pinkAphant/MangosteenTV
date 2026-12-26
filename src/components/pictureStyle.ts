import { signal } from '@preact/signals-core'

export type PictureStyle = '3d' | 'pixel'

// Watch, picture and studio describe the camera. Keep those links working
// even when a viewer asks for a particular style on the glass.
export function readPictureStyle(params: URLSearchParams): PictureStyle {
  return (params.get('renderer') ?? params.get('view')) === 'pixel' ? 'pixel' : '3d'
}

export const pictureStyleSignal = signal<PictureStyle>(
  readPictureStyle(new URLSearchParams(window.location.search)),
)

export const getPictureStyle = (): PictureStyle => pictureStyleSignal.peek()

export function subscribePictureStyle(listener: () => void): () => void {
  let initialized = false
  return pictureStyleSignal.subscribe(() => {
    if (!initialized) {
      initialized = true
      return
    }
    listener()
  })
}

export function setPictureStyle(next: PictureStyle) {
  if (next === pictureStyleSignal.peek()) return
  const url = new URL(window.location.href)
  const view = url.searchParams.get('view')
  if (view === 'picture' || view === 'studio' || view === 'watch') {
    url.searchParams.set('renderer', next)
  } else {
    url.searchParams.delete('renderer')
    url.searchParams.set('view', next)
  }
  window.history.replaceState(window.history.state, '', url)
  pictureStyleSignal.value = next
}

// A handoff applies once, to the exact episode requested. Never carry a
// previous second into the next movie, a different station, or a draft.
export function readHandoff(params: URLSearchParams, slug: string | undefined) {
  if (!slug || params.has('draft') || params.get('show') !== slug) return
  if (!params.has('t') && !params.has('paused')) return
  const t = Number(params.get('t'))
  return { time: Number.isFinite(t) && t > 0 ? t : 0, paused: params.get('paused') === '1' }
}
