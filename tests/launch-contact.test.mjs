import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {playerFeet} from '../web3d/player-feet.js';
import {STEP} from '../web3d/gait.mjs';

async function scout() {
 const prevSelf=globalThis.self,prevBitmap=globalThis.createImageBitmap;
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 try {
  const data=readFileSync(new URL('../web3d/assets/izci-form.glb',import.meta.url));
  const result=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  return result.scene;
 } finally {globalThis.self=prevSelf;globalThis.createImageBitmap=prevBitmap;}
}

test('Scout builds a supported first step, transfers once, then enters the regular touchdown phase',async()=>{
 for(const slope of [0,.2,-.2])for(const hz of [30,60,120]){
  const root=await scout(),ground=(x,z)=>5e-3+z*slope, feet=playerFeet(root,ground,null,{human:true});
  root.position.set(0,ground(0,0),0);root.updateMatrixWorld(true);
  assert(feet.settle(1/hz,0,{groundStart:true}));
  let prev=feet.sample(), changing=[];
  for(let d=.008;d<.78;d+=.86/hz){
   feet.restore();root.position.set(0,ground(0,d),d);
   feet.update(d, Math.min(1,d/.22),0,false,0);
   const sample=feet.sample(), supporting=sample.map((f,i)=>f.stance?i:'').join('');
   assert(supporting.length>0,'a first or following boot is always supporting');
   if(changing.at(-1)!==supporting)changing.push(supporting);
   for(let i=0;i<2;i++){
    const f=sample[i],old=prev[i];
    if(!f.stance)continue;
    const [x,y,z]=f.foot;
    assert(Math.abs(y-ground(x,z)-.104)<.016,[slope,hz,d,i,'ground',y-ground(x,z)-.104].join(' '));
    if(!old.stance||old.planted.some((value,n)=>value!==f.planted[n]))continue;
    assert(Math.hypot(x-old.foot[0],z-old.foot[2])<.014,[slope,hz,d,i,'slide'].join(' '));
   }
   if(d<.22)assert.equal(supporting,'1');
   if(d>.25&&d<STEP-.015)assert.equal(supporting,'0');
   prev=sample;
  }
  assert.deepEqual(changing.slice(0,3),['1','0','01']);
 }
});

test('a short follow-up starts on the forward boot if the previous stop left the other far behind',async()=>{
 const root=await scout(), feet=playerFeet(root,()=>0,null,{human:true});
 root.updateMatrixWorld(true);feet.settle(1/60,0,{groundStart:true});
 for(let i=1;i<=124;i++){
  feet.restore();const distance=i*.02;root.position.z=distance;
  feet.update(distance,Math.min(1,distance/.24),0,false,0);
 }
 for(let i=0;i<35;i++){
  feet.restore();root.position.z=2.5;
  feet.settle(1/60,0,{groundStart:true});
 }
 const [lead,trailing]=feet.sample();
 assert(lead.stance&&trailing.stance);
 assert(lead.planted[2]-2.5>.26&&trailing.planted[2]-2.5<-.22,
        JSON.stringify([lead.planted,trailing.planted]));
 for(let i=1;i<=20;i++){
  feet.restore();const distance=i*.01;root.position.z=2.5+distance;
  feet.update(distance,Math.min(.6,distance/.22),0,false,0);
  const [left,right]=feet.sample();
  assert(left.stance&&!right.stance);
  assert(Math.abs(left.foot[1]-.104)<.004);
  assert(Math.hypot(left.foot[0]-lead.foot[0],left.foot[2]-lead.foot[2])<.004);
 }
});
