import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { validateKhrGlb } from '@khr3/core/glb'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1320, height: 830 } })
  const errors = []
  page.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 190))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url().slice(0, 100))
  })
  await page.goto((process.env.TV_URL || 'http://localhost:4448') + '/take-room', {
    waitUntil: 'domcontentloaded',
  })
  const active = async () => {
    await page.waitForFunction(
      () => document.querySelector('#issues').textContent || !document.querySelector('#export').disabled,
    )
    assert.equal(await page.locator('#issues').innerText(), '')
    console.log(await page.locator('#stats').innerText())
  }
  const snap = async (name) => {
    if (process.env.CAPTURE) {
      await page.waitForTimeout(900)
      await page.screenshot({ path: '.training/dual/studio-' + name + '.png', fullPage: true })
    }
  }
  await active()
  await page.waitForFunction(
    () => document.querySelector('iframe').contentWindow.__puppetState.show === 'SIGNED FOR YESTERDAY',
  )
  await snap('movie')
  await page.locator('#episode').click()
  await active()
  await page
    .locator('#source')
    .fill((await page.locator('#source').inputValue()).replace(/^TITLE: .*/, 'TITLE: REVISED'))
  await page.locator('#apply').click()
  await active()
  await page.waitForFunction(() =>
    document.querySelector('iframe').contentWindow.__puppetState.show.startsWith('REVISED'),
  )
  await page.locator('#cad').click()
  await active()
  await page.locator('#examples').selectOption('2')
  await active()
  await snap('cad')
  const download = page.waitForEvent('download')
  await page.locator('#export').click()
  const file = await download
  const buf = fs.readFileSync(await file.path())
  assert(validateKhrGlb(buf).valid)
  const asset = await loadKhrGlb(buf)
  assert.equal(asset.bodies[0].colliders.length, 5)
  disposeKhrBundle(asset)
  await page.locator('#attach').click()
  await page.locator('#movie').click()
  await active()
  const saved = page.waitForEvent('download')
  await page.locator('#export').click()
  const film = JSON.parse(fs.readFileSync(await (await saved).path(), 'utf8'))
  assert(film.prop.includes('coin_slot'))
  const { timeline } = await import('../../src/engine/timeline.ts')
  const mark = timeline(film)[film.cues.findIndex((c) => c.do === 'fx')] + 1.7
  const frame = page.frameLocator('iframe')
  await page.waitForFunction(
    () => document.querySelector('iframe').contentWindow.__puppetState.show === 'SIGNED FOR YESTERDAY',
  )
  await page.evaluate(() => {
    const w = document.querySelector('iframe').contentWindow
    w.dispatchEvent(new w.Event('mango-playback'))
  })
  await frame.getByRole('button', { name: 'Pause', exact: true }).click()
  await frame.getByRole('slider').fill(String(mark))
  await page.waitForFunction(() => document.querySelector('iframe').contentWindow.__puppetState.set === 'moon')
  await page.evaluate(() => {
    const w = document.querySelector('iframe').contentWindow
    w.dispatchEvent(new w.Event('mango-playback'))
  })
  await page.waitForTimeout(2000)
  await snap('prop')
  await page.locator('#cad').click()
  await active()
  await page.locator('#source').fill('box')
  await page.locator('#apply').click()
  await page.waitForFunction(() => !!document.querySelector('#issues').textContent)
  assert(await page.locator('#export').isDisabled())
  await page.locator('#movie').click()
  await active()
  assert.deepEqual(errors, [])
  console.log('Two scripts, edited title, CAD reload, invalid edit and tab restore passed')
} finally {
  await browser.close()
}
