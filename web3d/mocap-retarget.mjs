import {AnimationMixer,Quaternion,Vector3} from 'three';
export const roles=['mira','izci'];
export const FRAME_RATE=24;
export const channels=[
 ['Hips','Hips'],['Spine','Spine','Chest','Spine1'],['Chest','Spine1','Neck','Head'],
 ['Neck','Neck1','Head','Head'],['Head','Head'],
 ...['L','R'].flatMap(s=>{const d=s==='L'?'Left':'Right';return [
  ['Collar'+s,d+'Shoulder','UpperArm'+s,d+'Arm'],
  ['UpperArm'+s,d+'Arm','Forearm'+s,d+'ForeArm'],
  ['Forearm'+s,d+'ForeArm','Hand'+s,d+'Hand'],['Hand'+s,d+'Hand'],
  ['Thigh'+s,d+'UpLeg','Shin'+s,d+'Leg'],['Shin'+s,d+'Leg','Foot'+s,d+'Foot'],
  ['Foot'+s,d+'Foot','forward',d+'ToeBase'],
 ];})
];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const up=new Vector3(0,1,0);
const locate=(r,n)=>r.getObjectByName(n)??r.getObjectByName(n.replace(/([LR])$/ ,'.$1'));
const dir=(a,b)=>b.getWorldPosition(new Vector3()).sub(a.getWorldPosition(new Vector3())).normalize();
export function retargetCapture(source,target,id,opt={}){
 const sr=source.skeleton.bones[0];
 const mixer=new AnimationMixer(sr),action=mixer.clipAction(source.clip);
 action.play();
 const original=source.clip.tracks[0]?.times;
 const stride=original?.[1]-original?.[0];
 if(!stride||stride<=0||source.clip.duration<.30)throw Error('Kısa veya bozuk kayıt '+id);
 const start=stride,exact=Math.min(source.clip.duration-start-stride,12);
 const frames=Math.floor(exact*FRAME_RATE)+1;
 const seek=t=>{mixer.setTime(t);sr.updateWorldMatrix(true,true);};
 // Bruce Hahne’s contribution adds a frame-1 calibration pose. It never plays in the preview.
 seek(0);target.updateWorldMatrix(true,true);
 const bindings=channels.map(([tn,sn,tc,sc])=>{
  const d=locate(target,tn),s=locate(sr,sn);
  if(!d||!s)throw Error('Eksik kemik '+id+' '+tn+' / '+sn);
  const sRest=s.getWorldQuaternion(new Quaternion()),dRest=d.getWorldQuaternion(new Quaternion());
  const ds=tc==='forward'?new Vector3(0,0,1):tc&&locate(target,tc)?dir(d,locate(target,tc)):null;
  const ss=sc&&locate(sr,sc)?dir(s,locate(sr,sc)):null;
  const align=ds&&ss&&ds.lengthSq()>.9&&ss.lengthSq()>.9&&tn!=='Chest'&&tn!=='Spine'?
   new Quaternion().setFromUnitVectors(ds,ss):new Quaternion();
  return {tn,d,s,inv:sRest.invert(),rest:align.multiply(dRest),angles:new Float32Array(frames*4),last:new Quaternion()};
 });
 // Parents must be applied before descendants independent of authoring order.
 function depth(o){let x=0;while(o.parent){x++;o=o.parent;}return x;}
 const ordered=[...bindings].sort((a,b)=>depth(a.d)-depth(b.d));
 const sourceRoot=sr.getWorldPosition(new Vector3());
 const hip=bindings[0].d,hipRest=hip.position.clone();
 const lf=locate(target,'FootL'),rf=locate(target,'FootR'),sl=locate(sr,'LeftFoot'),srf=locate(sr,'RightFoot');
 const sfLeg=locate(sr,'LeftLeg').position.length()+sl.position.length();
 const tfLeg=locate(target,'ShinL').position.length()+lf.position.length();
 const scale=tfLeg/sfLeg;
 const f=new Vector3(),s=new Quaternion(),dq=new Quaternion(),parent=new Quaternion();
 const hipParentUp=up.clone().applyQuaternion(hip.parent.getWorldQuaternion(new Quaternion()).invert());
 const offsets=new Float32Array(frames*3),refAnkle=Math.min(lf.getWorldPosition(f).y,rf.getWorldPosition(f).y);
 let lowest=Infinity,highest=-Infinity,peak=0,motionSq=0;
 seek(start);sourceRoot.copy(sr.getWorldPosition(f));
 // Use actual foot height relative to the take's ground for contacts, retain
 // airborne height. Sitting/standing and missing prop contacts stay raw Y.
 let sourceFloor=Infinity;
 if(opt.contact)for(let i=0;i<frames;i+=2){seek(start+i/FRAME_RATE);sourceFloor=Math.min(sourceFloor,sl.getWorldPosition(f).y,srf.getWorldPosition(f).y);}
 for(let i=0;i<frames;i++){
  const t=start+i/FRAME_RATE;seek(t);
  let rel=clamp((sr.getWorldPosition(f).y-sourceRoot.y)*scale,-.46,.54);
  hip.position.copy(hipRest).addScaledVector(hipParentUp,rel);
  for(const b of ordered){
   b.s.getWorldQuaternion(s);
   dq.copy(s).multiply(b.inv).multiply(b.rest);
   b.d.parent.getWorldQuaternion(parent).invert();
   dq.premultiply(parent).normalize();
   if(i&&dq.dot(b.last)<0)dq.set(-dq.x,-dq.y,-dq.z,-dq.w);
   if(i)peak=Math.max(peak,dq.angleTo(b.last));
   if(i)motionSq+=dq.angleTo(b.last)**2;
   if(!Number.isFinite(dq.x+dq.y+dq.z+dq.w))throw Error('Sayısal hata '+id);
   b.d.quaternion.copy(dq);b.last.copy(dq);dq.toArray(b.angles,4*i);
  }
  if(opt.contact&&Number.isFinite(sourceFloor)){
   const observed=Math.min(sl.getWorldPosition(f).y,srf.getWorldPosition(f).y);
   const expected=refAnkle+Math.max(0,observed-sourceFloor)*scale;
   const feet=Math.min(lf.getWorldPosition(f).y,rf.getWorldPosition(f).y);
   hip.position.addScaledVector(hipParentUp,clamp(expected-feet,-.18,.20));
  }
  hip.position.toArray(offsets,3*i);
  const floor=Math.min(lf.getWorldPosition(f).y,rf.getWorldPosition(f).y);
  lowest=Math.min(lowest,floor);highest=Math.max(highest,floor);
 }
 mixer.stopAllAction();
 return {id,frames,frameRate:FRAME_RATE,rot:bindings.map(x=>x.angles),names:bindings.map(x=>x.d.name),hip:offsets,
  stats:{fps:1/stride,seconds:source.clip.duration,scale,maximumFrameTurn:peak,dynamic:motionSq>1e-4,ankleLimits:[lowest,highest]}};
}
export function encodeTake(clip){
 // Format: frame-major Int16 quaternion + centimeter-to-submillimeter root coordinates
 // stored as millimeters. Frame count and fixed channel order are in the manifest.
 const stride=4*channels.length+3,out=new Int16Array(clip.frames*stride);
 for(let i=0;i<clip.frames;i++){
  for(let j=0;j<channels.length;j++)for(let q=0;q<4;q++)out[i*stride+j*4+q]=Math.round(clamp(clip.rot[j][i*4+q],-1,1)*32767);
  for(let q=0;q<3;q++)out[i*stride+4*channels.length+q]=Math.round(clip.hip[i*3+q]*1000);
 }
 return out;
}
