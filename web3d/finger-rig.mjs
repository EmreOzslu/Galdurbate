import {Bone,Matrix4,Quaternion,Vector3} from 'three';
const order=['Thumb','Index','Middle','Ring','Little'];
const rigCache=new WeakMap();
const v=new Vector3(),w=new Vector3(),inv=new Matrix4(),q=new Quaternion(),axis=new Vector3();
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};

// Retain the original glove and its inverse binds. Add five proximal joints
// per hand and move a limited fraction of distal hand skin to the near digit.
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
   const bone=new Bone();bone.name='Veyr_'+d+(j?'R':'L');
   v.copy(center).add(new Vector3(x,y,z)).applyMatrix4(root.matrixWorld);
   h.worldToLocal(v);bone.position.copy(v);h.add(bone);bone.updateWorldMatrix(true,false);
   return {bone,axis:new Vector3(),base:bone.quaternion.clone(),count:0};
  });
  return {h,center,sign,ds};
 });
 const state={root,descriptors,counts:[]};rigCache.set(root,state);
 const addition=descriptors.flatMap(d=>d.ds.map(x=>x.bone));
 const bySkeleton=new Map();
 root.traverse(m=>{if(!m.isSkinnedMesh)return;const a=bySkeleton.get(m.skeleton)||[];a.push(m);bySkeleton.set(m.skeleton,a);});
 for(const [skeleton,meshes] of bySkeleton){
  const offset=skeleton.bones.length,hi=hands.map(b=>skeleton.bones.indexOf(b));
  if(hi.some(i=>i<0)||offset+addition.length>=250)continue; // current byte joint accessors
  const binding=addition.map(b=>b.matrixWorld.clone().invert());
  for(const m of meshes){
   const p=m.geometry.getAttribute('position'),ids=m.geometry.getAttribute('skinIndex'),weights=m.geometry.getAttribute('skinWeight');
   if(!p||!ids||!weights)continue;
   const edits=[];
   for(let i=0;i<p.count;i++){
    let side=-1,handSlot=-1,freeSlot=-1,hw=0,other=0;
    for(let j=0;j<4;j++){
     const n=ids.getComponent(i,j),a=weights.getComponent(i,j);
     if(a<.00001){freeSlot=j;continue;}
     other+=a;
     if(n===hi[0]||n===hi[1]){side=n===hi[0]?0:1;hw=a;handSlot=j;}
    }
    if(hw<.76||side<0||freeSlot<0)continue;
    const d=descriptors[side];
    v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).applyMatrix4(inv).sub(d.center);
    const dx=v.x*d.sign,depth=-v.y;
    if(Math.abs(dx)>.049||depth<.040||depth>.136||Math.abs(v.z)>.075)continue;
    const digit=(dx<-.020&&depth<.073)?0:dx<-.010?1:dx<.002?2:dx<.014?3:4;
    const mix=smooth((depth-(digit===0?.040:.052))/.045)*.82;
    if(mix<.019)continue;
    const add=hw*mix/Math.max(other,.00001);
    edits.push({i,side,digit,freeSlot,handSlot,add,old:hw/other});
   }
   if(!edits.length)continue;
   m.geometry=m.geometry.clone();
   const dest=m.geometry.getAttribute('skinIndex'),w=m.geometry.getAttribute('skinWeight');
   for(const e of edits){
    dest.setComponent(e.i,e.freeSlot,offset+e.side*5+e.digit);
    w.setComponent(e.i,e.freeSlot,e.add);
    w.setComponent(e.i,e.handSlot,e.old-e.add);
    descriptors[e.side].ds[e.digit].count++;
   }
  }
  skeleton.bones=[...skeleton.bones,...addition];skeleton.boneInverses=[...skeleton.boneInverses,...binding];skeleton.init();
 }
 state.counts=descriptors.map(x=>x.ds.map(d=>d.count));
 return state;
}
export function articulateFingers(state,t,{walk=false,talk=false,npc=false,reduced=false}={}){
 if(!state)return;
 for(const [side,x] of state.descriptors.entries())for(const [i,d] of x.ds.entries()){
  d.bone.getWorldQuaternion(q).invert();
  state.root.getWorldQuaternion(axisQ);axis.set(-1,0,0).applyQuaternion(axisQ).applyQuaternion(q);
  const base=i===0?.065:.11+.018*i;
  const sway=reduced?0:Math.sin((walk?4.4:1.7)*t+side*1.32+i*.36)*(walk?.056:talk?.035:.014);
  d.bone.quaternion.copy(d.base).multiply(delta.setFromAxisAngle(axis,base+(npc?.026:0)+sway));
 }
}
const axisQ=new Quaternion(),delta=new Quaternion();
