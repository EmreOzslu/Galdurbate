import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Quaternion, Vector3} from 'three';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
async function glb(f){const b=readFileSync(f);return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');}
const [action,scout,output]=process.argv.slice(2);
if(!action||!scout||!output)throw new Error('Usage: node derive-scout-brace.mjs ACTION.glb SCOUT.glb braced.json');
const a=await glb(action), game=await glb(scout);
const clip=a.animations.find(x=>x.name==='Izci_Kapak_Destegi'); assert(clip);
const times=[1,7,14,20,28,33,40,48].map(f=>f/24);
const data={name:clip.name, times,channels:{}};
for(const name of ['UpperArmR','ForearmR','HandR','Spine','Chest','Head','CollarR','ThighR','ShinR','FootR']){
 const t=clip.tracks.find(x=>x.name===name+'.quaternion');
 const q0=new Quaternion().fromArray(t.createInterpolant().evaluate(times[0])).normalize();
 const bt=game.scene.getObjectByName(name);assert(bt);
 data.channels[name]=times.map(i=>q0.clone().invert().multiply(new Quaternion().fromArray(t.createInterpolant().evaluate(i)).normalize()).normalize().toArray());
 assert(new Quaternion().fromArray(data.channels[name].at(-1)).angleTo(new Quaternion())<.0001);
}
const hand=game.scene.getObjectByName('HandR');
game.scene.updateMatrixWorld(true);
const initial=hand.getWorldPosition(new Vector3());
const states=[];
for(let i=0;i<times.length;i++){
 for(const [n,keys] of Object.entries(data.channels)){const b=game.scene.getObjectByName(n);b.userData.base||=b.quaternion.clone();b.quaternion.copy(b.userData.base).multiply(new Quaternion().fromArray(keys[i]));}
 game.scene.updateMatrixWorld(true);states.push(hand.getWorldPosition(new Vector3()).sub(initial).toArray());
}
assert(states[3][2]>.12);assert(new Vector3(...states[4]).distanceTo(new Vector3(...states[3]))<.005);
assert(new Vector3(...states.at(-1)).length()<.0001);
console.log('Hand delta meters',states);writeFileSync(output,JSON.stringify(data));
