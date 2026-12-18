import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP,advanceSpeed,landing,reachableDistance,stepAt } from '../web3d/gait.mjs';
test('footfall events alternate every step in travelled meters',()=>{
 const strikes=[];
 let last=[true,true];
 for(let m=.001;m<7;m+=.001){
  for(let i=0;i<2;i++){const x=stepAt(m,i);if(x.stance&&!last[i])strikes.push([m,i]);last[i]=x.stance;}
 }
 assert.ok(strikes.length>=12);
 for(let i=1;i<strikes.length;i++){
  assert.notEqual(strikes[i][1],strikes[i-1][1]);
  assert.ok(Math.abs(strikes[i][0]-strikes[i-1][0]-STEP)<.002);
 }
});
test('swing clears terrain and endpoints are continuous',()=>{
 const x=stepAt(2*STEP*.78,0);
 assert.ok(x.lift>.1);assert.ok(Math.abs(x.swing-.5)<.001);
 assert.ok(stepAt(2*STEP*(1-1e-7),0).lift<.0001);
 assert.equal(stepAt(2*STEP,0).lift,0);
});
test('distance-based speed starts, walks and stops at the exact destination',()=>{
 for(const hz of [12,30,60,120]){
  let v=0,x=0,peak=0;const dt=1/hz;
  for(let k=0;k<20*hz&&x<8;k++){
   v=advanceSpeed(v,8-x,dt);peak=Math.max(peak,v);
   x+=Math.min(8-x,Math.max(.08,v)*dt);
  }
  assert.equal(x,8);assert.equal(peak,2.45);assert.ok(v<1.01);
 }
});
test('strafe sign rotates with the rig, leg extension stays bounded',()=>{
 const l=landing({x:1,z:2},Math.PI/2,0,.31);
 assert.ok(Math.abs(l.x-1.31)<1e-10&&Math.abs(l.z-1.897)<1e-10);
 assert.ok(reachableDistance(4,.42,.39)<.81);
 assert.ok(reachableDistance(.001,.42,.39)>.03);
});
