import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1200,height:800}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL('build/workshop.html').href)
 await p.waitForSelector('body[data-ready]')
 async function select(id,value){
  const old=await p.locator('body').getAttribute('data-ready')
  await p.locator('#'+id).selectOption(value)
  await p.waitForFunction(prev=>document.body.dataset.ready!==prev,old)
 }
 await select('view','base')
 await select('draw','3')
 await select('site','7')
 await p.screenshot({path:'build/preview.png'})
 await p.click('#focus')
 await p.click('#top')
 if(await p.locator('#view option[value=tuned]').count()){
  await select('view','tuned')
  await select('view','tuned-clear')
 }
 await select('set','train')
 await select('site','63')
 await select('view','target')
 assert.equal(await p.locator('#site option').count(),64)
 assert.deepEqual(errors,[])
 console.log('Viewer check passed')
}finally{await browser.close()}
