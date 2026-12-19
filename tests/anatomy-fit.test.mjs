import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AnimationMixer,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makeRestClips} from '../web3d/idle-poses.mjs';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
const buf=n=>readFileSync(new URL('../web3d/assets/'+n+'.glb',import.meta.url));
const parse=b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
function jointSignature(scene){
 const a=[];scene.traverse(v=>{if(v.isBone)a.push([v.name,v.parent?.name,v.position.toArray().map(x=>(+x.toFixed(4)||0))]);});
 return a.sort((a,b)=>a[0].localeCompare(b[0]));
}
test('both original runtime bone hierarchies and named clips are preserved after fitting',async()=>{
 for(const [a,b] of [['izci-human','izci-form'],['mira-atlas','mira-veyrliman']]){
  const pre=await parse(buf(a)),post=await parse(buf(b));
  assert.deepEqual(jointSignature(post.scene),jointSignature(pre.scene));
  for(const clip of pre.animations){
   const use=post.animations.find(p=>p.name===clip.name);assert(use,'missing '+b+' '+clip.name);
   assert(Math.abs(use.duration-clip.duration)<.075, b+' '+clip.name+' duration');
  }
 }
});
test('Mira has normalized fitted skins, working upper eyelid weights, and bounded tailoring geometry',async()=>{
 const {scene}=await parse(buf('mira-veyrliman'));const counts={lid:0,braidNeck:0,stitches:0,clothColor:0};
 scene.traverse(o=>{
  if(!o.isSkinnedMesh)return;
  const w=o.geometry.getAttribute('skinWeight'), joints=o.geometry.getAttribute('skinIndex');
  assert(w&&joints);
  for(let i=0;i<w.count;i++){
   let s=0;
   for(let j=0;j<4;j++){
    const x=w.getComponent(i,j);s+=x;
    if(x<.001)continue;
    const n=o.skeleton.bones[joints.getComponent(i,j)]?.name??'';
    assert(n);
    if(/^Lid[LR]$/.test(n))counts.lid++;
    if(o.name.includes('braid')&&n==='Neck')counts.braidNeck++;
   }
   assert(Math.abs(s-1)<.003, o.name+' weights '+s);
  }
  if(o.name.includes('Veyr_stitched_kit'))counts.stitches+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
  if(o.geometry.hasAttribute('uv')&&o.material?.map&&o.material?.name?.includes('waxed canvas'))counts.clothColor++;
 });
 assert(counts.lid>=120&&counts.braidNeck>80&&counts.stitches>=800&&counts.stitches<2200&&counts.clothColor,JSON.stringify(counts));
});
test('held wrists differ between NPC rest poses while keeping feet on their original bind contacts',async()=>{
 for(const n of ['izci-form','mira-veyrliman']){
  const {scene}=await parse(buf(n)),m=new AnimationMixer(scene),cs=makeRestClips(scene),hand=scene.getObjectByName('HandL'),foot=scene.getObjectByName('FootL');
  const origin=foot.getWorldPosition(new Vector3()),q0=hand.quaternion.clone(),angles=[];
  for(const c of cs){m.stopAllAction();m.clipAction(c).play();m.setTime(.7);angles.push(hand.quaternion.angleTo(q0));assert(foot.getWorldPosition(new Vector3()).distanceTo(origin)<.0001);}
  assert(Math.max(...angles)-Math.min(...angles)>.05);
 }
});
