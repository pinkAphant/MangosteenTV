import { chromium } from 'playwright-core'
import { scriptFromBrief } from '../../src/engine/showScript.ts'
import { timeline } from '../../src/engine/timeline.ts'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 930, height: 700 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'warning' && /failed to load/i.test(m.text())) errors.push(m.text().slice(0, 100))
  })
  const sample = '🎬🦉🐺☕📻'
  const url = process.env.TV_URL ?? 'http://localhost:4448'
  await page.goto(url + '/?channel=45&view=picture&emoji=' + sample, { waitUntil: 'domcontentloaded' })
  const waitForShow = (key) => page.waitForFunction((key) => window.__puppetState?.emoji === key, key)
  await waitForShow(sample)
  const visit = async (key, shots) => {
    const show = scriptFromBrief(key)
    if (key !== sample) {
      await page.evaluate((k) => window.mangosteenShow.play(k), key)
      await waitForShow(key)
    }
    const starts = timeline(show)
    const cut = show.cues.flatMap((c, i) => (c.do === 'set' ? [i] : []))
    const fx = show.cues.findIndex((c) => c.do === 'fx')
    const toggle = () => page.evaluate(() => window.dispatchEvent(new Event('mango-playback')))
    await toggle()
    await page.getByRole('button', { name: 'Pause', exact: true }).click()
    for (const scene of shots) {
      const i = scene === 'drop' ? fx : cut[scene]
      const time = starts[i] + (scene === 'drop' ? 1.81 : 0.32)
      await page.getByRole('slider').fill(String(time))
      await page.waitForFunction((i) => window.__puppetState?.cue === i, i + (i === fx ? 0 : 2))
      await toggle()
      await page.waitForTimeout(950)
      const state = await page.evaluate(() => window.__puppetState)
      console.log(state.show, state.set, state.cast.join('/'))
      if (process.env.CAPTURE)
        await page.screenshot({ path: '.training/dual/' + state.set + '-' + show.food.join('-') + '.png' })
      if (scene !== shots.at(-1)) await toggle()
    }
  }
  await visit(sample, [0, 1, 'drop'])
  await visit('🎬🦝🐸🍕🚀🌕', ['drop'])
  await visit('🎬🐧🐰🍨🧋🎉🌆', ['drop'])
  await visit('🎬🦊🐻🧇🍮🔎🎙️', ['drop'])
  await visit('🎬🐊🐼🥧🍡💃🌋', ['drop'])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
