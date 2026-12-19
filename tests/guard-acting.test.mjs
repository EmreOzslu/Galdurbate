import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {actionsCode, cueCode, headCode, createGameFixture} from './guard-fixture.mjs';
import {guardIdleCue,guardReadyTracks} from '../web3d/guard-idle.mjs';

globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
const b=readFileSync(new URL('../web3d/assets/izci-form.glb',import.meta.url));
const model=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const feet=ch=>['FootL','FootR'].map(n=>ch.root.getObjectByName(n).getWorldPosition(new T.Vector3()));
const angle=(a,b)=>a.angleTo(b)*180/Math.PI;
const local=(ch,bone)=>ch.root.getObjectByName(bone).quaternion.clone();
const worldHead=ch=>ch.root.getObjectByName('Head').getWorldQuaternion(new T.Quaternion());

test('guard-only cue uses the actual upper-body/head Guard tracks and keeps exit gesture timing',()=>{
 const clip=model.animations.find(x=>x.name==='Guard');
 assert(clip.duration>1.3);
 const tracks=guardReadyTracks(clip.tracks);
 assert.equal(tracks.length,12);
 assert(tracks.some(t=>t.name==='Head.quaternion'));
 assert(tracks.some(t=>t.name==='ForearmL.quaternion'));
 assert(tracks.every(t=>!/(Hips|Thigh|Shin|Foot|Jaw|position|scale)/.test(t.name)));
 for(const t of tracks)assert(clip.tracks.includes(t));
 assert.equal(guardIdleCue('battle','Idle',.3).clip,'Guard');
 assert.equal(guardIdleCue('battle','Guard',2).head.intentionalGaze,undefined);
 assert.equal(guardIdleCue(null,'Gesture',.84).clip,null);
 assert.equal(guardIdleCue(null,'Gesture',.85).clip,'Idle');
 assert.equal(guardIdleCue('mira','Idle',2).clip,null);
 assert.equal(guardIdleCue(null,'Guard',0).clip,'Idle');
});

test('real gate callback: alert begins next pose frame, with no foot motion, no replays, and calm retreat',()=>{
 assert(actionsCode&&cueCode&&headCode,'production excerpt anchored');
 const g=createGameFixture(model), guard=g.guard;
 for(let i=0;i<30;i++)g.step();
 const startAngle=local(guard,'UpperArmL');
 const beforeRest=guard.rest.elapsed;
 g.enter();
 // Presentation staging is independent of the subsequent motionless guard mask.
 // The real browser test covers the walking approach and its facing changes.
 const oldFeet=feet(guard),startHead=worldHead(guard);
 assert.equal(g.mode,'battle');
 // Actual presentation loop chooses Guard on the frame after the callback.
 g.step();
 assert.equal(guard.current,'Guard');
 assert.equal(guard.action.getClip().name,'Guard/ready');
 assert.equal(g.hero.clips.Guard.getClip().name,'Guard','do not mask the player clip');
 const actualAction=guard.action;
 let maxFoot=0, peakArm=0, previousHead=worldHead(guard), peakHeadSpeed=angle(previousHead,startHead);
 for(let i=0;i<36;i++){
  g.step();
  const p=feet(guard);
  maxFoot=Math.max(maxFoot,...p.map((f,k)=>f.distanceTo(oldFeet[k])));
  const head=worldHead(guard);
  peakHeadSpeed=Math.max(peakHeadSpeed,angle(head,previousHead));previousHead=head;
  peakArm=Math.max(peakArm,angle(local(guard,'UpperArmL'),startAngle));
 }
 assert.equal(g.mode,'battle');
 assert.equal(guard.rest.elapsed,beforeRest,'rest clock freezes only while in the challenge');
 assert.equal(guard.action,actualAction);
 assert(guard.headStability.blend>.8);
 assert(peakArm>15,[peakArm,maxFoot,peakHeadSpeed].join(' '));
 assert(peakHeadSpeed<3,'world head turn during ready crossfade should not jump: '+peakHeadSpeed);
 assert(maxFoot<1e-8, 'mask must not alter the world boot anchors before a tactical move: '+maxFoot);
 const held=guard.action.time;
 g.choose('İlerle');
 g.step();
 assert.equal(guard.action,actualAction);
 assert(guard.action.time>held,'a tactical turn must not restart the Guard action');
 g.choose('Geri çekil');
 assert.equal(g.mode,null);
 g.step();
 assert.equal(guard.current,'Idle');
 assert(guard.action.getClip().name.startsWith('Rest/'));
 assert(guard.rest.elapsed>beforeRest);
 console.log('guard arm change deg / boot shift m / head per pose-frame deg',peakArm.toFixed(2),maxFoot.toExponential(2),peakHeadSpeed.toFixed(3));
});

test('the real two-step lever resolution still plays the Guard exit Gesture and returns to rest',()=>{
 const g=createGameFixture(model);
 g.enter();g.step();
 g.choose('İlerle');g.step();
 g.choose('İlerle');g.step();
 g.choose('Kolu çek');g.step();
 assert.equal(g.mode,null);
 assert.equal(g.state.route,'çatışma');
 assert.equal(g.guard.current,'Gesture');
 for(let i=0;i<47;i++)g.step();
 assert.equal(g.guard.current,'Gesture');
 for(let i=0;i<8;i++)g.step();
 assert.equal(g.guard.current,'Idle');
});

test('the exact shipped full-body Guard asset really moves a boot, so the narrower mask matters',()=>{
 const clip=model.animations.find(x=>x.name==='Guard'), root=clone(model.scene), mixer=new T.AnimationMixer(root);
 const before=root.getObjectByName('FootL').getWorldPosition(new T.Vector3());
 mixer.clipAction(clip).play();
 let max=0;
 for(let i=1;i<48;i++){
  mixer.update(1/60);
  max=Math.max(max,root.getObjectByName('FootL').getWorldPosition(new T.Vector3()).distanceTo(before));
 }
 assert(max>.02,'unexpected raw source boot motion: '+max);
 console.log('full Guard source left boot displacement m',max.toFixed(5));
});
