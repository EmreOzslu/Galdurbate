import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Quaternion, Vector3} from 'three';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
async function glb(f){const b=readFileSync(f);return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');}
const a=await glb(process.argv[2]), game=await glb(process.argv[3]);
const clip=a.animations.find(x=>x.name==='Mira_Rihtim_Dur_Isareti'); assert(clip);
const times=[1,6,13,21,28,36,43].map(f=>f/24);
const data={name:clip.name, times,channels:{}};
for(const name of ['UpperArmR','ForearmR','HandR']){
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
assert(states[2][1]>.12);assert(new Vector3(...states[2]).distanceTo(new Vector3(...states[3]))<.005);
assert(new Vector3(...states.at(-1)).length()<.0001);
console.log('Hand delta meters',states);writeFileSync(process.argv[4]||'signal-data.json',JSON.stringify(data));
