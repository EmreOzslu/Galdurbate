import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createCabinProps} from '../web3d/cabin-props.js';
import {cabinCues,cueRoute,closestCue,follow} from '../web3d/cabin-cues.mjs';
import {cabinPath,entry} from '../web3d/cabin-layout.mjs';
for(const id of Object.keys(cabinCues))test(id+' approaches the physical prop from safe surfaces',()=>{
 const cue=cabinCues[id];const [x,z]=cue.approach;
 assert.deepEqual(cueRoute(x,z,id),[]);
 for(const [a,b] of [[entry[0],entry[2]],[-1.44,.43],[1.40,.12],[.65,-1.55]]) {
  const route=cueRoute(a,b,id);assert(route, a+' '+b);
  let prev={x:a,z:b};
  for(const k of route){assert(cabinPath(prev.x,prev.z,k.x,k.z));prev=k;}
  assert.equal(prev.x,x);assert.equal(prev.z,z);
 }
});
test('only nearby projected props are clickable and behind-camera hits are ignored',()=>{
 const project=([x,y])=>({x,y,z:0});
 const [x,y]=cabinCues.diary.world;
 assert.equal(closestCue({x,y},project,false),'diary');
 assert.equal(closestCue({x:x+.155,y},project,true),'diary');
 assert.equal(closestCue({x:x+.155,y},project,false),null);
 assert.equal(closestCue({x,y},([a,b])=>({x:a,y:b,z:2}),false),null);
 assert.equal(cueRoute(200,0,'valve'),null);
 assert.equal(cueRoute(0,0,'constructor'),null);
});
test('light and hinge curves settle smoothly with no overshoot',()=>{
 let f=1;for(let i=0;i<80;i++){const n=follow(f,0,.016,8);assert(n>=0&&n<f);f=n;}
 assert(f<.001);assert.equal(follow(1,0,-9),1);
});

test('diary and regulator visibly rotate with separated time constants',()=>{
 const scene=new T.Scene(),p=createCabinProps(T,scene);
 assert.equal(scene.children.length,2);
 assert.equal(p.leaf.rotation.z,0);
 assert.equal(p.wheel.rotation.z,.29);
 for(let i=0;i<80;i++)p.update(1/60,true,false,true);
 assert(p.leaf.rotation.z>3.08&&p.leaf.rotation.z<Math.PI);
 assert(p.wheel.rotation.z>1.79&&p.wheel.rotation.z<=1.8);
 p.update(.016,false,true,false);
 assert.equal(p.leaf.rotation.z,0);
 assert.equal(p.wheel.rotation.z,.29);
});
