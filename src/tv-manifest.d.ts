declare module 'virtual:tv-manifest' {
  export interface ShowManifestEntry {
    slug: string
    title: string
    episode?: string
    channel?: number
  }
  export interface MovieManifestEntry {
    slug: string
    title: string
    minutes: number
  }
  export const shows: readonly ShowManifestEntry[]
  export const movies: readonly MovieManifestEntry[]
}
