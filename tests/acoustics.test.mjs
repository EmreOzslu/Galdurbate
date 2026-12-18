import test from 'node:test';
import assert from 'node:assert/strict';
import {roomProfile,cabinImpulse,creakParameters} from '../web3d/acoustics.mjs';
test('doorway transition is continuous, reversible and leaves a filtered sea',()=>{
 let old=roomProfile(0);
 for(let i=1;i<=160;i++){
  const p=roomProfile(i/160);assert.ok(p.rain<old.rain&&p.openAirCut<old.openAirCut&&p.room>old.room);
  assert.ok(old.openAirCut-p.openAirCut<91);old=p;
 }
 assert.equal(old.openAirCut,1000);assert.ok(old.sea>.52&&old.sea<.56);
 assert.deepEqual(roomProfile(-1),roomProfile(0));assert.deepEqual(roomProfile(2),roomProfile(1));
});
test('both original impulse responses are short, finite and asymmetric',()=>{
 for(const rate of [22050,44100,48000]){
  const a=cabinImpulse(rate),b=cabinImpulse(rate,1);
  assert.equal(a.length,Math.ceil(rate*.28));assert.equal(a[0],0);assert.notDeepEqual(a,b);
  assert.ok(a.every(Number.isFinite)&&b.every(Number.isFinite));
  assert.ok(Math.max(...a)>.27&&Math.max(...a)<.38);
  assert.ok(Math.max(...a.slice(-100).map(Math.abs))<.001);
 }
});
test('hull cues alternate position and stay in conservative gain bounds',()=>{
 assert.equal(creakParameters(12,.8,0).pan,-.48);
 assert.equal(creakParameters(14,.8,1).pan,.48);
 assert.ok(creakParameters(12,.8,0).gain<.041);
});
