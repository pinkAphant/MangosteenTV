import {chromium} from 'playwright-core'
import {delivery,validateMovie} from '../../src/engine/showScript.ts'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {dir} from './fire.mjs'
export const key=(text,options)=>createHash('sha256').update(JSON.stringify([text,options])).digest('hex')
export const records=()=>new Map((fs.existsSync(dir+'samples.ndjson')?fs.readFileSync(dir+'samples.ndjson','utf8'):'').trim().split('\n').filter(Boolean).map(s=>{let r=JSON.parse(s);return [r.key,r]}))
async function measure(){
 const cache=records()
 const movie=validateMovie(JSON.parse(fs.readFileSync(process.argv[2]??dir+'cut.json')))
 const q=movie.cues.flatMap((cue,i)=>{
 if(cue.do!=='say')return []
 const options=delivery(movie,cue),id=key(cue.text,options)
 if(cache.has(id))return []
 cache.set(id,true)
 return [{text:cue.text,options,key:id,i}]
 })
 console.log('Outstanding',q.length)
 if(!q.length)return
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage()
 await page.route('**/measure.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
 await page.goto('http://localhost:4448/measure.html')
 page.on('pageerror',e=>console.error(e.message))
 await page.exposeFunction('record',row=>fs.appendFileSync(dir+'samples.ndjson',JSON.stringify(row)+'\n'))
 await page.evaluate(async queue=>{
 async function worker(){
 const w=new Worker('/src/engine/kitten.worker.ts',{type:'module'})
 try{
 while(queue.length){
 const {key,i,text,options}=queue.shift()
 const row=await new Promise((resolve,reject)=>{
 const timeout=setTimeout(()=>reject(Error('worker timeout '+i)),60000)
 w.onerror=e=>reject(Error(e.message))
 w.onmessage=({data:d})=>{
 clearTimeout(timeout)
 if(d.error)return reject(Error(d.error))
 const {samples,sampleRate,playbackRate}=d
 let energy=0
 for(const s of samples)energy+=s*s
 if(!(energy>0.001&&sampleRate===24000))return reject(Error('invalid audio '+i))
 resolve({key,samples:samples.length,sampleRate,rate:Math.fround(playbackRate),rms:Math.sqrt(energy/samples.length)})
 }
 w.postMessage({id:i,text,options})
 })
 await window.record(row)
 }
 }finally{w.terminate()}
 }
 await Promise.all(Array.from({length:3},worker))
 },q)
 }finally{await browser.close()}
 console.log('Measured',records().size)
}
if(import.meta.main)await measure()
