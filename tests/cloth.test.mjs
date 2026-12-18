import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,AnimationMixer} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {quayWind,clothWants,easeCloth,prepareCloth,beforeClothMixer,driveCloth} from '../web3d/cloth.mjs';

test('cloth wind same direction in world; still in dry idle; stable spring partition',()=>{
 assert.deepEqual(quayWind(1,false),[0,0]);
 assert.deepEqual(clothWants(1,0,0,0,false,'mira').map(x=>Math.abs(x)),[0,0]);
 const a=clothWants(3,0,0,0,true,'mira'),b=clothWants(3,Math.PI,0,0,true,'mira');
 assert(a[1]>0&&b[1]<0&&a[0]<0&&b[0]>0);
 const [x,v]=easeCloth(0,0,.15,.06,10),[half,hv]=easeCloth(0,0,.15,.03,10);
 const [full,fv]=easeCloth(half,hv,.15,.03,10);
 assert(Math.abs(x-full)<1e-12&&Math.abs(v-fv)<1e-12);
});
test('Mira and Izci GLBs have dynamically moving skinned hems; no torso/head rotation leak',async()=>{
 const self0=globalThis.self, img0=globalThis.createImageBitmap;
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 try{
 for(const [name,role] of [['mira-atlas','mira'],['izci-human','izci']]){
  const b=readFileSync(new URL('../web3d/assets/'+name+'.glb',import.meta.url));
  const g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  const c=prepareCloth(g.scene,role);assert(c?.tail);
  const mix=new AnimationMixer(g.scene);mix.clipAction(g.animations.find(x=>x.name==='Idle')).play();mix.update(.32);
  g.scene.updateMatrixWorld(true);const head=g.scene.getObjectByName('Head');const h0=head.quaternion.toArray();
  const q=c.tail.quaternion.toArray();
  let mesh,i;
  g.scene.traverse(o=>{if(!o.isSkinnedMesh)return;const k=o.skeleton.bones.indexOf(c.tail);if(k<0)return;
   const {position,skinIndex,skinWeight}=o.geometry.attributes;
   for(let j=0;j<position.count;j++)if(position.getY(j)<.90&&[0,1,2,3].some(n=>skinIndex.getComponent(j,n)===k&&skinWeight.getComponent(j,n)>.6)){mesh=o;i=j;break;}
  });
  assert(mesh);const p0=mesh.getVertexPosition(i,new Vector3());
  for(let frame=0;frame<50;frame++){
   beforeClothMixer(c);driveCloth(c,2+frame/60,1/60,{wet:true});g.scene.updateMatrixWorld(true);
  }
  const distance=p0.distanceTo(mesh.getVertexPosition(i,new Vector3()));
  console.log(role+' hem changed '+(distance*100).toFixed(2)+' cm');assert(distance>.009&&distance<.11,'actual cloth deformation '+name+': '+distance);
  assert.deepEqual(head.quaternion.toArray(),h0);
  beforeClothMixer(c);assert.deepEqual(c.tail.quaternion.toArray(),q);
  driveCloth(c,3,1/60,{wet:true,reduce:true});assert.deepEqual(c.tail.quaternion.toArray(),q);
 }
 }finally{globalThis.self=self0;globalThis.createImageBitmap=img0;}
});

