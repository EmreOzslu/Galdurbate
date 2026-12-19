import {Bone,Matrix4,Quaternion,Vector3} from 'three';
const order=['Thumb','Index','Middle','Ring','Little'];
const rigCache=new WeakMap();
const v=new Vector3(),inv=new Matrix4(),q=new Quaternion();
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};

// The original glove may share a mitten-like outer surface; these chains deform it,
// but do not create topology or pretend that separate fingers exist in the source.
export function prepareFingerRig(root){
 if(rigCache.has(root))return rigCache.get(root);
 const hands=['L','R'].map(s=>root.getObjectByName('Hand'+s));
 if(hands.some(h=>!h))return null;
 root.updateWorldMatrix(true,true);inv.copy(root.matrixWorld).invert();
 const descriptors=hands.map((h,j)=>{
  const center=h.getWorldPosition(new Vector3()).applyMatrix4(inv),sign=j===0?1:-1;
  const ds=order.map((d,i)=>{
   const z=(i===0?.014:.010);
   const x=[-.027,-.015,-.004,.008,.019][i]*sign;
   const y=[-.043,-.061,-.070,-.068,-.062][i];
   const joints=[];let parent=h;
   // Half-palm knuckles are set in character rest space; shifts narrow toward tips.
   const first=i===0?.021:.023,second=i===0?0:.017;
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
 const state={root,descriptors,counts:[]};rigCache.set(root,state);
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
   for(let i=0;i<p.count;i++){
    let side=-1,handSlot=-1,freeSlots=[],hw=0;
    for(let j=0;j<4;j++){
     const n=ids.getComponent(i,j),a=weights.getComponent(i,j);
     if(a<.00001){freeSlots.push(j);continue;}
     if(n===hi[0]||n===hi[1]){side=n===hi[0]?0:1;hw=a;handSlot=j;}
    }
    if(hw<.76||side<0||!freeSlots.length)continue;
    const d=descriptors[side];
    v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).applyMatrix4(inv).sub(d.center);
    const dx=v.x*d.sign,depth=-v.y;
    if(Math.abs(dx)>.049||depth<.040||depth>.136||Math.abs(v.z)>.075)continue;
    const digit=(dx<-.020&&depth<.073)?0:dx<-.010?1:dx<.002?2:dx<.014?3:4;
    const mix=smooth((depth-(digit===0?.040:.052))/.045)*.82;
    if(mix<.019)continue;
    const chain=d.ds[digit];
    // Close to a hinge, blend the adjacent joints only if the accessor has room.
    const t=depth-chain.hingeDepth;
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
export function articulateFingers(state,t,{walk=false,talk=false,npc=false,reduced=false}={}){
 if(!state)return;
 for(const [side,x] of state.descriptors.entries())for(const [i,d] of x.ds.entries()){
  const base=i===0?.065:.11+.018*i;
  const sway=reduced?0:Math.sin((walk?4.4:1.7)*t+side*1.32+i*.36)*(walk?.056:talk?.035:.014);
  const bend=base+(npc?.026:0)+sway;
  for(const [n,j] of d.joints.entries()){
   j.bone.quaternion.copy(j.base).multiply(delta.setFromAxisAngle(j.axis,bend*[1,.68,.48][n]));
  }
 }
}
const delta=new Quaternion();
