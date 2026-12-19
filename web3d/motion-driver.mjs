import {advanceSpeed} from './gait.mjs';
export const MAX_SPEED=2.45;
export const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
export const angle=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
const near=(a,b,limit)=>a+clamp(b-a,-limit,limit);
const smooth=(x)=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export const locomotionModes=Object.freeze([
 'linear','quick-linear','exp-6','half-life','spring','distance-cubic','sine-approach','jerk-70','jerk-115','turn-aware'
]);
export const startMotion=()=>({v:0,a:0,yawRate:0});
export function turnLimit(remaining,bearing,nextBearing,max=MAX_SPEED){
 if(!Number.isFinite(nextBearing))return max;
 const turn=Math.abs(angle(nextBearing-bearing)), difficulty=smooth((turn-.36)/1.63);
 return max-(max-.95)*difficulty*(1-smooth(remaining/1.18));
}
export function motionStep(s,span,dt,{mode='turn-aware',limit=MAX_SPEED}={}){
 if(dt<=0)return s.v;
 const old=s.v, max=Math.min(MAX_SPEED,Math.max(.18,limit));
 const goal=Math.max(0,Math.min(max,Math.sqrt((8*dt)**2+16*Math.max(0,span))-8*dt));
 let v;
 switch(mode){
  case 'linear': v=advanceSpeed(old,span,dt,{max});break;
  case 'quick-linear': v=advanceSpeed(old,span,dt,{max,accel:15,brake:10});break;
  case 'exp-6': v=old+(goal-old)*(1-Math.exp(-dt*6));break;
  case 'half-life': v=old+(goal-old)*(1-Math.pow(.5,dt/.096));break;
  case 'spring':{
   const a=95*(goal-old)-18*s.a;
   v=old+(s.a+a*dt)*dt;break;
  }
  case 'distance-cubic':v=advanceSpeed(old,span,dt,{max:Math.min(max,Math.max(.15,MAX_SPEED*smooth(span/.8))),accel:9,brake:9});break;
  case 'sine-approach':v=near(old,Math.min(goal,MAX_SPEED*Math.sin(Math.PI*.5*clamp(span/.75,0,1))),dt*7.8);break;
  default:{
   const jerk=mode==='jerk-70'?70:mode==='jerk-115'?115:86;
   const anticipation=old*.076;
   const safeSpan=Math.max(0,span-anticipation);
   const want=Math.min(max,Math.sqrt((8*dt)**2+16*safeSpan)-8*dt);
   const desired=clamp((want-old)*11,-8.5,10.5);
   const a=near(s.a,desired,jerk*dt);
   v=old+a*dt;
   // Leave a small deliberate final creep; route still snaps to its exact marker.
   if(span<.10)v=Math.min(v,Math.max(.13,Math.sqrt(8*span)));
   break;
  }
 }
 s.v=clamp(v,0,MAX_SPEED);
 s.a=(s.v-old)/dt;
 return s.v;
}
export function projectionFactor(course,yaw){
 return 1-.63*smooth((Math.abs(angle(course-yaw))-.50)/1.92);
}
export function aimBody(state,current,course,dt,moveSpeed){
 if(dt<=0)return current;
 const delta=angle(course-current), max=7.2-1.9*clamp(moveSpeed/MAX_SPEED,0,1);
 const desired=clamp(delta*12,-max,max);
 state.yawRate=near(state.yawRate,desired,72*dt);
 // Cancel momentum from a superseded steering command. It must not
 // rotate away from the newest destination, especially across ±π.
 if(state.yawRate*delta<0)state.yawRate=0;
 const proposed=state.yawRate*dt;
 if(Math.abs(proposed)>=Math.abs(delta)){
  state.yawRate=0;return current+delta;
 }
 return current+proposed;
}
