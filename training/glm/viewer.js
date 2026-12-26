import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const data=window.study,main=document.querySelector('main'),aside=document.querySelector('aside')
const {character,story}=data
function add(tag,text){
 const el=document.createElement(tag)
 el.textContent=text
 aside.append(el)
 return el
}
document.querySelector('h1').textContent=data.title
add('small','CHARACTER STUDY')
add('h2',character.name)
for(const color of character.colors)add('i','').style.backgroundColor=color
add('p',character.silhouette)
add('small','REVISED STORY')
add('h2',story.title)
add('p',story.body.replaceAll('*',''))
add('small','DESIGN INTENT')
for(const o of data.objects)add('p',o.purpose)
const scene=new T.Scene(),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
main.append(renderer.domElement)
scene.background=new T.Color(data.sky)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const light=new T.DirectionalLight(0xffecd1,2.2)
light.position.set(-18,32,14)
light.castShadow=true
Object.assign(light.shadow.camera,{left:-34,right:34,top:34,bottom:-34,far:110})
light.shadow.mapSize.set(2048,2048)
scene.add(new T.HemisphereLight(0xfffaff,0xb0b8d9,1.8),light)
const floor=new T.Mesh(new T.BoxGeometry(46,.5,36),new T.MeshStandardMaterial({color:data.ground}))
floor.position.y=-.25
floor.receiveShadow=true
scene.add(floor)
const camera=new T.PerspectiveCamera(40,1,.1,300)
const controls=new OrbitControls(camera,renderer.domElement)
controls.maxPolarAngle=Math.PI*.49
function draw(){renderer.render(scene,camera)}
function reset(){
 camera.position.set(12,34,51).multiplyScalar(Math.max(1,1.22/camera.aspect))
 controls.target.set(0,0,0)
 controls.update()
 draw()
}
function resize(){
 camera.aspect=main.clientWidth/main.clientHeight
 camera.updateProjectionMatrix()
 renderer.setSize(main.clientWidth,main.clientHeight)
 reset()
}
document.querySelector('button').onclick=reset
window.onresize=resize
controls.addEventListener('change',draw)
const loader=new GLTFLoader()
Promise.all(data.objects.map(async o=>{
 const {scene:root}=await loader.parseAsync(Uint8Array.from(atob(o.bytes),c=>c.charCodeAt(0)).buffer,'')
 const group=new T.Group()
 group.add(root)
 group.rotation.y=T.MathUtils.degToRad(o.yaw)
 const box=new T.Box3().setFromObject(group,true),center=box.getCenter(new T.Vector3())
 group.position.set(o.x-center.x,-box.min.y,o.z-center.z)
 group.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})
 scene.add(group)
})).then(()=>{resize();document.body.dataset.ready='yes'})
