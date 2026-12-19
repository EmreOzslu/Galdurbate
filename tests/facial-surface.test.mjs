import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {Vector3} from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareFacialSurface,updateFacialSurface,mouthCue} from '../web3d/facial-surface.mjs';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
for(const [role,asset] of [['scout','izci-form'],['mira','mira-veyrliman']])test(role+' genuine optical arc and tactile lip shapes; neutral exact',async()=>{
 const b=readFileSync(new URL('../web3d/assets/'+asset+'.glb',import.meta.url));const m=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 const root=m.scene, initial=[];root.traverse(x=>{if(x.isSkinnedMesh)initial.push({x,g:x.geometry,p:x.geometry.attributes.position.array.slice(),j:x.geometry.attributes.skinIndex.array.slice(),w:x.geometry.attributes.skinWeight.array.slice()});});
 const s=prepareFacialSurface(root,role);assert(s.eyes.length>=2);assert(s.lips.length>=1);assert(s.lips[0].rows.length>30);
 for(let i=0;i<60;i++)updateFacialSurface(s,1/60,{target:new Vector3(.28,1.67,1),jaw:.08,vowel:'ö'});
 const out=s.eyes.flatMap(ch=>ch.rows.map(([i,x,y,z,ox,oy,oz])=>{
  const a=[ch.p.getX(i),ch.p.getY(i),ch.p.getZ(i)];
  const d=Math.hypot(a[0]-ox,a[1]-oy,a[2]-oz);
  assert(abs(d-Math.hypot(x-ox,y-oy,z-oz))<1e-6);
  return a[0]-x;
 }));
 assert(Math.min(...out)>0.0013&&Math.max(...out)<.0056);
 const pw=s.lips[0],peak=Math.max(...pw.rows.map(([i,x,y,z])=>Math.hypot(pw.p.getX(i)-x,pw.p.getY(i)-y,pw.p.getZ(i)-z)));
 assert(peak>.001&&peak<.005);
 console.log(role,'eye primitives',s.eyes.length,'lip verts',pw.rows.length,'max eye movement',Math.max(...out).toFixed(5),'max lip movement',peak.toFixed(5));
 for(let i=0;i<90;i++)updateFacialSurface(s,1/60,{});
 for(const old of initial){
  const g=old.x.geometry;assert.deepEqual(g.attributes.position.array,old.p);
  assert.deepEqual(g.attributes.skinIndex.array,old.j);assert.deepEqual(g.attributes.skinWeight.array,old.w);
  assert.deepEqual(old.g.attributes.position.array,old.p);
 }
});
test('silent cue shapes differ for rounded and spread vowels, silent cue has no activity',()=>{
 assert.deepEqual(mouthCue(0,'o'),[0,0,0]);assert(mouthCue(.08,'o')[1]>.8);assert(mouthCue(.08,'e')[2]>.8);assert(mouthCue(.08,'a')[0]>mouthCue(.08,'o')[0]);
});
const abs=Math.abs;
