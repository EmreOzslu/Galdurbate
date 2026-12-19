import {AnimationClip,QuaternionKeyframeTrack,Quaternion,Vector3} from 'three';
import takes from './walk-capture-data.mjs';
const angle=v=>Math.atan2(v.z,v.x);
export function capturedWalk(root){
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
 const times=Array.from({length:t.frames},(_,i)=>i/t.fps);
 const tracks=t.names.map((n,i)=>{
  const values=[],r=t.values[i],q=new Quaternion(),previous=new Quaternion();
  for(let j=0;j<=g;j++){
   q.fromArray(r,((first+j)%g)*4).normalize();
   if(i===hipIndex)q.premultiply(yawFix);
   if(j&&q.dot(previous)<0)q.set(-q.x,-q.y,-q.z,-q.w);
   q.toArray(values,4*j);previous.copy(q);
  }
  return new QuaternionKeyframeTrack(n+'.quaternion',times,values);
 });
 return {id:t.id,clip:new AnimationClip('CapturedWalk',t.duration,tracks),heelFrame:first,fps:t.fps,headingCorrection};
}
