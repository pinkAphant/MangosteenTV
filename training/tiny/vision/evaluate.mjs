import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {parse} from '../solids.ts'
import {generate} from './recipes.ts'
const dir='.training/webtiny/vision'
const read=name=>JSON.parse(readFileSync(dir+'/'+name+'.json','utf8'))
const {train,valid,test,samples}=read('splits')
const all=[...train,...valid,...test,...samples]
assert.equal(new Set(all).size,all.length)
const fresh=generate(1297,100,new Set(all))
const bundle=await build({stdin:{contents:`
import {makeRenderer} from './view.ts'
import {infer} from './predict.ts'
import {refine} from './refine.ts'
import {compile,parse} from '../solids.ts'
import { validateKhrGlb } from '@khr3/core/glb'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'
import {Box3,Vector3} from 'three'
const view=makeRenderer()
window.evaluateModel=async function(reference,model){
 const canvas=view.render(reference)
 const start=performance.now()
 const initial=infer(model,canvas)
 const prediction=refine(canvas,initial,view.render)
 const ms=performance.now()-start
 const glb=await compile(prediction)
 if(!validateKhrGlb(new Uint8Array(glb)).valid)throw Error('Invalid KHR export')
 const bundle=await loadKhrGlb(glb)
 try{
  const layers=parse(prediction)
  const colliders=bundle.bodies.flatMap(b=>b.colliders)
  const types={box:'box',drum:'cylinder',ball:'sphere',washer:'trimesh'}
  if(colliders.length!==layers.length||!layers.every((p,i)=>colliders[i].shape.type===types[p.type]))throw Error('Wrong collider')
  const box=new Box3().setFromObject(bundle.scene,true)
  const size=box.getSize(new Vector3()).toArray()
  const expected=[Math.max(...layers.map(p=>p.w)),layers.reduce((sum,p)=>sum+p.h,0),Math.max(...layers.map(p=>p.type==='box'?p.d:p.w))]
  if(Math.abs(box.min.y)>1e-5||size.some((v,i)=>Math.abs(v-expected[i])>1e-5))throw Error('Extent mismatch')
  return {reference,initial,prediction,ms}
 }finally{disposeKhrBundle(bundle)}
}`,resolveDir:process.cwd()+'/training/tiny/vision'},bundle:true,write:false})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 await page.evaluate(data=>{window.weights=data},read('model'))
 const report={}
 for(const [name,rows] of Object.entries({samples,fresh,test})){
  const cases=[]
  for(const text of rows){
   const result=await page.evaluate(text=>window.evaluateModel(text,window.weights),text)
   const source=parse(result.reference),got=parse(result.prediction)
   const layers=source.length===got.length&&source.every((s,i)=>s.type===got[i].type)
   const color=layers&&source.every((s,i)=>s.color===got[i].color)
   const fit=layers&&source.every((s,i)=>['w','h','d'].every(axis=>Math.abs(s[axis]-got[i][axis])<=s[axis]*.1+1e-8))
   cases.push({...result,layers,color,fit,both:fit&&color})
  }
  const summary={n:cases.length,medianMs:cases.map(r=>r.ms).sort((a,b)=>a-b)[Math.floor(cases.length/2)]}
  for(const key of ['layers','color','fit','both'])summary[key]=cases.filter(r=>r[key]).length
  console.log(name,summary)
  report[name]={summary,cases}
 }
 writeFileSync(dir+'/refined.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
