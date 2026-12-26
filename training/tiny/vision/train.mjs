import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {writeFileSync,mkdirSync,existsSync,readFileSync} from 'node:fs'
import {samples,generate,target} from './recipes.ts'
const folder='.training/webtiny/vision'
mkdirSync(folder,{recursive:true})
const seen=new Set(samples)
const train=generate(113,4800,seen)
const valid=generate(345,240,seen)
const test=generate(874,480,seen)
const recipes=[...train,...valid,...test,...samples]
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage()
  page.on('console',m=>{if(m.type()==='log'||m.type()==='error')console.log(m.text().slice(0,250))})
  const lib=await build({entryPoints:['training/tiny/vision/view.ts'],globalName:'cad',bundle:true,write:false})
  await page.addScriptTag({content:lib.outputFiles[0].text})
  await page.addScriptTag({path:'.training/webtiny/node_modules/@tensorflow/tfjs/dist/tf.min.js'})
  await page.evaluate(()=>{window.view=cad.makeRenderer();window.inputs=[]})
  const cache=folder+'/features.json'
  const cached=existsSync(cache)?JSON.parse(readFileSync(cache,'utf8')):null
  if(cached&&JSON.stringify(cached.recipes)===JSON.stringify(recipes)){
    await page.evaluate(data=>window.inputs=data,cached.features)
  }else{
    for(let i=0;i<recipes.length;i+=100){
      await page.evaluate(batch=>{
        for(const text of batch)window.inputs.push(cad.features(view.render(text)))
      },recipes.slice(i,i+100))
      if(i%500===0)console.log('CAD views',i)
    }
    writeFileSync(cache,JSON.stringify({recipes,features:await page.evaluate(()=>inputs)}))
  }
  const result=await page.evaluate(async({labels,n,v})=>{
    const x=tf.tensor2d(inputs.slice(0,n)),y=tf.tensor2d(labels.slice(0,n))
    const validationData=[tf.tensor2d(inputs.slice(n,n+v)),tf.tensor2d(labels.slice(n,n+v))]
    const model=tf.sequential()
    for(const [i,units] of [160,96,labels[0].length].entries()){
      model.add(tf.layers.dense({units,activation:i===2?'linear':'relu',kernelInitializer:tf.initializers.glorotUniform({seed:11+i}),...(i===0?{inputShape:[inputs[0].length]}:{})}))
    }
    model.compile({optimizer:tf.train.adam(.002),loss:'meanSquaredError'})
    console.log('Backend '+tf.getBackend()+' parameters '+model.countParams())
    let best=Infinity,weights=[],epoch=0
    await model.fit(x,y,{epochs:80,batchSize:96,shuffle:true,validationData,callbacks:{onEpochEnd:async(i,logs)=>{
      if(logs.val_loss<best){
        best=logs.val_loss;epoch=i+1
        weights=model.getWeights().map(w=>({shape:w.shape,data:Array.from(w.dataSync())}))
      }
      if(i%10===0)console.log('Epoch '+(i+1)+' val MSE '+logs.val_loss)
    }}})
    return {epoch,best,weights}
  },{labels:recipes.map(target),n:train.length,v:valid.length})
  writeFileSync(folder+'/model.json',JSON.stringify(result))
  writeFileSync(folder+'/splits.json',JSON.stringify({train,valid,test,samples},null,2))
  console.log('Saved best epoch',result.epoch,result.best)
}finally{await browser.close()}
