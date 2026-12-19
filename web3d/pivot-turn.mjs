const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export const shortAngle=v=>Math.atan2(Math.sin(v),Math.cos(v));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export const PIVOT_START=1.22,PIVOT_STEP=.99;
export function newPivot(){return {segment:null,index:0,ended:false,lastSwing:null};}
export function updatePivot(state,dt,{heading,target,allow=true}){
 state.ended=false;
 if(!allow||!Number.isFinite(heading)||!Number.isFinite(target)){state.segment=null;return null;}
 let s=state.segment;
 if(s&&s.age>=s.duration){state.ended=true;state.segment=null;s=null;}
 const err=shortAngle(target-heading);
 // Start large redirects at an actual plant, continue an initiated sequence
 // until its remaining turn is small. Never retarget a step mid-flight.
 if(!s&&(Math.abs(err)>=PIVOT_START||(state.ended&&Math.abs(err)>.32))){
  const delta=clamp(err,-PIVOT_STEP,PIVOT_STEP),side=state.ended&&state.lastSwing!=null?1-state.lastSwing:delta>0?0:1;
  state.lastSwing=side;
  s={id:++state.index,from:heading,goal:heading+delta,age:0,
   duration:.32+.09*Math.abs(delta),swing:side,handoff:1-side};
  state.segment=s;
 }
 if(!s)return null;
 s.age=Math.min(s.duration,s.age+clamp(dt||0,0,.085));
 const u=s.age/s.duration;
 return {id:s.id,yaw:s.from+(s.goal-s.from)*smooth(u),targetYaw:s.goal,
  u,swing:s.swing,sign:Math.sign(s.goal-s.from),settled:u>=1};
}
