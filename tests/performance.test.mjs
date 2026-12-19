import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {AnimationMixer,Vector3} from 'three';
import {expressionAt,miraActingAt,prepareFace,beforeFaceMixer,applyFace} from '../web3d/performance.mjs';

test('face timing: distinct short blink events, hold between beats, reduced motion static',()=>{
 const m='mira',i='izci';
 assert.equal(expressionAt(1.06,m).blink,1);
 assert.equal(expressionAt(.68,i).blink,1);
 assert.equal(expressionAt(1.06,i).blink,0);
 assert.equal(expressionAt(1.17,m).blink<.02,true);
 assert.equal(expressionAt(4.48,m,'paired',true).blink,0);
 assert.equal(expressionAt(35.01,m).blink>=0,true);
 assert.deepEqual(expressionAt(-1,'missing'),{blink:0,away:0,down:0,tilt:0});
});
test('real GLBs: both eye rims and eye meshes actually move, idle exits cleanly, no shared clone mutation',async()=>{
 const oldSelf=globalThis.self, oldImage=globalThis.createImageBitmap;
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 try{
  for(const [url,role,blink] of [['mira-sculpt','mira',1.06],['izci-human','izci',.68]]){
   const b=readFileSync(new URL('../web3d/assets/'+url+'.glb',import.meta.url));
   const g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
   const root=clone(g.scene),untouched=clone(g.scene);
   const face=prepareFace(root,role);assert(face?.eyes.length>=2);
   const changed=[];root.traverse(o=>{if(o.morphTargetInfluences?.length)changed.push(o);});
   assert(changed.some(o=>/skin/i.test(o.material.name)));
   assert(changed.some(o=>/sclera/i.test(o.material.name)));
   untouched.traverse(o=>assert.equal(o.morphTargetInfluences?.length??0,0));
   const mix=new AnimationMixer(root);mix.clipAction(g.animations.find(c=>c.name==='Idle')).play();mix.update(0);
   const partner=clone(g.scene);partner.position.set(.15,0,1.0);root.updateMatrixWorld(true);partner.updateMatrixWorld(true);
   applyFace(face,root,partner.getObjectByName('Head'),.06,blink,role,'speaker',false);
   assert(face.eyes.every(v=>v[0]===1&&v[1]===0));
   const mesh=changed.find(o=>/sclera/i.test(o.material.name));
   const ai=mesh.geometry.morphAttributes.position[0].array.findIndex((x,i)=>i%3===1&&Math.abs(x)>.004);
   assert(ai>=0);
   const p=new Vector3(),q=new Vector3();
   mesh.getVertexPosition((ai-1)/3,p);mesh.morphTargetInfluences[0]=0;mesh.getVertexPosition((ai-1)/3,q);
   assert(p.distanceTo(q)>.005);
   beforeFaceMixer(face);mix.update(.05);
   if(role==='mira'){
    const affected=changed.filter(m=>m.morphTargetInfluences.length===4);
    assert(affected.length>0);
    for(const slot of [2,3])assert(affected.some(m=>m.geometry.morphAttributes.position[slot].array.some(v=>Math.abs(v)>.0007)));
    applyFace(face,root,partner.getObjectByName('Head'),.06,19.4,role,'speaker',false);
    assert(face.accents.every(v=>v[2]>.8));
    beforeFaceMixer(face);
    applyFace(face,root,partner.getObjectByName('Head'),.06,16.9,role,'speaker',false);
    assert(face.accents.every(v=>v[3]<-.6));
    beforeFaceMixer(face);
    applyFace(face,root,partner.getObjectByName('Head'),.06,19.4,role,'speaker',true);
    assert(face.accents.every(v=>v[2]===0&&v[3]===0));
    beforeFaceMixer(face);
   }
   const initial=face.head.quaternion.clone();
   for(let i=0;i<480;i++){applyFace(face,root,null,1/60,blink,role,'paired',false);beforeFaceMixer(face);}
   assert.deepEqual(face.head.quaternion.toArray(),initial.toArray());
   applyFace(face,root,partner.getObjectByName('Head'),.06,blink,role,'speaker',true);
   assert(face.eyes.every(v=>v[0]===0));
  }
 }finally{globalThis.self=oldSelf;globalThis.createImageBitmap=oldImage;}
});


test('Mira: neutral, listen, tension and release differ without adding dialogue time',()=>{
 assert.deepEqual(miraActingAt(0),{brow:0,mouth:0});
 assert(miraActingAt(3.85).brow>0.5);
 assert(miraActingAt(8.35).mouth>0.5);
 assert(miraActingAt(16.9).mouth<-.6);
 assert.deepEqual(miraActingAt(24),{brow:0,mouth:0});
});
