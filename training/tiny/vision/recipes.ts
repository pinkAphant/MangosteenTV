import {parse} from '../solids.ts'
export const samples=[
'ball #de3030 100','box #367ac2 100 100 100','drum #ebae31 100 50','washer #398b57 100 20 50',
'drum #367ac2 100 20\nball #de3030 80','box #398b57 100 30 100\ndrum #ebae31 60 50'
]
const shapes=['empty','box','drum','ball','washer']
const palette=['#de3030','#367ac2','#ebae31','#398b57']
const slotSize=shapes.length+palette.length+3
const oneHot=(values:string[],v:string)=>values.map(x=>Number(x===v))
export function target(recipe:string){
  const layers=parse(recipe)
  return [0,1].flatMap(i=>{
    const p=layers[i]
    return [...oneHot(shapes,p?.type??'empty'),...oneHot(palette,p?.color),
      p?p.w*10:0,p?p.h*10:0,p?p.d*10:0]
  })
}
function best(values:number[],options:string[],exclude:string[]=[]){
  return options.filter(x=>!exclude.includes(x)).reduce((a,b)=>values[options.indexOf(a)]>values[options.indexOf(b)]?a:b)
}
export function decode(values:number[],width=100){
  if(values.length!==2*slotSize||!values.every(Number.isFinite)||width<10||width>700||!Number.isInteger(width))throw Error('Invalid prediction or width')
  const lines=[]
  for(let i=0;i<2;i++){
    const slot=values.slice(i*slotSize,(i+1)*slotSize)
    const type=best(slot,shapes,i?['washer']:['empty'])
    if(type==='empty')break
    const color=best(slot.slice(shapes.length),palette)
    const [w,h,d]=slot.slice(-3).map(x=>Math.max(1,Math.min(999,Math.round(x*width))))
    const diameter=i?Math.min(width,w):width
    let line=type+' '+color+' '+diameter
    if(type!=='ball')line+=' '+h
    if(type==='box')line+=' '+d
    if(type==='washer')line+=' '+Math.min(d,diameter-1)
    lines.push(line)
    if(type==='washer'||type==='ball')break
  }
  return lines.join('\n')
}
export function generate(seed:number,count:number,excluded:Set<string>){
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const pick=(array:string[])=>array[Math.floor(random()*array.length)]
  const mm=(lo:number,hi:number)=>lo+Math.floor(random()*(hi-lo+1))
  const rows:string[]=[]
  while(rows.length<count){
    const choice=random()
    const bottom=choice<.12?'washer':choice<.18?'ball':pick(['drum','box'])
    const two=choice>.46
    const color=pick(palette)
    const layer=(type:string,tint:string,w:number,h:number)=>{
      let s=type+' '+tint+' '+w
      if(type!=='ball')s+=' '+h
      if(type==='box')s+=' '+mm(Math.round(w*.48),w)
      if(type==='washer')s+=' '+mm(28,78)
      return s
    }
    let recipe=layer(bottom,color,100,mm(14,bottom==='washer'?35:two?62:108))
    if(two){
      recipe+='\n'+layer(pick(['drum','box','ball']),pick(palette.filter(x=>x!==color)),mm(40,95),mm(18,80))
    }
    // A sphere's normalized silhouette has one possible size. Reserve the red sphere for testing.
    if(excluded.has(recipe))continue
    excluded.add(recipe)
    rows.push(recipe)
  }
  return rows
}
