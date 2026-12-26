import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  for (const width of [320, 375, 1100]) {
    const page = await browser.newPage({ viewport: { width, height: 740 }, hasTouch: width < 500 })
    await page.goto(process.env.TV_URL || 'http://localhost:4448', { waitUntil: 'domcontentloaded' })
    const nav = page.locator('.tuner nav')
    await nav.locator('.display').click()
    const guide = page.getByRole('dialog')
    assert.equal(await page.locator('input[type=search]:focus').count(), width < 500 ? 0 : 1)
    await guide.getByRole('button', { name: 'Movies' }).click()
    await guide.getByRole('option').first().click()
    for (const name of ['Movies', 'Games', 'Shows']) {
      const button = nav.getByRole('button', { name, exact: true })
      if (name !== 'Movies') await button.click()
      await nav.locator('.input-switch [aria-pressed=true]').filter({ hasText: name }).waitFor()
      const fits = await nav.locator('button').evaluateAll(buttons => buttons.every(button => {
        const box = button.getBoundingClientRect()
        return box.left >= 0 && box.right <= innerWidth && box.height >= 44 && box.width >= 44
      }))
      assert.ok(fits, name + ' at ' + width)
    }
    await page.close()
    console.log('Remote passed at ' + width)
  }
  const page = await browser.newPage({ viewport: { width: 890, height: 404 }, hasTouch: true })
  const base = process.env.TV_URL || 'http://localhost:4448'
  await page.goto(base + '/?show=christmas-cats&view=picture')
  const remote = page.locator('.display')
  const button = name => page.getByRole('button', { name, exact: true })
  const watch = title => page.waitForFunction(title =>
    window.__puppetState?.show === title && document.querySelector('.display').textContent.includes(title), title)
  await watch('CHRISTMAS CATS')
  await page.touchscreen.tap(445, 202)
  await button('Pause').click()
  assert.ok(await page.locator('.playback button').evaluateAll(buttons =>
    buttons.every(b => b.offsetTop === buttons[0].offsetTop)), 'landscape buttons share one row')
  await remote.click()
  const current = page.locator('[role=option][aria-current]')
  assert.match(await current.innerText(), /On now.*CHRISTMAS CATS/s)
  await page.getByRole('option', { name: /CHRISTMAS CATS - SHORT/ }).click()
  await watch('CHRISTMAS CATS - SHORT')
  await page.touchscreen.tap(445, 202)
  await button('Pause').waitFor()
  const slider = page.getByRole('slider')
  await slider.press('ArrowRight')
  await button('Pause').click()
  await remote.click()
  await page.getByRole('button', { name: /Restart CHRISTMAS CATS - SHORT/ }).click()
  await page.touchscreen.tap(445, 202)
  await button('Pause').waitFor()
  assert.ok(Number(await slider.inputValue()) < 2, 'restart plays from the beginning')
  console.log('Direct link, movie title, landscape controls, paused movie change and restart passed')
} finally {
  await browser.close()
}
