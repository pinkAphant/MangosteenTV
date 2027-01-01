// Give a vision model two calibrated views and one known dimension per asset.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium} from 'playwright-core'
import {exportSceneToRawGlb} from '@khr3/core/bundle'
import {js} from '../sand/preview.mjs'
import assert from 'node:assert/strict'
const dir=resolve('.training/native/dataset')
const read=name=>readFileSync(dir+'/'+name+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:js.outputFiles[0].text})
 mkdirSync(dir+'/views',{recursive:true})
 for(const split of ['train','dev']){
  const data=read(split),manifest=read(split+'.manifest')
  const pairs=[]
  for(const [i,row] of data.entries()){
   const {id,dims}=manifest[i]
   assert(/^[a-z0-9_-]+$/i.test(id))
   const {build}=await import(dir+'/programs/'+id+'.mjs')
   const model=build()
   model.updateMatrixWorld(true)
   // Bake matrices for glTF exporters that otherwise decompose nested transforms.
   for(const mesh of model.children){
    mesh.geometry.applyMatrix4(mesh.matrix)
    mesh.matrix.identity()
    mesh.position.set(0,0,0)
    mesh.matrixAutoUpdate=true
   }
   const glb=await exportSceneToRawGlb(model)
   for(const mesh of model.children){mesh.geometry.dispose();mesh.material.dispose()}
   const {url,size}=await page.evaluate(b=>window.preview(b),Buffer.from(glb).toString('base64'))
   const sorted=[...dims].sort((a,b)=>a-b)
   assert(size.every((d,k)=>Math.abs(d-sorted[k])<.06),id)
   const file='views/'+id+'.jpg'
   writeFileSync(dir+'/'+file,Buffer.from(url.split(',')[1],'base64'))
   const [system,,assistant]=row.messages
   pairs.push(JSON.stringify({id,image:file,messages:[system,{role:'user',content:[{type:'image'},{type:'text',text:'Reconstruct the object from the two views. Its largest XYZ extent is '+sorted[2]+' mm.'}]},assistant]}))
   if((i+1)%200===0)console.log(split,i+1)
  }
  writeFileSync(dir+'/'+split+'.vision.jsonl',pairs.join('\n')+'\n')
  console.log(split,pairs.length)
 }
}finally{await browser.close()}
