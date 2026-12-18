import * as T from './three.module.min.js';
import {GLTFLoader} from './GLTFLoader.js';
let gpu;
const loader=new GLTFLoader();
const vec=([x,y,z])=>new T.Vector3(x,z,-y);
function dispose(scene){
 const resources=new Set();
 scene.traverse(n=>{
  if(n.geometry)resources.add(n.geometry);
  if(n.material)for(const m of [].concat(n.material))resources.add(m);
  if(n.skeleton)resources.add(n.skeleton);
 });
 for(const res of resources)res.dispose();
}
export async function open(id,signal){
 if(signal.aborted)throw new DOMException('Closed','AbortError');
 const response=await fetch('./models/'+encodeURIComponent(id)+'.glb',{signal});
 if(!response.ok)throw Error('HTTP '+response.status);
 const buffer=await response.arrayBuffer();
 const gltf=await loader.parseAsync(buffer,'');
 const model=gltf.scene,clip=gltf.animations.find(a=>a.name==='rep_'+id);
 if(signal.aborted||!clip||!clip.duration||!model.getObjectByName('Trainer')){
  dispose(model);throw Error('Unexpected clip '+id);
 }
 gpu??=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,30);
 const mixer=new T.AnimationMixer(model),action=mixer.clipAction(clip);
 model.traverse(o=>{if(o.isMesh){o.frustumCulled=false;if(o.material.name.startsWith('Equipment'))o.material.roughness=.38}});
 const light=(color,power,x,y,z)=>{let l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)};
 scene.add(model,new T.HemisphereLight(0xfff8ef,0xb7c9f8,1.52));
 light(0xfff1de,2.1,4,6,3); light(0xb5dbff,2.5,-4,4,-2);light(0xf4f5ff,.58,2,1,-4);
 action.play();
 let last,disposed=false;
 return {
  clip:clip.name,
  draw(ctx,cam,t,w,h){
   if(last!==cam||w!==gpu.domElement.width||h!==gpu.domElement.height){
    if(w!==gpu.domElement.width||h!==gpu.domElement.height)gpu.setSize(w,h,false);
    const [x,y]=cam.project([0,0,0]),s=cam.scale;
    camera.position.copy(vec(cam.eye)).multiplyScalar(10);camera.up.copy(vec(cam.up));camera.lookAt(0,0,0);
    Object.assign(camera,{left:-x/s,right:(w-x)/s,top:y/s,bottom:(y-h)/s});
    camera.updateProjectionMatrix();last=cam;
   }
   mixer.setTime(Math.min(.999999,t)*clip.duration);
   gpu.render(scene,camera);ctx.clearRect(0,0,w,h);ctx.drawImage(gpu.domElement,0,0)
  },
  close(){if(disposed)return;disposed=true;mixer.stopAllAction();mixer.uncacheRoot(model);dispose(model);gpu.renderLists.dispose()}
 };
}
