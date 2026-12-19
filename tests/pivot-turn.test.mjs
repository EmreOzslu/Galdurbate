import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {playerFeet} from '../web3d/player-feet.js';
import {newPivot,updatePivot,shortAngle} from '../web3d/pivot-turn.mjs';
test('shortest wrapped 180° turn, cyclic support handoff, and no change below entry threshold',()=>{
 const s=newPivot();assert.equal(updatePivot(s,1/60,{heading:0,target:.80}),null);
 const legs=new Map();let a=3.06;
 for(let i=0;i<120;i++){
  const next=updatePivot(s,1/60,{heading:a,target:-.12});
  if(!next)break;
  assert(next.yaw>a-1e-9);
  assert(next.yaw-a<.09);
  a=next.yaw;
  legs.set(next.id,next.swing);
 }
 const seq=[...legs.values()];
 assert(seq.length===2);
 assert(seq.slice(1).every((n,i)=>n!==seq[i]));
 assert(Math.abs(shortAngle(a+.12))<.32);
 assert.equal(updatePivot(s,.1,{allow:false}),null);
});
test('Mira and Scout: one boot stays planted through each large turn; both end on the terrain',async()=>{
 const oldS=globalThis.self,oldI=globalThis.createImageBitmap;globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 try{
  for(const model of ['izci-human','mira-atlas']){
   const b=readFileSync(new URL('../web3d/assets/'+model+'.glb',import.meta.url));
   const gl=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
   for(const dest of [Math.PI,-1.65]){
    const s=newPivot(),root=gl.scene;root.rotation.y=0;root.updateMatrixWorld(true);
    const f=playerFeet(root,(x,z)=>z*.18);const anchors=new Map(),boots=new Map();
    let frameLast,peak=0;
    for(let i=0;i<145;i++){
     f.restore();const p=updatePivot(s,1/60,{heading:root.rotation.y,target:dest});
     if(!p)break;root.rotation.y=p.yaw;assert(f.pivot(p),model);
     const feet=f.sample(),support=feet[1-p.swing];assert(support.stance);
     if(!anchors.has(p.id))anchors.set(p.id,support.planted);
     const a=anchors.get(p.id);
     if(!boots.has(p.id))boots.set(p.id,support.bootQ);
     const q=boots.get(p.id);
     const dot=Math.abs(q.reduce((d,k,i)=>d+k*support.bootQ[i],0));
     assert(2*Math.acos(Math.min(1,dot))<.004,'planted boot cannot swivel with the pelvis');
     peak=Math.max(peak,Math.hypot(...support.foot.map((v,k)=>v-a[k])));
     frameLast=feet;
    }
    assert(anchors.size>=2);
    assert(peak<.014,model+' support drift '+peak);
    assert(frameLast.every((f)=>f.stance&&f.foot.every(Number.isFinite)));
    f.reset();
   }
  }
 }finally{globalThis.self=oldS;globalThis.createImageBitmap=oldI;}
});

test('step phase follows the loaded foot; left and right transitions do not accumulate yaw',()=>{
 for(const deg of [60,90,120,165,180,-60,-90,-120,-165,-180]){
  for(const fps of [30,60,120]){
   const s=newPivot(),target=deg*Math.PI/180,seen=new Map();
   let h=0;
   for(let n=0;n<fps*3;n++){
    const p=updatePivot(s,1/fps,{heading:h,target,support:1,speed:1});
    if(!p)break;
    if(!seen.has(p.id)){if(!seen.size)assert.equal(p.swing,0);seen.set(p.id,p);}
    assert(Math.sign(deg)*(p.yaw-h)>-1e-10);
    h=p.yaw;
   }
   assert(Math.abs(shortAngle(target-h))<.008, String(deg));
   assert.equal(seen.size,Math.abs(target)>1.63?2:1);
  }
 }
});
