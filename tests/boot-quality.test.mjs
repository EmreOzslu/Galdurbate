import assert from 'node:assert/strict';
import test from 'node:test';
import {Object3D} from 'three';
import {createBarrelPhysics} from '../web3d/harbor-physics.mjs';
import {newFrameQuality,advanceFrameQuality} from '../web3d/frame-quality.mjs';
test('noncritical barrel starts once on genuine Rapier and replays the queued flood impulse',async()=>{
 const c=createBarrelPhysics(),prop=new Object3D();prop.position.set(10.3,.37,2.48);
 c.spill();for(let i=0;i<120;i++)c.update(.01667,prop);
 assert.deepEqual(prop.position.toArray(),[10.3,.37,2.48]);
 const ready=c.start(prop);assert.equal(c.start(prop),ready);assert.equal(await ready,true);
 assert(c.ready);for(let i=0;i<30;i++)c.update(.01667,prop);
 assert(prop.position.x<10.2&&prop.position.z>2.58);
});
test('blocked physics does not change a prop, retry continuously or stop frame updates',async()=>{
 const prop=new Object3D();let n=0;const c=createBarrelPhysics({load:()=>{n++;throw Error('offline');}});
 assert.equal(await c.start(prop),false);assert.equal(await c.start(prop),false);assert.equal(n,1);
 assert.doesNotThrow(()=>{c.spill();c.update(.021,prop)});assert.equal(c.ready,false);
});
test('sustained load alone adjusts resolution, with CSS-size floor and slow recovery',()=>{
 const q=newFrameQuality(3,1.45),push=(n,dt=.028,active=true)=>Array.from({length:n},()=>advanceFrameQuality(q,dt,active)).filter(x=>x!==null);
 assert.deepEqual(push(20),[]);assert.deepEqual(push(25),[1.3]);assert.deepEqual(push(220),[1.1500000000000001,1.0000000000000002]);
 assert.deepEqual(push(120,.25),[]);assert.deepEqual(push(200,.028,false),[]);
 assert(push(330,1/60).length>=1);assert(q.dpr<=q.max&&q.dpr>q.min);
 const phone=newFrameQuality(1,1.45);for(let i=0;i<200;i++)assert.equal(advanceFrameQuality(phone,.03,true),null);
});
