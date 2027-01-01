const sets=new Image()
sets.src='./assets/sets.webp'
export const setReady=sets.decode().catch(()=>{})
const locations=[
  'yard meadow orchard farmyard','camp ridge trail','alley street road hideout car beigecar','counter market office',
  'club courtroom theater throne dungeon','farm village','forest jungle cave ruins keep treehouse','pond swamp hotspring',
  'harbor seabed boardwalk bridge beach tower','rooftop sky plane','bakery kitchen diner','aurora ice northpole rookery canyon volcano',
  'laundromat lab','snowtown square rink','fireside cottage livingroom attic bedroom beigemansion school library workshop','train station'
]
function setIndex(e,set){
  if(set==='yard'&&[52,63].includes(e.channel))return 5
  if(set==='yard'&&e.channel===61)return 7
  if(set==='yard'&&e.channel===56)return 6
  return Math.max(0,locations.findIndex(words=>words.split(' ').includes(set)))
}
function backdrop(ctx,e,set){
  const n=setIndex(e,set),w=sets.naturalWidth/4,h=sets.naturalHeight/4
  if(w)ctx.drawImage(sets,n%4*w+3,Math.floor(n/4)*h+3,w-6,h-6,0,0,360,270)
  else {ctx.fillStyle='#674790';ctx.fillRect(0,0,360,270)}
  if(e.slug==='eleven-seconds-of-dot'&&set==='rooftop'){
    ctx.fillStyle='rgba(22,12,70,.62)'
    ctx.fillRect(0,0,360,270)
    ctx.fillStyle='#ffe7aa'
    for(let i=0;i<50;i++)ctx.fillRect((i*137)%360,(i*i*19)%67,1,1)
    for(let y=-12;y<=12;y++){
      const w=Math.floor(Math.sqrt(144-y*y))
      ctx.fillRect(305-w,34+y,2*w+1,1)
    }
  }
}
function shade(color,k){
  const val=parseInt(color.slice(1),16)
  return 'rgb('+[16,8,0].map(x=>Math.round(((val>>x)&255)*k)).join(',')+')'
}
// A small articulated sprite rig. Draw in whole virtual pixels and scale without filtering.
const sprite=document.createElement('canvas')
sprite.width=96;sprite.height=104
const c=sprite.getContext('2d')
const ink='#281632',white='#fff8e5',blush='#fc8c80'
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
function oval(x,y,rx,ry,col,edge=0,color=ink){
  if(edge)oval(x,y,rx+edge,ry+edge,color)
  for(let j=-ry;j<=ry;j++){
    const r=Math.round(rx*Math.sqrt(1-(j/(ry+.4))**2))
    box(x-r,y+j,r*2+1,1,col)
  }
}
function triangle(x,y,w,h,col){
  for(let j=0;j<h;j++){
    const r=Math.round(w*(j+1)/h)
    box(x-r,y+j,2*r+1,1,col)
  }
}
function eye(x,y,open,emote,dir){
  if(!open||emote==='sleepy'){box(x-4,y,9,2,ink);box(x-3,y+2,7,1,ink);return}
  if(emote==='giddy'||emote==='excited'){box(x-4,y,2,3,ink);box(x+3,y,2,3,ink);box(x-2,y-2,5,2,ink);return}
  oval(x,y,5,7,white,1)
  oval(x+dir,y+1,3,5,ink);box(x+dir-1,y-3,3,3,'#fff')
  if(emote==='panicked')oval(x,y+1,2,2,ink)
  if(emote==='furious'||emote==='shout'||emote==='gloomy'){
    const f=(x>0?1:-1)*(emote==='gloomy'?-1:1)
    for(let j=-2;j<=2;j++) box(x+j*2,y-8-j*f,3,3,ink)
  }
}
function puppet(ctx,actor,x,feet,size,t,active=false,action='',emote='',seed=0){
  if(!actor)return
  let {look:l,color:b,accent:a,wear=[]}=actor
  b=b||'#ec9e5d'
  const is=names=>names.split(' ').includes(l)
  const bird=is('duck pigeon chicken parrot owl penguin crow')
  const amphibian=is('frog toad axolotl'),bug=l==='bug',dog=l==='dog'
  const dark=shade(b,.68),light=shade(b,1.2),mask=a||shade(b,1.42)
  const dir=x>180?-1:1
  const clock=t*5+seed*6
  const jump=action==='hop'?Math.abs(Math.sin(t*8))*16:action==='dance'?Math.abs(Math.sin(t*12))*8:0
  const bob=Math.round(Math.sin(clock)*(active?2:1)),wave=Math.round(Math.sin(t*19)*4)
  const blink=(t+seed*1.67)%3.4<.105
  const flip=action==='spin'&&Math.sin(16*t)>0?-1:1
  if(bug)size*=.84
  const flight=bug?18+Math.round(5*Math.sin(t*7+seed)):0
  c.resetTransform();c.clearRect(0,0,96,104);c.translate(48,98)
  oval(0,-2,22,3,'#27113470')
  c.translate(action==='wiggle'||action==='dance'?wave:0,-Math.round(jump)-flight)
  c.scale(flip,1)
  // Tail, feet, and tummy.
  if(is('dog squirrel fox wolf cat raccoon beaver mouse lion')){
    oval(-21,-14+bob,7,11,dark,2);oval(-23,-21+bob,5,5,l==='fox'?white:b)
    if(l==='raccoon')box(-27,-18+bob,11,4,ink)
  }
  if(bug){
    for(let s of [-1,1])oval(19*s,-24+wave,10,8,'#dbffff',2)
  }
  for(let s of [-1,1])oval(s*10,-5+(action==='dance'?s*bob:0),8,4,bird?'#ffb137':dark,2)
  oval(0,-19,18,16,dark,2);oval(0,-21,16,14,b);oval(1,-17,10,11,bug?ink:mask)
  for(let s of [-1,1]){
    const arm=action==='wave'&&s===dir||action==='shrug'||action==='dance'
    const clap=action==='clap'
    oval(s*(clap?8+wave:17),arm?-29+wave:-18+bob,5,arm?8:6,b,2)
  }
  if(wear.includes('scarf')||dog&&b==='#d9a24a'){
    box(-15,-33,31,7,ink);box(-14,-32,29,5,'#ec4652')
    for(let i=0;i<9;i++)box(-8+i,-27+i,17-i*2,1,'#c82848')
    box(-21,-32,7,9,'#fe6253')
  }
  c.translate(action==='bonk'?wave:0,-48+bob+(action==='nod'?wave:0)+(action==='bonk'?6:0))
  // Ears and the silhouette specific to each family.
  for(let s of [-1,1]){
    if(is('cat fox wolf raccoon bat dragon')){
      triangle(s*16,-32,11,23,ink);triangle(s*16,-27,8,18,b);triangle(s*16,-23,5,11,'#f29794')
    }else if(is('bunny donkey')){
      oval(12*s,-24,7,18,b,2);oval(12*s,-25,3,13,'#ffada2')
    }else if(is('deer reindeer goat cow')){
      box(s*13-2,-32,5,22,'#6a3c37');box(s*17-4,-25,9,4,'#6a3c37');box(s*21-1,-30,4,9,'#6a3c37')
      oval(s*22,-14,8,5,b,2)
    }else if(bug){
      for(let i=0;i<15;i++)box((11+Math.floor(i*.48))*s-1,-16-i,3,2,ink)
      oval(18*s,-31,3,3,ink)
    }else if(is('bear panda mouse koala lion pig hamster squirrel beaver elephant capybara')){
      const rad=is('koala mouse elephant')?12:8
      oval(19*s,-14,rad,rad,l==='panda'?ink:b,2);oval(19*s,-14,rad-4,rad-4,l==='panda'?dark:'#f2a297')
    }else if(is('frog toad'))oval(13*s,-15,9,10,b,2)
    else if(l==='crab')oval(27*s,-7+wave,6,9,b,2)
  }
  if(is('hedgehog sheep lion yeti')){
    for(let i=0;i<13;i++)oval(Math.round(23*Math.cos(i*.483)),Math.round(19*Math.sin(i*.483)),7,7,l==='lion'?'#b25634':l==='hedgehog'?dark:white,1)
  }
  oval(0,0,24,20,dark,2);oval(0,-2,23,18,b);oval(-5,-12,12,5,light)
  if(l==='sheep')oval(0,-1,20,17,'#b88972')
  if(dog){for(let s of [-1,1]){oval(s*22,-4-bob,7,14,dark,2);oval(s*21,-7-bob,6,10,shade(b,.8))}}
  if(is('duck chicken parrot pigeon crow penguin owl')){
    if(l==='chicken'){oval(-5,-20,5,6,'#ff3442',1);oval(2,-21,4,7,'#ff3442',1)}
    for(let s of [-1,1])oval(8*s,2,11,13,white)
  }
  if(is('panda raccoon owl'))for(let s of [-1,1])oval(11*s,-2,8,10,l==='owl'?mask:'#493547')
  if(is('cat wolf fox')){for(let j=-1;j<=1;j++)box(j*6-1,-19+Math.abs(j),3,6,dark)}
  if(is('frog toad'))for(let s of [-1,1])oval(13*s,-13,8,9,b)
  if(bug)for(let s of [-1,1]){oval(17*s,-10,3,3,ink);oval(20*s,3,3,3,ink)}
  if(l==='snowman')box(0,-2,16,4,'#e97633')
  if(l==='guy'||l==='elf')oval(0,-14,21,7,actor.hair||'#703f31')
  const eyeY=amphibian?-11:-3
  for(let s of [-1,1]){
    eye((amphibian?13:10)*s,eyeY,!blink,emote,dir)
    oval(16*s,5,3,1,blush)
    if(l==='cat'||l==='mouse'||l==='seal')for(let line of [3,7])box(21*s-6,line,13,1,ink)
  }
  if(!amphibian&&!bug&&!bird&&!is('guy gingerbread elf ghost')){
    oval(dir*2,8,13,8,l==='pig'?'#ffaaa8':a||'#ffe7c2')
    if(l==='pig'||l==='cow'){oval(0,6,8,4,'#fb9396');for(let s of [-1,1])box(3*s-1,5,2,3,ink)}
    else if(l==='elephant')oval(6,10,4,11,dark,1)
    else{oval(dir*2,4,dog?6:4,dog?4:3,ink);box(dir*2-2,2,3,1,white)}
  }
  if(bird)oval(dir*2,6,9,4,'#ffac27',1)
  const mouthY=bird?8:amphibian?5:bug?8:11
  if(active&&Math.sin(22*t)>-.25||emote==='shout'||emote==='giddy'){
    oval(dir*2,mouthY,5,emote==='shout'?5:3,ink)
    oval(dir*2,mouthY+2,3,1,'#fd8292')
  }else{
    let m=emote==='gloomy'||emote==='panicked'?1:-1
    box(-4+dir,mouthY,9,2,ink);for(let s of [-1,1])box(5*s+dir-1,mouthY+m*2,2,2,ink)
  }
  if(wear.includes('shades')||actor.glasses){
    box(-21,-8,43,3,ink)
    for(let s of [-1,1]){oval(s*10,-4,8,6,actor.glasses?'#c4cfff4d':ink,2);box(10*s-5,-7,4,2,'#f1dfff')}
  }
  if(wear.includes('bow')||wear.includes('bowtie')){
    const top=wear.includes('bow'),y=top?-17:22,x=top?14:0
    for(let s of [-1,1])oval(x+6*s,y,5,5,'#fd4467',1)
    oval(x,y,3,3,'#ff9f9b',1)
  }
  if(wear.includes('partyhat')||wear.includes('santahat')){
    const santa=wear.includes('santahat')
    triangle(0,-43,14,25,ink);triangle(0,-40,11,22,santa?'#ed3a49':'#ac65e0')
    box(-14,-21,29,5,santa?white:'#ffcd4d')
    oval(0,-40,4,4,santa?white:'#ffe579',1)
  }
  if(wear.includes('crown')){box(-12,-25,25,9,'#ffbe33');for(let j of [-10,0,10])triangle(j,-33,4,9,'#ffdc57')}
  if(wear.includes('tophat')){box(-10,-36,21,18,ink);box(-16,-20,33,4,ink);box(-10,-24,21,4,'#e9476b')}
  if(wear.includes('chefhat')){box(-13,-31,26,14,white);for(let s of [-1,0,1])oval(10*s,-31,8,7,white)}
  ctx.drawImage(sprite,Math.round(x-48*size),Math.round(feet-98*size),Math.round(96*size),Math.round(104*size))
}
export function thumbnail(canvas,e){
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingEnabled=false
  backdrop(ctx,e,e.set)
  puppet(ctx,e.leads[0],180,292,3.1,1)
}
export function titleShot(ctx,e,set=e.set){
  backdrop(ctx,e,set)
  const pair=e.leads.slice(0,2)
  pair.forEach((a,i)=>puppet(ctx,a,pair.length===1?180:112+i*136,256,1.74,1,false,'','',i))
}
// Resolve each shot once so scrubbing and resuming never rely on a previous frame.
export function compile(data,e){
  const keys=Object.keys(data.cast)
  let set=e.set,sceneCast=keys,shot='wide',start=0,garland
  const frames=[]
  data.cues.forEach((cue,i)=>{
    if(cue.do==='set'){
      set=cue.name;shot='wide';garland=cue.garland
      const present=[]
      for(let j=i+1;j<data.cues.length&&data.cues[j].do!=='set';j++){
        const key=data.cues[j].who
        if(key&&!present.includes(key))present.push(key)
      }
      sceneCast=cue.cast||present
      if(!sceneCast.length)sceneCast=keys
    }
    if(cue.do==='cam')shot=cue.shot
    if(cue.end<=start)return
    const who=cue.who||shot
    const close=!!data.cast[shot]&&shot===who
    const shown=close?[who]:sceneCast.slice(0,4)
    if(data.cast[who]&&!shown.includes(who))shown[Math.min(3,shown.length)]=who
    frames.push({cue,start,end:cue.end,set,close,shown,stageCast:sceneCast,shot,garland})
    start=cue.end
  })
  return {frames,cast:data.cast}
}
export function getFrame(frames,time){
  let lo=0,hi=frames.length-1
  while(lo<hi){let mid=(lo+hi)>>1;if(frames[mid].end>time)hi=mid;else lo=mid+1}
  return frames[lo]
}
export function liveShot(ctx,e,data,frame,time){
  const {cue,start,shown,set,close}=frame
  const local=time-start
  backdrop(ctx,e,set)
  const n=shown.length
  shown.forEach((key,i)=>{
    const active=cue.who===key,actor=data.cast[key]
    const s=(close?2.25:n===1?2:n===2?1.72:n===3?1.4:1.17)*Math.max(.83,Math.min(1.1,actor?.scale||1))
    const wobble=active?Math.sin(local*6)*2:0
    const x=n===1?180:180+(i-(n-1)/2)*(n===2?149:n===3?109:84)
    puppet(ctx,actor,x,218+wobble,s,time,active&&cue.do==='say',active?cue.anim:'',active?cue.emote:'',i)
  })
  if(cue.do==='fx'){
    for(let i=0;i<38;i++){
      ctx.fillStyle=['#fff5c9','#ffdb56','#ff81bd','#91ffee'][i%4]
      const x=(i*71+Math.sin(local*5+i)*12)%360,y=(local*132+i*23)%270
      ctx.fillRect(x,y,3,6)
    }
  }
}
