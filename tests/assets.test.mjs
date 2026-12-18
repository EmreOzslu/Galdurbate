import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
function mesh(name){const b=readFileSync(new URL('../web3d/assets/'+name+'.glb',import.meta.url));assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(8),b.length);return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());}
test('two distinctly rebuilt skinned characters retain all gameplay clips',()=>{
 const oldM=mesh('mira'),oldI=mesh('player'),m=mesh('mira-human'),i=mesh('izci-human');
 assert.notDeepEqual(m.accessors,oldM.accessors);assert.notDeepEqual(i.accessors,oldI.accessors);assert.notDeepEqual(m.accessors,i.accessors);
 for(const model of [m,i]){
   assert(model.nodes.some(n=>Number.isInteger(n.skin)&&Number.isInteger(n.mesh)));
   assert(model.skins[0].joints.length>=21);
   for(const n of ['Idle','Walk','Talk','Gesture','Guard'])assert(model.animations.some(c=>c.name===n&&c.channels.length>=20),n);
 }
 for(const n of ['Listen','Blink','Concern'])assert(m.animations.some(c=>c.name===n),n);
});


test('atlas tailoring changes geometry but keeps facial and move skeleton',()=>{
 const previous=mesh('mira-human'),tailored=mesh('mira-atlas');
 assert.notDeepEqual(tailored.accessors,previous.accessors);
 assert.equal(tailored.skins[0].joints.length,25);
 assert.deepEqual(tailored.animations.map(x=>x.name).sort(),previous.animations.map(x=>x.name).sort());
 assert(tailored.nodes.some(n=>Number.isInteger(n.skin)&&Number.isInteger(n.mesh)));
});
