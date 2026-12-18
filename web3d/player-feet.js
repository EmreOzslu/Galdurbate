import * as T from 'three';
import {STEP,PLANT,stepAt,landing,reachableDistance} from './gait.mjs';

// The exported Scout bind boot sole is .046 m above its scene root;
// bind ankle .15 m, so sole-relative ankle target is .104 m.
const ANKLE=.104;
export function playerFeet(actor,groundY,onStep){
 const hips=actor.getObjectByName('Hips');
 const legs=['L','R'].map(s=>['Thigh','Shin','Foot'].map(n=>actor.getObjectByName(n+s)));
 if(!hips||legs.flat().some(b=>!b))return {reset(){},restore(){},update(){}};
 actor.updateMatrixWorld(true);
 const rot=new T.Quaternion(), actorRest=actor.getWorldQuaternion(new T.Quaternion()).invert();
 const feet=legs.map(([upper,lower,foot])=>({upper,lower,foot,a:lower.position.length(),b:foot.position.length(),
  rest:actorRest.clone().multiply(foot.getWorldQuaternion(new T.Quaternion())),
  anchor:new T.Vector3(),destination:new T.Vector3(),actual:new T.Vector3(),from:new T.Vector3(),cycle:null,stance:false,
  base:[upper,lower,foot].map(b=>b.quaternion.clone())}));
 const hipBase=hips.position.clone();
 const pos=new T.Vector3(),hip=new T.Vector3(),knee=new T.Vector3(),ankle=new T.Vector3(),end=new T.Vector3(),
  axis=new T.Vector3(),bend=new T.Vector3(),dir=new T.Vector3(),forward=new T.Vector3(),directionA=new T.Vector3(),directionB=new T.Vector3();
 const parentQ=new T.Quaternion(),boneQ=new T.Quaternion(),deltaQ=new T.Quaternion(),rootWorld=new T.Quaternion(),pitchAxis=new T.Vector3(1,0,0);
 let initialized=false, applied=false, previousYaw=0;
 function restore(){
  if(!applied)return;
  hips.position.copy(hipBase);for(const f of feet)[f.upper,f.lower,f.foot].forEach((b,i)=>b.quaternion.copy(f.base[i]));
  applied=false;
 }
 function reset(){restore();initialized=false;for(const f of feet){f.cycle=null;f.stance=false;}}
 function land(out,yaw,i,d){
  const p=landing(pos,yaw,i,d), centerX=pos.x+Math.sin(yaw)*d,centerZ=pos.z+Math.cos(yaw)*d;
  for(const reach of [1,.7,.35,0]){
   for(const pad of [1,.65,.30,0]){
    const x=pos.x+(centerX-pos.x)*reach+(p.x-centerX)*pad,z=pos.z+(centerZ-pos.z)*reach+(p.z-centerZ)*pad;
    const y=groundY(x,z);
    if(y!=null){out.set(x,y+ANKLE,z);return;}
   }
  }
  out.set(pos.x,pos.y+ANKLE,pos.z);
 }
 function aimBone(b,start,current,want,weight){
  directionA.copy(current).sub(start).normalize();directionB.copy(want).sub(start).normalize();
  if(directionA.lengthSq()<.99||directionB.lengthSq()<.99)return;
  deltaQ.setFromUnitVectors(directionA,directionB);
  b.getWorldQuaternion(boneQ);b.parent.getWorldQuaternion(parentQ).invert();
  rot.copy(parentQ).multiply(deltaQ).multiply(boneQ);
  b.quaternion.slerp(rot,weight);b.updateWorldMatrix(false,true);
 }
 function update(distance,weight,yaw,stepSound=true){
  if(weight<.001){reset();return null;}
  actor.getWorldPosition(pos);actor.getWorldQuaternion(rootWorld);
  hipBase.copy(hips.position);for(const f of feet)[f.upper,f.lower,f.foot].forEach((b,i)=>f.base[i].copy(b.quaternion));
  // Reserve some knee bend for the deck transition instead of snapping the hips to each foot.
  hips.position.y-=.112*weight;actor.updateMatrixWorld(true);
  forward.set(Math.sin(yaw),0,Math.cos(yaw));
  const sharp=initialized&&Math.cos(yaw-previousYaw)<.34;
  previousYaw=yaw;
  let extraDrop=0;
  for(let i=0;i<feet.length;i++){
   const f=feet[i], t=stepAt(distance,i);
   if(!initialized||sharp){
    land(f.anchor,yaw,i,.24-t.phase*(2*STEP));f.from.copy(f.anchor);
    land(f.destination,yaw,i,.257+(1-t.phase)*2*STEP);
    f.cycle=t.cycle;f.stance=t.stance;
   }
   if(t.stance&&(!f.stance||f.cycle!==t.cycle)){
    f.anchor.copy(f.destination);
    if(stepSound&&weight>.43)onStep?.(f.anchor.x,f.anchor.z,i);
   }
   if(!t.stance&&f.stance){f.from.copy(f.anchor);land(f.destination,yaw,i,.261+(1-PLANT)*2*STEP);}
   if(t.stance)end.copy(f.anchor);
   else{
    // Set anticipation in course-space, then hold the explicit sampled world contact on landing.
    land(f.actual,yaw,i,.258+(1-t.phase)*2*STEP);
    f.destination.lerp(f.actual,.18);
    end.copy(f.from).lerp(f.destination,t.swing);
    end.y=Math.max(end.y,(groundY(end.x,end.z)??Math.min(f.from.y,f.destination.y)-ANKLE)+ANKLE)+t.lift;
   }
   f.cycle=t.cycle;f.stance=t.stance;f.desired??=new T.Vector3();f.desired.copy(end);
   if(t.stance){
    f.upper.getWorldPosition(hip);
    const horizontal=Math.hypot(hip.x-end.x,hip.z-end.z), maxLength=f.a+f.b-.014;
    const allowed=Math.sqrt(Math.max(.04,maxLength*maxLength-horizontal*horizontal));
    extraDrop=Math.max(extraDrop,hip.y-end.y-allowed);
   }
  }
  if(extraDrop>0){hips.position.y-=Math.min(.115,extraDrop)*weight;actor.updateMatrixWorld(true);}
  for(const f of feet){
   end.copy(f.desired);
   f.upper.getWorldPosition(hip);f.lower.getWorldPosition(knee);f.foot.getWorldPosition(ankle);
   axis.copy(end).sub(hip);
   const raw=axis.length();if(raw<1e-5)continue;axis.divideScalar(raw);
   const length=reachableDistance(raw,f.a,f.b);
   const along=(f.a*f.a-f.b*f.b+length*length)/(2*length);
   bend.copy(forward).addScaledVector(axis,-forward.dot(axis)).normalize();
   dir.copy(hip).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,f.a*f.a-along*along)));
   end.copy(hip).addScaledVector(axis,length);
   aimBone(f.upper,hip,knee,dir,weight);
   f.lower.getWorldPosition(knee);f.foot.getWorldPosition(ankle);
   aimBone(f.lower,knee,ankle,end,weight);
   f.foot.parent.getWorldQuaternion(parentQ).invert();
   rot.copy(parentQ).multiply(rootWorld).multiply(f.rest);
   if(!f.stance)rot.multiply(deltaQ.setFromAxisAngle(pitchAxis,.10));
   f.foot.quaternion.slerp(rot,weight);f.foot.updateWorldMatrix(false,true);
  }
  initialized=true;applied=true;
  return feet;
 }
 return {restore,reset,update,sample(){
  return feet.map(f=>({stance:f.stance, planted:f.anchor.toArray(), foot:f.foot.getWorldPosition(f.actual).toArray()}));
 }};
}
