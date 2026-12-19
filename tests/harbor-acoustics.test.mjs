import test from 'node:test';
import assert from 'node:assert/strict';
import {harborAcoustics} from '../web3d/harbor-acoustics.mjs';

test('moving from inland street to dock brings the wash forward without changing the route',()=>{
 const land=harborAcoustics({x:0,z:-8}),shore=harborAcoustics({x:0,z:1.9}),pier=harborAcoustics({x:3,z:8,ferry:true});
 assert(land.shore<.05&&shore.shore>.72&&pier.shore>.68);
 const berth=harborAcoustics({x:7.8,z:10.15,ferry:true});
 assert(berth.hull>.9&&berth.shore>.72);
 assert(harborAcoustics({x:7.8,z:10.15,ferry:false}).hull<.31);
});
test('rotation reverses the same shore and hull positions in stereo; gain remains stable',()=>{
 const a=harborAcoustics({x:1,z:0,angle:Math.PI/2,ferry:true}),b=harborAcoustics({x:1,z:0,angle:-Math.PI/2,ferry:true});
 assert(Math.abs(a.shorePan+b.shorePan)<1e-10&&a.shorePan<-.3);
 assert(Math.abs(a.hullPan+b.hullPan)<1e-10);
 assert.equal(a.shore,b.shore);assert.equal(a.hull,b.hull);
});
test('harbor acoustics stay finite and gain/pan bounded at thresholds and invalid arguments',()=>{
 for(const options of [{},{x:NaN,z:Infinity,angle:-Infinity},{x:1.89,z:2.75,ferry:true},{x:-50,z:8,angle:Math.PI,breeze:.5}]){
  const p=harborAcoustics(options);
  assert(Object.values(p).every(Number.isFinite));
  assert(p.shore>=0&&p.shore<=1&&p.hull>=0&&p.hull<=1);
  assert(['shorePan','hullPan','windPan'].every(k=>Math.abs(p[k])<=.68));
 }
});
