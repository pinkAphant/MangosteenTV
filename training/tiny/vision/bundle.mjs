import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const out='.training/webtiny/vision'
const weights=readFileSync(out+'/model.json','utf8')
const {test}=JSON.parse(readFileSync(out+'/splits.json','utf8'))
const js=await build({entryPoints:['training/tiny/vision/demo.ts'],bundle:true,write:false,minify:true,define:{MODEL:weights,TESTS:JSON.stringify(test)}})
const html=readFileSync('training/tiny/vision/demo.html','utf8')
writeFileSync(out+'/workbench.html',html.replace('/*BUNDLE*/',()=>js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')))
