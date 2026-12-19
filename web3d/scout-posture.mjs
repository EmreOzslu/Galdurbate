import {Quaternion,Vector3} from 'three';
const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const specs={
 Neck:[X,-.022,Y,.00],Head:[X,.020,Z,.021],
 'Collar.L':[Z,-.029,X,.018],'Collar.R':[Z,.018,X,-.010],
};
const axis=(b,q,v)=>v.clone().applyQuaternion(q).applyQuaternion(b);
export function prepareScoutPosture(root){
 root.updateWorldMatrix(true,true);
 const heading=root.getWorldQuaternion(new Quaternion());
 const bones=Object.entries(specs).map(([n,[x,stand,y,listen]])=>{
  const bone=root.getObjectByName(n)??root.getObjectByName(n.replace('.',''));
  if(!bone)return null;
  const inv=bone.getWorldQuaternion(new Quaternion()).invert();
  const up=axis(bone.parent.getWorldQuaternion(new Quaternion()).invert(),heading,Y);
  return {bone,x:axis(inv,heading,x),y:axis(inv,heading,y),stand,listen,base:new Quaternion(),up,bindPosition:new Vector3()};
 }).filter(Boolean);
 return {bones,blend:0,armed:false,delta:new Quaternion()};
}
export function restoreScoutPosture(state){
 if(!state?.armed)return;
 for(const b of state.bones){b.bone.quaternion.copy(b.base);b.bone.position.copy(b.bindPosition);}
 state.armed=false;
}
export function applyScoutPosture(state,dt,{listening=false,speed=0,reduced=false,enabled=true}={}){
 if(!state)return;
 if(!enabled){state.blend=0;return;}
 const t=Number.isFinite(dt)?clamp(dt,0,.09):0;
 const speedWeight=1-.65*clamp(Number.isFinite(speed)?speed/2.2:0,0,1);
 const target=!reduced&&listening?1:0;
 if(reduced)state.blend=0;else state.blend+=(target-state.blend)*(1-Math.exp(-t*(listening?7:4.6)));
 for(const b of state.bones){
  b.base.copy(b.bone.quaternion);b.bindPosition.copy(b.bone.position);
  // Lower the extended neck line at its base, never by scaling the head.
  if(b.bone.name==='Neck')b.bone.position.addScaledVector(b.up,-.020-.003*state.blend);
  b.bone.quaternion.multiply(state.delta.setFromAxisAngle(b.x,b.stand*speedWeight+(b.bone.name==='Neck'?-.022*state.blend:0)));
  if(state.blend>.0001&&b.listen)b.bone.quaternion.multiply(state.delta.setFromAxisAngle(b.y,b.listen*state.blend));
 }
 state.armed=true;
}
