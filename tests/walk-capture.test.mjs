import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AnimationMixer,Quaternion,Vector3} from 'three';
import {capturedWalk} from '../web3d/walk-capture.mjs';
test('published Scout rig receives the sampled human walk, including six changing leg bones and a closed seam',async()=>{
 const a=globalThis.self,b=globalThis.createImageBitmap;
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 try{
  const f=readFileSync(new URL('../web3d/assets/izci-human.glb',import.meta.url));
  const gl=await new GLTFLoader().parseAsync(f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength),'');
  const old=gl.animations.find(c=>c.name==='Walk');assert(old);
  const c=capturedWalk(gl.scene);assert(c);assert.equal(c.id,'113_25');assert(c.fps===24);
  const legs=c.clip.tracks.filter(x=>/^(Thigh|Shin|Foot)[LR]\.quaternion$/.test(x.name));
  assert.equal(legs.length,6);
  const read=(arr,i)=>new Quaternion().fromArray(arr,i).normalize();
  for(const x of legs){
   assert(read(x.values,0).angleTo(read(x.values,x.values.length-4))<.0001);
   let delta=0;for(let i=4;i<x.values.length;i+=4)delta=Math.max(delta,read(x.values,0).angleTo(read(x.values,i)));
   assert(delta>.10,x.name+' actual recorded motion');
   const prev=old.tracks.find(t=>t.name===x.name);assert(prev);assert.notDeepEqual([...prev.values],[...x.values]);
  }
  assert(!c.clip.tracks.some(x=>x.name.endsWith('.position')));
 }finally{globalThis.self=a;globalThis.createImageBitmap=b;}
});

test('recorded pelvis and shoulders face actor travel rather than the capture stage rear',async()=>{
 const S=globalThis.self,I=globalThis.createImageBitmap;
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 try{
  const b=readFileSync(new URL('../web3d/assets/izci-human.glb',import.meta.url));
  const {scene:root}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  const pos=name=>root.getObjectByName(name).getWorldPosition(new Vector3());
  const side=(a,b)=>pos(a).sub(pos(b)).setY(0).normalize();
  root.rotation.y=.72;
  const rest=[side('ThighL','ThighR'),side('UpperArmL','UpperArmR')];
  const {clip,headingCorrection}=capturedWalk(root);
  assert(Math.abs(headingCorrection)>3,'fixture contains the reversed raw heading');
  const m=new AnimationMixer(root);m.clipAction(clip).play();
  let low=1;
  for(let i=0;i<72;i++){
   m.setTime(i*clip.duration/72);
   low=Math.min(low,side('ThighL','ThighR').dot(rest[0]),side('UpperArmL','UpperArmR').dot(rest[1]));
  }
  assert(low>.96,'forward heading with preserved natural twist: '+low);
 }finally{globalThis.self=S;globalThis.createImageBitmap=I;}
});

test('player held-head bias falls while torso counter-swing grows and lower-body curves stay byte-identical',async()=>{
 const oldSelf=globalThis.self,oldImage=globalThis.createImageBitmap;globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 try{
  const b=readFileSync(new URL('../web3d/assets/izci-form.glb',import.meta.url));
  const {scene:root}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  const legacy=capturedWalk(root,{body:false,neutralHead:false});
  const edited=capturedWalk(root);
  assert.equal(edited.heelFrame,legacy.heelFrame);assert.equal(edited.clip.duration,legacy.clip.duration);
  const allowed=new Set(['Head.quaternion','Neck.quaternion','Spine.quaternion','Chest.quaternion']);
  for(const [i,t] of edited.clip.tracks.entries()){
   const prev=legacy.clip.tracks[i];
   assert.deepEqual(t.times,prev.times);
   if(!allowed.has(t.name))assert.deepEqual(t.values,prev.values,t.name);
   else assert.deepEqual(t.values.slice(0,4),t.values.slice(-4),t.name+' seam');
  }
  const {Euler}=await import('three');
  const restQ=root.getObjectByName('Head').getWorldQuaternion(new Quaternion()).invert();
  function take(c){
   const mix=new AnimationMixer(root);mix.clipAction(c).play();
   let yaw=0,roll=0;const swing=[];
   for(let j=0;j<96;j++){
    mix.setTime(j*c.duration/96);
    const hd=root.getObjectByName('Head').getWorldQuaternion(new Quaternion()).multiply(restQ);
    const e=new Euler().setFromQuaternion(hd,'YXZ');yaw+=e.y/96;roll+=e.z/96;
    swing.push(root.getObjectByName('UpperArmL').getWorldPosition(new Vector3()).z-root.getObjectByName('UpperArmR').getWorldPosition(new Vector3()).z);
   }
   mix.stopAllAction();mix.uncacheRoot(root);
   return [Math.abs(yaw)*180/Math.PI,Math.abs(roll)*180/Math.PI,Math.max(...swing)-Math.min(...swing)];
  }
  const before=take(legacy.clip),after=take(edited.clip);
  console.log(JSON.stringify({before,after}));
  assert(after[0]<before[0]*.55&&after[0]<19);
  assert(after[1]<before[1]*.62&&after[1]<12);
  assert(after[2]>before[2]*1.22);
 }finally{globalThis.self=oldSelf;globalThis.createImageBitmap=oldImage;}
});
