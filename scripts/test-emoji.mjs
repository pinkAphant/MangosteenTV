import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { scriptFromBrief, validateShow, LOOKS, SETS, MOVIE_FORMAT } from '../src/engine/showScript.ts'
import { groups, snacks, emojiKeys, animals, places, plots } from '../src/engine/emojiStory.ts'
import { timeline, locate } from '../src/engine/timeline.ts'
import { validateKhrGlb } from '@khr3/core/glb'
import { readFile } from 'node:fs/promises'

import { price } from '../src/engine/episodeCost.ts'
assert(Math.abs(price({ model: 'glm-5p3-flash', input: 100, cached: 50, output: 100 }) - 0.000059) < 1e-12)
assert.equal(scriptFromBrief('🍬').set, 'candyworks')
assert.equal(scriptFromBrief('🥕').set, 'greenhouse')
const sample = '🦝🐸🍕🚀🌕'
const story = scriptFromBrief(sample)
const feature = scriptFromBrief('🎬' + sample)
const scenes = (show) => show.cues.filter((c) => c.do === 'set').map((c) => c.name)
assert.deepEqual(new Set(Object.values(animals)), new Set(LOOKS))
assert.deepEqual(new Set(Object.values(places)), new Set(SETS))
for (const [key, look] of Object.entries(animals)) {
  assert.equal(scriptFromBrief(key).cast.a.look, look, key)
  assert.equal(scriptFromBrief('🎬' + key).cast.a.look, look, key)
}
for (const [key, set] of Object.entries(places)) assert.equal(scriptFromBrief(key).set, set, key)
assert.deepEqual(emojiKeys('🐵🐅🐎🐥🐳🐕‍🦺🐻‍❄🐦‍🔥'), ['🐒', '🐯', '🐴', '🐤', '🐋', '🐶', '🐻‍❄️', '🐦‍🔥'])
assert.deepEqual(emojiKeys('👩🏽‍🍳📸'), ['🧑‍🍳', '📷'])
assert.deepEqual(scenes(scriptFromBrief('🎬🐝🦋🏆🌼🐚')), ['apiary', 'beach', 'tidepool'])
assert.deepEqual(scriptFromBrief('🦍🐀📷🍙').food, ['camera', 'onigiri'])
assert.deepEqual(scenes(feature), ['pizzeria', 'spaceship', 'moon'])
assert.deepEqual(scenes(scriptFromBrief('🎬🦊🐻🍩🏛️🕳️🌋')), ['museum', 'cave', 'volcano'])
assert.deepEqual(scenes(scriptFromBrief('🎬🐙🦀🍣🚂🌊')), ['train', 'harbor', 'seabed'])
assert.deepEqual(scriptFromBrief('🎬🐧🐧🍎🥪').cast.b.wear, ['bow'])
const titles = new Set()
for (const k of Object.keys(plots)) {
  const show = scriptFromBrief('🎬' + k)
  const starts = timeline(show)
  titles.add(show.title)
  assert(show.cues.filter((c) => c.do === 'say').length >= 18)
  assert(show.cues.every((c) => c.do !== 'say' || c.text.length <= 96))
  const drop = show.cues.findIndex((c) => c.do === 'fx')
  const shot = locate(show, starts, starts[drop] + 0.2)
  assert.equal(shot.shot, 'wide')
  assert.deepEqual(shot.cast, ['a', 'b'])
  assert.equal(shot.set, scenes(show).at(-1))
}
assert.equal(titles.size, Object.keys(plots).length)
assert.deepEqual(
  Object.values(story.cast).map((c) => c.look),
  ['raccoon', 'frog'],
)
assert.equal(story.set, 'moon')
assert.deepEqual(story.food, ['pizza'])
assert.equal(scriptFromBrief('🐸').set, 'pond')
assert.equal(scriptFromBrief('🍕').set, 'pizzeria')
assert.equal(scriptFromBrief('🐦‍⬛🏴‍☠️').set, 'ship')
assert.equal(scriptFromBrief('dogs: lunch 🍕').food, undefined)
assert.deepEqual(emojiKeys('🦝 🐸 🍕 🚀 🌕'), Array.from(sample))
assert.deepEqual(validateShow({ ...story, food: ['../oops', 'pizza', 'cake', 'sushi'] }).food, ['pizza', 'cake'])
for (const group of groups)
  for (const key of Object.keys(group)) {
    const show = validateShow(scriptFromBrief(key))
    assert(show.food?.length && show.cues.some((c) => c.do === 'fx'), key)
    const movie = scriptFromBrief('🎬' + key)
    assert.equal(movie.emoji, '🎬' + key)
    assert.equal(movie.format, MOVIE_FORMAT)
    assert.equal(new Set(scenes(movie)).size, 3, key)
  }
for (const name of Object.values(snacks)) {
  const bytes = await readFile(new URL('../public/snacks/' + name + '.glb', import.meta.url))
  assert(validateKhrGlb(bytes).valid, name)
}
console.log('All picker keys, defaults, validation and snack GLBs passed')
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 700 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 150))
  })
  await page.goto((process.env.TV_URL || 'http://localhost:4448') + '/?channel=45&view=picture', {
    waitUntil: 'domcontentloaded',
  })
  await page.mouse.move(15, 20)
  await page.locator('.display').click()
  const button = (name) => page.getByRole('dialog').getByRole('button', { name, exact: true })
  for (const name of [
    '✨ Make',
    'raccoon',
    'frog',
    '🍕 Snacks',
    'pizza',
    '🎉 Stories',
    'delivery',
    '🏰 Places',
    'moon',
  ])
    await button(name).click()
  assert.equal(
    await page
      .locator('.story-strip')
      .innerText()
      .then((t) => t.replace(/\s/g, '')),
    sample,
  )
  if (process.env.CAPTURE) await page.screenshot({ path: '/tmp/mango-picker.png' })
  const loaded = page.waitForResponse((r) => r.url().endsWith('/snacks/pizza.glb') && r.ok())
  await button('▶ Play my show').click()
  await loaded
  await page.waitForFunction(
    () => window.__puppetState?.show === 'SPECIAL DELIVERY' && window.__puppetState.set === 'moon',
  )
  assert.equal(new URL(page.url()).searchParams.get('emoji'), sample)
  await page.locator('.display').filter({ hasText: 'SPECIAL DELIVERY' }).waitFor()
  await page.setViewportSize({ width: 800, height: 600 })
  const at = timeline(story)[story.cues.findIndex((c) => c.do === 'fx')] + 1.5
  await page.evaluate(() => window.dispatchEvent(new Event('mango-playback')))
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.getByRole('slider').fill(String(at))
  await page.waitForFunction(() => window.__puppetState.cue === 4)
  await page.evaluate(() => window.dispatchEvent(new Event('mango-playback')))
  await page.waitForTimeout(1300)
  if (process.env.CAPTURE) await page.screenshot({ path: '/tmp/mango-show.png' })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__puppetState?.emoji === '🦝🐸🍕🚀🌕')
  await page.mouse.move(15, 20)
  await page.locator('.display').click()
  for (const name of [
    '✨ Make',
    'raccoon',
    'frog',
    '🍕 Snacks',
    'pizza',
    '🎉 Stories',
    'delivery',
    '🏰 Places',
    'moon',
    '🎬 Movie',
  ])
    await button(name).click()
  await page.waitForFunction(() => window.__puppetState?.show === 'SIGNED FOR YESTERDAY')
  assert.equal(new URL(page.url()).searchParams.get('emoji'), feature.emoji)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForFunction((k) => window.__puppetState?.emoji === k, feature.emoji)
  await page.evaluate(() => window.dispatchEvent(new Event('mango-playback')))
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  const starts = timeline(feature)
  const cuts = feature.cues.flatMap((c, i) => (c.do === 'set' ? [i] : []))
  for (const index of [cuts[1], feature.cues.findIndex((c) => c.do === 'fx'), cuts[0]]) {
    const time = starts[index] + (feature.cues[index].do === 'fx' ? 1.6 : 0.4)
    const { set, cast } = locate(feature, starts, time)
    await page.getByRole('slider').fill(String(time))
    await page.waitForFunction((set) => window.__puppetState.set === set, set)
    assert.deepEqual(await page.evaluate(() => window.__puppetState.cast), cast)
    if (process.env.CAPTURE) {
      await page.waitForTimeout(800)
      await page.screenshot({ path: '/tmp/mango-film-' + set + '.png' })
    }
  }
  await page.evaluate(() => window.dispatchEvent(new Event('mango-playback')))
  await page.mouse.move(15, 20)
  await page.locator('.display').click()
  await button('Movies').click()
  await page.getByRole('option').first().click()
  assert(!new URL(page.url()).searchParams.has('emoji'))
  await page.mouse.move(15, 20)
  await page.locator('.display').click()
  for (const name of ['✨ Make', '🍕 Snacks', 'donut', 'burger', '▶ Play my show']) await button(name).click()
  await page.waitForFunction(() => window.__puppetState?.emoji === '🍩🍔')
  await page.mouse.move(15, 20)
  await page.locator('.display').click()
  await button('✨ Make').click()
  await page.locator('.price-toggle').first().click()
  await page.locator('.episode-meter button').nth(1).click()
  assert.match(await page.locator('.episode-meter').innerText(), /0.0910/)
  if (process.env.CAPTURE) await page.screenshot({ path: '/tmp/mango-meter.png' })
  await page.locator('.price-toggle').first().click()
  await button('Close guide').click()
  for (const [emoji, set] of [
    ['🐝🦋🏆🌼', 'apiary'],
    ['🦞🪼🍙🐚', 'tidepool'],
    ['🐧🐻🍬🏭', 'candyworks'],
    ['🐰🐶🥕🪴', 'greenhouse'],
  ]) {
    await page.evaluate((k) => window.mangosteenShow.play(k), emoji)
    await page.waitForFunction((s) => window.__puppetState?.set === s, set)
    await page.waitForFunction(() => window.__puppetState.cue === 1 && window.__puppetState.line)
    if (process.env.CAPTURE) await page.screenshot({ path: '/tmp/mango-' + set + '.png' })
  }
  assert.deepEqual(errors, [])
  console.log('Picker, playback and seek passed')
} finally {
  await browser.close()
}
