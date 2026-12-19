import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {AnimationMixer,Quaternion,Euler,Vector3} from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareHeadStability,applyHeadStability,restoreHeadStability} from '../web3d/head-stability.mjs';
import {capturedWalk} from '../web3d/walk-capture.mjs';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
async function model(name){
 const b=readFileSync(new URL('../web3d/assets/'+name+'.glb',import.meta.url));
 return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
}
const absAngles=(q)=>new Euler().setFromQuaternion(q,'YXZ').toArray().slice(0,3).map(a=>Math.abs(a*180/Math.PI));
const measured=(state)=>absAngles(state.root.getWorldQuaternion(new Quaternion()).invert().multiply(state.head.getWorldQuaternion(new Quaternion())).multiply(state.restInverse));
test('real Scout and Mira: same captured walk no longer drives 56° neck yaw and 30° skull roll; motion tracks untouched',async()=>{
 for(const asset of ['izci-human','mira-atlas']){
  const m=await model(asset),root=m.scene,s=prepareHeadStability(root);
  const mixer=new AnimationMixer(root),c=capturedWalk(root,{body:false,neutralHead:false}).clip;pulse(s);
  const act=mixer.clipAction(c);act.play();
  const before=[0,0,0],after=[0,0,0];
  for(let i=0;i<120;i++){
   root.rotation.y=i/119*6.26-3.13; // cross the actor-space compass range
   restoreHeadStability(s);mixer.setTime(c.duration*i/120);
   const foot=root.getObjectByName('FootL');const saved=foot.getWorldPosition(new Vector3());
   measured(s).forEach((a,k)=>before[k]=Math.max(a,before[k]));
   applyHeadStability(s,1/60,{locomotion:1});
   measured(s).forEach((a,k)=>after[k]=Math.max(a,after[k]));
   assert(foot.getWorldPosition(new Vector3()).distanceTo(saved)<1e-9);
  }
  assert(before[1]>36&&before[2]>18,JSON.stringify(before));
  assert(after[1]<22.1&&after[2]<8.1,JSON.stringify(after));
  console.log(asset,before.map(x=>x.toFixed(1)),after.map(x=>x.toFixed(1)));
 }
});
function pulse(s){for(let i=0;i<120;i++){restoreHeadStability(s);applyHeadStability(s,1/60,{locomotion:1});}}
test('repeated override restores local quaternion exactly and intentional dialogue gaze stays unchanged',async()=>{
 const {scene}=await model('mira-atlas');const s=prepareHeadStability(scene);pulse(s);
 s.head.quaternion.setFromEuler(new Euler(.05,.70,.35,'YXZ'));
 const initial=s.head.quaternion.clone();
 for(let i=0;i<300;i++){applyHeadStability(s,1/60,{locomotion:1});assert(s.armed);restoreHeadStability(s);assert.deepEqual(s.head.quaternion.toArray(),initial.toArray());}
 applyHeadStability(s,1/60,{locomotion:1,intentionalGaze:true});assert.equal(s.blend,0);assert.deepEqual(s.head.quaternion.toArray(),initial.toArray());
});
