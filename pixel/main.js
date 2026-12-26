import {catalog as bundled} from './catalog.js'
import {loadCatalog} from './catalog-feed.js'
import {icon} from './icons.js'
import {thumbnail,compile,getFrame,liveShot,titleShot,setReady} from './shows.js'
import {renderGame,consoleButton,consoleStatus,setArcadeInput,loadCart,CONSOLE_CARTRIDGES} from './games.js'
import {RainHarp,point} from './rain.js'

const $=id=>document.getElementById(id)
const room=$('room'),glass=$('glass'),screen=$('picture'),tv=$('scene').getContext('2d'),gameCtx=$('arcade').getContext('2d')
const listing=$('listing'),prefs=$('prefs'),seek=$('seek'),level=$('level')
const queue=new Map(),cache=new Map()
let catalog,channelIds,channels,firstShows,programs,revision,syncing=false,checkedAt=0
function indexCatalog(entries){
  catalog=entries
  channelIds=[...new Set(catalog.map(ep=>ep.channel))]
  channels=new Map(channelIds.map(id=>[id,catalog.filter(ep=>ep.channel===id)]))
  firstShows=channelIds.filter(id=>id!==35).map(id=>channels.get(id)[0])
}
const query=new URLSearchParams(location.search)
// A deep link may point at an episode released after this build. Resolve its
// snapshot before binding Play so that a fallback can't take over the link.
const linked=query.has('show')||query.has('channel')
if(linked){
  room.inert=true
  $('notice').hidden=false
  $('notice').textContent='Tuning in…'
  const initial=await loadCatalog()
  programs=initial?.feed.programs
  revision=initial?.feed.revision
  indexCatalog(initial?.feed.catalog||bundled)
  reportCatalog(initial)
  checkedAt=Date.now()
  room.inert=false
}else indexCatalog(bundled)
const fmt=t=>[...(t>=3600?[Math.floor(t/3600)]:[]),Math.floor(t/60)%60,Math.floor(t%60)].map((n,i)=>i===0?n:String(n).padStart(2,'0')).join(':')
const clean=str=>str.toLowerCase().replace(/\b\w/g,s=>s.toUpperCase()).replace(/\bFm\b/g,'FM')
const mod=(i,n)=>(i%n+n)%n
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const track=new Audio()
track.loop=true
track.preload='none'
let options={}
try{options=JSON.parse(localStorage.mangosteenPixel||'{}')}catch{}
function persist(){try{localStorage.mangosteenPixel=JSON.stringify(options)}catch{}}
function requestedEpisode(){
  return catalog.find(e=>e.slug===query.get('show'))||channels.get(Number(query.get('channel')) || Number(query.get('station')))?.[0]||channels.get(45)?.[0]||catalog[0]
}
let ep=requestedEpisode()
let time=0,show,frame,playing=false,game=false,power=true,loaded=false,failed=false,auto=true,speed=1
let volume=options.volume??45,oldVolume=volume||45,activeTrack='',noticeTimer,hudTimer,noiseTimer,serial=0
let gameTime=0,harp=new RainHarp(),previousFrame=0,lastDraw=0,kind='shows',series=null
const modal=()=>listing.open||prefs.open
const gameMenu=()=>consoleStatus().phase==='menu'
const isCradle=()=>game&&!gameMenu()&&consoleStatus().cartridge===CONSOLE_CARTRIDGES[3].title
const buttons=['down','up','prev','play','next']
tv.imageSmoothingEnabled=gameCtx.imageSmoothingEnabled=false

const stageCanvas=$('stage')
let stage,style='pixel',selection=0
const requestedStyle=query.get('renderer')||query.get('view')
function setStyle(next){
  style=next
  stageCanvas.hidden=game||next!=='3d'
  $('scene').hidden=next==='3d'
  $('pixelView').setAttribute('aria-pressed',next==='pixel')
  $('studioView').setAttribute('aria-pressed',next==='3d')
  options.pictureStyle=next
  persist()
  updateUrl()
}
function fallback(error){
  console.warn('Could not render the studio picture',error)
  try{stage?.dispose()}catch{}
  stage=null
  setStyle('pixel')
  notice('3D needs WebGL 2. Using Pixel.',4000)
  announce('3D unavailable. Continuing in pixel art.')
}
async function selectStyle(next){
  const ticket=++selection
  $('studioView').removeAttribute('aria-busy')
  if(next==='3d'&&!stage){
    $('studioView').setAttribute('aria-busy','true')
    try{
      const {createStage}=await import('./stage.js')
      if(ticket!==selection)return
      stage=createStage(stageCanvas)
    }catch(error){
      if(ticket===selection){fallback(error);renderProgram(true)}
      return
    }finally{if(ticket===selection)$('studioView').removeAttribute('aria-busy')}
  }
  setStyle(next)
  renderProgram(true)
  announce(style==='3d'?'3D puppets':'Pixel art')
}
$('pixelView').onclick=()=>selectStyle('pixel')
$('studioView').onclick=()=>selectStyle('3d')
stageCanvas.addEventListener('webglcontextlost',ev=>{
  ev.preventDefault()
  fallback('WebGL context lost')
  renderProgram(true)
})
function renderStage(){
  if(style!=='3d'||!stage||!frame)return false
  try{
    // The illustrated title card may precede the first scene in a film.
    const shot=frame.cue.do==='title'?show.frames.find(f=>f.cue.do!=='title')||frame:frame
    stage.draw(ep,show,shot,Math.max(shot.start,time))
    stageCanvas.hidden=false
    return true
  }catch(error){fallback(error);return false}
}

// The curved glass fits into the black recess of the illustrated cabinet.
document.body.insertAdjacentHTML('afterbegin','<svg width="0" height="0" aria-hidden="true" style="position:absolute;width:0;height:0"><defs><clipPath id="tube" clipPathUnits="objectBoundingBox"><path d="M .06 .02 Q .5 -.018 .94 .02 Q .99 .021 .995 .105 Q 1.008 .5 .995 .895 Q .99 .979 .94 .98 Q .5 1.018 .06 .98 Q .008 .979 .005 .895 Q -.008 .5 .005 .105 Q .01 .021 .06 .02Z"/></clipPath></defs></svg>')
for(let j=0;j<38;j++){
  const star=document.createElement('i')
  star.style.cssText='left:'+((j*43.79+8)%100)+'%;top:'+((j*3.807)%28)+'%;animation-delay:-'+(j%15)/4+'s'
  $('sky').append(star)
}
const staticCanvas=document.createElement('canvas')
staticCanvas.width=132;staticCanvas.height=98
$('snow').append(staticCanvas)
const noise=staticCanvas.getContext('2d')
function burst(){
  if(reduce)return
  clearTimeout(noiseTimer)
  const data=noise.createImageData(132,98)
  for(let i=0;i<data.data.length;i+=4){
    let x=Math.random()*209
    data.data.set([x,x,x+24,255],i)
  }
  noise.putImageData(data,0,0)
  $('snow').hidden=false
  noiseTimer=setTimeout(()=>$('snow').hidden=true,100)
}
function announce(msg){$('announce').textContent=msg}
function notice(msg,ms=1450){
  clearTimeout(noticeTimer)
  $('notice').textContent=msg
  $('notice').hidden=!msg
  noticeTimer=setTimeout(()=>$('notice').hidden=true,ms)
}
function hud(on=true,hold=false){
  clearTimeout(hudTimer)
  const visible=on&&!game&&power&&loaded
  $('transport').hidden=!visible
  glass.classList.toggle('hud',visible)
  if(visible&&!hold&&playing)hudTimer=setTimeout(()=>hud(false),2050)
}
function updateUrl(){
  const u=new URL(location.href)
  u.searchParams.set('channel',game?'0':ep.channel)
  if(game)u.searchParams.set('station',ep.channel)
  else u.searchParams.delete('station')
  u.searchParams.set('show',ep.slug)
  u.searchParams.delete('t')
  u.searchParams.delete('paused')
  if(u.searchParams.get('view')==='picture')u.searchParams.set('renderer',style)
  else{u.searchParams.delete('renderer');u.searchParams.set('view',style)}
  history.replaceState(null,'',u)
}
function range(el){
  el.style.setProperty('--fill',100*Number(el.value)/Number(el.max)+'%')
}
function renderAudio(){
  const name=game||[35,49,62,65,69].includes(ep.channel)?'night':'biscuit'
  if(activeTrack!==name){
    activeTrack=name
    track.src='./assets/'+name+'.mp3'
  }
  track.volume=volume/100
  if(power&&volume&&!modal()&&(game?!gameMenu():playing)){
    if(track.paused)track.play().catch(()=>{})
  }else track.pause()
}
function changeVolume(n,save=true){
  volume=Math.min(100,Math.max(0,n))
  if(volume)oldVolume=volume
  level.value=volume
  range(level)
  key('volume',volume?'loud':'mute',volume?'Mute':'Unmute','M')
  if(save){options.volume=volume;persist()}
  renderAudio()
}
function mute(){changeVolume(volume?0:oldVolume)}
function key(id,glyph,name,shortcut='',label=''){
  const el=$(id)
  el.setAttribute('aria-label',name)
  el.title=name+(shortcut?' ('+shortcut+')':'')
  el.classList.toggle('text',!!label)
  el.innerHTML=label||'<i>'+icon(glyph)+'</i>'
}
function updateControls(){
  const menu=game&&gameMenu()
  room.classList.toggle('game',game)
  room.classList.toggle('off',!power)
  $('arcade').hidden=!game
  stageCanvas.hidden=game||style!=='3d'
  $('styleSwitch').hidden=game
  $('power').setAttribute('aria-label',power?'Turn off':'Turn on')
  $('number').textContent=game?'GAME':'CH '+ep.channel
  $('number').title=game?'Game menu':'Channel guide'
  $('number').setAttribute('aria-label',$('number').title)
  $('games').innerHTML='<i>'+icon(game?'tv':'games')+'</i><span>'+(game?'Watch TV':'Games')+'</span>'
  $('games').setAttribute('aria-label',game?'Watch TV':'Games')
  $('games').title=game?'Watch TV':'Games'
  screen.setAttribute('aria-label',!power?'Turn on':game?menu?'Select game':consoleStatus().cartridge:(playing?'Pause ':'Play ')+clean(ep.title)+' — '+ep.episode)
  screen.tabIndex=game?-1:0
  if(game){
    $('poster').hidden=$('captions').hidden=$('titleCard').hidden=true
    key('down','down',menu?'Next game':'Game menu',menu?'↓':'C')
    key('up','up',menu?'Previous game':'Game menu',menu?'↑':'C')
    key('prev',isCradle()?'undo':'left',isCradle()?'Undo':'Left',isCradle()?'Z':'A')
    key('next',isCradle()?'games':'right',isCradle()?'Game menu':'Right',isCradle()?'C':'D')
    const action=menu?'Play':isCradle()?'Pet':consoleStatus().cartridge===CONSOLE_CARTRIDGES[1].title?'Boost':'Action'
    key('play','play',action,'Space',menu?'':action)
  }else{
    key('down','down','Previous channel','↓')
    key('up','up','Next channel','↑')
    const what=ep.channel===35?'movie':'episode'
    const several=channels.get(ep.channel)?.length>1
    key('prev','prev',several?'Previous '+what:'Restart '+what)
    key('next','next',several?'Next '+what:'Next channel')
    key('play',playing?'pause':'play',playing?'Pause':'Play','Space')
  }
}
function renderTitle(cue){
  const in3d=renderStage()
  const cover=!in3d&&ep.slug==='dogs-and-bugs'&&(!time||cue?.do==='title')
  $('poster').hidden=!cover
  $('titleCard').hidden=cover
  $('captions').hidden=true
  if(!cover){
    if(!in3d)titleShot(tv,ep)
    $('title').textContent=cue?.text||ep.title
    $('title').classList.toggle('long',$('title').textContent.length>18)
    $('sub').textContent=cue?.sub||ep.episode
  }
}
function renderProgram(force=false){
  if(!power||game)return
  if(!loaded)return
  seek.value=time;range(seek)
  $('clock').textContent=fmt(time)+' / '+fmt(ep.duration)
  const next=getFrame(show.frames,time)
  const changed=frame!==next||force
  frame=next
  const cue=frame.cue
  if(cue.do==='title'||(!playing&&time===0)){
    if(changed)renderTitle(cue)
    return
  }
  $('poster').hidden=$('titleCard').hidden=true
  if(!renderStage())liveShot(tv,ep,show,frame,time)
  if(changed){
    const box=$('captions')
    box.hidden=cue.do!=='say'
    if(!box.hidden){
      const speaker=document.createElement('b')
      speaker.textContent=show.cast[cue.who]?.name||cue.who
      box.replaceChildren(speaker,document.createTextNode(cue.text))
    }
  }
}
async function tune(next,run=playing,initial=false,at=0){
  const ticket=++serial
  if(game)release()
  game=false
  power=true;playing=run
  ep=next;frame=null;time=Math.min(ep.duration,Math.max(0,at));loaded=false;failed=false
  queue.set(ep.channel,ep)
  if(!initial)burst()
  notice('')
  updateControls()
  updateUrl()
  hud(false)
  seek.max=ep.duration
  $('label').textContent=ep.channel===35?clean(ep.title):ep.episode
  $('label').title=clean(ep.title)+' · '+ep.episode
  announce('Channel '+ep.channel+', '+clean(ep.title)+', '+ep.episode)
  renderTitle()
  renderAudio()
  const id=ep.channel===35?ep.slug:ep.channel
  try{
    if(!programs&&!cache.has(id))cache.set(id,fetch('./programs/'+id+'.json').then(r=>{if(!r.ok)throw Error();return r.json()}))
    const [batch]=await Promise.all([programs||cache.get(id),setReady])
    if(ticket!==serial)return
    show=compile(batch[ep.slug],ep)
    loaded=true
    renderProgram(true)
    if(!initial&&!game&&power)notice('CH '+ep.channel,1200)
  }catch{
    if(ticket!==serial)return
    cache.delete(id);playing=false;failed=true
    updateControls();renderAudio();notice('Press play to retry',60000)
  }
}
function channel(delta){
  const id=channelIds[mod(channelIds.indexOf(ep.channel)+delta,channelIds.length)]
  tune(queue.get(id)||channels.get(id)[0])
}
function episode(delta,end=false){
  const list=channels.get(ep.channel)||[ep]
  if(list.length===1&&delta>0&&!end)return channel(1)
  const other=list[mod(list.findIndex(e=>e.slug===ep.slug)+delta,list.length)]
  tune(other,end||playing)
}
function togglePlay(){
  if(!power)return togglePower()
  if(failed)return tune(ep,true)
  if(game)return
  if(time>=ep.duration)time=0
  playing=!playing
  updateControls()
  renderAudio()
  renderProgram(true)
  if(playing)hud(false)
  else hud(true,true)
}
function jump(t){
  if(!loaded||game)return
  time=Math.max(0,Math.min(ep.duration,t))
  renderProgram(true)
  hud(true,!playing)
}
function togglePower(){
  power=!power
  if(!power){release();playing=false;hud(false)}
  else burst()
  updateControls();renderAudio();renderProgram(true)
}
function tick(now){
  const dt=Math.min(.1,(now-previousFrame)/1000)
  previousFrame=now
  if(power&&!modal()&&!document.hidden){
    if(game){
      if(isCradle())harp.advance(dt)
      gameTime+=dt
      gameCtx.save();renderGame(gameCtx,320,240,gameTime,harp);gameCtx.restore()
    }else if(playing&&loaded){
      time+=dt*speed
      if(time>=ep.duration){
        if(auto&&channels.get(ep.channel)?.length>1)episode(1,true)
        else{time=ep.duration;playing=false;updateControls();renderAudio();renderProgram(true);hud(true,true)}
      }else if(now-lastDraw>40){renderProgram();lastDraw=now}
    }
  }
  requestAnimationFrame(tick)
}
function release(){
  for(const k of ['left','right','fire'])setArcadeInput(k,false)
  harp.cancel()
}
function switchInput(toGame=!game){
  release();power=true;game=toGame;burst();notice('');hud(false)
  if(game)consoleButton('menu')
  updateUrl();updateControls();renderAudio();renderProgram(true)
  announce(game?'RambutanOS game menu':'Channel '+ep.channel+', '+clean(ep.title))
}
function showMenu(){
  release();consoleButton('menu');updateControls();renderAudio()
}
function selectCart(i){
  release();loadCart(i);updateControls();renderAudio()
  announce(consoleStatus().cartridge)
}
function handleGame(key,down){
  if(!game||!power)return
  if(gameMenu()){
    if(down){
      consoleButton(key)
      updateControls()
      if(!gameMenu())renderAudio()
      announce(consoleStatus().cartridge)
    }
  }else if(key==='up'||key==='down'){
    if(down)showMenu()
  }else if(isCradle()){
    if(!down)return
    if(key==='left')harp.undo()
    else if(key==='fire')harp.pet()
    else showMenu()
  }else setArcadeInput(key,down)
}
function coord(ev){
  const r=glass.getBoundingClientRect()
  return {x:Math.round(320*(ev.clientX-r.left)/r.width),y:Math.round(240*(ev.clientY-r.top)/r.height)}
}
screen.onpointerdown=ev=>{
  if(!game||!power)return
  const {x,y}=coord(ev)
  if(gameMenu()){
    const index=Math.floor((y-48)/37)
    if(x>=20&&x<300&&index>=0&&index<4&&(y-48)%37<32)selectCart(index)
  }else if(isCradle()){
    if(y>217&&x>225){harp.undo();return}
    screen.setPointerCapture(ev.pointerId)
    harp.begin(point(x,y))
  }else if(consoleStatus().cartridge===CONSOLE_CARTRIDGES[2].title&&x<119&&y>172){
    const row=Math.min(3,Math.max(0,Math.floor((y-176)/12)))
    for(let i=0;i<4&&consoleStatus().rpgCursor!==row;i++)consoleButton('right')
    consoleButton('fire')
  }else consoleButton('fire')
}
screen.onpointermove=ev=>{
  if(isCradle()&&harp.editing){let {x,y}=coord(ev);harp.move(point(x,y))}
  else if(!game&&time>0&&ev.pointerType==='mouse'&&ev.clientY>glass.getBoundingClientRect().bottom-glass.clientHeight*.3)hud()
}
screen.onpointerup=ev=>{if(isCradle()&&harp.editing){let {x,y}=coord(ev);harp.end(point(x,y))}}
screen.onpointercancel=()=>harp.cancel()
screen.onclick=()=>{if(!game||!power)togglePlay()}
screen.onkeydown=ev=>{if(!game&&ev.key==='Enter'){ev.preventDefault();togglePlay()}}
$('transport').onpointermove=()=>hud(true,true)
$('transport').onpointerleave=()=>{if(playing)hud()}
seek.oninput=()=>jump(+seek.value)
seek.onfocus=()=>hud(true,true)
level.oninput=()=>changeVolume(+level.value)
const tvActions=[()=>channel(-1),()=>channel(1),()=>episode(-1),togglePlay,()=>episode(1)]
buttons.forEach((id,i)=>{
  const b=$(id),cmd=['down','up','left','fire','right'][i]
  b.onpointerdown=ev=>{
    if(!game||!power||ev.button!==0)return
    b.setPointerCapture(ev.pointerId)
    handleGame(cmd,true)
  }
  b.onpointerup=b.onpointercancel=()=>handleGame(cmd,false)
  b.onclick=ev=>{
    if(!power)return togglePower()
    if(!game)return tvActions[i]()
    if(!ev.detail){handleGame(cmd,true);handleGame(cmd,false)}
  }
})
$('power').onclick=togglePower
$('plus').onclick=()=>{changeVolume(volume+10);notice('VOL '+volume)}
$('minus').onclick=()=>{changeVolume(volume-10);notice('VOL '+volume)}
$('volume').onclick=mute
$('games').onclick=$('input').onclick=()=>switchInput()
$('console').onclick=()=>switchInput(true)
$('tapes').onclick=()=>openGuide('films')
$('guide').onclick=()=>openGuide('shows')
$('number').onclick=()=>game?showMenu():openGuide(ep.channel===35?'films':'shows')
function full(enabled){
  room.classList.toggle('full',enabled)
  key('expand',enabled?'shrink':'expand',enabled?'Exit fullscreen':'Fullscreen','F')
}
async function fullscreen(){
  const enable=!room.classList.contains('full')
  full(enable)
  try{
    if(enable)await document.documentElement.requestFullscreen?.()
    else if(document.fullscreenElement)await document.exitFullscreen()
  }catch{}
}
$('expand').onclick=fullscreen
document.addEventListener('fullscreenchange',()=>full(!!document.fullscreenElement))
function settings(){
  for(const id of ['lines','auto','rate','large']){
    const el=$(id)
    if(id==='rate')el.value=options[id]||'1'
    else el.checked=options[id]??el.defaultChecked
    el.onchange=()=>{
      options[id]=id==='rate'?el.value:el.checked
      persist();apply()
    }
  }
  function apply(){
    room.classList.toggle('noLines',!$('lines').checked)
    room.classList.toggle('big',$('large').checked)
    speed=+$('rate').value
    auto=$('auto').checked
  }
  apply()
}
$('settings').onclick=()=>{release();prefs.showModal();renderAudio()}
for(const dialog of [prefs,listing]){
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.addEventListener('close',renderAudio)
  dialog.onclick=ev=>{
    if(ev.target!==dialog)return
    const r=dialog.getBoundingClientRect()
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close()
  }
}
function reportCatalog(result){
  const state=result?.source==='live'?'Synced':revision?'Saved copy':'Built-in guide'
  $('catalogStatus').textContent=state+' · '+catalog.length+' programs'
  $('catalogStatus').title=revision?'Revision '+revision.slice(0,8):'Offline catalog'
}
// The current program and playback clock remain pinned until the next tune.
async function refreshCatalog(initial=false){
  if(syncing)return
  syncing=true
  $('sync').disabled=true
  $('catalogStatus').textContent='Checking for episodes…'
  try{
    const result=await loadCatalog()
    const feed=result?.feed
    if(feed&&feed.revision!==revision&&(result.source==='live'||!revision)){
      revision=feed.revision
      programs=feed.programs
      indexCatalog(feed.catalog)
      cache.clear()
      for(const [id,old] of queue){
        const item=channels.get(id)?.find(e=>e.slug===old.slug)
        if(item)queue.set(id,item)
        else queue.delete(id)
      }
      if(series&&!channels.has(series))series=null
      if(listing.open)drawGuide()
      if(initial&&serial===1&&!game&&!time&&!playing&&power){
        await tune(requestedEpisode(),false,true)
      }
    }
    reportCatalog(result)
  }finally{
    checkedAt=Date.now();syncing=false;$('sync').disabled=false
  }
}
$('sync').onclick=()=>refreshCatalog()
function openGuide(section){
  if(Date.now()-checkedAt>180000)void refreshCatalog()
  release();notice('');$('search').value=''
  series=null;kind=section
  drawGuide()
  listing.showModal()
  renderAudio()
}
function programRow(e,overview){
  const button=document.createElement('button')
  const current=overview?e.channel===ep.channel:e.slug===ep.slug
  button.className='row'+(current?' on':'')
  if(current)button.setAttribute('aria-current','true')
  const art=document.createElement('span')
  art.className='thumb'
  if(e.channel===45)art.innerHTML='<img alt="" src="./assets/dogs.webp">'
  else{
    const canvas=document.createElement('canvas')
    canvas.width=360;canvas.height=270
    art.append(canvas);setReady.then(()=>thumbnail(canvas,e))
  }
  const body=document.createElement('span')
  body.className='meta'
  const main=document.createElement('b')
  const sub=document.createElement('span')
  sub.className='secondary'
  const list=channels.get(e.channel)
  const film=e.channel===35
  main.textContent=overview||film?clean(e.title):e.episode.replace(/^S\d+E\d+\s*/i,'')
  if(overview){
    const many=list.length>1
    const count=list.length+(many?' episodes':' episode')
    sub.textContent=count+' · '+fmt(list.reduce((t,item)=>t+item.duration,0))
  }else if(film)sub.textContent='CH 35 · '+fmt(e.duration)
  else sub.textContent=(e.episode.match(/^S\d+E\d+/i)?.[0]||clean(e.title))+' · '+fmt(e.duration)
  body.append(main,sub)
  const tail=document.createElement('span')
  tail.className='tail'
  if(overview)tail.textContent='CH '+e.channel
  else tail.innerHTML='<i>'+icon('play')+'</i>'
  button.append(art,body,tail)
  button.onclick=()=>{
    if(overview&&list.length>1){
      series=e.channel;drawGuide();$('back').focus()
    }else{
      listing.close();tune(e,true)
    }
  }
  return button
}
function drawGuide(){
  let text=$('search').value.trim().toLowerCase().replaceAll('&','and')
  const shows=kind==='shows'
  $('browse').hidden=!!series
  $('details').hidden=!series
  $('showsTab').setAttribute('aria-pressed',shows)
  $('filmTab').setAttribute('aria-pressed',!shows)
  $('search').placeholder=shows?'Search shows and episodes':'Search movies'
  let list,overview=false
  if(series){
    list=channels.get(series)
    $('series').textContent='CH '+series+' · '+clean(list[0].title)
  }else if(!shows)list=(channels.get(35)||[]).filter(e=>e.title.toLowerCase().includes(text))
  else if(text){
    list=catalog.filter(e=>e.channel!==35&&(e.title+' '+e.episode+' CH '+e.channel).toLowerCase().includes(text))
  }else {list=firstShows;overview=true}
  const body=$('results')
  body.replaceChildren(...list.map(e=>programRow(e,overview)))
  body.scrollTop=0
  if(!list.length){
    const blank=document.createElement('p')
    blank.textContent='No matches. Try another title or channel.'
    body.append(blank)
  }
}
$('back').onclick=()=>{series=null;drawGuide();$('showsTab').focus()}
$('search').oninput=drawGuide
$('showsTab').onclick=()=>{kind='shows';$('search').value='';drawGuide()}
$('filmTab').onclick=()=>{kind='films';$('search').value='';drawGuide()}
function keyboard(ev){
  if(ev.altKey||ev.metaKey||ev.ctrlKey||modal())return
  const k=ev.key.toLowerCase(),down=ev.type==='keydown'
  if(ev.target.tagName==='INPUT'&&k.startsWith('arrow'))return
  if(ev.target.tagName==='BUTTON'&&ev.target.matches?.(':focus-visible')&&(k==='enter'||k===' '))return
  if(game&&power){
    const cmd={a:'left',d:'right',arrowleft:'left',arrowright:'right',arrowup:'up',arrowdown:'down',' ':'fire',enter:'fire'}[k]
    if(cmd){
      ev.preventDefault()
      if(!ev.repeat)handleGame(cmd,down)
      return
    }
  }
  if(!down)return
  if(k==='escape'){
    if(room.classList.contains('full')){full(false);return}
    if(game)switchInput(false)
    else hud(false)
    return
  }
  const commands={
    ' ':togglePlay,g:()=>openGuide('shows'),m:mute,f:fullscreen,
    v:()=>{if(!game&&power)selectStyle(style==='pixel'?'3d':'pixel')},
    c:()=>game?showMenu():switchInput(true),r:()=>game&&showMenu(),
    arrowleft:()=>jump(time-10),arrowright:()=>jump(time+10),
    arrowup:()=>channel(1),arrowdown:()=>channel(-1)
  }
  if(commands[k]){
    ev.preventDefault()
    if(!ev.repeat||k==='arrowleft'||k==='arrowright')commands[k]()
  }
}
window.addEventListener('keydown',keyboard)
window.addEventListener('keyup',keyboard)
window.addEventListener('blur',release)
document.addEventListener('visibilitychange',()=>{if(document.hidden){release();track.pause()}else renderAudio()})
settings();changeVolume(volume,false)
const initialSeconds=Number.isFinite(+query.get('t'))?Math.max(0,+query.get('t')):0
const startAt=ep.slug===query.get('show')?initialSeconds:0
tune(ep,startAt>0&&query.get('paused')!=='1',true,startAt)
if(requestedStyle==='3d'||(requestedStyle!=='pixel'&&options.pictureStyle==='3d'))void selectStyle('3d')
if(!linked)void refreshCatalog(true)
else if(query.has('show')&&ep.slug!==query.get('show'))notice('Episode unavailable. Try refreshing the guide.',5000)
if(query.get('channel')==='0')switchInput(true)
if(query.get('view')==='picture')full(true)
requestAnimationFrame(tick)
