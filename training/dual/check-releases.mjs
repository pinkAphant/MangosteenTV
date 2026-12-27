import { chromium } from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { parseScript } from '../../src/engine/screenplay.ts'
import { validateMovie, validateShow } from '../../src/engine/showScript.ts'
import { timeline } from '../../src/engine/timeline.ts'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport: { width: 900, height: 680 } })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  await p.goto((process.env.TV_URL ?? 'http://localhost:4448') + '/?channel=45&view=picture', {
    waitUntil: 'domcontentloaded',
  })
  await p.waitForFunction(() => window.__puppetState?.show)
  await p.keyboard.press('g')
  await p.getByRole('button', { name: '✨ Make' }).click({ timeout: 6000 })
  await p.getByRole('button', { name: 'GLM cuts' }).click()
  const urls = await p.locator('.glm-shelf a').evaluateAll((links) => links.map((l) => l.href))
  assert.equal(urls.length, 9)
  for (const url of urls) {
    const slug = new URL(url).searchParams.get('show')
    const movie = new URL(url).searchParams.get('channel') === '35'
    const base = 'src/' + (movie ? 'movies' : 'shows') + '/' + slug
    const raw = fs.existsSync(base + '.script')
      ? parseScript(fs.readFileSync(base + '.script', 'utf8')).show
      : JSON.parse(fs.readFileSync(base + '.json', 'utf8'))
    const show = (movie ? validateMovie : validateShow)(raw)
    await p.goto(url, { waitUntil: 'domcontentloaded' })
    await p.waitForFunction((title) => window.__puppetState?.show.startsWith(title), show.title, {
      timeout: 12000,
    })
    const toggle = () => p.evaluate(() => window.dispatchEvent(new Event('mango-playback')))
    await toggle()
    await p.getByRole('button', { name: 'Pause', exact: true }).click()
    const times = timeline(show)
    const sets = show.cues.filter((c) => c.do === 'set').map((c) => c.name)
    const indices = show.cues.flatMap((c, i) => (c.do === 'set' ? [i] : []))
    if (!movie) indices.push(show.cues.findIndex((c) => c.do === 'say'))
    for (const i of indices) {
      await p.getByRole('slider').fill(String(times[i] + 0.2))
      await p.waitForFunction((name) => window.__puppetState.set === name, show.cues[i].name || show.set, {
        timeout: 6000,
      })
    }
    const drop = show.cues.findIndex((c) => c.do === 'fx')
    if (drop >= 0) {
      await p.getByRole('slider').fill(String(times[drop] + 1.62))
      await p.waitForFunction((i) => window.__puppetState.cue === i, drop)
      await toggle()
      await p.waitForTimeout(920)
      if (process.env.CAPTURE) await p.screenshot({ path: '.training/dual/air/' + slug + '.png' })
    }
    console.log(slug, movie ? sets.join(' ') : show.set)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
