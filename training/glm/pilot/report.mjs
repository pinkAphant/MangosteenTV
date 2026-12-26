import fs from 'node:fs'
import {build} from 'esbuild'
const json=file=>JSON.parse(fs.readFileSync(file+'.json'))
const samples=label=>fs.readFileSync(label+'.jsonl','utf8').trim().split('\n').map(JSON.parse).sort((a,b)=>a.trial-b.trial)
const data={cases:json('holdout'),results:json('results'),base:samples('base'),tuned:samples('tuned')}
const js=await build({entryPoints:['review.js'],write:false,bundle:true})
const html=fs.readFileSync('review.html','utf8').replace('/* DATA */',()=> 'window.pilot='+JSON.stringify(data).replaceAll('<','\\u003c')+';'+js.outputFiles[0].text)
fs.writeFileSync('comparison.html',html)
