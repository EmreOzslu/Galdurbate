import {AnimationClip,QuaternionKeyframeTrack,Euler,Quaternion,Vector3} from 'three';
import takes from './walk-capture-data.mjs';
const angle=v=>Math.atan2(v.z,v.x);
export function capturedWalk(root,{body=true,neutralHead=true}={}){
 const t=takes[0],g=t.frames-1;
 const bones=t.names.map(n=>root.getObjectByName(n));
 const hips=root.getObjectByName('Hips'),left=root.getObjectByName('ThighL'),right=root.getObjectByName('ThighR');
 const l=root.getObjectByName('FootL'),r=root.getObjectByName('FootR');
 if(bones.some(b=>!b)||!hips?.parent||!left||!right||!l||!r)return null;
 const original=bones.map(b=>b.quaternion.clone());
 const hipIndex=bones.indexOf(hips);if(hipIndex<0)return null;
 const a=new Vector3(),b=new Vector3(),inv=new Quaternion(),yawFix=new Quaternion(),parentInv=new Quaternion();
 root.updateWorldMatrix(true,true);
 root.getWorldQuaternion(inv).invert();
 hips.parent.getWorldQuaternion(parentInv).invert();
 const pelvis=()=>angle(left.getWorldPosition(a).sub(right.getWorldPosition(b)).applyQuaternion(inv));
 const rest=pelvis(),worldUp=new Vector3(0,1,0).applyQuaternion(parentInv);
 let sin=0,cos=0;
 function seek(f,align=false){
  bones.forEach((bone,i)=>bone.quaternion.fromArray(t.values[i],4*f).normalize());
  if(align)hips.quaternion.premultiply(yawFix);
 }
 for(let f=0;f<g;f++){
  seek(f);const d=pelvis()-rest;sin+=Math.sin(d);cos+=Math.cos(d);
 }
 // The captured subject walked in the opposite lane. Remove the capture's
 // average heading, not the frame-to-frame pelvis twist. All siblings and
 // descendants now share the actor's forward axis without changing their keys.
 const headingCorrection=Math.atan2(sin,cos);
 yawFix.setFromAxisAngle(worldUp,headingCorrection);
 let first=0,best=-Infinity;
 for(let f=0;f<g;f++){
  seek(f,true);
  const ax=l.getWorldPosition(a).clone(),bx=r.getWorldPosition(b).clone(),rel=ax.sub(bx).applyQuaternion(inv);
  const score=rel.z-1.55*Math.max(0,rel.y)-.25*Math.abs(rel.x-.18);
  if(score>best){best=score;first=f;}
 }
 bones.forEach((b,i)=>b.quaternion.copy(original[i]));
 const rootQ=root.getWorldQuaternion(new Quaternion()), soften=new Map();
 if(body)for(const [name,axis,amplitude,phase] of [['Chest',new Vector3(0,1,0),.071,0],['Spine',new Vector3(0,0,1),.032,-.29]]){
  const joint=root.getObjectByName(name);
  if(joint?.parent)soften.set(name,{axis:axis.applyQuaternion(rootQ).applyQuaternion(joint.parent.getWorldQuaternion(new Quaternion()).invert()).normalize(),amplitude,phase});
 }
 const artistic=new Quaternion();
 const times=Array.from({length:t.frames},(_,i)=>i/t.fps);
 const tracks=t.names.map((n,i)=>{
  const values=[],r=t.values[i],q=new Quaternion(),previous=new Quaternion();
  for(let j=0;j<=g;j++){
   q.fromArray(r,((first+j)%g)*4).normalize();
   if(i===hipIndex)q.premultiply(yawFix);
   const layer=soften.get(n);
   if(layer)q.premultiply(artistic.setFromAxisAngle(layer.axis,layer.amplitude*Math.cos(2*Math.PI*(j%g)/g+layer.phase)));
   if(j&&q.dot(previous)<0)q.set(-q.x,-q.y,-q.z,-q.w);
   q.toArray(values,4*j);previous.copy(q);
  }
  return new QuaternionKeyframeTrack(n+'.quaternion',times,values);
 });
 // Remove the donator's sustained leftward stare/tilt, not their stride-phase
 // nods. Split the correction over the neck and head in actor space.
 if(neutralHead){
  const head=root.getObjectByName('Head'),neck=root.getObjectByName('Neck'),ni=bones.indexOf(neck),hi=bones.indexOf(head);
  if(ni>=0&&hi>=0&&head.parent&&neck.parent){
   const restInv=rootQ.clone().invert().multiply(head.getWorldQuaternion(new Quaternion())).invert();
   const world=new Quaternion(),par=new Quaternion(),e=new Euler(0,0,0,'YXZ');
   const qn=new Quaternion(),qh=new Quaternion(),lastN=new Quaternion(),lastH=new Quaternion();
   const seekTrack=f=>{for(let i=0;i<bones.length;i++)bones[i].quaternion.fromArray(tracks[i].values,f*4);};
   let sy=0,cy=0,sz=0,cz=0,pitch=0;
   for(let f=0;f<g;f++){
    seekTrack(f);head.getWorldQuaternion(world);world.premultiply(inv).multiply(restInv);
    e.setFromQuaternion(world,'YXZ');
    sy+=Math.sin(e.y);cy+=Math.cos(e.y);sz+=Math.sin(e.z);cz+=Math.cos(e.z);pitch+=e.x/g;
   }
   const y=Math.atan2(sy,cy),z=Math.atan2(sz,cz);
   const donor=new Quaternion().setFromEuler(e.set(pitch,y,z,'YXZ'));
   const center=new Quaternion().setFromEuler(e.set(pitch,y*.18,z*.18,'YXZ')).multiply(donor.invert());
   const neckBias=new Quaternion().slerp(center,.24),headBias=center.clone().multiply(neckBias.clone().invert());
   const apply=(joint,bias)=>{joint.parent.getWorldQuaternion(par);artistic.copy(par).invert().multiply(rootQ).multiply(bias).multiply(inv).multiply(par);joint.quaternion.premultiply(artistic).normalize();};
   for(let f=0;f<g;f++){
    seekTrack(f);apply(neck,neckBias);apply(head,headBias);
    qn.copy(neck.quaternion);qh.copy(head.quaternion);
    if(f&&qn.dot(lastN)<0)qn.set(-qn.x,-qn.y,-qn.z,-qn.w);
    if(f&&qh.dot(lastH)<0)qh.set(-qh.x,-qh.y,-qh.z,-qh.w);
    qn.toArray(tracks[ni].values,4*f);qh.toArray(tracks[hi].values,4*f);
    lastN.copy(qn);lastH.copy(qh);
   }
   for(const i of [ni,hi])tracks[i].values.set(tracks[i].values.slice(0,4),g*4);
   bones.forEach((b,i)=>b.quaternion.copy(original[i]));root.updateWorldMatrix(true,true);
  }
 }
 return {id:t.id,clip:new AnimationClip('CapturedWalk',t.duration,tracks),heelFrame:first,fps:t.fps,headingCorrection};
}
