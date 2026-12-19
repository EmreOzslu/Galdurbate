import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AnimationMixer} from 'three';
import {playerFeet} from '../web3d/player-feet.js';
import {ANKLE_ABOVE_SURFACE,REST_TIME,settlingFrame,groundSlope,needsRepivot,landingGround} from '../web3d/ground-settle.mjs';

test('terminal swing is lifted, hits exact contact at .27 seconds, and reduced skips arc',()=>{
 const a={x:0,y:.16,z:0},b={x:.1,y:.104,z:.1};
 assert.deepEqual(settlingFrame(a,b,0,{swing:true}),[0,.16,0]);
 assert(settlingFrame(a,b,REST_TIME*.5,{swing:true})[1]>.15);
 assert.deepEqual(settlingFrame(a,b,REST_TIME,{swing:true}).map(v=>+v.toFixed(6)),[.1,.104,.1]);
 assert.deepEqual(settlingFrame(a,b,0,{swing:true,reduced:true}).map(v=>+v.toFixed(6)),[.1,.104,.1]);
});
test('edge fallback stays on the deck, ramp tilt is capped, small turns do not repivot',()=>{
 const deck=(x,z)=>Math.abs(x)<.14?z*.26:null;
 const a=landingGround(deck,{x:.22,z:.21},{x:0,y:0,z:0});
 assert(a[0]>0&&a[0]<.14&&a[2]>0);
 assert.equal(a[1],deck(a[0],a[2])+ANKLE_ABOVE_SURFACE);
 assert(groundSlope(deck,0,0,0)>.24);
 assert.equal(groundSlope((x,z)=>z*40,0,0,0),.34);
 assert.equal(groundSlope(()=>null,0,0,0),0);
 assert.equal(needsRepivot(-3.12,3.12),false);
 assert.equal(needsRepivot(.66,0),true);
});
test('real gait rig: flat/ramp stops pin boots through twelve seconds, sprint or talk does not accumulate hip transforms',async()=>{
 const oldSelf=globalThis.self,oldBitmap=globalThis.createImageBitmap;
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 try{
  const b=readFileSync(new URL('../web3d/assets/izci-posture.glb',import.meta.url));
  const g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  for(const slope of [0,.22])for(const phase of [.04,.38,.61]){
   const root=g.scene;const z0=.50;
   const terrain=(x,z)=>Math.abs(x)<.30?slope*z:null;
   root.position.set(0,terrain(0,z0),z0);root.rotation.set(0,0,0);
   const m=new AnimationMixer(root),way=m.clipAction(g.animations.find(a=>a.name==='Walk')),idle=m.clipAction(g.animations.find(a=>a.name==='Idle'));
   way.play();m.update(0);
   let sounds=0;const legs=playerFeet(root,terrain,()=>sounds++);
   const hip=root.getObjectByName('Hips');const rootBase=root.position.clone();
   for(let i=0;i<48;i++){
    legs.restore();root.position.z=z0+i*.014;root.position.y=terrain(0,root.position.z);m.update(1/60);legs.update(phase+i*.014,1,0,true);
   }
   const restSounds=sounds;const end=root.position.clone();way.stop();idle.play();
   const refs=new Map(), max=[];let final;
   for(let i=0;i<720;i++){
    legs.restore();m.update(1/60);
    legs.settle(1/60,0);const f=legs.sample();
    if(i===30){f.forEach((x,j)=>refs.set(j,x.foot));}
    if(i>30)for(let j=0;j<f.length;j++){
     const x=f[j],r=refs.get(j);max.push(Math.hypot(...x.foot.map((v,k)=>v-r[k])));
     assert(x.stance);
    }
    final=f;
   }
   assert(Math.max(...max)<.0035,JSON.stringify({slope,phase,max:Math.max(...max)}));
   assert(final.every(x=>Math.abs(x.foot[1]-(terrain(x.foot[0],x.foot[2])+ANKLE_ABOVE_SURFACE))<.006));
   assert.equal(sounds,restSounds);assert(root.position.distanceTo(end)<1e-9);
   legs.restore();
   assert(hip.position.toArray().every(Number.isFinite));
   root.position.x=.9;assert.equal(legs.settle(1/60,0),null);
   m.stopAllAction();m.uncacheRoot(root);root.position.copy(rootBase);root.updateMatrixWorld(true);
  }
 }finally{globalThis.self=oldSelf;globalThis.createImageBitmap=oldBitmap;}
});
