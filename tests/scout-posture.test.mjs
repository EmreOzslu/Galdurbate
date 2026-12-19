import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AnimationMixer,Vector3,Quaternion} from 'three';
import {prepareScoutPosture,restoreScoutPosture,applyScoutPosture} from '../web3d/scout-posture.mjs';
function glb(name){
 const b=readFileSync(new URL('../web3d/assets/'+name+'.glb',import.meta.url));
 const start=20+b.readUInt32LE(12);
 return {b,j:JSON.parse(b.subarray(20,start)),raw:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
}
test('Scout: actual weighted coat and head, identical original five clips and bone targets',()=>{
 const a=glb('izci-human').j,b=glb('izci-posture').j;
 const mesh=x=>x.meshes.flatMap(m=>m.primitives).map(p=>x.accessors[p.indices].count).sort((x,y)=>x-y);
 assert.deepEqual(mesh(a),mesh(b));
 const signature=j=>j.animations.map(a=>({
  name:a.name,
  targets:a.channels.map(c=>j.nodes[c.target.node].name+' '+c.target.path).sort(),
  duration:Math.max(...a.samplers.map(s=>j.accessors[s.input].max[0]))
 })).sort((x,y)=>x.name.localeCompare(y.name));
 const s=signature(a),t=signature(b);
 assert.equal(t.length,5);s.forEach((x,i)=>{assert.equal(x.name,t[i].name);assert.deepEqual(x.targets,t[i].targets);assert(Math.abs(x.duration-t[i].duration)<.034);});
 assert.equal(b.skins[0].joints.length,21);
});
test('Scout: repeated additive listening on the shipped rig does not drift or move ankles',async()=>{
 const self=globalThis.self,bitmap=globalThis.createImageBitmap;
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 try{
  const model=await new GLTFLoader().parseAsync(glb('izci-posture').raw,'');
  const root=model.scene,m=new AnimationMixer(root);m.clipAction(model.animations.find(a=>a.name==='Idle')).play();m.update(.20);
  const p=prepareScoutPosture(root);assert.equal(p.bones.length,4);
  const feet=['FootL','FootR'].map(n=>root.getObjectByName(n));assert(feet.every(Boolean));
  const xyz=n=>n.getWorldPosition(new Vector3());const base=feet.map(xyz);
  const initial=p.bones.map(b=>b.bone.quaternion.clone());
  const bind=p.bones[0].bone.position.clone();
  for(let i=0;i<900;i++){
   applyScoutPosture(p,1/60,{listening:i<420});
   assert(feet.every((b,i)=>xyz(b).distanceTo(base[i])<1e-9));
   if(i===419){assert(p.blend>.99);assert(p.bones[0].bone.quaternion.angleTo(initial[0])>.04);assert(Math.abs(p.bones[0].bone.position.distanceTo(bind)-.023)<.001);}
   restoreScoutPosture(p);
  }
  assert(p.blend<1e-6);assert.deepEqual(p.bones[0].bone.position.toArray(),bind.toArray());
  p.bones.forEach((b,i)=>assert.deepEqual(b.bone.quaternion.toArray(),initial[i].toArray()));
  applyScoutPosture(p,1/60,{listening:true,reduced:true});assert.equal(p.blend,0);
  restoreScoutPosture(p);applyScoutPosture(p,.08,{listening:true,enabled:false});assert(!p.armed);
 }finally{globalThis.self=self;globalThis.createImageBitmap=bitmap;}
});
