import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AnimationMixer,Quaternion,Vector3} from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {NPC_REST,makeRestClips,newRestSchedule,advanceRest,restSnapshot} from '../web3d/idle-poses.mjs';
test('every NPC visits all 15 poses; interruption and reduced motion preserve scheduling',()=>{
 for(const role of ['mira','guard']){
  const s=newRestSchedule(role);const seen=new Set([advanceRest(s,0)]);
  for(let i=0;i<1700;i++)seen.add(advanceRest(s,.1));
  assert.equal(seen.size,15);
  const frozen=advanceRest(s,0);
  for(let i=0;i<400;i++)assert.equal(advanceRest(s,.1,{active:false}),frozen);
  for(let i=0;i<400;i++)assert.equal(advanceRest(s,.1,{reduced:true}),frozen);
 }
 const s=newRestSchedule('scout');for(let i=0;i<1500;i++)assert.equal(advanceRest(s,.1),0);
});
test('15 distinct relaxation silhouettes lower both upper arms and retain left/right hands on both rigs',async()=>{
 const S=globalThis.self,I=globalThis.createImageBitmap;
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 try{
  for(const model of ['izci-form','mira-veyrliman']){
   const b=readFileSync(new URL('../web3d/assets/'+model+'.glb',import.meta.url));
   const {scene:root}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
   const names=['Spine','Chest','UpperArmL','UpperArmR','ForearmL','ForearmR','HandL','HandR'];
   const get=n=>root.getObjectByName(n);
   const start=names.map(n=>get(n).quaternion.toArray());
   const clips=makeRestClips(root),noBreath=makeRestClips(root,{staticBreath:true});
   assert.deepEqual(names.map(n=>get(n).quaternion.toArray()),start,'generation restores bind transforms');
   assert.equal(clips.length,15);assert.equal(new Set(clips.map(c=>c.name)).size,15);
   assert.deepEqual(clips.map(c=>c.name),NPC_REST.map(r=>'Rest/'+r[0]));
   const byWrist=new Set(),m=new AnimationMixer(root);
   const pos=n=>get(n).getWorldPosition(new Vector3());
   for(let i=0;i<clips.length;i++){
    const c=clips[i];assert(c.tracks.every(t=>Array.from(t.values).every(Number.isFinite)));
    assert(noBreath[i].tracks.every(t=>t.values.slice(0,4).every((v,j)=>v===t.values[4+j])));
    m.stopAllAction();const x=m.clipAction(c);x.play();m.setTime(c.duration*.37);
    const a=restSnapshot({root,action:x});assert(a.down.every(y=>y>.88),'not T-pose: '+model+' '+c.name);
    const [l,r]=[pos('HandL'),pos('HandR')];
    assert(l.x>.08&&r.x<-.08, 'crossed or buried wrists: '+model+' '+c.name);
    byWrist.add([...l.toArray(),...r.toArray()].map(n=>n.toFixed(2)).join(','));
    const baseQ=new Quaternion(), q=new Quaternion(), leftHand=c.tracks.find(t=>t.name==='HandL.quaternion');
    baseQ.fromArray(leftHand.values);q.fromArray(leftHand.values,4);
    assert(baseQ.angleTo(q)>Math.PI/180,'a rest has continuous wrist articulation: '+model+' '+c.name);
    const boot=pos('FootL');m.setTime(c.duration*.72);
    assert(boot.distanceTo(pos('FootL'))<1e-6,'planted boot does not follow upper-body articulation');
    assert(restSnapshot({root,action:x}).down.every(y=>y>.88));
   }
   assert.equal(byWrist.size,15);
  }
 }finally{globalThis.self=S;globalThis.createImageBitmap=I;}
});
