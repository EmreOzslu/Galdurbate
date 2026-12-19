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
