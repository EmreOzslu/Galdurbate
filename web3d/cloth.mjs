import {Quaternion,Vector3} from 'three';
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const wrap=v=>((v+Math.PI)%TAU+TAU)%TAU-Math.PI;
const axisRight=new Vector3(1,0,0),axisFront=new Vector3(0,0,1);
// Positive downwind axes match the existing quay rain shader (world X/Z).
export function quayWind(t,wet){
 if(!wet||!Number.isFinite(t))return [0,0];
 const gust=.64+.24*Math.sin(.53*t)+.12*Math.sin(1.19*t-.8);
 return [gust*(.80+.19*Math.cos(.53*t)),gust*.65];
}
export function clothWants(time,yaw,speed,turn,wet,role){
 const [wx,wz]=quayWind(time,wet);
 const c=Math.cos(yaw),s=Math.sin(yaw),x=c*wx-s*wz,z=s*wx+c*wz;
 const limit=role==='mira'?1:.68;
 return [
  limit*clamp(-.11*z+.035*speed+.012*speed*Math.sin(time*9),-.10,.16),
  limit*clamp(.154*x-.021*turn,-.15,.15),
 ];
}
// Exact critically damped update; interpolated state is stable on skipped/throttled frames.
export function easeCloth(x,v,target,dt,w){
 const e=Math.exp(-w*dt),y=x-target,j=(v+w*y)*dt;
 return [target+(y+j)*e,(v-w*j)*e];
}
export function prepareCloth(root,role){
 const tail=root.getObjectByName('CoatTail');if(!role||!tail?.parent)return null;
 return {root,role,tail,previous:null,yaw:null,x:0,z:0,vx:0,vz:0,speed:0,turn:0,
  restore:false,base:new Quaternion(),delta:new Quaternion(),world:new Quaternion(),inverse:new Quaternion(),
  right:new Vector3(),front:new Vector3(),pos:new Vector3()};
}
export function beforeClothMixer(c){
 if(c?.restore){c.tail.quaternion.copy(c.base);c.restore=false;}
}
export function driveCloth(c,t,dt,{wet=true,reduce=false,active=true}={}){
 if(!c)return;
 const d=clamp(Number.isFinite(dt)?dt:0,0,.085);
 const p=c.root.position,yaw=c.root.rotation.y;
 const dx=c.previous?Math.hypot(p.x-c.previous.x,p.z-c.previous.z):0;
 const teleported=dx>.64;
 const vx=!teleported&&d>.0001?clamp(dx/d,0,3):0;
 const turn=c.yaw!==null&&!teleported&&d>.0001?clamp(wrap(yaw-c.yaw)/d,-5,5):0;
 c.previous=c.pos.copy(p);c.yaw=yaw;
 if(reduce||!active||teleported){
  c.x=c.z=c.vx=c.vz=c.speed=c.turn=0;
  return;
 }
 const s=1-Math.exp(-13*d);c.speed+=(vx-c.speed)*s;c.turn+=(turn-c.turn)*s;
 const [rx,rz]=clothWants(t,yaw,c.speed,c.turn,wet,c.role);
 [c.x,c.vx]=easeCloth(c.x,c.vx,rx,d,9.4);
 [c.z,c.vz]=easeCloth(c.z,c.vz,rz,d,10.7);
 if(Math.abs(c.x)+Math.abs(c.z)<1e-5)return;
 c.root.getWorldQuaternion(c.world);c.tail.parent.getWorldQuaternion(c.inverse).invert();
 c.right.copy(axisRight).applyQuaternion(c.world).applyQuaternion(c.inverse).normalize();
 c.front.copy(axisFront).applyQuaternion(c.world).applyQuaternion(c.inverse).normalize();
 c.base.copy(c.tail.quaternion);c.restore=true;
 c.tail.quaternion.premultiply(c.delta.setFromAxisAngle(c.right,c.x));
 c.tail.quaternion.premultiply(c.delta.setFromAxisAngle(c.front,c.z));
}

