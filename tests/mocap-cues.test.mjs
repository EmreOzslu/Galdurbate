import test from 'node:test';
import assert from 'node:assert/strict';
import {Bone,Group,Vector3} from 'three';
import {motionPool,nextTake,controlCue,newCueState} from '../web3d/mocap-cues.mjs';
import {attachMotionLayer,changeMotionLayer,restoreMotionLayer,motionSnapshot,createMotionBank} from '../web3d/mocap-acting.mjs';

test('select hands-free recordings, put lateral/backwards in repositioning, leave stools and traffic out',()=>{
 const rows=['walk','sidestep','turn','carry','conversation','stairs','sit-stand'].map(k=>({id:k,category:k,label:k}));
 rows.push({id:'w-back',category:'walk',label:'Walk Backwards'},{id:'a',category:'conversation',label:'hits stool'},{id:'b',category:'conversation',label:'Direct traffic'},rows[0]);
 const pool=motionPool(rows);
 assert.deepEqual(pool.walk.map(x=>x.id),['walk']);
 assert(pool.sidestep.some(x=>x.id==='w-back'));assert.equal(pool.conversation.length,1);
 assert(!Object.values(pool).flat().some(x=>['carry','sit-stand','a','b'].includes(x.id)));
 assert.equal(nextTake([{id:'left',label:'turn left',turn:{side:-1}},{id:'right',label:'turn right',turn:{side:1}}],0,{side:1}).id,'right');
});
test('stable cue precedence and split roles, with disabled motion in battle/low-motion',()=>{
 const a=newCueState(),step=(o)=>controlCue(a,.05,{active:true,...o});
 assert.equal(step({speed:0}),'idle');
 assert.equal(step({speed:1.8}),'start-stop');
 for(let i=0;i<12;i++)step({speed:1.7});
 assert.equal(step({speed:1.7}),'walk');
 assert.equal(step({speed:1.7,turn:2}),'turn');
 assert.equal(step({speed:1.7,offAxis:1.1,turn:2}),'sidestep');
 assert.equal(step({speed:1.7,slope:.23,turn:2}),'stairs');
 assert.equal(step({speed:0}),'start-stop');
 assert.equal(step({talk:true,slope:.3}),'conversation');
 assert.equal(step({role:'mira',speed:0}), 'idle');
 assert.equal(step({talk:true,battle:true}),null);assert.equal(step({speed:1,reduced:true}),null);
});
test('both body retarget bindings produce controlled upper-body motion and exact restore, never modify the foot',async()=>{
 const names=['Chest','UpperArmL','FootL'];
 const frames=36,stride=names.length*4+3,data=new Int16Array(frames*stride*2);
 for(let i=0;i<frames*2;i++){
  for(let j=0;j<names.length;j++){
   const a=(i%frames)/frames*1.7;data[i*stride+j*4]=Math.round(Math.sin(a/2)*32767);data[i*stride+j*4+3]=Math.round(Math.cos(a/2)*32767);
  }
 }
 const groups=Object.fromEntries(['walk','idle','turn','stairs','sidestep','start-stop','conversation'].map(k=>[k,[{id:k,category:k,frames}]]));
 groups.conversation.push({id:'conversation-counter',category:'conversation',frames});
 for(const role of ['mira','izci']){
  const root=new Group(),b=names.map(n=>{const b=new Bone();b.name=n;root.add(b);return b;});
  const bank={stride,meta:{roles:['mira','izci'],names:[names,names],rate:24},groups,count:84,load:async()=>data};
  const s=attachMotionLayer(root,role,bank);
  const initial=b.map(x=>x.quaternion.clone());const foot=b[2].getWorldPosition(new Vector3());
  changeMotionLayer(s,.016,{active:true,talk:true});
  await Promise.resolve();
  let max=0;const used=new Set();
  for(let j=0;j<55;j++){
   restoreMotionLayer(s);changeMotionLayer(s,1/60,{active:true,talk:true});
   max=Math.max(max,motionSnapshot(s).amount);if(motionSnapshot(s).id)used.add(motionSnapshot(s).id);
   assert(b[2].getWorldPosition(new Vector3()).distanceTo(foot)<1e-12);
   assert.deepEqual(b[2].quaternion.toArray(),initial[2].toArray());
  }
  assert(max>.05&&max<=.29);
  assert.deepEqual([...used],[role==='mira'?'conversation':'conversation-counter']);
  restoreMotionLayer(s);changeMotionLayer(s,.016,{active:true,talk:true,reduced:true});
  assert.deepEqual(b.map(x=>x.quaternion.toArray()),initial.map(x=>x.toArray()));
 }
});
test('a missing recording is rejected by the loader, does not replace default animation',async()=>{
 const base=new URL('https://local.invalid/data/');
 const bank=await createMotionBank(base,async u=>u.pathname.endsWith('.json')?{ok:true,json:async()=>({version:1,rate:24,channels:1,roles:['mira','izci'],names:[['Chest'],['Chest']],clips:[]})}:{ok:false});
 assert.equal(bank.count,0);
 await assert.rejects(bank.load({part:5,frames:4,offset:0,bytes:112}),/paketi/);
});
