import {Bone,Matrix4,Quaternion,Vector3} from 'three';
const order=['Thumb','Index','Middle','Ring','Little'];
const rigCache=new WeakMap();
const v=new Vector3(),mInv=new Matrix4(),inv=new Matrix4(),q=new Quaternion();
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};

// Refits the authored overlapping leather finger shells and preserves their UVs.
// Runtime-only, reversible: original GLBs and animation clips are unchanged.
export function prepareFingerRig(root,{profile="default"}={}){
 if(rigCache.has(root))return rigCache.get(root);
 const hands=['L','R'].map(s=>root.getObjectByName('Hand'+s));
 if(hands.some(h=>!h))return null;
 root.updateWorldMatrix(true,true);inv.copy(root.matrixWorld).invert();
 const descriptors=hands.map((h,j)=>{
  const center=h.getWorldPosition(new Vector3()).applyMatrix4(inv),sign=j===0?1:-1;
  const ds=order.map((d,i)=>{
   const z=(i===0?.005:.004);
   const x=[-.026,-.016,-.006,.004,.014][i]*sign;
   const y=[-.026,-.047,-.049,-.048,-.043][i];
   const joints=[];let parent=h;
   // Half-palm knuckles are set in character rest space; shifts narrow toward tips.
   const first=i===0?.014:.016,second=i===0?0:.015;
   for(const [k,length] of (i===0?[0,first]:[0,first,first+second]).entries()){
    const bone=new Bone();bone.name='Veyr_'+d+(j?'R':'L')+(k===0?'':k===1?'_02':'_03');
    v.copy(center).add(new Vector3(x+(i===0?-.38:0)*sign*length,y-length,z+length*.15)).applyMatrix4(root.matrixWorld);
    parent.worldToLocal(v);bone.position.copy(v);parent.add(bone);bone.updateWorldMatrix(true,false);
    root.getWorldQuaternion(q);const restAxis=new Vector3(-1,i===0?.48*sign:0,i===0?.26*sign:0).normalize().applyQuaternion(q);
    bone.getWorldQuaternion(q).invert();restAxis.applyQuaternion(q);
    joints.push({bone,axis:restAxis,base:bone.quaternion.clone(),count:0});
    parent=bone;
   }
   return {joints,hingeDepth:-y,first,second,count:0};
  });
  return {h,center,sign,ds};
 });
 const state={root,descriptors,counts:[],profile};rigCache.set(root,state);
 const addition=descriptors.flatMap(d=>d.ds.flatMap(x=>x.joints));
 addition.forEach((joint,index)=>joint.index=index);
 const bySkeleton=new Map();
 root.traverse(m=>{if(!m.isSkinnedMesh)return;const a=bySkeleton.get(m.skeleton)||[];a.push(m);bySkeleton.set(m.skeleton,a);});
 for(const [skeleton,meshes] of bySkeleton){
  const offset=skeleton.bones.length,hi=hands.map(b=>skeleton.bones.indexOf(b));
  if(hi.some(i=>i<0)||offset+addition.length>=250)continue; // current byte joint accessors
  const binding=addition.map(b=>b.bone.matrixWorld.clone().invert());
  for(const m of meshes){
   const p=m.geometry.getAttribute('position'),ids=m.geometry.getAttribute('skinIndex'),weights=m.geometry.getAttribute('skinWeight');
   if(!p||!ids||!weights)continue;
   const edits=[];
   const geometryEdits=new Map(),classified=new Map();
   // The production hands consist of a palm, a thumb and four disconnected,
   // overlapping 61-vertex finger shells. Identify shells by topology + dimensions,
   // never by an asset filename, and leave all other meshes alone.
   for(const side of [0,1]){
    const d=descriptors[side],points=new Map(),parents=new Map(),keys=new Map();
    const find=i=>parents.get(i)===i?i:(parents.set(i,find(parents.get(i))),parents.get(i));
    const join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parents.set(a,b);};
    for(let i=0;i<p.count;i++){
     let hand=false; for(let j=0;j<4;j++)if(ids.getComponent(i,j)===hi[side]&&weights.getComponent(i,j)>.76)hand=true;
     if(!hand)continue;
     const point=new Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).applyMatrix4(inv).sub(d.center);
     points.set(i,point);parents.set(i,i);
     const key=point.toArray().map(x=>Math.round(x*1e5)).join(',');
     if(keys.has(key))join(i,keys.get(key));else keys.set(key,i);
    }
    const ix=m.geometry.index,at=i=>ix?ix.getX(i):i;
    for(let i=0;i<(ix?.count??p.count);i+=3){
     const tri=[at(i),at(i+1),at(i+2)].filter(x=>points.has(x));
     if(tri.length>1)for(const j of tri.slice(1))join(tri[0],j);
    }
    const parts=new Map();
    for(const j of points.keys()){const k=find(j),list=parts.get(k)||[];list.push(j);parts.set(k,list);}
    const shells=[];
    for(const list of parts.values()){
     const ps=list.map(j=>points.get(j));
     const x=ps.map(p=>p.x*d.sign),y=ps.map(p=>-p.y);
     const xmin=Math.min(...x),xmax=Math.max(...x),lo=Math.min(...y),hiDepth=Math.max(...y);
     if(list.length===61&&xmax-xmin>=.012&&xmax-xmin<=.016&&lo>=.026&&hiDepth>=.077&&hiDepth<=.11){shells.push({list,x:(xmin+xmax)/2,lo,hiDepth});}
    }
    if(shells.length!==4)continue;
    if(profile==='mira'){
     // V28 Mira has one 77-vertex palm and a separate 103-vertex thumb shell.
     // Reject coordinate-only fallback: it mixed the palm web between index and thumb,
     // turning opposite sides of the same authored triangles under strong opposition.
     const thumb=[...parts.values()].filter(list=>list.length===103&&list.every(i=>points.get(i).x*d.sign<-.010));
     if(thumb.length!==1)continue;
     for(const i of thumb[0])classified.set(i,0);
    }
    shells.sort((a,b)=>a.x-b.x);
    for(const [digit,sh] of shells.entries())for(const j of sh.list){
     if(profile==='mira')classified.set(j,digit+1);
     const p=points.get(j),u=smooth((-p.y-sh.lo)/(sh.hiDepth-sh.lo));
     const nx=sh.x+(p.x*d.sign-sh.x)*(1-.14*u)+(digit-1.5)*.0040*u;
     p.set(nx*d.sign,p.y-u*[.010,.013,.011,.007][digit],p.z+u*(.001+digit*.0012));
     geometryEdits.set(j,{p,side,digit:digit+1});
    }
   }
   for(let i=0;i<p.count;i++){
    let side=-1,handSlot=-1,freeSlots=[],hw=0;
    for(let j=0;j<4;j++){
     const n=ids.getComponent(i,j),a=weights.getComponent(i,j);
     if(a<.00001){freeSlots.push(j);continue;}
     if(n===hi[0]||n===hi[1]){side=n===hi[0]?0:1;hw=a;handSlot=j;}
    }
    if(hw<.76||side<0||!freeSlots.length)continue;
    const d=descriptors[side];
    if(profile==='mira'&&!classified.has(i))continue;
    v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).applyMatrix4(inv).sub(d.center);
    const dx=v.x*d.sign,depth=-v.y;
    const depthMin=profile==='mira'&&classified.get(i)===0?.024:.040;
    if(Math.abs(dx)>.049||depth<depthMin||depth>.136||Math.abs(v.z)>.075)continue;
    const newPoint=geometryEdits.get(i); if(newPoint)v.copy(newPoint.p);
    const digit=classified.get(i)??newPoint?.digit??((dx<-.020&&depth<.073)?0:dx<-.010?1:dx<.002?2:dx<.014?3:4);
    const mix=smooth((-v.y-(digit===0?.023:.043))/.032)*.93;
    if(mix<.019)continue;
    const chain=d.ds[digit];
    // Close to a hinge, blend the adjacent joints only if the accessor has room.
    const t=-v.y-chain.hingeDepth;
    const p1=smooth((t-chain.first+.013)/.023);
    const p2=chain.second?smooth((t-chain.first-chain.second+.011)/.020):0;
    const shares=[1-p1,p1*(1-p2),p1*p2];
    const keep=chain.joints.map((joint,j)=>({joint,share:shares[j]}))
     .filter(x=>x.share>.001).sort((a,b)=>b.share-a.share).slice(0,freeSlots.length);
    if(!keep.length)continue;
    edits.push({i,keep,chain,freeSlots,handSlot,add:hw*mix,old:hw});
   }
   if(!edits.length)continue;
   m.geometry=m.geometry.clone();
   if(geometryEdits.size){
    mInv.copy(m.matrixWorld).invert();
    const pos=m.geometry.getAttribute("position");
    for(const [i,e] of geometryEdits){v.copy(e.p).add(descriptors[e.side].center).applyMatrix4(root.matrixWorld).applyMatrix4(mInv);pos.setXYZ(i,v.x,v.y,v.z);}
    pos.needsUpdate=true; m.geometry.computeBoundingSphere();
   }
   const dest=m.geometry.getAttribute('skinIndex'),w=m.geometry.getAttribute('skinWeight');
   for(const e of edits){
    const sum=e.keep.reduce((s,x)=>s+x.share,0);
    for(const [n,part] of e.keep.entries()){
     dest.setComponent(e.i,e.freeSlots[n],offset+part.joint.index);
     w.setComponent(e.i,e.freeSlots[n],e.add*part.share/sum);
     part.joint.count++;
    }
    w.setComponent(e.i,e.handSlot,e.old-e.add);
    e.chain.count++;

   }
  }
  skeleton.bones=[...skeleton.bones,...addition.map(x=>x.bone)];skeleton.boneInverses=[...skeleton.boneInverses,...binding];skeleton.init();
 }
 state.counts=descriptors.map(x=>x.ds.map(d=>d.count));
 state.segmentCounts=descriptors.map(x=>x.ds.map(d=>d.joints.map(j=>j.count)));
 return state;
}
export function articulateFingers(state,t,{walk=false,talk=false,npc=false,reduced=false,grip=0}={}){
 if(!state)return;
 for(const [side,x] of state.descriptors.entries())for(const [i,d] of x.ds.entries()){
  const base=i===0?.065:.11+.018*i;
  const sway=reduced?0:Math.sin((walk?4.4:1.7)*t+side*1.32+i*.36)*(walk?.056:talk?.035:.014);
  const g=smooth(Number.isFinite(grip)?grip:0);
  const bend=base+(npc?.026:0)+(1-g)*sway;
  // Sequential flexion: proximal pulls the finger toward the palm; middle
  // closes it; fingertip relaxes around the palm, not a uniform talon curve.
  const close=i===0?[.58,.37]:[1.07+.071*i,1.01+.038*i,.53+.043*i];
  if(state.profile==='mira'&&i!==0){
   // The ring knuckle on this fitted glove carries more stretch at full flex.
   // Keep the index and distal curl strong; spread compression over middle/ring/little separately.
   const [proximal,middle]=miraGripFlex[i-1];close[0]*=proximal;close[1]*=middle;
  }
  for(const [n,j] of d.joints.entries()){
   j.bone.quaternion.copy(j.base).multiply(delta.setFromAxisAngle(j.axis,bend*[1,.68,.48][n]*(1-g)+close[n]*g));
   if(i===0&&n===0&&g>0)j.bone.quaternion.multiply(opposition.setFromAxisAngle(thumbTwist,.40*g*(side===0?-1:1)));
  }
 }
}
const miraGripFlex=[[1,1],[.85,.87],[.75,.77],[.85,.87]];
const thumbTwist=new Vector3(0,1,0),opposition=new Quaternion();
const delta=new Quaternion();
