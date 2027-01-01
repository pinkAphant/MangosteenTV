import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { validateKhrGlb } from '@khr3/core/glb'
import { build, compile } from '../solids.ts'
import { infer,type Model } from './predict.ts'
import { refine } from './refine.ts'
import { makeRenderer } from './view.ts'
import { samples } from './recipes.ts'

declare const MODEL:Model
declare const TESTS:string[]
function get<T extends HTMLElement=HTMLElement>(id:string){return document.getElementById(id) as T}
const source=get<HTMLCanvasElement>('source'),ctx=source.getContext('2d',{willReadFrequently:true})!
const recipes=get<HTMLTextAreaElement>('recipe')
const reference=makeRenderer()
const width=get<HTMLInputElement>('width')
const dropdown=get<HTMLSelectElement>('sample')
const status=get('message')
const scene=new T.Scene()
const renderer=new T.WebGLRenderer({antialias:true})
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
renderer.setClearColor(0xe6e7ec)
const stage=get('scene')
stage.append(renderer.domElement)
const light=new T.DirectionalLight(0xfff3d9,2.35)
light.position.set(3,5,4)
scene.add(light,new T.HemisphereLight(0xfaffff,0xb3a396,2.1))
const camera=new T.PerspectiveCamera(35,1,.0001,100)
const controls=new OrbitControls(camera,renderer.domElement)
controls.enablePan=false
let root:T.Group|undefined
let radius=1
function draw(){renderer.render(scene,camera)}
controls.addEventListener('change',draw)
new ResizeObserver(()=>{
  camera.aspect=stage.clientWidth/stage.clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(stage.clientWidth,stage.clientHeight,false)
  draw()
}).observe(stage)
function reset(){
  camera.position.set(.55,.36,1.35).normalize().multiplyScalar(radius*3.6)
  controls.target.set(0,0,0)
  controls.minDistance=radius*.8
  controls.maxDistance=radius*10
  controls.update()
  draw()
}
function rebuild(){
  const next=build(recipes.value)
  const box=new T.Box3().setFromObject(next.root,true)
  const size=box.getSize(new T.Vector3())
  if(root){
    scene.remove(root)
    for(const mesh of root.children as T.Mesh<T.BufferGeometry,T.Material>[]){
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
  root=next.root
  scene.add(root)
  root.position.sub(box.getCenter(new T.Vector3()))
  radius=size.length()/2
  reset()
  const shapes=next.specs.filter(s=>s.collider).map(s=>s.collider?.shape?.type??'static mesh')
  get('stats').textContent=size.toArray().map(x=>Math.round(1000*x)).join(' × ')+' mm · '+shapes.join(' + ')
  status.textContent=''
}
function predict(){
  const t=performance.now()
  const initial=infer(MODEL,source,width.valueAsNumber)
  recipes.value=refine(source,initial,reference.render)
  const duration=performance.now()-t
  rebuild()
  status.textContent='Inferred and fitted in '+duration.toFixed(1)+' ms'
}
function select(text:string){
  ctx.drawImage(reference.render(text),0,0)
  width.value='100'
  get('answer').textContent=text
  get('truth').hidden=false
  get<HTMLDetailsElement>('truth').open=false
  predict()
}
function report(error:unknown){status.textContent=error instanceof Error?error.message:String(error)}
function click(id:string,fn:()=>void|Promise<void>){
  get(id).onclick=async()=>{try{await fn()}catch(error){report(error)}}
}
const names=['Sphere','Cube','Cylinder','Washer','Ball on a base','Cylinder on a box']
for(const [i,title] of names.entries())dropdown.add(new Option(title,String(i)))
dropdown.onchange=()=>select(samples[dropdown.selectedIndex])
click('predict',predict)
click('rebuild',rebuild)
click('reset',reset)
click('random',()=>{
  dropdown.selectedIndex=-1
  select(TESTS[Math.floor(Math.random()*TESTS.length)])
})
click('download',async()=>{
  rebuild()
  const bytes=await compile(recipes.value)
  if(!validateKhrGlb(new Uint8Array(bytes)).valid)throw Error('KHR validation failed')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}))
  link.download='khr3-prop.glb'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),10000)
  status.textContent='GLB validated'
})
const file=get<HTMLInputElement>('file')
file.onchange=async()=>{
  if(!file.files?.[0])return
  try{
    const bitmap=await createImageBitmap(file.files[0])
    ctx.fillStyle='#e6e7ec'
    ctx.fillRect(0,0,320,140)
    ctx.drawImage(bitmap,0,0,320,140)
    bitmap.close()
    dropdown.selectedIndex=-1
    get('truth').hidden=true
    predict()
  }catch(error){report(error)}
  finally{file.value=''}
}
dropdown.selectedIndex=4
select(samples[4])
