import * as T from 'three';
import {advanceSpeed} from './gait.mjs';

const clamp=T.MathUtils.clamp;
export const CABIN_MAX_SPEED=1.96;
export const CABIN_TURN_RATE=7.8;
export const CABIN_BRAKE=9.1;
export const CABIN_PREP=.14;

export function yawDelta(yaw,target){return Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));}

export function turnToward(yaw,target,dt,rate=CABIN_TURN_RATE){
 const d=yawDelta(yaw,target),h=clamp(dt,0,.085);
 return yaw+clamp(d*(1-Math.exp(-14*h)),-rate*h,rate*h);
}

export function cabinStep(speed,distance,turnError,dt){
 const h=clamp(dt,0,.085),span=Math.max(0,distance);
 if(span<=.009)return {distance:span,speed:0,done:true};
 const facing=Math.max(0,Math.cos(turnError));
 const next=advanceSpeed(speed,span,h,{max:CABIN_MAX_SPEED*(.28+.72*facing),accel:7.4,brake:CABIN_BRAKE});
 const stride=Math.min(span,Math.max(0,h*next));
 return {distance:stride,speed:next,done:span-stride<=.009};
}

export function cabinAttention(actor){
 const bone=n=>actor.getObjectByName(n);
 const neck=bone('Neck'),head=bone('Head');
 const parts=[neck,head].filter(Boolean);
 const base=parts.map(b=>b.quaternion.clone());let applied=false,yaw=0,pitch=0;
 const world=new T.Quaternion(),parent=new T.Quaternion(),read=new T.Quaternion(),qYaw=new T.Quaternion(),qPitch=new T.Quaternion();
 const pos=new T.Vector3(),root=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
 function restore(){
  if(!applied)return;
  for(let i=0;i<parts.length;i++)parts[i].quaternion.copy(base[i]);
  applied=false;
 }
 function reset(){restore();yaw=0;pitch=0;}
 function update(target,weight,dt){
  if(!parts.length)return;
  const h=clamp(dt,0,.085);
  actor.getWorldQuaternion(world);actor.getWorldPosition(root);
  right.set(1,0,0).applyQuaternion(world);up.set(0,1,0).applyQuaternion(world);
  let a=0,b=0;
  if(target&&weight>.001){
   (head||neck).getWorldPosition(pos);
   a=clamp(yawDelta(actor.rotation.y,Math.atan2(target.x-root.x,target.z-root.z)),-.42,.42)*weight;
   b=clamp(Math.atan2(pos.y-target.y,Math.max(.16,Math.hypot(target.x-pos.x,target.z-pos.z))),-.22,.47)*weight;
  }
  const f=1-Math.exp(-14*h);
  yaw+=(a-yaw)*f;pitch+=(b-pitch)*f;
  if(Math.abs(yaw)+Math.abs(pitch)<.0012)return;
  for(let i=0;i<parts.length;i++){
   const part=parts[i],partWeight=parts.length===1?1:(i===0?.24:.76);
   base[i].copy(part.quaternion);
   part.getWorldQuaternion(read);part.parent.getWorldQuaternion(parent).invert();
   qYaw.setFromAxisAngle(up,yaw*partWeight);qPitch.setFromAxisAngle(right,pitch*partWeight);
   part.quaternion.copy(parent.multiply(qYaw).multiply(qPitch).multiply(read));
   part.updateWorldMatrix(false,true);
  }
  applied=true;
 }
 return {reset,restore,update,sample:()=>({yaw,pitch})};
}
