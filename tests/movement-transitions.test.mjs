import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {playerFeet} from '../web3d/player-feet.js';
import {newPivot,updatePivot,pivotPose,shortAngle} from '../web3d/pivot-turn.mjs';
import {newRestSchedule,restAfterConversation} from '../web3d/idle-poses.mjs';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});

async function scout(){const b=readFileSync(new URL('../web3d/assets/izci-form.glb',import.meta.url));return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;}
const point=(r,name)=>r.getObjectByName(name).getWorldPosition(new Vector3());
test('a reversal drops the stale turn in the next frame without trading the support foot',()=>{
 const s=newPivot(),dt=1/60;
 let yaw=0,p;
 for(let i=0;i<8;i++){p=updatePivot(s,dt,{heading:yaw,target:-Math.PI*.58,support:1});yaw=p.yaw;}
 const prev=p,target=1.32;
 p=updatePivot(s,dt,{heading:yaw,target,support:1});
 assert.notEqual(p.id,prev.id);assert.equal(p.swing,prev.swing);
 assert(shortAngle(target-p.yaw)<shortAngle(target-yaw));
 assert(Math.abs(p.yaw-yaw)<.05);
 const moments=[.19,.3,.45,.65,.81,.92].map(u=>pivotPose({u,angle:1.5,sign:1}));
 assert(moments[0].gaze>0&&moments[3].lead<0&&Math.abs(moments[4].gaze)<1e-9);
});
test('credited talks return to distinct authored NPC rests without altering reduced or interrupted visits',()=>{
 const n=newRestSchedule('mira');
 const skipped=restAfterConversation(n,.4);
 assert.equal(restAfterConversation(n,3,{reduced:true}),skipped);
 const first=restAfterConversation(n,2.8),second=restAfterConversation(n,2.8);
 assert.notEqual(first,second);assert.notEqual(first,skipped);assert.equal(n.elapsed,0);
});
