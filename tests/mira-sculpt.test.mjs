import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
function load(name){
 const b=readFileSync(new URL('../web3d/assets/'+name+'.glb',import.meta.url));
 const n=b.readUInt32LE(12);return {b,j:JSON.parse(b.subarray(20,20+n)),off:28+n};
}
const old=load('mira-atlas'),next=load('mira-sculpt');
const bones=({j})=>j.skins.flatMap(s=>s.joints.map(i=>j.nodes[i].name)).sort();
function anim({j}){
 return j.animations.map(a=>{
  const targets=a.channels.map(c=>j.nodes[c.target.node].name+'~'+c.target.path).sort();
  const duration=Math.max(...a.samplers.map(s=>j.accessors[s.input].max[0]));
  return {name:a.name,targets,duration};
 }).sort((a,b)=>a.name.localeCompare(b.name));
}
function triangles({j}){return j.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+j.accessors[p.indices].count/3,0);}
test('Mira: real rig and eight prior animation clips retain targets and timings',()=>{
 assert.deepEqual(bones(next),bones(old));assert.equal(bones(next).length,25);
 const a=anim(old),b=anim(next);assert.equal(b.length,8);
 a.forEach((x,i)=>{assert.equal(x.name,b[i].name);assert.deepEqual(x.targets,b[i].targets);assert(Math.abs(x.duration-b[i].duration)<.034,x.name);});
});
test('Mira: real reshaped surface and separate rooted hair remain under polygon budget',()=>{
 const hair=next.j.meshes.find(m=>m.name.includes('Sculpted swept'));assert(hair);
 assert(hair.primitives.some(p=>p.attributes.JOINTS_0!==undefined&&p.attributes.WEIGHTS_0!==undefined));
 function face({j,b,off}){
  const p=j.meshes.find(m=>m.name.includes('continuous UV head')).primitives[0];
  const a=j.accessors[p.attributes.POSITION],v=j.bufferViews[a.bufferView],o=off+(v.byteOffset||0)+(a.byteOffset||0);
  return b.subarray(o,o+a.count*12);
 }
 assert(!face(old).equals(face(next)));
 assert(triangles(next)<=triangles(old)*1.08);
});
