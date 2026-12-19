import {AnimationClip,QuaternionKeyframeTrack,Quaternion,Vector3} from 'three';
import takes from './walk-capture-data.mjs';
export function capturedWalk(root){
 const t=takes[0],g=t.frames-1;
 const bones=t.names.map(n=>root.getObjectByName(n));
 if(bones.some(b=>!b))return null;
 const original=bones.map(b=>b.quaternion.clone()),l=root.getObjectByName('FootL'),r=root.getObjectByName('FootR');
 const a=new Vector3(),b=new Vector3(),inv=new Quaternion();
 root.getWorldQuaternion(inv).invert();
 // Start near forward left-foot contact, so the ground solver and the clip agree.
 let first=0,best=-Infinity;
 for(let f=0;f<g;f++){
  bones.forEach((b,i)=>b.quaternion.fromArray(t.values[i],4*f).normalize());
  l.getWorldPosition(a);r.getWorldPosition(b);a.sub(b).applyQuaternion(inv);
  const score=a.z-.72*Math.max(0,a.y)-.40*Math.abs(a.x-.18);
  if(score>best){best=score;first=f;}
 }
 bones.forEach((b,i)=>b.quaternion.copy(original[i]));
 const times=Array.from({length:t.frames},(_,i)=>i/t.fps);
 const tracks=t.names.map((n,i)=>{
  const values=[],r=t.values[i],q=new Quaternion(),previous=new Quaternion();
  for(let j=0;j<=g;j++){q.fromArray(r,((first+j)%g)*4).normalize();if(j&&q.dot(previous)<0)q.set(-q.x,-q.y,-q.z,-q.w);q.toArray(values,4*j);previous.copy(q);}
  return new QuaternionKeyframeTrack(n+'.quaternion',times,values);
 });
 return {id:t.id,clip:new AnimationClip('CapturedWalk',t.duration,tracks),heelFrame:first,fps:t.fps};
}
