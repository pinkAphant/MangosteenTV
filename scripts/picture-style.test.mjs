// Run with node --test scripts/picture-style.test.mjs. No WebGL context needed.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { validateMovie, validateShow } from '../src/engine/showScript.ts'
import { timeline, locate } from '../src/engine/timeline.ts'

const location = new URL('https://studio.example/?show=bone-election&view=3d&t=24.25&paused=1')
globalThis.window = {
  location,
  history: { state: {}, replaceState(_state, _title, url) { location.href = url.href } },
}
const { readHandoff, setPictureStyle, getPictureStyle, subscribePictureStyle } =
  await import('../src/components/pictureStyle.ts')

test('the switch preserves the requested episode and camera', () => {
  const seen = []
  const unsubscribe = subscribePictureStyle(() => seen.push(getPictureStyle()))
  setPictureStyle('pixel')
  setPictureStyle('pixel')
  assert.equal(location.searchParams.get('view'), 'pixel')
  assert.equal(location.searchParams.get('show'), 'bone-election')
  assert.deepEqual(readHandoff(location.searchParams, 'bone-election'), { time: 24.25, paused: true })
  assert.equal(readHandoff(location.searchParams, 'different-episode'), undefined)
  location.searchParams.set('view', 'picture')
  setPictureStyle('3d')
  assert.equal(location.searchParams.get('view'), 'picture')
  assert.equal(location.searchParams.get('renderer'), '3d')
  unsubscribe()
  assert.deepEqual(seen, ['pixel', '3d'])
})

test('movie handoff and invalid or draft links', () => {
  const query = new URLSearchParams('show=a-quiet-march&channel=35&t=255')
  assert.deepEqual(readHandoff(query, 'a-quiet-march'), { time: 255, paused: false })
  for (const bad of ['-1', 'Infinity', 'oops']) {
    query.set('t', bad)
    assert.equal(readHandoff(query, 'a-quiet-march').time, 0)
  }
  query.set('draft', '1')
  assert.equal(readHandoff(query, 'a-quiet-march'), undefined)
})

test('pixel art paints episode and film cues from the studio stage without changing the script', async () => {
  let atlas = 0, sprites = 0
  const ctx = {
    resetTransform() {}, clearRect() {}, translate() {}, scale() {}, fillRect() {},
    drawImage(source, ...coords) {
      assert.ok(coords.every(Number.isFinite))
      if (source instanceof Image) atlas++
      else sprites++
    },
  }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  globalThis.Image = class { naturalWidth = 1448; naturalHeight = 1086 }
  const { getPixelSets, paintPixel } = await import('../src/components/pixelArt.ts')
  const asset = readFileSync(new URL('../public' + getPixelSets().src, import.meta.url))
  assert.equal(asset.toString('ascii', 8, 12), 'WEBP')
  const read = path => JSON.parse(readFileSync(new URL('../src/' + path + '.json', import.meta.url)))
  for (const show of [validateShow(read('shows/bone-election')), validateMovie(read('movies/a-quiet-march'))]) {
    const before = structuredClone(show)
    const starts = timeline(show)
    const lines = show.cues.filter(c => c.do === 'say').length
    atlas = sprites = 0
    for (const [i, cue] of show.cues.entries()) {
      if (starts[i] === starts[i + 1]) continue
      const time = (starts[i] + starts[i + 1]) / 2
      const frame = locate(show, starts, time)
      paintPixel(ctx, show, { ...frame, mouthOpen: cue.do === 'say' }, cue, time, frame.offset)
    }
    assert.ok(atlas >= lines && sprites >= lines && lines > 0)
    assert.deepEqual(structuredClone(show), before)
  }
})
