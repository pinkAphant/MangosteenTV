import { chromium } from 'playwright-core'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { views } from './views.mjs'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const id = process.argv[2] ?? 'moss'
if (id !== 'moss' && !/^[a-z0-9-]+\/v[1-9]\d*$/.test(id)) throw Error('Expected moss or slug/v1')
const prefix = id === 'moss' ? 'moss' : 'runs/' + id
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1320, height: 960 } })
  page.on('pageerror', (e) => console.error(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 240))
  })
  console.log('Opening parts lab')
  await page.goto((process.env.TV_URL ?? 'http://localhost:4448') + '/parts-lab.html?design=moss')
  console.log('Waiting for lab')
  await page.waitForFunction(() => window.partsLab != null, null, { timeout: 15000 })
  console.log('Loading ' + id)
  const report = await page.evaluate((key) => window.partsLab.load(key), id)
  console.log(id, report)
  for (const view of views) {
    const data = await page.evaluate((v) => {
      window.partsLab.draw(v)
      return document.querySelector('canvas').toDataURL('image/png').split(',')[1]
    }, view)
    fs.writeFileSync(prefix + '-' + view + '.png', Buffer.from(data, 'base64'))
  }
} finally {
  await browser.close()
}
