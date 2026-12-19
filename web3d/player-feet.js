import * as T from 'three';
import {pivotPose,shortAngle} from './pivot-turn.mjs';
import {REST_TIME,SETTLE_LIMIT,ANKLE_ABOVE_SURFACE,settlingFrame,groundSlope,needsRepivot,landingGround,eased} from './ground-settle.mjs';
import {STEP,PLANT,stepAt,landing,reachableDistance} from './gait.mjs';

// The exported Scout bind boot sole is .046 m above its scene root;
// bind ankle .15 m, so sole-relative ankle target is .104 m.
const ANKLE=ANKLE_ABOVE_SURFACE;
// First measured contact recovers into the ordinary distance clock exactly
// at the next right boot landing. No phase offset survives this half stride.
const FIRST_TOUCH=.23, SWING_HEIGHT=.063;
export function playerFeet(actor,groundY,onStep,{human=false}={}){
 const hips=actor.getObjectByName('Hips');
 const legs=['L','R'].map(s=>['Thigh','Shin','Foot'].map(n=>actor.getObjectByName(n+s)));
 if(!hips||legs.flat().some(b=>!b))return {reset(){},restore(){},update(){},settle(){},pivot(){},sample(){return null;}};
 actor.updateMatrixWorld(true);
 const rot=new T.Quaternion(), actorRest=actor.getWorldQuaternion(new T.Quaternion()).invert();
 const feet=legs.map(([upper,lower,foot])=>({upper,lower,foot,a:lower.position.length(),b:foot.position.length(),
  rest:actorRest.clone().multiply(foot.getWorldQuaternion(new T.Quaternion())),
  anchor:new T.Vector3(),destination:new T.Vector3(),actual:new T.Vector3(),from:new T.Vector3(),cycle:null,stance:false,restFrom:new T.Vector3(),restTo:new T.Vector3(),frameFoot:new T.Vector3(),restSwing:false,slope:0,desired:new T.Vector3(),
  yaw:null,restYaw:null, goalYaw:null,launchYaw:null,
  base:[upper,lower,foot].map(b=>b.quaternion.clone())}));
 const hipBase=hips.position.clone(),restCenter=new T.Vector3();
 const pos=new T.Vector3(),hip=new T.Vector3(),knee=new T.Vector3(),ankle=new T.Vector3(),end=new T.Vector3(),
  axis=new T.Vector3(),bend=new T.Vector3(),dir=new T.Vector3(),forward=new T.Vector3(),directionA=new T.Vector3(),directionB=new T.Vector3();
 const parentQ=new T.Quaternion(),boneQ=new T.Quaternion(),deltaQ=new T.Quaternion(),rootWorld=new T.Quaternion(),pitchAxis=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0),footWorld=new T.Quaternion();
 let initialized=false, applied=false, previousYaw=0, resting=null,pivoting=null,lastWalkWeight=0,lastHipDrop=0,lastContactReserve=0,launch=false,leadInPlace=false;
 function restore(){
  if(!applied)return;
  hips.position.copy(hipBase);for(const f of feet)[f.upper,f.lower,f.foot].forEach((b,i)=>b.quaternion.copy(f.base[i]));
  applied=false;
 }
 function reset(){restore();initialized=false;launch=false;lastContactReserve=0;resting=null;pivoting=null;for(const f of feet){f.cycle=null;f.stance=false;f.yaw=null;f.restYaw=null;}}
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
 function startLaunch(distance,yaw,measured){
  launch=true;leadInPlace=false;
  if(measured&&feet[0].stance){
   const lead=feet[0].frameFoot, trail=feet[1].frameFoot;
   const floor=groundY(lead.x,lead.z);
   const front=(lead.x-pos.x)*forward.x+(lead.z-pos.z)*forward.z+distance;
   const back=(trail.x-pos.x)*forward.x+(trail.z-pos.z)*forward.z+distance;
   // A long preceding stride can leave the right boot far behind.
   // If the left boot already has the forward contact we need, keep it
   // carrying weight rather than lifting it just to move a centimetre.
   leadInPlace=Number.isFinite(floor)&&Math.abs(lead.y-floor-ANKLE)<.015&&
    front>=.26&&front<=.37&&back<=-.22;
  }
  for(let i=0;i<feet.length;i++){
   const f=feet[i];
   if(measured)f.from.copy(f.frameFoot);
   else f.foot.getWorldPosition(f.from);
   f.from.fromArray(landingGround(groundY,f.from,pos));
   f.anchor.copy(f.from);f.launchYaw=f.yaw??yaw;
   land(f.destination,yaw,i,(i===0?.31:STEP+.31)-distance);
   f.stance=true;f.cycle=0;
  }
 }
 function launchStep(distance,weight,yaw,stepSound){
  hips.position.y-=.042;actor.updateMatrixWorld(true);
  for(let i=0;i<feet.length;i++){
   const f=feet[i];
   // The following boot holds until the short leading boot has its own
   // fixed ground point. The following boot then uses the ordinary target.
   const stance=leadInPlace?i===0:(i===0?distance>=FIRST_TOUCH:distance<FIRST_TOUCH);
   const p=leadInPlace?distance/STEP:(i===0?distance/FIRST_TOUCH:(distance-FIRST_TOUCH)/(STEP-FIRST_TOUCH));
   const k=Math.max(0,Math.min(1,p)), t=stepAt(distance,i);
   if(stance){
    if(!f.stance){
     f.anchor.copy(f.destination);
     if(stepSound&&weight>.43)onStep?.(f.anchor.x,f.anchor.z,i);
    }
    f.desired.copy(f.anchor);f.yaw=i===0&&!leadInPlace?yaw:f.launchYaw;
   }else{
    // Retarget the airborne boot only. The horizontal contact of the
    // support boot remains world-fixed, including an uphill first step.
    if(i===1){land(f.actual,yaw,i,.31+(1-t.phase)*2*STEP);f.destination.lerp(f.actual,.23);}
    f.desired.copy(f.from).lerp(f.destination,eased(k));
    const floor=groundY(f.desired.x,f.desired.z);
    if(Number.isFinite(floor))f.desired.y=Math.max(f.desired.y,floor+ANKLE);
    f.desired.y+=(i===0?.042:SWING_HEIGHT)*Math.sin(Math.PI*k)**1.35;
    f.yaw=f.launchYaw+shortAngle(yaw-f.launchYaw)*eased(k);
   }
   f.cycle=t.cycle;f.stance=stance;f.swing=k;
   f.slope=stance?groundSlope(groundY,f.desired.x,f.desired.z,f.yaw):0;
  }
  solve(weight,1,1);lastContactReserve=1;lastWalkWeight=weight;lastHipDrop=hipBase.y-hips.position.y;
  previousYaw=yaw;initialized=true;
  return feet;
 }
 function update(distance,weight,yaw,stepSound=true,contactReserve=0){
  if(weight<.001)return null;
  const measured=initialized, start=human&&distance<STEP&&(!initialized||!!resting||!!pivoting);
  if(pivoting){pivoting=null;initialized=false;}
  if(resting){resting=null;initialized=false;}
  capture(yaw);
  if(start)startLaunch(distance,yaw,measured);
  if(launch&&distance<STEP)return launchStep(distance,weight,yaw,stepSound);
  launch=false;
  // Reserve some knee bend for the deck transition instead of snapping the hips to each foot.
  const reserve=human?contactReserve:0;
  const contactWeight=weight+(1-weight)*reserve;
  hips.position.y-=.042*contactWeight;actor.updateMatrixWorld(true);
  const sharp=initialized&&Math.cos(yaw-previousYaw)<.34;
  previousYaw=yaw;
  for(let i=0;i<feet.length;i++){
   const f=feet[i], t=stepAt(distance,i);
   if(!initialized){
    land(f.anchor,yaw,i,.31-t.phase*(2*STEP));f.from.copy(f.anchor);
    land(f.destination,yaw,i,.31+(1-t.phase)*2*STEP);
    f.cycle=t.cycle;f.stance=t.stance;
   }
   if(t.stance&&(!f.stance||f.cycle!==t.cycle)){
    f.anchor.copy(f.destination);
    if(stepSound&&weight>.43)onStep?.(f.anchor.x,f.anchor.z,i);
   }
   if(sharp&&!t.stance)land(f.destination,yaw,i,.20+(1-t.phase)*STEP);
   if(!t.stance&&f.stance){f.from.copy(f.anchor);land(f.destination,yaw,i,.31+(1-PLANT)*2*STEP);}
   if(t.stance)end.copy(f.anchor);
   else{
    // Set anticipation in course-space, then hold the explicit sampled world contact on landing.
    land(f.actual,yaw,i,.31+(1-t.phase)*2*STEP);
    f.destination.lerp(f.actual,.23);
    end.copy(f.from).lerp(f.destination,t.swing);
    end.y=Math.max(end.y,(groundY(end.x,end.z)??Math.min(f.from.y,f.destination.y)-ANKLE)+ANKLE)+t.lift;
   }
   f.cycle=t.cycle;f.stance=t.stance;f.swing=t.swing;f.desired.copy(end);
   f.yaw=null;f.slope=f.stance?groundSlope(groundY,end.x,end.z,yaw):0;
  }
  solve(weight,contactWeight,reserve);lastContactReserve=reserve;lastWalkWeight=weight;lastHipDrop=hipBase.y-hips.position.y;
  initialized=true;
  return feet;
 }
 function capture(yaw){
  actor.getWorldPosition(pos);actor.getWorldQuaternion(rootWorld);
  forward.set(Math.sin(yaw),0,Math.cos(yaw));
  hipBase.copy(hips.position);for(const f of feet)[f.upper,f.lower,f.foot].forEach((b,i)=>f.base[i].copy(b.quaternion));
 }
 function solve(weight,extraWeight,reserve=0){
  let extraDrop=0,downstep=0;
  for(const f of feet)if(f.stance||resting||pivoting){
   f.upper.getWorldPosition(hip);const end=f.desired;
   const horizontal=Math.hypot(hip.x-end.x,hip.z-end.z), maxLength=f.a+f.b-.014;
   const allowed=Math.sqrt(Math.max(.04,maxLength*maxLength-horizontal*horizontal));
   extraDrop=Math.max(extraDrop,hip.y-end.y-allowed);
   downstep=Math.max(downstep,pos.y-(end.y-ANKLE));
  }
  if(extraDrop>0){hips.position.y-=Math.min(.115+Math.min(.10,downstep*.75),extraDrop)*extraWeight;actor.updateMatrixWorld(true);}
  for(const f of feet){
   end.copy(f.desired);
   f.upper.getWorldPosition(hip);f.lower.getWorldPosition(knee);f.foot.getWorldPosition(ankle);
   axis.copy(end).sub(hip);
   const raw=axis.length();if(raw<1e-5)continue;axis.divideScalar(raw);
   const length=reachableDistance(raw,f.a,f.b);
   const along=(f.a*f.a-f.b*f.b+length*length)/(2*length);
   bend.copy(forward).addScaledVector(axis,-forward.dot(axis)).normalize();
   if(human&&!resting&&!pivoting){
    // Retain lateral knee travel from the recorded take instead of making every leg
    // bend on the same forward plane. A planted boot still owns its world contact.
    directionB.copy(knee).sub(hip).addScaledVector(axis,-directionA.copy(knee).sub(hip).dot(axis));
    if(directionB.lengthSq()>.00004&&directionB.normalize().dot(bend)>.15)bend.lerp(directionB,f.stance?.38:.72).normalize();
   }
   const articulation=human&&!resting&&!pivoting&&!f.stance?1-.18*Math.sin(Math.PI*(f.swing??0)):1;
   const plantWeight=f.stance&&weight>.8?Math.min(1,weight+(weight-.8)*.7):weight;
   const captureWeight=plantWeight*articulation;
   // The late floor correction applies to the following boot as well as the
   // planted one. The original raised swing target is still the destination.
   const solveWeight=captureWeight+(1-captureWeight)*reserve;
   dir.copy(hip).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,f.a*f.a-along*along)));
   end.copy(hip).addScaledVector(axis,length);
   aimBone(f.upper,hip,knee,dir,solveWeight);
   f.lower.getWorldPosition(knee);f.foot.getWorldPosition(ankle);
   aimBone(f.lower,knee,ankle,end,solveWeight);
   f.foot.parent.getWorldQuaternion(parentQ).invert();
   if(f.yaw==null)footWorld.copy(rootWorld);
   else footWorld.setFromAxisAngle(up,f.yaw);
   rot.copy(parentQ).multiply(footWorld).multiply(f.rest);
   if(!f.stance||f.slope)rot.multiply(deltaQ.setFromAxisAngle(pitchAxis,(f.stance?-f.slope:.10)));
   f.foot.quaternion.slerp(rot,solveWeight);f.foot.updateWorldMatrix(false,true);
   f.foot.getWorldPosition(f.frameFoot);
  }
  applied=true;
 }
 function pivot(plan){
  if(!plan)return null;
  launch=false;
  capture(plan.yaw);
  const motion=pivotPose(plan);
  if(!pivoting||pivoting.id!==plan.id){
   const hadContact=initialized||!!pivoting;
   pivoting={id:plan.id,landed:false};resting=null;
   for(let i=0;i<feet.length;i++){
    const f=feet[i];
    if(hadContact)f.restFrom.copy(f.frameFoot);else f.foot.getWorldPosition(f.restFrom);
    const isSwing=i===plan.swing,from=f.restFrom;
    const goal=isSwing?landing(pos,plan.targetYaw,i,.043):from;
    f.restTo.fromArray(landingGround(groundY,goal,pos));f.restSwing=isSwing;
    f.restYaw=f.yaw??plan.fromYaw;
    // A loaded sole keeps its incoming heading. Only the airborne boot
    // changes heading; the foot becomes the stable support next segment.
    f.goalYaw=isSwing?plan.targetYaw:f.restYaw;
    if(!isSwing)f.restFrom.copy(f.restTo);
   }
  }
  hips.position.y-=.053+.035*motion.load;
  // Tiny load over the support leg; feet remain fixed in world coordinates.
  const support=feet[1-plan.swing].restTo;
  axis.set(support.x-pos.x,0,support.z-pos.z);
  hips.parent.getWorldQuaternion(parentQ).invert();
  axis.applyQuaternion(parentQ).multiplyScalar(.27*motion.load);
  hips.position.add(axis);actor.updateMatrixWorld(true);
  for(const f of feet){
   f.desired.copy(f.restFrom).lerp(f.restTo,f.restSwing?motion.swing:0);
   if(f.restSwing){
    const floor=groundY(f.desired.x,f.desired.z);
    if(Number.isFinite(floor))f.desired.y=Math.max(f.desired.y,floor+ANKLE);
    f.desired.y+=motion.lift;
   }
   f.yaw=f.restYaw+shortAngle(f.goalYaw-f.restYaw)*motion.footYaw;
   f.stance=!f.restSwing||plan.settled;
   if(f.stance)f.anchor.copy(f.restTo);
   f.slope=f.stance?groundSlope(groundY,f.desired.x,f.desired.z,f.yaw):0;
  }
  solve(1,1);
  if(plan.settled&&!pivoting.landed){
   pivoting.landed=true;const f=feet[plan.swing];onStep?.(f.restTo.x,f.restTo.z,plan.swing);
  }
  initialized=true;lastWalkWeight=1;lastContactReserve=0;lastHipDrop=hipBase.y-hips.position.y;
  return feet;
 }
 function settle(dt,yaw,{reduced=false,groundStart=false}={}){
  launch=false;
  if(!initialized){
   if(!human||!groundStart)return null;
   capture(yaw);
   for(const f of feet){
    f.foot.getWorldPosition(f.frameFoot);
    f.frameFoot.fromArray(landingGround(groundY,f.frameFoot,pos));
    f.stance=true;f.anchor.copy(f.frameFoot);f.yaw=yaw;
   }
   initialized=true;lastWalkWeight=1;lastHipDrop=.041;
  }
  if(pivoting)pivoting=null;
  capture(yaw);
  if(resting&&Math.hypot(pos.x-restCenter.x,pos.z-restCenter.z)>.22){reset();return null;}
  const pivot=resting&&needsRepivot(yaw,resting.yaw);
  if(!resting||pivot){
   resting={time:0,yaw,drop:pivot?.041:lastHipDrop,fromWeight:pivot?1:lastWalkWeight,reserve:pivot?0:lastContactReserve};restCenter.copy(pos);
   for(let i=0;i<feet.length;i++){
    const f=feet[i],from=f.frameFoot, safe=Math.hypot(from.x-pos.x,from.z-pos.z)<SETTLE_LIMIT;
    const y=groundY(from.x,from.z);
    f.restFrom.copy(from);f.goalYaw=yaw;f.restYaw=f.yaw;
    // Keep the loaded boot at its contact through a small turn; the airborne one lands shorter.
    const target=f.stance&&!pivot&&safe&&Number.isFinite(y)?from:landing(pos,yaw,i,i===0?.057:-.048);
    f.restTo.fromArray(landingGround(groundY,target,pos));
    f.restSwing=!f.stance||pivot||!safe;
   }
  }
  resting.time=Math.min(REST_TIME,resting.time+Math.max(0,Math.min(.09,dt)));
  const progress=reduced?1:eased(resting.time/REST_TIME);
  hips.position.y-=resting.drop+(.041-resting.drop)*progress;actor.updateMatrixWorld(true);
  for(const f of feet){
   f.desired.fromArray(settlingFrame(f.restFrom,f.restTo,resting.time,{swing:f.restSwing,reduced}));
   if(resting.reserve>0&&f.restSwing){
    // One low-speed recovery step can cross a change of grade. A line
    // between the measured and target ankles must not cut under that floor.
    const floor=groundY(f.desired.x,f.desired.z);
    if(Number.isFinite(floor))f.desired.y=Math.max(f.desired.y,floor+ANKLE);
   }
   f.stance=!f.restSwing||progress>=.999;
   if(f.restYaw!=null&&f.restSwing)f.yaw=f.restYaw+shortAngle(f.goalYaw-f.restYaw)*progress;
   if(f.stance){f.anchor.copy(f.restTo);f.slope=groundSlope(groundY,f.desired.x,f.desired.z,yaw);}
  }
  const strength=resting.fromWeight+(1-resting.fromWeight)*progress;
  solve(strength,strength+(1-strength)*resting.reserve,resting.reserve);return feet;
 }
 return {restore,reset,update,settle,pivot,support(){return !initialized||feet[0].stance===feet[1].stance?null:feet[0].stance?0:1;},sample(){
  return feet.map(f=>({stance:f.stance, planted:f.anchor.toArray(), foot:f.foot.getWorldPosition(f.actual).toArray(),
   yaw:f.yaw, bootQ:f.foot.getWorldQuaternion(footWorld).toArray()}));
 }};
}
