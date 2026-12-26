// Run in a fresh Chrome profile against either Vite or the deployed Worker.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const base = process.env.TV_URL ?? 'http://localhost:4448'
try {
  for (const blocked of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 960, height: 720 }, hasTouch: true })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    let requests = 0
    await page.context().route('**/kitten/model_quantized.onnx', route => {
      requests++
      return blocked ? route.abort() : route.continue()
    })
    await page.addInitScript(() => {
      window.spoken = []
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        const buffer = this.buffer
        if (buffer?.sampleRate === 24000 && buffer.duration > 0.5) {
          window.spoken.push({ offset: args[1] ?? 0, duration: buffer.duration,
            audible: buffer.getChannelData(0).some(x => Math.abs(x) > 0.01) })
        }
        return start.apply(this, args)
      }
    })
    await page.goto(base + '/?channel=35&show=christmas-cats-short&view=picture')
    await page.waitForFunction(() => window.__puppetState?.show === 'CHRISTMAS CATS - SHORT')
    await page.touchscreen.tap(480, 360)
    const slider = page.getByRole('slider', { name: 'Seek movie' })
    await slider.waitFor()
    if (blocked) {
      await page.waitForFunction(() => window.__puppetState.line.includes('punctual'))
      const first = await page.evaluate(() => window.__puppetState.line)
      await page.waitForTimeout(900)
      assert.equal(await page.evaluate(() => window.__puppetState.line), first)
      await page.waitForFunction(line => window.__puppetState.line !== line, first)
      assert.deepEqual(await page.evaluate(() => window.spoken), [])
    } else {
      // Seek into dialogue, including across a set change, while the worker warms up.
      const box = await slider.boundingBox()
      await page.touchscreen.tap(box.x + box.width * 0.42, box.y + box.height / 2)
      await page.waitForFunction(() => window.spoken.some(s => s.audible && s.offset > 0 && s.offset < s.duration))
      assert.ok(await page.evaluate(() => window.__puppetState.cue > 100))
    }
    assert.ok(requests > 0)
    assert.deepEqual(errors, [])
    console.log(blocked ? 'Caption fallback passed' : 'KittenTTS audio and seek passed')
    await page.close()
  }
} finally {
  await browser.close()
}
