import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AnimationMixer, Group, Quaternion, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareClothRig,updateClothRig,projectCapsule} from '../web3d/cloth-contact.mjs';

globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=(a,b,n)=>{const x=clamp((n-a)/(b-a),0,1);return x*x*(3-2*x);};
const v=(x=0,y=0,z=0)=>new Vector3(x,y,z);
async function rig(name){
  const b=readFileSync(new URL('../web3d/assets/'+name+'.glb',import.meta.url));
  return await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
}
const val=(u,n)=>u['uCloth'+n].value;
function torsoCoordinates(p,u){
  const d=p.clone().sub(val(u,'Center')),Y=val(u,'TorsoY'),h=d.dot(Y),len=val(u,'Length'),st=smooth(.05,len,h);
  const rx=.116+(.164-.116)*st,rz=.092+(.109-.092)*st,radial=v(d.dot(val(u,'TorsoX')),h-clamp(h,.065,len*.91),d.dot(val(u,'TorsoZ')));
  return {radial,length:Math.hypot(radial.x/rx,radial.y/.078,radial.z/rz),rx};
}
function torso(p,u,side,st){
  const {radial,length,rx}=torsoCoordinates(p,u);
  if(length>=1)return p;
  const X=val(u,'TorsoX'),Y=val(u,'TorsoY'),Z=val(u,'TorsoZ');
  const d=length>.0001?X.clone().multiplyScalar(radial.x).addScaledVector(Y,radial.y).addScaledVector(Z,radial.z).multiplyScalar(1/length-1):X.clone().multiplyScalar(side*rx);
  return p.addScaledVector(d,Math.min(1,.050/Math.max(d.length(),.0001))*st);
}
function centerDistance(p,a,b){
  const d=b.clone().sub(a), t=clamp(p.clone().sub(a).dot(d)/Math.max(.000001,d.lengthSq()),0,1);
  return p.distanceTo(a.clone().addScaledVector(d,t));
}
function deform(p,hem,sleeve,u){
  const X=val(u,'TorsoX'),neg=X.clone().negate();
  if(hem>.002){
    p.z+=hem*val(u,'Swing');p.x+=hem*val(u,'Side');
    const join=smooth(.015,.58,hem);
    if(join>.001){
      const r=.065+(val(u,'HemRadius')-.065)*join,q=p.clone();
      projectCapsule(q,val(u,'A0'),val(u,'B0'),r,X);
      projectCapsule(q,val(u,'A1'),val(u,'B1'),r,neg);
      projectCapsule(q,val(u,'A0'),val(u,'B0'),r,X);
      p.lerp(q,join);
    }
  }
  if(Math.abs(sleeve)>.006){
    const st=Math.abs(sleeve),side=Math.sign(sleeve),opp=side>0?'1':'0';
    torso(p,u,side,st);
    const sh=projectCapsule(p.clone(),val(u,'Fore'+opp),val(u,'Wrist'+opp),.053,side>0?X:neg).sub(p);
    p.addScaledVector(sh,Math.min(1,.027/Math.max(sh.length(),.0001))*st);
    torso(p,u,side,st*.65);
  }
  return p;
}
function overlaps(s){
  (s.root.parent??s.root).updateMatrixWorld(true);
  const r={arms:0,armPre:0,armPost:0,armNPre:0,armNPost:0,hems:0,hemNPre:0,hemNPost:0,hempre:0,hempost:0,crossPre:0,crossPost:0,maxDelta:0,maxSafeDelta:0};
  for(const {m,u} of s.parts){
    const pos=m.geometry.getAttribute('position'),mask=m.geometry.getAttribute('aVeyrClothContact');
    for(let i=0;i<pos.count;i++){
      const hem=mask.getX(i),sleeve=mask.getY(i);
      if(hem<.001&&Math.abs(sleeve)<.001)continue;
      const p=m.applyBoneTransform(i,v().fromBufferAttribute(pos,i));
      const q=deform(p.clone(),hem,sleeve,u);
      r.maxDelta=Math.max(r.maxDelta,q.distanceTo(p));
      if(Math.abs(sleeve)>.28){
        r.arms++;
        const d0=Math.max(0,1-torsoCoordinates(p,u).length),d1=Math.max(0,1-torsoCoordinates(q,u).length);
        r.armPre+=d0; r.armPost+=d1;if(d0>.035)r.armNPre++;if(d1>.035)r.armNPost++;
        const opp=sleeve>0?'1':'0',a=val(u,'Fore'+opp),b=val(u,'Wrist'+opp);
        r.crossPre+=Math.max(0,.053-centerDistance(p,a,b));r.crossPost+=Math.max(0,.053-centerDistance(q,a,b));
      }
      if(hem>.58){
        r.hems++;
        for(const side of ['0','1']){
          const a=val(u,'A'+side),b=val(u,'B'+side);
          const d0=Math.max(0,.085-centerDistance(p,a,b)),d1=Math.max(0,.085-centerDistance(q,a,b));
          r.hempre+=d0;r.hempost+=d1;if(d0>.005)r.hemNPre++;if(d1>.005)r.hemNPost++;
        }
      }
      if(hem<.006&&Math.abs(sleeve)<.006)r.maxSafeDelta=Math.max(r.maxSafeDelta,p.distanceTo(q));
    }
  }
  return r;
}

test('new sleeve, hem and shadow passes are packed by bind skin on current character meshes',async()=>{
  for(const name of ['izci-form','mira-veyrliman']){
    const {scene}=await rig(name);scene.updateMatrixWorld(true);const s=prepareClothRig(scene);
    assert(s.parts.length>0);
    let arms=0,hems=0,anchors=0;
    for(const {m,u} of s.parts){
      const a=m.geometry.getAttribute('aVeyrClothContact'),p=m.geometry.getAttribute('position');
      for(let i=0;i<a.count;i++){
        if(Math.abs(a.getY(i))>.30)arms++;
        if(a.getX(i)>.58)hems++;
        if(p.getY(i)>1.455||p.getY(i)<.55){assert.equal(a.getX(i)+Math.abs(a.getY(i)),0);anchors++;}
      }
      const stub=()=>({vertexShader:'#include <skinning_vertex>',uniforms:{}});
      const color=stub(),depth=stub();
      m.material.onBeforeCompile(color);m.customDepthMaterial.onBeforeCompile(depth);
      assert.equal(color.vertexShader,depth.vertexShader);
      for(const n of Object.keys(u))assert.equal(color.uniforms[n],depth.uniforms[n]);
      assert('STANDARD' in m.material.defines&&'PHYSICAL' in m.material.defines);
    }
    assert(arms>60&&hems>20&&anchors>10,JSON.stringify({name,arms,hems,anchors}));
    console.log(JSON.stringify({name,parts:s.parts.length,arms,hems,anchors}));
  }
});
test('both live cloth rigs respond softly to rapid pivots, wrap, teleport and reduced motion',async()=>{
  for(const name of ['izci-form','mira-veyrliman']){
    const {scene}=await rig(name),s=prepareClothRig(scene);
    scene.rotation.y=Math.PI-.012;updateClothRig(s,0,1/60,{wind:0});
    scene.rotation.y=-Math.PI+.012;updateClothRig(s,1/60,1/60,{wind:0});
    assert(Math.abs(s.turn)<.7,'wrap only measures actual small yaw change');
    for(let i=0;i<11;i++){scene.rotation.y+=.11;updateClothRig(s,(i+2)/60,1/60,{wind:0});}
    assert(Math.abs(s.sx)>.012&&Math.abs(s.sx)<.039,'turn has a small animated lag without walking');
    scene.position.set(10,0,10);updateClothRig(s,.25,1/60,{wind:0}); assert.equal(s.sx+s.sz+s.turn,0);
    scene.rotation.y+=.3;updateClothRig(s,.3,1/60,{reduced:true,wind:1}); assert.equal(s.sx+s.sz+s.turn,0);
    assert(s.parts.every(({u})=>val(u,'TorsoX').length()>.99 && val(u,'TorsoY').length()>.99 && Math.abs(val(u,'TorsoX').dot(val(u,'TorsoY')))<1e-6));
  }
});
test('current animated clips and synthetic crossed raises reduce measured sleeve/hem proxy intersections',async()=>{
  for(const name of ['izci-form','mira-veyrliman']){
    const {scene,animations}=await rig(name),g=new Group(),s=prepareClothRig(scene),mixer=new AnimationMixer(scene);
    g.position.set(2.4,.3,3.4);g.rotation.y=.72;g.add(scene);
    const base=new Map();scene.traverse(o=>{if(o.isBone)base.set(o,o.quaternion.clone());});
    const totals={armPre:0,armPost:0,armNPre:0,armNPost:0,hemNPre:0,hemNPost:0,hempre:0,hempost:0,crossPre:0,crossPost:0};
    const keep=(r)=>{for(const key of Object.keys(totals))totals[key]+=r[key];assert(r.maxDelta<.155&&r.maxSafeDelta===0);};
    for(const clip of animations.filter(c=>['Talk','Gesture','Guard','Walk'].includes(c.name))){
      const a=mixer.clipAction(clip);
      a.reset().play();
      for(let i=0;i<9;i++){
        a.time=clip.duration*(i+.3)/9;mixer.update(0);updateClothRig(s,i/60,1/60,{reduced:true});keep(overlaps(s));
      }
      a.stop();
    }
    const reset=()=>{for(const [b,q] of base)b.quaternion.copy(q);};
    const synthetic={armPre:0,armPost:0,hemNPre:0,hemNPost:0,crossPre:0,crossPost:0};
    const aim=(name,end,dir)=>{
      g.updateMatrixWorld(true);
      const b=scene.getObjectByName(name),c=scene.getObjectByName(end);
      const rootQ=scene.getWorldQuaternion(new Quaternion()), parentQ=b.parent.getWorldQuaternion(new Quaternion());
      const from=c.getWorldPosition(v()).sub(b.getWorldPosition(v())).normalize(), to=dir.normalize().applyQuaternion(rootQ);
      const delta=new Quaternion().setFromUnitVectors(from,to);
      b.quaternion.premultiply(parentQ.clone().invert().multiply(delta).multiply(parentQ));
    };
    for(const sign of [-1,1])for(const k of [.45,.70,.98]){
      reset();
      scene.rotation.y=sign*1.4;
      for(const [key,sx] of [['L',1],['R',-1]]){
        aim('UpperArm'+key,'Forearm'+key,v(-sx*(.47+k*.43),.12*sign+.08*k,.34));
        aim('Forearm'+key,'Hand'+key,v(-sx*.75,.47,.19));
        scene.getObjectByName('Thigh'+key).rotateX(sx*sign*k*.65);
      }
      updateClothRig(s,k,1/60,{reduced:true});
      const now=overlaps(s);
      for(const key of Object.keys(synthetic))synthetic[key]+=now[key];
      keep(now);
    }
    console.log(JSON.stringify({name,totals,synthetic}));
    assert(totals.armPre>1&&totals.armPost<totals.armPre*.78,'expected lower underarm penetration '+name);
    assert(totals.hempre>0&&totals.hempost<totals.hempre*.38,'expected hem clearance '+name);
    assert(synthetic.armPre>0&&synthetic.armPost<synthetic.armPre*.80,'expected safer crossed raise '+name);
    assert(totals.crossPost<=totals.crossPre*1.02+.003,'no new cross-sleeve penetration '+name);
  }
});
