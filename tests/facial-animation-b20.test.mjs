import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {blinkEnvelope,idleBlinkAt,scoutActingAt,prepareFace,beforeFaceMixer,applyFace} from '../web3d/performance.mjs';

test('asymmetric blink: exact peak without an overly slow, half-closed return',()=>{
 assert.equal(blinkEnvelope(3,3),1);
 assert(blinkEnvelope(3.06,3)>blinkEnvelope(2.94,3));
 assert(blinkEnvelope(3.11,3)<.02);
});
test('idle blink schedules are independent and leave stillness between cues',()=>{
 assert.equal(idleBlinkAt(2.17,'mira'),1);assert.equal(idleBlinkAt(2.17,'izci'),0);
 assert.equal(idleBlinkAt(3.26,'izci'),1);assert.equal(idleBlinkAt(3.26,'mira'),0);
 for(const r of ['mira','izci'])assert.equal(idleBlinkAt(0,r),0);
});
test('scout listening changes at independent time markers without dialogue length changes',()=>{
 assert(scoutActingAt(5.44,'reverse').brow>.6);
 assert(scoutActingAt(11.08,'reverse').brow<-.5);
 assert(scoutActingAt(12,'reverse').mouth<-.5);
 assert.deepEqual(scoutActingAt(24,'reverse'),{brow:0,mouth:0});
});
test('real shipped GLBs: vertical iris, binocular near focus, separate listener and idle',async()=>{
 const origSelf=globalThis.self,origBitmap=globalThis.createImageBitmap;
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 try{
 for(const [asset,role,idleAt] of [['mira-sculpt','mira',2.17],['izci-posture','izci',3.26]]){
  const b=readFileSync(new URL('../web3d/assets/'+asset+'.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  const face=prepareFace(scene,role);
  assert(face?.iris.length>0);
  assert(face.accents.length>0);
  const pupil=[];
  scene.traverse(o=>{if(face.iris.includes(o.morphTargetInfluences))pupil.push(o);});
  assert(pupil.some(o=>/pupil|iris/i.test(o.material.name)));
  const partner=new Group();
  const base=face.head.getWorldPosition(new Vector3());
  const drive=(target,dt=1/60,t=.25,reduce=false)=>{
   applyFace(face,scene,target,dt,t,role,'reverse',reduce);
   beforeFaceMixer(face);
  };
  const point=(dy,dz)=>{partner.position.copy(base).add(new Vector3(0,dy,dz));partner.updateMatrixWorld(true);return partner;};
  const driveMany=target=>{for(let i=0;i<60;i++)drive(target);};
  driveMany(point(.35,1.15));
  assert(face.iris.every(v=>v[2]>.3));
  const mesh=pupil.find(o=>o.geometry.morphAttributes.position[2].array.some((v,i)=>i%3===1&&v>.001));
  assert(mesh);
  const slot=mesh.geometry.morphAttributes.position[2].array.findIndex((v,i)=>i%3===1&&v>.001);
  const q=new Vector3(),p=new Vector3();
  mesh.getVertexPosition((slot-1)/3,p);
  driveMany(point(-.35,1.15));
  assert(face.iris.every(v=>v[2]<-.3));
  mesh.getVertexPosition((slot-1)/3,q);
  assert(p.distanceTo(q)>.00055);
  driveMany(point(0,.6));assert(face.iris.every(v=>v[3]>.85));
  const authored=pupil.flatMap(o=>Array.from(o.geometry.morphAttributes.position[3].array).filter((_,i)=>i%3===0));
  assert(authored.some(x=>x<-.0008)&&authored.some(x=>x>.0008));
  driveMany(point(0,4));assert(face.iris.every(v=>v[3]<.001));
  if(role==='izci'){
   drive(partner,1/60,5.44);assert(face.accents.every(v=>v[2]>.6));
   drive(partner,1/60,12);assert(face.accents.every(v=>v[3]<-.5));
  }
  face.idleClock=idleAt;drive(null,0);
  assert(face.eyes.every(v=>v[0]===1));
  assert(face.accents.every(v=>v[2]===0&&v[3]===0));
  drive(null,0,.25,true);assert(face.eyes.every(v=>v[0]===0));
  assert(face.iris.every(v=>v[2]===0&&v[3]===0));
 }
 }finally{globalThis.self=origSelf;globalThis.createImageBitmap=origBitmap;}
});
