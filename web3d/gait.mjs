// Distance-driven footfall clock. A full same-foot stride is two steps.
export const STEP=.46, PLANT=.56;
export const smooth=p=>{p=Math.min(1,Math.max(0,p));return p*p*(3-2*p);};
export function stepAt(meters,index){
 const n=meters/(2*STEP)+index*.5, cycle=Math.floor(n), phase=n-cycle;
 return {cycle,phase,stance:phase<PLANT,swing:smooth((phase-PLANT)/(1-PLANT)),
  lift:phase<PLANT?0:.106*Math.sin(Math.PI*(phase-PLANT)/(1-PLANT))**1.35};
}
export function advanceSpeed(speed,span,dt,{max=2.45,accel=10,brake=8}={}){
 const desired=Math.min(max,Math.sqrt((brake*dt)**2+2*brake*Math.max(0,span))-brake*dt);
 return speed+Math.max(-brake*dt,Math.min(accel*dt,desired-speed));
}
export function landing(position,yaw,index,reach){
 const lateral=index===0?.103:-.103;
 return {x:position.x+Math.cos(yaw)*lateral+Math.sin(yaw)*reach,
  z:position.z-Math.sin(yaw)*lateral+Math.cos(yaw)*reach};
}
export function reachableDistance(raw,a,b){return Math.max(Math.abs(a-b)+.002,Math.min(raw,a+b-.002));}
