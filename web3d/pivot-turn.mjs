import {TURN_PROFILES} from './turn-profiles.mjs';
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export const shortAngle=v=>Math.atan2(Math.sin(v),Math.cos(v));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export const PIVOT_START=1.04,PIVOT_STEP=1.63;
export function newPivot(){return {segment:null,index:0,lastSwing:null};}
function curve(samples,u){
 // The source window contains mainly the rotating part of the take. Put
 // its asymmetry inside an eased envelope so anticipation and contact win.
 const p=smooth(u),x=p*(samples.length-1),i=Math.floor(x);
 const sample=samples[i]+((samples[i+1]??samples[i])-samples[i])*(x-i);
 return .24*sample+.76*p;
}
export function updatePivot(state,dt,{heading,target,allow=true,support=null,speed=0}){
 if(!allow||!Number.isFinite(heading)||!Number.isFinite(target)){state.segment=null;return null;}
 let s=state.segment, ended=!!s&&s.age>=s.duration, retargeted=false;
 if(ended){state.segment=null;s=null;}
 const err=shortAngle(target-heading), mag=Math.abs(err), sign=Math.sign(err);
 // A pivot step is not permission to keep turning towards an abandoned target.
 // A genuinely opposite heading re-plans from the present pose; playerFeet
 // carries over the same measured support rather than jumping to either target.
 if(s){
  const oldArc=shortAngle(s.goal-heading);
  if(Math.abs(oldArc)>.065&&oldArc*err<0){
   state.segment=null;s=null;retargeted=true;
  }
 }
 if(!s&&(mag>=PIVOT_START||((ended||retargeted)&&mag>.18))){
  // A half-turn uses a readable pivot and one closing step, not three
  // identical starts and stops. The second step is chosen at contact.
  const delta=mag>PIVOT_STEP?err*.53:err;
  const swing=ended&&state.lastSwing!=null?1-state.lastSwing:(support===0||support===1)?1-support:sign>0?0:1;
  const profile=TURN_PROFILES[(Math.abs(delta)>1.42?2:0)+(sign>0?0:1)];
  state.lastSwing=swing;
  s={id:++state.index,from:heading,goal:heading+delta,age:0,duration:.25+.178*Math.abs(delta)+Math.min(2.45,speed)*.027,
     swing,profile};
  state.segment=s;
 }
 if(!s)return null;
 s.age=Math.min(s.duration,s.age+clamp(dt||0,0,.085));
 const u=s.age/s.duration,delta=s.goal-s.from, fraction=curve(s.profile.samples,u);
 return {id:s.id,yaw:s.from+delta*fraction,fromYaw:s.from,targetYaw:s.goal,
  u,swing:s.swing,sign:Math.sign(delta),angle:Math.abs(delta),source:s.profile.id,settled:u>=1};
}
export function pivotPose(plan){
 if(!plan)return {load:0,lift:0,lead:0,arms:0,gaze:0};
 const u=plan.u, swing=smooth((u-.11)/.77);
 const load=Math.sin(Math.PI*u)**1.25;
 return {swing,load,lift:(.038+.031*clamp(plan.angle/1.7,0,1))*Math.sin(Math.PI*swing),
  lead:plan.sign*.19*Math.sin(2*Math.PI*u)*(1-.18*u),
  // The gaze leads briefly and resolves before the planted hips complete the
  // turn. It is not the sum of four identical torso/neck oscillations.
  gaze:plan.sign*.092*Math.sin(Math.PI*clamp(u/.68,0,1))**1.2,
  arms:plan.sign*.10*Math.sin(Math.PI*u),footYaw:smooth((u-.18)/.67)};
}
