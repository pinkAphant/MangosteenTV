import type { KhrExportNodeSpec, KhrImplicitShape } from '@khr3/core'
type Solid = {subtract(other:Solid):Solid; getMesh():{vertProperties:Float32Array;triVerts:Uint32Array;numProp:number};delete():void}
export type Kernel={cylinder(height:number,lo:number,hi:number,segments:number,center:boolean):Solid}
// A small flat text subset. The model cannot supply or execute JavaScript.
import { Mesh, MeshStandardMaterial, Group, BufferGeometry, Float32BufferAttribute } from 'three'
import { extrudeProfileGeometry, roundedRectProfile, ellipseProfile, makeLathe } from '@khr3/cad/mesh'
import { exportKhrGlb } from '@khr3/core'
const arity: Record<string,number>={box:3,ball:1,drum:2,washer:3}
export function parse(text:string){
 if(typeof text!=='string'||text.length>512||!text.trim())throw Error('Empty or oversized recipe')
 const lines=text.trim().split(/\r?\n/)
 if(lines.length>8)throw Error('Too many layers')
 return lines.map(line=>{
 const [type,color,...values]=line.trim().split(/\s+/)
 if(!Object.hasOwn(arity,type)||arity[type]!==values.length||!/^#[\da-f]{6}$/i.test(color)||!values.every(v=>/^[1-9]\d{0,2}$/.test(v)))throw Error('Invalid layer')
 const [w,h,d]=values.map(v=>Number(v)/1000)
 if(type==='washer'&&(d>=w||lines.length>1))throw Error('Expected a standalone washer with a smaller bore')
 return {type,color,w,h:h??w,d:d??w}
 })
}
const opts={snapToLattice:false}
function bore({w,h,d}:ReturnType<typeof parse>[number],M?:Kernel){
 if(!M)return extrudeProfileGeometry(ellipseProfile(w/2,w/2,[0,0],48),[ellipseProfile(d/2,d/2,[0,0],48)],h,'XZ',0,opts)
 const outer=M.cylinder(h,w/2,w/2,48,true),inner=M.cylinder(h+.002,d/2,d/2,48,true)
 let result
 try{
 result=outer.subtract(inner)
 const {vertProperties,triVerts,numProp}=result.getMesh()
 if(numProp!==3||!triVerts.length)throw Error('Invalid bore')
 const geometry=new BufferGeometry()
 geometry.setAttribute('position',new Float32BufferAttribute(vertProperties.slice(),3))
 geometry.setIndex(Array.from(triVerts))
 geometry.rotateX(-Math.PI/2)
 geometry.computeVertexNormals()
 return geometry
 }finally{result?.delete();inner.delete();outer.delete()}
}
export function build(text:string,Manifold?:Kernel){
 const layers=parse(text)
 const root=new Group()
 root.name='Stack'
 const specs:KhrExportNodeSpec[]=[]
 let base=0,volume=0
 for(const [i,layer] of layers.entries()){
 const {type,color,w,h,d}=layer
 let shape:KhrImplicitShape|undefined,geometry
 if(type==='box'){
 shape={type:'box',size:[w,h,d]}
 geometry=extrudeProfileGeometry(roundedRectProfile(w,d,0),[],h,'XZ',0,opts)
 volume+=w*h*d
 }else if(type==='drum'){
 const r=w/2
 shape={type:'cylinder',height:h,radiusBottom:r,radiusTop:r}
 geometry=makeLathe([[0,-h/2],[r,-h/2],[r,h/2],[0,h/2]],48,opts)
 volume+=Math.PI*r*r*h
 }else if(type==='ball'){
 shape={type:'sphere',radius:w/2}
 geometry=makeLathe(Array.from({length:25},(_,i):[number,number]=>{const a=Math.PI*i/24;return [w/2*Math.sin(a),-w/2*Math.cos(a)]}),32,opts)
 volume+=Math.PI*w**3/6
 }else geometry=bore(layer,Manifold)
 const mesh=new Mesh(geometry,new MeshStandardMaterial({color,roughness:.75}))
 mesh.name='Layer_'+i
 mesh.position.y=base+h/2
 root.add(mesh)
 specs.push({nodeName:mesh.name,collider:shape?{shape}:{meshNodeName:mesh.name,convexHull:false}})
 base+=h
 }
 // A static triangle mesh preserves the open bore. Do not create a dynamic concave body.
 if(volume)specs.unshift({nodeName:root.name,motion:{mass:volume*500}})
 root.updateMatrixWorld(true)
 return {root,specs}
}
export async function compile(text:string,Manifold?:Kernel){
 const {root,specs}=build(text,Manifold)
 try{return await exportKhrGlb(root,specs,{recipe:text})}
 finally{for(const mesh of root.children as Mesh<BufferGeometry,MeshStandardMaterial>[]){mesh.geometry.dispose();mesh.material.dispose()}}
}
