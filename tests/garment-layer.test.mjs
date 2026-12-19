import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareStrapContinuity} from '../web3d/garment-layer.mjs';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
async function rig(name){const b=readFileSync(new URL('../web3d/assets/'+name+'.glb',import.meta.url));return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;}
test('actual Scout strap keeps its intended joining gap through upper-body turns without changing geometry or Mira',async()=>{
 const a=await rig('izci-form'),b=await rig('mira-veyrliman');
 const straps=[];a.traverse(o=>{if(o.isSkinnedMesh&&o.material.name==='Belt — cordovan')straps.push(o);});
 const m=straps.find(o=>o.geometry.attributes.position.count>20);assert(m);
 const g=m.geometry,oldSkin=g.attributes.skinWeight.array.slice();assert.equal(prepareStrapContinuity(a),1);
 assert.equal(prepareStrapContinuity(a),0);assert.equal(prepareStrapContinuity(b),0);
 assert.equal(g.attributes.position,m.geometry.attributes.position);
 const changed=[];for(let i=0;i<oldSkin.length/4;i++)if(oldSkin[i*4]!==m.geometry.attributes.skinWeight.getX(i))changed.push(i);
 assert.equal(changed.length,16);
 const baseIndex=g.attributes.skinIndex;const groups={};
 for(const i of changed){const j=baseIndex.getX(i);(groups[j]??=[]).push(i);}
 const groupsArray=Object.values(groups);
 function gap(geom){m.geometry=geom;return groupsArray.map(ids=>ids.reduce((o,i)=>o.add(m.applyBoneTransform(i,new Vector3().fromBufferAttribute(geom.attributes.position,i))),new Vector3()).multiplyScalar(1/ids.length)).reduce((x,y)=>x.distanceTo(y));}
 const repaired=m.geometry;
 a.updateMatrixWorld(true);const neutral=gap(repaired);let bad=0,good=0;
 for(const v of [-.44,-.3,-.18,.18,.3,.44]){
  a.getObjectByName('Chest').rotation.y=v;a.getObjectByName('Spine').rotation.y=-v*.19;a.updateMatrixWorld(true);
  bad=Math.max(bad,gap(g));good=Math.max(good,gap(repaired));
 }
 assert(good<=neutral+.00012&&bad>good+.005,JSON.stringify({neutral,bad,good}));
});
