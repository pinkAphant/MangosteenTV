import { js } from '../sand/preview.mjs'
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
const root = '.training/native/dataset/props/'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1040, height: 800 } })
  await page.setContent(
    '<style>body{margin:0;padding:22px;background:#172225;color:#fff;font:15px system-ui}h1{margin:0 0 15px;letter-spacing:-.03em}main{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}article{background:#26383a;border-radius:9px;overflow:hidden}img{width:100%}div{padding:6px 12px}span{float:right;color:#9ee7ce}</style><h1>Sand3D → KHR3 &nbsp; / &nbsp; Kolmo props</h1><main></main>',
  )
  await page.addScriptTag({ content: js.outputFiles[0].text })
  for (const { file, parts } of JSON.parse(readFileSync(root + 'credits.json', 'utf8'))) {
    await page.evaluate(
      async ({ file, parts, glb }) => {
        const { url } = await window.preview(glb)
        const item = document.createElement('article')
        item.innerHTML =
          '<img src="' +
          url +
          '"><div><span>' +
          parts +
          (parts === 1 ? ' part' : ' parts') +
          '</span>' +
          file +
          '</div>'
        document.querySelector('main').append(item)
      },
      { file, parts, glb: readFileSync(root + file).toString('base64') },
    )
  }
  await page.screenshot({ path: root + 'preview.jpg', fullPage: true })
} finally {
  await browser.close()
}
