import * as T from 'three';

const SMOOTH=x=>{const y=T.MathUtils.clamp(x,0,1);return y*y*(3-2*y);};
export const CABIN_HAND_WINDOW=Object.freeze({touch:.28,hold:.59,end:.85});
export const reachWeight=t=>SMOOTH(t/CABIN_HAND_WINDOW.touch)*SMOOTH((CABIN_HAND_WINDOW.end-t)/(CABIN_HAND_WINDOW.end-CABIN_HAND_WINDOW.hold));

export function cabinHands(actor){
 const bone=name=>actor.getObjectByName(name)||actor.getObjectByName(name.replace('.',''));
 const spine=bone('Spine'),chest=bone('Chest'),head=bone('Head');
 const arms={};
 for(const side of ['L','R']){
  const upper=bone('UpperArm.'+side), lower=bone('Forearm.'+side), hand=bone('Hand.'+side);
  if(upper&&lower&&hand)arms[side]={upper,lower,hand,a:lower.position.length(),b:hand.position.length()};
 }
 const bones=[spine,chest,head,...Object.values(arms).flatMap(l=>[l.upper,l.lower,l.hand])].filter(Boolean);
 const rest=bones.map(b=>b.quaternion.clone());let applied=false;
 const rot=new T.Quaternion(),parent=new T.Quaternion(),worldQ=new T.Quaternion(),q=new T.Quaternion();
 const p0=new T.Vector3(),p1=new T.Vector3(),p2=new T.Vector3(),axis=new T.Vector3(),desired=new T.Vector3(),
  elbow=new T.Vector3(),wrist=new T.Vector3(),palm=new T.Vector3(),palmAxis=new T.Vector3(),
  originalDir=new T.Vector3(),aimDir=new T.Vector3(),rootX=new T.Vector3(),rootY=new T.Vector3(),bend=new T.Vector3();
 const up=new T.Vector3(0,1,0);
 const metrics={palmError:Infinity,reach:0,armLength:0,weight:0,side:null};
 function restore(){
  if(!applied)return;
  for(let i=0;i<bones.length;i++)bones[i].quaternion.copy(rest[i]);
  applied=false;
 }
 function pitch(b,len){
  if(!b||len===0)return;
  b.getWorldQuaternion(worldQ);b.parent.getWorldQuaternion(parent).invert();
  rot.copy(parent).multiply(q.setFromAxisAngle(rootX,len)).multiply(worldQ);
  b.quaternion.copy(rot);b.updateWorldMatrix(false,true);
 }
 function aim(b,from,now,to,weight){
  originalDir.copy(now).sub(from).normalize();aimDir.copy(to).sub(from).normalize();
  if(originalDir.lengthSq()<.98||aimDir.lengthSq()<.98)return;
  b.getWorldQuaternion(worldQ);b.parent.getWorldQuaternion(parent).invert();
  rot.copy(parent).multiply(q.setFromUnitVectors(originalDir,aimDir)).multiply(worldQ);
  b.quaternion.slerp(rot,weight);b.updateWorldMatrix(false,true);
 }
 function update(target,weight,kind='valve'){
  if(weight<.0001||!target)return null;
  const side=kind==='valve'?'L':'R',a=arms[side];
  if(!a)return null;
  for(let i=0;i<bones.length;i++)rest[i].copy(bones[i].quaternion);
  applied=true;actor.updateMatrixWorld(true);actor.getWorldQuaternion(worldQ);
  rootX.set(1,0,0).applyQuaternion(worldQ);rootY.set(0,1,0).applyQuaternion(worldQ);
  const lean=kind==='valve'?.582:.548;
  pitch(spine,lean*.48*weight);pitch(chest,lean*.52*weight);pitch(head,-lean*.47*weight);
  a.upper.getWorldPosition(p0);a.lower.getWorldPosition(p1);a.hand.getWorldPosition(p2);
  const distToTarget=p0.distanceTo(target);
  palmAxis.copy(target).sub(p0).normalize();
  desired.copy(target).addScaledVector(palmAxis,-.041);
  axis.copy(desired).sub(p0);
  const intended=axis.length();if(intended<.01)return null;
  axis.divideScalar(intended);
  const L=T.MathUtils.clamp(intended,Math.abs(a.a-a.b)+.017,a.a+a.b-.008);
  const projection=(a.a*a.a-a.b*a.b+L*L)/(2*L);
  bend.copy(rootY).multiplyScalar(-.82).addScaledVector(rootX,side==='L' ? .50 : -.50);
  bend.addScaledVector(axis,-bend.dot(axis)).normalize();
  elbow.copy(p0).addScaledVector(axis,projection).addScaledVector(bend,Math.sqrt(Math.max(0,a.a*a.a-projection*projection)));
  wrist.copy(p0).addScaledVector(axis,L);
  aim(a.upper,p0,p1,elbow,weight);
  a.lower.getWorldPosition(p1);a.hand.getWorldPosition(p2);
  aim(a.lower,p1,p2,wrist,weight);
  a.hand.getWorldPosition(p2);
  a.hand.getWorldQuaternion(worldQ);
  originalDir.copy(up).applyQuaternion(worldQ);
  aimDir.copy(target).sub(p2).normalize();
  if(aimDir.lengthSq()>.98){
    a.hand.parent.getWorldQuaternion(parent).invert();
    rot.copy(parent).multiply(q.setFromUnitVectors(originalDir,aimDir)).multiply(worldQ);
    a.hand.quaternion.slerp(rot,weight);a.hand.updateWorldMatrix(false,true);
  }
  a.hand.getWorldQuaternion(worldQ);
  palm.copy(up).applyQuaternion(worldQ).multiplyScalar(.041).add(p2);
  metrics.palmError=palm.distanceTo(target);metrics.reach=distToTarget;metrics.armLength=a.a+a.b;metrics.weight=weight;metrics.side=side;
  return metrics;
 }
 return {update,restore,sample:()=>({...metrics})};
}
