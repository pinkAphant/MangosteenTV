import { chromium } from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { validateKhrGlb } from '@khr3/core/glb'
import { cases } from './cases.mjs'
import { localTakes } from './takes.mjs'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 200))
  })
  const url = process.env.TV_URL || 'http://localhost:4448'
  const external = []
  page.on('request', (r) => {
    if (
      r.url().includes('/__mango-studio/generate') ||
      (/^https?:/.test(r.url()) && !r.url().startsWith(url + '/'))
    )
      external.push(r.url())
  })
  await page.goto(url + '/take-room?task=cad', { waitUntil: 'domcontentloaded' })
  const button = page.locator('#pocket')
  await button.waitFor({ state: 'visible' })
  for (const t of [cases[6], cases[0], cases[3]]) {
    await page.locator('#' + t.task).click()
    await page.locator('#brief').fill(t.emoji ?? t.brief)
    await button.click()
    await page.waitForFunction(() => !document.querySelector('#pocket').disabled, null, { timeout: 240000 })
    const meter = await page.locator('#meter').innerText()
    console.log(
      t.id,
      meter,
      await page.locator('#stats').innerText(),
      await page.locator('#issues').innerText(),
    )
    assert.match(meter, /Local 0.5B · \$0 API/)
    assert.doesNotMatch(meter, /token limit/i)
    const file = '.training/pocket/browser-' + t.task
    fs.writeFileSync(file + '.txt', await page.locator('#source').inputValue())
    if (t.task === 'cad') {
      await page.locator('#fit').click()
      await page.waitForFunction(
        () =>
          document.querySelector('#stats').textContent.includes('× 1280 ×') &&
          document.querySelector('#issues').textContent === '' &&
          !document.querySelector('#export').disabled,
      )
      console.log('Fitted', await page.locator('#stats').innerText())
    }
    await page.waitForTimeout(700)
    await page.screenshot({ path: file + '.png' })
    if (await page.locator('#export').isEnabled()) {
      const download = page.waitForEvent('download')
      await page.locator('#export').click()
      const bytes = fs.readFileSync(await (await download).path())
      if (t.task === 'cad') assert(validateKhrGlb(bytes).valid)
      else {
        const show = JSON.parse(bytes)
        assert(new Set(show.cues.filter((c) => c.do === 'say').map((c) => c.text)).size >= 8)
        assert.deepEqual(
          t.task === 'movie' ? show.cues.filter((c) => c.do === 'set').map((c) => c.name) : [show.set],
          t.sets,
        )
      }
      fs.writeFileSync(file + (t.task === 'cad' ? '.glb' : '.json'), bytes)
    } else errors.push(t.id + ' invalid')
  }
  await page.locator('#cad').click()
  const before = page.locator('#examples option').filter({ hasText: 'Before fit ·' })
  await page.locator('#examples').selectOption(await before.first().getAttribute('value'))
  assert.equal(
    await page.locator('#source').inputValue(),
    fs.readFileSync('.training/pocket/browser-cad.txt', 'utf8'),
  )
  for (const take of localTakes().filter((t) => t.arm === 'sample')) {
    await page.goto(url + '/take-room?arm=sample&take=' + take.id, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => !document.querySelector('#export').disabled)
    assert.equal(await page.locator('#source').inputValue(), take.source)
    console.log(take.id, await page.locator('#title').innerText())
  }
  assert.deepEqual(external, [])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
