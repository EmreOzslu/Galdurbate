import test from 'node:test';
import assert from 'node:assert/strict';
import {Bone,Group} from 'three';
import {aimBody,angle,motionStep,MAX_SPEED,projectionFactor,startMotion,turnLimit} from '../web3d/motion-driver.mjs';
import {applyWeight,beforeWeight,prepareWeight} from '../web3d/human-weight.js';
test('long move accelerates, caps speed and stops without overshooting',()=>{
 for(const dt of [1/12,1/30,1/60,1/120]){
  const m=startMotion();let x=0,peak=0,v=0;
  for(let i=0;i<1200&&x<6;i++){
    v=motionStep(m,6-x,dt);peak=Math.max(peak,v);x+=Math.min(6-x,dt*Math.max(.105,v));
  }
  assert.equal(x,6);assert.ok(peak<=MAX_SPEED&&peak>2.3,peak);assert.ok(v<.35,v);
 }
});
test('hard corners lower speed without changing the route waypoint',()=>{
 assert.equal(turnLimit(2,0,Math.PI),MAX_SPEED);
 assert.ok(turnLimit(.10,0,Math.PI)<1.08);
 assert.equal(turnLimit(.10,0,.20),MAX_SPEED);
 assert.equal(projectionFactor(.25,0),1);
 assert.ok(projectionFactor(Math.PI,0)<.45);
});
test('shortest turn crosses ±pi with bounded angular speed',()=>{
 for(const target of [-Math.PI+.14,0]){
  let p=Math.PI-.12;const m=startMotion(),dt=1/60;
  for(let i=0;i<120;i++){
    const q=aimBody(m,p,target,dt,1.8);assert.ok(Math.abs(angle(q-p))<=7.21*dt);p=q;
  }
  assert.ok(Math.abs(angle(p-target))<.001);
 }
});
test('body adds weight without parent leakage or quaternion accumulation',()=>{
 const root=new Group(),spine=new Bone(),chest=new Bone();
 spine.name='Spine';chest.name='Chest';root.add(spine);spine.add(chest);
 const initial=spine.quaternion.toArray(),w=prepareWeight(root,'izci');
 applyWeight(w,.68,.05,{walk:1.9,accel:5,course:1.7,rate:1.9,distance:.14});
 assert.notDeepEqual(spine.quaternion.toArray(),initial);
 for(let i=0;i<360;i++){
  beforeWeight(w);assert.deepEqual(spine.quaternion.toArray(),initial);
  applyWeight(w,i/60,1/60,{walk:1.9,accel:5,course:1.7,rate:1.9,distance:.14});
 }
 beforeWeight(w);applyWeight(w,1.2,.05,{walk:2,reduce:true,accel:9,rate:7,course:2.3});
 assert.deepEqual(spine.quaternion.toArray(),initial);
});
