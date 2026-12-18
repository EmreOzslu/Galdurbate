import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {harborIdle} from '../web3d/harbor-sway.mjs';
test('harbor Idle loop: real Scout has planted boot anchors and visible asymmetric body movement',async()=>{
 const prevS=globalThis.self,prevI=globalThis.createImageBitmap;
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 let g;try{const a=readFileSync(new URL('../web3d/assets/izci-human.glb',import.meta.url));g=await new GLTFLoader().parseAsync(a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength),'');}finally{globalThis.self=prevS;globalThis.createImageBitmap=prevI;}
 const original=g.animations.find(a=>a.name==='Idle'),idle=harborIdle(original);assert(idle&&idle!==original);
 assert(idle.duration>5&&idle.duration<6);assert.equal(original.duration<3,true);assert.equal(idle.tracks.length,original.tracks.length);
 const r=g.scene,m=new T.AnimationMixer(r);m.clipAction(idle).play();
 const sample=(n)=>r.getObjectByName(n).getWorldPosition(new T.Vector3());
 const left=sample('FootL'),right=sample('FootR');m.setTime(0);const l0=sample('FootL'),r0=sample('FootR'),head=sample('Head');
 const first=r.getObjectByName('Chest').quaternion.clone().normalize();let max=0,breath=0;
 for(let i=0;i<120;i++){m.setTime(i/120*idle.duration);assert(sample('FootL').distanceTo(l0)<.00002);assert(sample('FootR').distanceTo(r0)<.00002);
  max=Math.max(max,head.distanceTo(sample('Head')));breath=Math.max(breath,first.angleTo(r.getObjectByName('Chest').quaternion.clone().normalize()));}
 assert(max>.004&&max<.035, String(max));assert(breath>.010&&breath<.110,String(breath));
 m.setTime(idle.duration-.0001);assert(first.angleTo(r.getObjectByName('Chest').quaternion.clone().normalize())<.001);
 console.log('fixed boot anchors; sway head '+(max*100).toFixed(2)+' cm; torso arc '+(breath*180/Math.PI).toFixed(2)+'°');
});
