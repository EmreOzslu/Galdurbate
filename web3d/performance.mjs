import {BufferAttribute,Quaternion,Vector3} from 'three';

// These read the real bound meshes; old Lid tracks are not used because
// the shipped Mira model has no vertices weighted to them.
const variants={
 mira:{x:.032,y:1.663,z:.083,blinks:[1.06,4.48,8.57,10.21,14.91,18.34,22.19,25.82]},
 izci:{x:.029,y:1.670,z:.096,blinks:[.68,3.58,7.36,11.06,15.48,17.84,21.94,26.06]},
};
const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1);
const maxMin=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const smooth=(v)=>{const k=maxMin(v);return k*k*(3-2*k);};
const pulse=(t,c,r=.115)=>smooth(1-Math.abs(t-c)/r);
// Contact closes quickly; the visible reopening is softer. Existing peak
// cue times are kept so the edit does not move any conversational cut.
export const blinkEnvelope=(t,c,close=.081,open=.117)=>smooth(1-Math.abs(t-c)/(t<c?close:open));
const idleCues={mira:[2.17,6.63,11.08,13.70,18.22,24.61,27.81],izci:[3.26,7.75,9.26,15.07,20.48,23.60,29.91]};
export function idleBlinkAt(t,role){
 const cue=idleCues[role];if(!cue||!Number.isFinite(t)||t<0)return 0;
 const period=role==='mira'?33.1:35.4;
 return cue.reduce((v,c)=>Math.max(v,blinkEnvelope(t%period,c)),0);
}
const age=t=>Number.isFinite(t)?Math.max(0,t):0;
const contains=(n,s)=>n.toLowerCase().includes(s);

export function expressionAt(t,role,framing='paired',reduce=false){
 const k=variants[role];if(!k||reduce)return {blink:0,away:0,down:0,tilt:0};
 t=age(t);
 const late=t>28?blinkEnvelope((t-28+(role==='mira'?1.4:.6))%4.2,2.1):0;
 const blink=k.blinks.reduce((n,at)=>Math.max(n,blinkEnvelope(t,at,at===10.21?.105:.081,at===10.21?.154:.117)),late);
 const gaze=role==='mira'
   ? .032*pulse(t,2.57,.75) - .071*pulse(t,10.42,1.36) + .055*pulse(t,19.34,1.2)
   : -.057*pulse(t,5.56,1.11)+.038*pulse(t,11.4,1.2)-.08*pulse(t,20.70,1.74);
 const down=role==='mira'
   ? .031*pulse(t,8.95,1.1)+.044*pulse(t,17.92,1.2)
   : .023*pulse(t,8.56,1.02)+.060*pulse(t,20.33,1.74)-.018*pulse(t,11.6,.85);
 const tilt=(framing==='reverse'?.018:.012)*Math.sin(t*.77+(role==='mira'?0:1.9));
 return {blink,away:gaze,down,tilt};
}
export function blinkDelta(x,y,z,k,part){
 const dx=Math.abs(Math.abs(x)-k.x), dy=y-k.y;
 if(dx>.021||Math.abs(dy)>.021||z<k.z-.027)return [0,0,0];
 if(part==='skin'){
  // Collapse the textured upper/lower rim over the lens while leaving the
  // adjacent nose/temples untouched, softening over the eye socket perimeter.
  const w=smooth(1-(dx/.021)**2)*smooth(1-(Math.abs(dy)/.021)**2)
   *smooth((z-k.z+.027)/.020);
  return [0,-dy*.89*w,(.0023+.0007*(dy>0))*w];
 }
 // Compress the visible globe and iris behind the socket, without a
 // flash of hovering pupils when the textured lids meet.
 return [0,-dy*.96,-.007];
}
// Additive accents on the actual skinned face, not a second idle clip.
// One morph per region, kept off the eyelid band and the neutral pose.
export function miraActingAt(t){
 t=age(t);
 return {brow:.61*pulse(t,3.85,1.4)+.82*pulse(t,19.4,2.25),
  mouth:.52*pulse(t,8.35,1.5)-.67*pulse(t,16.9,1.85)-.22*pulse(t,20.55,1.35)};
}
export function scoutActingAt(t,framing='paired'){
 t=age(t);
 const attention=framing==='reverse'?1:.65;
 return {brow:attention*(.66*pulse(t,5.44,1.5)-.58*pulse(t,11.08,1.75)+.48*pulse(t,21.09,1.8)),
  mouth:.23*pulse(t,8.95,1.25)-.58*pulse(t,12.0,1.9)-.41*pulse(t,19.62,1.7)};
}
function actingDelta(x,y,z,role){
 const k=variants[role]; const h=k.y-1.663; const offset=k.z-.083;
 const ax=Math.abs(x);
 const front=smooth((z-.059-offset)/.040);
 const brow=front*smooth(1-Math.abs(ax-.025)/.026)*smooth(1-Math.abs(y-1.690-h)/.012);
 const mouth=front*smooth(1-Math.abs(ax-.022)/.018)*smooth(1-Math.abs(y-1.610-h)/.017);
 return [[0,.0042*brow,.0008*brow],[Math.sign(x)*.0012*mouth,.0032*mouth,.0013*mouth]];
}
export function prepareFace(root,role){
 const k=variants[role];if(!k)return null;
 const head=root.getObjectByName('Head');
 if(!head)return null;
 const eyes=[],accents=[],iris=[];
 root.traverse(o=>{
  if(!o.isSkinnedMesh||!o.material?.name)return;
  const n=o.material.name;
  const part=contains(n,'skin')?'skin':contains(n,'sclera')||contains(n,'iris')||contains(n,'pupil')||contains(n,'hazel')||contains(n,'limbus')||contains(n,'brown ring')||contains(n,'ink')?'eye':null;
  if(!part||o.geometry.morphAttributes.position?.length)return;
  const p=o.geometry.attributes.position,close=new Float32Array(p.count*3),gaze=new Float32Array(p.count*3);
  const acting=part==='skin';
  const brow=acting?new Float32Array(p.count*3):null,mouth=acting?new Float32Array(p.count*3):null;
  let count=0, accentsCount=0;
  const pupils=part==='eye'&&!contains(n,'sclera');
  const up=pupils?new Float32Array(p.count*3):null,inward=pupils?new Float32Array(p.count*3):null;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const d=blinkDelta(x,y,z,k,part);
   if(acting){const [b,m]=actingDelta(x,y,z,role);brow.set(b,i*3);mouth.set(m,i*3);if(b[1]||m[1])accentsCount++;}
   if(d[0]||d[1]||d[2]){
    close.set(d,i*3);
    if(pupils){
     const pivot=k.z-.015, radius=Math.max(0,z-pivot), scale=maxMin(radius/.012,.45,1);
     gaze[i*3]=.0036*scale;gaze[i*3+2]=-(x-Math.sign(x)*k.x)*.20;
     up[i*3+1]=.0031*scale;up[i*3+2]=-(y-k.y)*.18;
     inward[i*3]=-Math.sign(x)*.00155*scale;
    }
    count++;
   }
  }
  if(!count&&!accentsCount)return;
  o.geometry=o.geometry.clone();
  o.geometry.morphTargetsRelative=true;
  o.geometry.morphAttributes.position=[new BufferAttribute(close,3),new BufferAttribute(gaze,3)];
  if(accentsCount)o.geometry.morphAttributes.position.push(new BufferAttribute(brow,3),new BufferAttribute(mouth,3));
  if(pupils&&count)o.geometry.morphAttributes.position.push(new BufferAttribute(up,3),new BufferAttribute(inward,3));
  o.updateMorphTargets();
  if(pupils&&count)iris.push(o.morphTargetInfluences);
  if(accentsCount)accents.push(o.morphTargetInfluences);
  eyes.push(o.morphTargetInfluences);
 });
 return {head,eyes,accents,iris,saved:null,base:new Quaternion(),yaw:0,pitch:0,tilt:0,ocularPitch:0,convergence:0,idleClock:0,
  selfPos:new Vector3(),otherPos:new Vector3(),relative:new Vector3(),temp:new Quaternion()};
}
export function beforeFaceMixer(face){
 if(face?.saved){face.head.quaternion.copy(face.saved);face.saved=null;}
}
export function applyFace(face,self,partner,dt,t,role,view,reduce){
 if(!face)return;
 const on=Boolean(partner&&!reduce);
 const elapsed=maxMin(Number.isFinite(dt)?dt:0,0,.085);
 if(!on&&!reduce)face.idleClock+=elapsed;
 const p=expressionAt(t,role,view,!on);
 const blink=on?p.blink:reduce?0:idleBlinkAt(face.idleClock,role);
 let yaw=0,pitch=0,near=0;
 if(on){
  face.head.getWorldPosition(face.selfPos);
  partner.getWorldPosition(face.otherPos);
  face.relative.subVectors(face.otherPos,face.selfPos);
  if(face.relative.lengthSq()>.09){
   const distance=face.relative.length();
   // Separate binocular near focus from common head aiming. No
   // convergence beyond 1.85 m or when the target is invalid.
   near=smooth((1.85-distance)/1.35);
   const aimer=Math.atan2(face.relative.x,face.relative.z)-self.rotation.y;
   yaw=maxMin(Math.atan2(Math.sin(aimer),Math.cos(aimer)),-.22,.22);
   pitch=maxMin(Math.atan2(-face.relative.y,Math.hypot(face.relative.x,face.relative.z)),-.115,.115);
  }
 }
 const weight=1-Math.exp(-elapsed*13);
 const eyeWeight=1-Math.exp(-elapsed*23);
 face.ocularPitch+=(maxMin(-pitch*4-p.down*4,-.84,.84)-face.ocularPitch)*eyeWeight;
 face.convergence+=(near-face.convergence)*eyeWeight;
 if(reduce){face.ocularPitch=0;face.convergence=0;face.yaw=0;face.pitch=0;face.tilt=0;}
 face.yaw+=(maxMin(yaw*.46+p.away,-.17,.17)-face.yaw)*weight;
 face.pitch+=(maxMin(pitch*.50+p.down,-.105,.105)-face.pitch)*weight;
 face.tilt+=(p.tilt-face.tilt)*weight;
 face.saved=face.base.copy(face.head.quaternion);
 face.head.quaternion.multiply(face.temp.setFromAxisAngle(Y,face.yaw));
 face.head.quaternion.multiply(face.temp.setFromAxisAngle(X,face.pitch));
 face.head.quaternion.multiply(face.temp.setFromAxisAngle(Z,face.tilt));
 if(face.accents.length){
  const a=on?(role==='mira'?miraActingAt(t):scoutActingAt(t,view)):null;
  for(const v of face.accents){v[2]=a?.brow??0;v[3]=a?.mouth??0;}
 }
 const visibility=1-blink;
 for(const v of face.eyes){v[0]=blink;v[1]=on?maxMin(face.yaw*4+p.away*2,-1,1)*visibility:0;}
 for(const v of face.iris){v[2]=on?face.ocularPitch*visibility:0;v[3]=on?face.convergence*visibility:0;}
}

