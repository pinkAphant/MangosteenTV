import fs from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const read=id=>JSON.parse(fs.readFileSync(id+'.json'))
const script=(await build({entryPoints:['viewer.js'],bundle:true,write:false,minify:true})).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for(const id of ['harbor','market-fixed']){
 const base=id.split('-')[0]
 const data={...read(id+'-scene').answer,character:read(base+'-character').answer,story:read(base+'-rewrite').answer,objects:read(id+'-checks').records.map(r=>({...r,bytes:fs.readFileSync('build/'+r.file).toString('base64')}))}
 const file='build/'+base+'.html'
 fs.writeFileSync(file,`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kolmo field study</title>
 <style>*{box-sizing:border-box}body{margin:0;background:#faf6e9;color:#182e35;display:grid;grid-template-columns:1fr 360px;font:16px/1.55 system-ui}main{position:relative;min-width:0;height:100dvh}canvas{display:block}aside{height:100dvh;overflow:auto;padding:28px}h1,h2{font: bold 30px/1.1 Georgia}h2{font-size:23px}small{letter-spacing:2px;font-weight:bold;color:#386664}p{white-space:pre-line}button{position:absolute;bottom:20px;left:20px;background:#18383e;color:white;border:0;border-radius:25px;padding:14px 20px;font-weight:bold;cursor:pointer}i{display:inline-block;width:44px;height:20px;border-radius:6px;margin-right:5px}@media(max-width:800px){body{display:block}main{height:55dvh}aside{height:auto}}</style>
 <main><button>Reset view</button></main><aside><small>GLM 5.3 FLASH / KOLMO</small><h1></h1>Drag to orbit · Scroll to zoom<hr></aside>
 <script>window.study=${JSON.stringify(data).replaceAll('<','\\u003c')}</script><script>${script.replaceAll('</script','<\\/script')}</script>`)
 const page=await browser.newPage({viewport:{width:1280,height:820}})
 page.on('pageerror',e=>console.log(e.message))
 await page.goto(pathToFileURL(file).href)
 await page.waitForSelector('body[data-ready]',{timeout:20000})
 await page.screenshot({path:'build/'+base+'.png'})
 await page.close()
}
}finally{await browser.close()}
