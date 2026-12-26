import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for (const mobile of [false,true]){
 const viewport=mobile?{width:375,height:740}:{width:960,height:720}
 const p=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto((process.env.TV_URL??'http://localhost:4448')+'/?show=dogs-and-bugs&view=picture')
 const wait=episode=>p.waitForFunction(episode=>window.__puppetState?.show.includes(episode),episode,{timeout:15000})
 await wait('S1E1')
 const btn=name=>p.getByRole('button',{name,exact:true})
 const press=async name=>mobile?btn(name).tap():btn(name).click()
 const tap=async()=>mobile?p.touchscreen.tap(187,365):p.mouse.click(480,360)
 await tap()
 const slider=p.getByRole('slider',{name:'Seek episode'})
 await slider.waitFor()
 await press('Next episode')
 await wait('S1E2')
 await press('Previous episode')
 await wait('S1E1')
 await press('Pause')
 await btn('Resume').waitFor()
 const value=()=>slider.inputValue().then(Number)
 const rect=await slider.boundingBox()
 assert.ok(rect.x>=0&&rect.x+rect.width<=viewport.width)
 const y=rect.y+rect.height/2
 if(mobile){
  const session=await p.context().newCDPSession(p)
  const touch=(type,f)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:f?[{x:rect.x+rect.width*f,y}]:[]})
  await touch('touchStart',.15)
  await touch('touchMove',.4)
  await touch('touchMove',.7)
  await touch('touchEnd')
 }else{
  await p.mouse.move(rect.x+rect.width*.15,y)
  await p.mouse.down()
  await p.mouse.move(rect.x+rect.width*.7,y,{steps:8})
  await p.mouse.up()
 }
 await p.waitForTimeout(500)
 const stopped=await value(),max=Number(await slider.getAttribute('max'))
 assert.ok(stopped/max>.62&&stopped/max<.83,'drag '+stopped+'/'+max)
 await p.waitForTimeout(500)
 assert.equal(await value(),stopped)
 await press('Resume')
 await p.waitForFunction(t=>+document.querySelector('.seek input').value>t+.2,stopped,{timeout:10000})
 if(!mobile){
  await p.keyboard.press('Space')
  await btn('Resume').waitFor()
  await p.keyboard.press('j')
  const earlier=await value()
  await p.keyboard.press('l')
  assert.ok(Math.abs((await value())-earlier-10)<.02)
  await press('Fullscreen')
  await p.waitForFunction(()=>!!document.fullscreenElement)
  await press('Exit fullscreen')
  await p.waitForFunction(()=>!document.fullscreenElement)
  await p.keyboard.press('k')
 }
 await slider.press('End')
 await wait('S1E2')
 assert.ok(p.url().includes('hose-has-feelings'))
 assert.deepEqual(errors,[])
 console.log(mobile?'touch':'mouse/keyboard/fullscreen','passed with automatic E1 to E2')
 await p.close()
}
}finally{await b.close()}
