import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {cabinAttention,cabinStep,turnToward,yawDelta,CABIN_MAX_SPEED,CABIN_TURN_RATE} from '../web3d/cabin-motion.js';
import {cabinHands} from '../web3d/cabin-hands.js';
import {cabinCues} from '../web3d/cabin-cues.mjs';
import {createCabinProps} from '../web3d/cabin-props.js';

test('cabin starts gently and brakes to the exact cue at 30, 60 and irregular time steps',()=>{
 for(const cadence of [[1/30],[1/60],[.013,.041,.019,.065,.008]]){
  let v=0,span=1.71,pos=0,atLimit=0,first=0,t=0,i=0;
  while(span>0&&i<360){
   const dt=cadence[i%cadence.length],s=cabinStep(v,span,0,dt);
   if(!i)first=s.speed;
   const d=s.done?span:s.distance;pos+=d;span-=d;v=s.done?0:s.speed;t+=dt;i++;atLimit=Math.max(atLimit,s.speed);
   assert(d>=0&&span>=0);assert(v<=CABIN_MAX_SPEED+.001);
  }
  assert(first<.35);assert(atLimit>1.75);assert(Math.abs(pos-1.71)<1e-8);assert.equal(v,0);assert(t>.98&&t<1.8);
 }
});

test('body turn is shortest, bounded and slower before it faces travel',()=>{
 const h=.018,old=3.08,target=-3.08,next=turnToward(old,target,h);
 assert(next>old);assert(Math.abs(next-old)<=CABIN_TURN_RATE*h);
 assert(Math.abs(yawDelta(next,target))<Math.abs(yawDelta(old,target)));
 assert(cabinStep(.6,1.4,Math.PI,h).speed<cabinStep(.6,1.4,0,h).speed);
});

test('real rig looks toward the prop, retains palm contact and restores the base pose',async()=>{
 const bytes=readFileSync(new URL('../web3d/assets/izci-human.glb',import.meta.url));
 const oldSelf=globalThis.self,oldBitmap=globalThis.createImageBitmap;
 let g;
 try{globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
   g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');}
 finally{globalThis.self=oldSelf;globalThis.createImageBitmap=oldBitmap;}
 const actor=g.scene,s=new T.Scene();s.add(actor);
 const gl=cabinAttention(actor),hands=cabinHands(actor),props=createCabinProps(T,s),pt=new T.Vector3();
 const head=actor.getObjectByName('Head'),before=head.quaternion.clone(),elbow=actor.getObjectByName('ForearmL'),arm=elbow.quaternion.clone();
 gl.update(new T.Vector3(.6,1.08,.3),1,.068);
 assert(gl.sample().yaw>.18&&gl.sample().pitch>.22);assert(head.quaternion.angleTo(before)>.16);
 gl.restore();assert(head.quaternion.angleTo(before)<.000001);
 const v=cabinCues.valve;actor.position.set(v.approach[0],0,v.approach[1]);actor.rotation.y=Math.atan2(v.world[0]-actor.position.x,v.world[2]-actor.position.z);
 let risk=0;
 for(let i=0;i<12;i++){
  hands.restore();gl.restore();
  gl.update(new T.Vector3(...v.world),.58,1/60);
  const m=hands.update(props.grip('valve',pt),1,'valve');risk=Math.max(risk,m.palmError);
  props.update(.04,false,false);
 }
 assert(risk<.018,risk);
 hands.restore();gl.restore();
 assert(elbow.quaternion.angleTo(arm)<.000001);
 console.log('cabin head lead + grasp max error in meters',risk);
});
