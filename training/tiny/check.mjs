import {compile,parse} from './solids.mjs'
import init from '../../.training/webtiny/node_modules/manifold-3d/manifold.js'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'
import { validateKhrGlb } from '@khr3/core/glb'
import {Box3,Vector3,Raycaster} from 'three'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const m=await init()
m.setup()
for(const bad of ['','ball #ff00ff NaN','washer #aaaaaa 30 10 31','box pink 10 10 10','eval(1)','box #ffffff 10 10 -2'])assert.throws(()=>parse(bad))
for(const [id,text] of Object.entries({tower:'box #008080 120 20 120\ndrum #daa520 90 60\nball #dd5353 80',washer:'washer #ca815a 120 20 60'})){
 const glb=await compile(text,m.Manifold)
 assert(validateKhrGlb(new Uint8Array(glb)).valid)
 const b=await loadKhrGlb(glb)
 try{
 console.log(id,b.bodies.map(x=>x.colliders.map(c=>c.shape.type)))
 const bounds=new Box3().setFromObject(b.scene,true)
 assert(Math.abs(bounds.min.y)<1e-6)
 if(id==='tower'){
 assert.equal(b.bodies.length,1)
 assert.deepEqual(b.bodies[0].colliders.map(c=>c.shape.type),['box','cylinder','sphere'])
 assert(Math.abs(bounds.max.y-.16)<1e-6)
 }else{
 const hits=x=>new Raycaster(new Vector3(x,.1,0),new Vector3(0,-1,0)).intersectObject(b.scene,true).length
 assert.equal(hits(0),0);assert(hits(.045)>0)
 assert.equal(b.bodies[0].colliders[0].shape.type,'trimesh')
 }
 writeFileSync('.training/webtiny/'+id+'.glb',new Uint8Array(glb))
 }finally{disposeKhrBundle(b)}
}
