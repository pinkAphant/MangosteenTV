import {createServer} from 'node:http'
import {createReadStream,existsSync,statSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,extname} from 'node:path'
import {chromium} from 'playwright-core'
import {build as bundle} from 'esbuild'
import {js} from '../sand/preview.mjs'
import {compile,parse} from './solids.mjs'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'
import { validateKhrGlb } from '@khr3/core/glb'
import {Box3,Vector3} from 'three'
import init from '../../.training/webtiny/node_modules/manifold-3d/manifold.js'
const wasm=await init();wasm.setup()
const folder=resolve('.training/webtiny')
const names={'0.5':'HuggingFaceTB/SmolVLM-500M-Instruct','0.8':'onnx-community/Qwen3.5-0.8B-ONNX','2':'onnx-community/Qwen3.5-2B-ONNX'}
const size=process.argv[2]??'0.8',model=names[size]
if(!model)throw Error('Unknown model size')
const cases=['ball #de3030 100','box #367ac2 100 100 100','drum #ebae31 100 50','washer #398b57 100 20 50','drum #367ac2 100 20\nball #de3030 80','box #398b57 100 30 100\ndrum #ebae31 60 50']
const prompt=`Reconstruct the object shown in two views. Its widest layer is 100 mm wide. Output only a recipe. One line per layer from bottom to top. Use integer millimeters. Choose the closest color: red #de3030, blue #367ac2, yellow #ebae31, green #398b57. Allowed lines:
ball COLOR diameter
box COLOR width height depth
drum COLOR diameter height
washer COLOR diameter height holeDiameter
A drum is a solid cylinder. A washer has a through hole. Example for a red box under a blue cylinder:
box #de3030 100 40 100
drum #367ac2 80 20
No explanation or code fences.`
const program=await bundle({entryPoints:['training/tiny/solids.mjs'],bundle:true,write:false,format:'esm',platform:'browser'})
const libs=folder+'/node_modules/'
const files={
 '/transformers.js':libs+'@huggingface/transformers/dist/transformers.min.js',
 '/manifold.js':libs+'manifold-3d/manifold.js','/manifold.wasm':libs+'manifold-3d/manifold.wasm'
}
for(const suffix of ['wasm','mjs']){
 const file='ort-wasm-simd-threaded.asyncify.'+suffix
 files['/'+file]=libs+'onnxruntime-web/dist/'+file
}
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost').pathname
 if(url==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>CAD browser test</title>');return}
 if(url==='/solids.js'){res.setHeader('Content-Type','text/javascript');res.end(program.outputFiles[0].contents);return}
 const file=files[url]??(url.startsWith('/models/'+model+'/')&&/^[\w./-]+$/.test(url)?folder+url:null)
 if(!file||!existsSync(file)||!statSync(file).isFile()){res.writeHead(404).end();return}
 res.writeHead(200,{'Content-Length':statSync(file).size,'Content-Type':({'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.json':'application/json'})[extname(file)]??'application/octet-stream'})
 createReadStream(file).pipe(res)
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250))})
 page.on('pageerror',e=>console.log(e.message.slice(0,250)))
 const origin='http://127.0.0.1:'+server.address().port
 await page.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
 await page.goto(origin)
 await page.addScriptTag({content:js.outputFiles[0].text})
 const images=[]
 for(const text of cases){
 const bytes=await compile(text,wasm.Manifold)
 const preview=await page.evaluate(b=>window.preview(b),Buffer.from(bytes).toString('base64'))
 images.push(preview.url)
 }
 const setup=await page.evaluate(async(model)=>{
 const cad=await import('/solids.js'),{default:init}=await import('/manifold.js'),m=await init()
 m.setup()
 window.cad=async text=>Array.from(new Uint8Array(await cad.compile(text,m.Manifold)))
 const {env,AutoProcessor,AutoModelForImageTextToText,RawImage}=await import('/transformers.js')
 env.allowLocalModels=true;env.allowRemoteModels=false
 env.localModelPath='/models/'
 env.useBrowserCache=false
 env.backends.onnx.wasm.wasmPaths=location.origin+'/'
 env.backends.onnx.wasm.numThreads=1
 const start=performance.now()
 const processor=await AutoProcessor.from_pretrained(model)
 const net=await AutoModelForImageTextToText.from_pretrained(model,{device:'webgpu',dtype:'q4f16'})
 window.infer=async({image,prompt})=>{
 const img=await RawImage.read(image)
 const messages=[{role:'user',content:[{type:'image'},{type:'text',text:prompt}]}]
 const text=processor.apply_chat_template(messages,{add_generation_prompt:true,enable_thinking:false,tokenize:false})
 const inputs=await processor(text,[img])
 const t=performance.now()
 const output=await net.generate({...inputs,max_new_tokens:72,do_sample:false})
 const tokens=output.slice(null,[inputs.input_ids.dims.at(-1),null])
 return {ms:Math.round(performance.now()-t),tokens:tokens.dims[1],answer:processor.batch_decode(tokens,{skip_special_tokens:true})[0].trim()}
 }
 return {model,loadMs:Math.round(performance.now()-start),vendor:(await navigator.gpu.requestAdapter()).info.vendor}
 },model)
 console.log(setup)
 const results=[]
 for(const [i,image] of images.entries()){
 const row=await page.evaluate(args=>window.infer(args),{image,prompt})
 row.reference=cases[i]
 row.index=i
 try{
 const got=parse(row.answer),want=parse(cases[i])
 const glb=Uint8Array.from(await page.evaluate(text=>window.cad(text),row.answer))
 if(!validateKhrGlb(glb).valid)throw Error('KHR failed')
 const b=await loadKhrGlb(glb)
 const dims=new Box3().setFromObject(b.scene,true).getSize(new Vector3()).toArray()
 disposeKhrBundle(b)
 row.valid=true
 row.layers=got.length===want.length&&got.every((x,k)=>x.type===want[k].type)
 row.color=row.layers&&got.every((x,k)=>x.color.toLowerCase()===want[k].color)
 row.fit=row.layers&&got.every((x,k)=>['w','h','d'].every(axis=>Math.abs(x[axis]-want[k][axis])<=want[k][axis]*.1+1e-8))
 row.dims=dims
 writeFileSync(folder+'/'+size+'-'+i+'.glb',glb)
 }catch(e){row.error=e.message.slice(0,150)}
 results.push(row);console.log(row.index,row.ms,row.answer.slice(0,125),row.error||row.fit)
 writeFileSync(folder+'/'+size+'.json',JSON.stringify({setup,prompt,results},null,2))
 }
}finally{await browser.close();server.close()}
