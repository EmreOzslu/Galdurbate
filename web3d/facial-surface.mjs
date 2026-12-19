import {DynamicDrawUsage,Quaternion,Vector3} from 'three';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=x=>{const a=clamp(x,0,1);return a*a*(3-2*a);};
const bell=(x,c,w)=>smooth(1-Math.abs(x-c)/w);
const abs=Math.abs;
const eyeName=/^(Eye — (pupil black|green brown ring|hazel amber|umber limbus)|Iris — bluegrey|Ink — walnut)$/u;
const scleraName=/^(Eye — warm sclera|Eye sclera)$/u;
const profiles={
 scout:{lipY:1.596,front:.104,span:.037},
 mira:{lipY:1.597,front:.092,span:.033}
};
function eyeCenters(root){
 const out=[[],[]];
 root.traverse(m=>{if(!m.isSkinnedMesh||!scleraName.test(m.material?.name))return;
  const p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i++)out[p.getX(i)<0?0:1].push([p.getX(i),p.getY(i),p.getZ(i)]);
 });
 return out.map(xs=>!xs.length?null:[0,1,2].map(i=>{
  const a=xs.map(x=>x[i]);return (Math.max(...a)+Math.min(...a))*.5;
 }));
}
function selectData(g,filter){
 const p=g.attributes.position,rows=[];for(let i=0;i<p.count;i++){
  const coords=[p.getX(i),p.getY(i),p.getZ(i)],extra=filter(...coords);
  if(extra)rows.push([i,...coords,...extra]);
 }
 return rows;
}
export function prepareFacialSurface(root,role){
 const profile=profiles[role],head=root.getObjectByName('Head');
 if(!head||!profile)return null;
 const centers=eyeCenters(root);const eyes=[],lips=[];
 root.traverse(m=>{
  if(!m.isSkinnedMesh||!m.geometry?.attributes.position)return;
  const name=m.material?.name;
  let dst,rows;
  if(eyeName.test(name)){
   rows=selectData(m.geometry,(x,y,z)=>{
    const c=centers[x<0?0:1];return c&&abs(x-c[0])<.014&&abs(y-c[1])<.014&&z>c[2]+.006?c:null;
   });dst=eyes;
  }else if(name==='Skin — warm rose'){
   rows=selectData(m.geometry,(x,y,z)=>{
    const w=bell(x,0,profile.span)*bell(y,profile.lipY,.015)*smooth((z-profile.front)/.009);
    return w>.002?[w,clamp((y-profile.lipY)/.004,-1,1)]:null;
   });dst=lips;
  }
  if(!rows?.length)return;
  // GLTF scene clones may share geometry: clone once, and never replace native skin indexes.
  m.geometry=m.geometry.clone();const p=m.geometry.attributes.position;
  p.setUsage(DynamicDrawUsage);
  dst.push({p,rows,from:rows[0][0]*3,count:(rows.at(-1)[0]-rows[0][0]+1)*3});
 });
 return {head,eyes,lips,yaw:0,pitch:0,mouth:[0,0,0],neutral:true,v:new Vector3(),h:new Vector3(),basis:new Quaternion()};
}
function upload(ch){
 // BufferAttribute is private to this actor. Collapse any old unrendered ranges.
 ch.p.clearUpdateRanges();ch.p.addUpdateRange(ch.from,ch.count);ch.p.needsUpdate=true;
}
function exactNeutral(ch){
 for(const [i,x,y,z] of ch.rows)ch.p.setXYZ(i,x,y,z);
 upload(ch);
}
export function mouthCue(jaw,symbol=''){
 const energy=clamp((Number.isFinite(jaw)?jaw:0)/.086,0,1);
 if(!energy)return [0,0,0];
 const round='oöuü'.includes(symbol)&&!!symbol;
 const spread='eiı'.includes(symbol)&&!!symbol;
 return [energy*(round?.65:spread?.57:1),round?energy:0,spread?energy:0];
}
export function updateFacialSurface(s,dt,{target=null,jaw=0,vowel='',reduced=false}={}){
 if(!s)return;
 const a=1-Math.exp(-clamp(dt||0,0,.1)*19);
 let yaw=0,pitch=0;
 if(target&&!reduced){
  s.head.getWorldPosition(s.h);s.head.getWorldQuaternion(s.basis).invert();
  s.v.copy(target).sub(s.h).applyQuaternion(s.basis);
  // If the actor turns away, fade rather than snapping eyeballs to the opposite corner.
  const aligned=smooth((s.v.normalize().z-.12)/.57);
  yaw=clamp(Math.atan2(s.v.x,s.v.z),-.24,.24)*aligned;
  pitch=clamp(Math.atan2(s.v.y,Math.hypot(s.v.x,s.v.z)),-.14,.14)*aligned;
 }
 s.yaw+=(yaw-s.yaw)*a;s.pitch+=(pitch-s.pitch)*a;
 const cue=reduced?[0,0,0]:mouthCue(jaw,vowel);
 for(let i=0;i<3;i++)s.mouth[i]+=(cue[i]-s.mouth[i])*a;
 if(Math.max(abs(s.yaw),abs(s.pitch),...s.mouth)<.0003){
  if(!s.neutral){[...s.eyes,...s.lips].forEach(exactNeutral);s.neutral=true;}
  return;
 }
 s.neutral=false;
 const c=Math.cos(s.yaw),sn=Math.sin(s.yaw),pc=Math.cos(s.pitch),ps=Math.sin(s.pitch);
 for(const ch of s.eyes){
  for(const [i,x,y,z,ox,oy,oz] of ch.rows){
   const v=y-oy,d=z-oz,u=x-ox;
   const rz=d*c-u*sn;
   ch.p.setXYZ(i,ox+u*c+d*sn,oy+v*pc+rz*ps,oz+rz*pc-v*ps);
  }upload(ch);
 }
 const [open,round,spread]=s.mouth;
 for(const ch of s.lips){
  for(const [i,x,y,z,w,line] of ch.rows){
   const u=x*(spread*.14-round*.16)*w;
   const v=(line<0?line*.0028:line*.0009)*open*w;
   ch.p.setXYZ(i,x+u,y+v,z+w*(round*.0024+open*.00055-spread*.0006));
  }upload(ch);
 }
}
