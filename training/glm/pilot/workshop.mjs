import {pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
import fs from 'node:fs'
import {build} from 'esbuild'
const dist=process.env.KOLMO_DIST||'../../../../Kolmo/dist'
const {buildWorkshop}=await import(pathToFileURL(dist+'/index.js'))
const {disposeRigBundle,exportKhrBundleToGlb}=await import(pathToFileURL(dist+'/cars.js'))
const read=n=>JSON.parse(fs.readFileSync(n+'.json'))
const assets={}
for(const [name,entries] of Object.entries(read('catalog'))){
 for(const [index,{doc}] of entries.entries()){
  const {bundle}=buildWorkshop(doc)
  try{
   const bytes=await exportKhrBundleToGlb(bundle)
   assets[name+index]=gzipSync(new Uint8Array(bytes),{level:6}).toString('base64')
  }finally{disposeRigBundle(bundle)}
 }
}
const data={assets,sets:{holdout:read('holdout'),train:read('train')},answers:{}}
for(const name of ['base','tuned','base-clear','tuned-clear']){
 if(!fs.existsSync(name+'.jsonl'))continue
 const rows=fs.readFileSync(name+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
 if(rows.length===(name.endsWith('clear')?16:64)) data.answers[name]=rows.sort((a,b)=>a.trial-b.trial)
}
const js=await build({entryPoints:['workshop.js'],bundle:true,write:false,minify:true})
const html=fs.readFileSync('workshop.html','utf8').replace('/* DATA */',()=> 'window.kolmo='+JSON.stringify(data).replaceAll('<','\\u003c')+';'+js.outputFiles[0].text.replaceAll('</script','<\\/script'))
fs.mkdirSync('build',{recursive:true})
fs.writeFileSync('build/workshop.html',html)
