import { build } from 'esbuild'
export const js = await build({
  stdin: {
    contents: `
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
const renderer=new T.WebGLRenderer({antialias:true})
renderer.setSize(320,280)
renderer.setClearColor(0xe6e7ec)
const canvas=document.createElement('canvas')
canvas.width=640;canvas.height=280
const context=canvas.getContext('2d')
window.preview=async encoded=>{
 const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(atob(encoded),s=>s.charCodeAt(0)).buffer,'')
 const bounds=new T.Box3().setFromObject(scene,true)
 const size=bounds.getSize(new T.Vector3())
 const center=bounds.getCenter(new T.Vector3())
 const group=new T.Scene()
 group.add(scene)
 scene.position.sub(center)
 const key=new T.DirectionalLight(0xfff3d9,2.35)
 key.position.set(3,5,4)
 group.add(key,new T.HemisphereLight(0xfaffff,0xb3a396,2.1))
 const r=size.length()*.52
 const camera=new T.OrthographicCamera(-r*8/7,r*8/7,r,-r,.001,r*10)
 for(let i=0;i<2;i++){
  camera.position.set(i?-1.1:.55,i?.78:.36,i?-.86:1.35).normalize().multiplyScalar(r*4)
  camera.lookAt(0,0,0)
  renderer.render(group,camera)
  context.drawImage(renderer.domElement,320*i,0)
 }
 scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
 return {url:canvas.toDataURL('image/jpeg',.88),size:size.toArray().map(x=>x*1000).sort((a,b)=>a-b)}
}`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
})
