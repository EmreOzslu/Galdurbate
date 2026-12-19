// Distances in meters. Final contact belongs to gameplay geometry, not the animation clip.
export const REST_TIME=.27;
export const SETTLE_LIMIT=.38;
export const ANKLE_ABOVE_SURFACE=.104;
const unit=n=>Math.max(0,Math.min(1,n));
export const eased=n=>{n=unit(n);return n*n*(3-2*n);};
export function settlingFrame(a,b,elapsed,{swing=false,reduced=false}={}){
 const t=reduced?1:unit(elapsed/REST_TIME),k=eased(t);
 return [a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k+(swing&&!reduced?.026*Math.sin(Math.PI*t):0),a.z+(b.z-a.z)*k];
}
export function groundSlope(ground,x,z,yaw){
 const dx=.10*Math.sin(yaw),dz=.10*Math.cos(yaw),a=ground(x-dx,z-dz),b=ground(x+dx,z+dz);
 return a==null||b==null||!Number.isFinite(b-a)?0:Math.max(-.34,Math.min(.34,Math.atan2(b-a,.20)));
}
export function needsRepivot(yaw,restYaw){
 return Math.abs(Math.atan2(Math.sin(yaw-restYaw),Math.cos(yaw-restYaw)))>.62;
}
export function landingGround(ground,p,center){
 // Walk the landing back to the actor over valid deck; never use null sea as if it were floor.
 for(const k of [1,.80,.55,.25,0]){
  const x=center.x+(p.x-center.x)*k,z=center.z+(p.z-center.z)*k,y=ground(x,z);
  if(typeof y==='number'&&Number.isFinite(y))return [x,y+ANKLE_ABOVE_SURFACE,z];
 }
 return [center.x,center.y+ANKLE_ABOVE_SURFACE,center.z];
}
