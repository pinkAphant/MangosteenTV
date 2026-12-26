import * as THREE from 'three'
import {build} from '../solids.ts'

// The two cameras share an orthographic scale. The left camera sees the front and right side.
export function makeRenderer(width=160,height=140){
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(width,height)
  renderer.setClearColor(0xe6e7ec)
  const canvas=document.createElement('canvas')
  canvas.width=width*2
  canvas.height=height
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!
  const scene=new THREE.Scene()
  const light=new THREE.DirectionalLight(0xfff3d9,2.35)
  light.position.set(3,5,4)
  scene.add(light,new THREE.HemisphereLight(0xfaffff,0xb3a396,2.1))
  const camera=new THREE.OrthographicCamera()
  const views=[new THREE.Vector3(.55,.36,1.35).normalize(),new THREE.Vector3(-1.1,.78,-.86).normalize()]
  function render(recipe:string){
    const {root}=build(recipe)
    const bounds=new THREE.Box3().setFromObject(root,true)
    root.position.sub(bounds.getCenter(new THREE.Vector3()))
    const r=bounds.getSize(new THREE.Vector3()).length()*.52
    scene.add(root)
    camera.left=-r*width/height
    camera.right=-camera.left
    camera.top=r
    camera.bottom=-r
    camera.near=r/100
    camera.far=r*10
    camera.updateProjectionMatrix()
    try{
      for(const [i,v] of views.entries()){
        camera.position.copy(v).multiplyScalar(r*4)
        camera.lookAt(0,0,0)
        renderer.render(scene,camera)
        ctx.drawImage(renderer.domElement,i*width,0)
      }
      return canvas
    }finally{
      scene.remove(root)
      for(const mesh of root.children as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>[]){
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    }
  }
  return {render,dispose:()=>renderer.dispose()}
}

// Measure visible width, gaps and color in horizontal strips. Only pixels enter the network.
export function features(canvas:HTMLCanvasElement){
  const {width,height}=canvas
  const {data}=canvas.getContext('2d',{willReadFrequently:true})!.getImageData(0,0,width,height)
  const out:number[]=[]
  const half=width/2
  for(const offset of [0,half]){
    const strips=28
    for(let j=0;j<strips;j++){
      const start=Math.floor(height*j/strips),end=Math.floor(height*(j+1)/strips)
      let n=0,span=0,red=0,green=0,blue=0
      for(let y=start;y<end;y++){
        let left=half,right=-1
        for(let x=0;x<half;x++){
          const k=(y*width+offset+x)*4
          const r=data[k],g=data[k+1],b=data[k+2]
          if(Math.abs(r-230)+Math.abs(g-231)+Math.abs(b-236)<46)continue
          n++;left=Math.min(left,x);right=x
          red+=r;green+=g;blue+=b
        }
        span+=Math.max(0,right-left+1)
      }
      const norm=half*(end-start)
      const value=1/(255*Math.max(1,n))
      out.push(n/norm,(span-n)/norm,red*value,green*value,blue*value)
    }
  }
  return out
}
