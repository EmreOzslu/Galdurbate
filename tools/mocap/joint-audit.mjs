import fs from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
import {AnimationMixer,Vector3} from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const dir=resolve(process.argv[2]||'.');const module=n=>import(pathToFileURL(dir+'/web3d/'+n));
const {makeRestClips}=await module('idle-poses.mjs'),{playerFeet}=await module('player-feet.js');
const {capturedWalk}=await module('walk-capture.mjs'),{STEP}=await module('gait.mjs');
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
const fmt=x=>Math.round(x*10000)/10000;
for(const name of ['izci-human','mira-atlas','izci-form','mira-veyrliman']){
 const b=fs.readFileSync(dir+'/web3d/assets/'+name+'.glb'),{scene:r}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 const get=n=>r.getObjectByName(n), p=n=>get(n).getWorldPosition(new Vector3());
 const clip=makeRestClips(r); const m=new AnimationMixer(r);
 const a={minKneeForward:Infinity,maxStanceError:0,maxRestPlantedDrift:0,maxWristRest:0,minWristHandDistance:Infinity,restFrames:0,walkFrames:0};let fingers=0;
 r.traverse(x=>{if(x.isBone&&/(thumb|index|middle|ring|pinky|finger)/i.test(x.name))fingers++});
 const bindL=get('HandL').quaternion.clone(),bindR=get('HandR').quaternion.clone(),restFoot0=['L','R'].map(s=>p('Foot'+s));
 for(const c of clip){m.stopAllAction();m.clipAction(c).play();for(let j=0;j<12;j++){
  m.setTime(c.duration*j/12);r.updateMatrixWorld(true);a.restFrames++;
  for(const [i,s] of ['L','R'].entries()){
   a.maxRestPlantedDrift=Math.max(a.maxRestPlantedDrift,restFoot0[i].distanceTo(p('Foot'+s)));
   a.maxWristRest=Math.max(a.maxWristRest,get('Hand'+s).quaternion.angleTo(i?bindR:bindL));
   a.minWristHandDistance=Math.min(a.minWristHandDistance,p('Hand'+s).distanceTo(p('Forearm'+s)));
  }
 }}
 m.stopAllAction();const f=playerFeet(r,()=>0,null,{human:true});let distance=0;const take=capturedWalk(r);assert(take);const walk=m.clipAction(take.clip);walk.play();
 for(let j=0;j<240;j++){f.restore();r.position.z+=.023;distance+=.023;m.setTime(distance%(2*STEP)/(2*STEP)*take.clip.duration);r.updateMatrixWorld(true);f.update(distance,1,0,false);a.walkFrames++;
  for(const [i,s] of ['L','R'].entries()){const b=f.sample()[i],hip=p('Thigh'+s),k=p('Shin'+s),end=p('Foot'+s),axis=end.clone().sub(hip).normalize(),line=k.clone().sub(hip);line.addScaledVector(axis,-line.dot(axis));
   a.minKneeForward=Math.min(a.minKneeForward,line.z);if(b.stance)a.maxStanceError=Math.max(a.maxStanceError,new Vector3(...b.foot).distanceTo(new Vector3(...b.planted)));
  }
 }
 for(let j=0;j<32;j++){f.restore();f.settle(1/60,0)}
 const settled=f.sample();assert(settled.every(x=>x.stance&&x.foot.every(Number.isFinite)));
 console.log(JSON.stringify({name,fingers,clips:clip.length,...Object.fromEntries(Object.entries(a).map(([k,v])=>[k,fmt(v)])),settledError:fmt(Math.max(...settled.map(s=>new Vector3(...s.foot).distanceTo(new Vector3(...s.planted)))))}));
}
