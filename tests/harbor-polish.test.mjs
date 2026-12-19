import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Group} from 'three';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareFingerRig,articulateFingers} from '../web3d/finger-rig.mjs';
import {projectCapsule,prepareClothRig,updateClothRig} from '../web3d/cloth-contact.mjs';
import {compileDialogue,dialogueBeat,preparePortrait,applyPortrait,restorePortrait} from '../web3d/portrait-acting.mjs';
import {createHarborDressing} from '../web3d/harbor-dressing.mjs';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
async function rig(n){
 const b=readFileSync(new URL('../web3d/assets/'+n+'.glb',import.meta.url));
 return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
}
function meshes(r){const a=[];r.traverse(x=>{if(x.isSkinnedMesh)a.push(x);});return a;}
function skinned(m,i){return m.applyBoneTransform(i,new Vector3().fromBufferAttribute(m.geometry.attributes.position,i)).applyMatrix4(m.matrixWorld);}
test('real Scout and Mira gloves get driven proximal and middle finger joints; original rest mesh stays aligned',async()=>{
 for(const name of ['izci-form','mira-veyrliman']){
  const base=await rig(name),r=await rig(name), before=meshes(base), after=meshes(r);
  base.updateMatrixWorld(true);r.updateMatrixWorld(true);
  const hands=prepareFingerRig(r);
  assert.equal(hands.counts.flat().length,10);
  assert(hands.segmentCounts.flat().every(n=>n[0]>0&&n[1]>0));
  assert(hands.segmentCounts.flat().filter(n=>n.length===3).every(n=>n[2]>=29),'four fingertips per hand carry real skin weights');assert(hands.counts.flat().every(n=>n>10),JSON.stringify(hands.counts));
  let moved=0,sampled=0,adjusted=0;const refs=[];
  for(let j=0;j<after.length;j++){
   const m=after[j],ids=m.geometry.attributes.skinIndex,w=m.geometry.attributes.skinWeight;
   for(let i=0;i<ids.count;i++){
    const ev=new Vector3().fromBufferAttribute(m.geometry.attributes.position,i);
    const bv=new Vector3().fromBufferAttribute(before[j].geometry.attributes.position,i);
    const adjustment=ev.distanceTo(bv);
    if(adjustment>.00001){adjusted++;assert(adjustment<.022);}
    if(![0,1,2,3].some(k=>ids.getComponent(i,k)>=before[j].skeleton.bones.length&&w.getComponent(i,k)>.04))continue;
    const old=skinned(before[j],i),neu=skinned(m,i);
    assert(Math.abs(old.distanceTo(neu)-adjustment)<.0003, name+' preserved bind outside glove re-fit');
    refs.push([m,i,neu]);sampled++;
   }
  }
  articulateFingers(hands,1.4,{talk:true,npc:true});r.updateMatrixWorld(true);
  for(const [m,i,p] of refs)if(p.distanceTo(skinned(m,i))>.0008)moved++;
  assert(sampled>250&&moved>100&&adjusted>360&&adjusted<=424,JSON.stringify({name,sampled,moved,adjusted}));
 }
});
test('coat contact projects sample points to its capsule boundary and shares the pass with the depth material',async()=>{
 const a=new Vector3(0,.9,0),b=new Vector3(0,.52,0),push=new Vector3(1,0,0);
 for(let i=0;i<64;i++){
  const y=.56+i*.004,phi=i*.3,p=new Vector3(.031*Math.cos(phi),y,.042*Math.sin(phi));
  projectCapsule(p,a,b,.084,push);assert(Math.hypot(p.x,p.z)>.0839);
 }
 const r=await rig('mira-veyrliman'),c=prepareClothRig(r);
 assert(c.parts.length>0);
 r.position.z=.065;updateClothRig(c,.15,1/60,{wind:.57});
 for(const p of c.parts){
  const make=()=>({uniforms:{},vertexShader:'#include <skinning_vertex>'});
  const col=make(),depth=make();p.m.material.onBeforeCompile(col);p.m.customDepthMaterial.onBeforeCompile(depth);
  assert.equal(col.vertexShader,depth.vertexShader);assert.equal(col.uniforms.uClothA0,depth.uniforms.uClothA0);
  assert(Number.isFinite(col.uniforms.uClothA0.value.y));
 }
});
test('Mira and listener use separate timing, and dynamic face writes restore rig state',async()=>{
 const s=await rig('mira-veyrliman'),p=preparePortrait(s),initial=p.jaw.b.quaternion.toArray();
 const cue=compileDialogue('Karantina diyorlar. Ama vapur üç gündür kıyıya uğramadı. Listede kendi adımı gördüm.');
 let jaw=0,nod=0,overlap=0;
 for(let i=0;i<900;i++){
  const t=i/60,x=dialogueBeat(t,t<9?'Talk':'Listen',false,cue);jaw=Math.max(jaw,x.speaker.jaw);nod=Math.max(nod,x.listen.pitch);
  assert.equal(x.listen.jaw,0);if(x.speaker.blink>.5&&x.listen.blink>.5)overlap++;
  applyPortrait(p,x.speaker);restorePortrait(p);assert.deepEqual(p.jaw.b.quaternion.toArray(),initial);
 }
 assert(jaw>.06&&nod>.06&&overlap===0);
});
test('bounded dock dressing does not add colliders; reduced view freezes cloth flags',()=>{
 const root=new Group(),d=createHarborDressing(T,root),flags=d.group.children.filter(o=>o.isGroup);
 assert.equal(d.group.children.length,6);d.update(1,{sky:'storm'});const x=flags[0].rotation.y;
 d.update(2,{sky:'storm'});assert.notEqual(x,flags[0].rotation.y);d.update(3,{reducedMotion:true});assert.equal(flags[0].rotation.y,.07);
});
