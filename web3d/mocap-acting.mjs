import {Quaternion} from 'three';
import {cueCategories,motionPool,newCueState,controlCue,nextTake} from './mocap-cues.mjs';

const influence={idle:.37,conversation:.64,walk:.70,sidestep:.38,turn:.56,stairs:.61,balance:.43,'start-stop':.53};
const joints={Hips:.12,Spine:.19,Chest:.26,Neck:.13,Head:.15,CollarL:.19,CollarR:.19,UpperArmL:.44,UpperArmR:.44,ForearmL:.42,ForearmR:.42};
const neutral=new Quaternion();
const decay=(dt,k)=>1-Math.exp(-dt*k);
const unit=n=>Math.min(1,Math.max(0,n));
const smooth=n=>{const t=unit(n);return t*t*(3-2*t);};
function takeView(row,bytes,stride){
 if(!row||!Number.isInteger(row.offset)||!Number.isInteger(row.bytes)||row.offset<0||row.offset%2||row.offset+row.bytes>bytes.byteLength)throw Error('Hareket aralık hatası');
 if(row.bytes!==2*row.frames*stride*2)throw Error('Hareket boyutu hatası');
 return new Int16Array(bytes,row.offset,row.bytes/2);
}
function readQuat(out,data,start){return out.set(data[start],data[start+1],data[start+2],data[start+3]).normalize();}
export async function createMotionBank(base,fetcher=fetch){
 const r=await fetcher(new URL('index.json',base));
 if(!r.ok)throw Error('Hareket dizini açılmadı');
 const meta=await r.json();
 if(meta.version!==1||meta.rate!==24||meta.roles?.join('/')!=='mira/izci'||!Array.isArray(meta.names))throw Error('Hareket biçimi uyuşmuyor');
 const groups=motionPool(meta.clips),stride=4*meta.channels+3, cache=new Map();
 async function load(row){
  if(!cache.has(row.part)){
   const p=fetcher(new URL('pack-'+row.part+'.bin',base)).then(x=>{if(!x.ok)throw Error('Hareket paketi açılmadı');return x.arrayBuffer();});
   cache.set(row.part,p);p.catch(()=>{if(cache.get(row.part)===p)cache.delete(row.part);});
   if(cache.size>8)cache.delete(cache.keys().next().value);
  }
  return takeView(row,await cache.get(row.part),stride);
 }
 return {groups,meta,stride,load,count:Object.values(groups).reduce((n,g)=>n+g.length,0)};
}
export function attachMotionLayer(root,role,bank){
 const side=bank.meta.roles.indexOf(role);
 if(side<0)return null;
 const list=Object.entries(joints).map(([name,limit])=>{
  const channel=bank.meta.names[side].indexOf(name),bone=root.getObjectByName(name);
  return channel>=0&&bone?{bone,channel,limit,base:new Quaternion(),ref:new Quaternion(),last:new Quaternion()}:null;
 }).filter(Boolean);
 const state={bank,role,side,list,cue:newCueState(),count:Object.fromEntries(cueCategories.map(k=>[k,0])),
  serial:0,record:null,playing:null,elapsed:0,applied:false,wanted:null,retry:0,readA:new Quaternion(),readB:new Quaternion(),delta:new Quaternion(),tmp:new Quaternion()};
 // Warm representative contextual entries without downloading a full catalog.
 for(const k of role==='mira'?['idle','conversation']:['walk','start-stop']){
  const row=bank.groups[k]?.[0];if(row)void bank.load(row).catch(()=>{});
 }
 return state;
}
export function restoreMotionLayer(s){
 if(!s?.applied)return;
 for(const j of s.list)j.bone.quaternion.copy(j.base);
 s.applied=false;
}
function start(s,kind,input){
 const list=s.bank.groups[kind];
 const pool=kind==='conversation'?list?.filter((_,i)=>i%2===(s.role==='mira'?0:1)):list;
 const row=nextTake(pool,s.count[kind]++,{side:s.cue.side,speed:input.speed});
 const serial=++s.serial;s.wanted=kind;s.retry=0;
 if(!row)return;
 void s.bank.load(row).then(data=>{
  if(s.serial!==serial)return;
  const begin=kind==='turn'?(row.turn?.frame??0):0;
  s.record={row,data,kind,begin};s.elapsed=0;s.playing=row.id;
  for(const j of s.list)readQuat(j.ref,data,(s.side*row.frames+begin)*s.bank.stride+4*j.channel).invert();
 }).catch(()=>{if(s.serial===serial)s.retry=1.4;});
}
export function changeMotionLayer(s,dt,input){
 if(!s)return;
 dt=Math.max(0,Math.min(.085,dt||0));
 if(input.lockPose){
  // Blend the earlier upper-body layer out instead of starting an unrelated
  // take halfway through the already timed support step.
  for(const j of s.list){
   j.base.copy(j.bone.quaternion);j.last.slerp(neutral,decay(dt,20));j.bone.quaternion.multiply(j.last);
  }
  if(s.wanted!==null){s.serial++;s.wanted=null;s.playing=null;s.record=null;s.elapsed=0;}
  s.applied=true;return;
 }
 const kind=controlCue(s.cue,dt,{...input,role:s.role});
 if(!kind){
  if(s.wanted!==null){s.serial++;s.wanted=null;s.playing=null;s.record=null;s.elapsed=0;}
  s.applied=false;for(const j of s.list)j.last.identity();
  return;
 }
 if(s.retry>0){s.retry=Math.max(0,s.retry-dt);if(!s.retry)s.wanted=null;}
 if(s.wanted!==kind)start(s,kind,input);
 const r=s.record?.kind===kind?s.record:null;
 let base=0,end=0,alpha=0,factor=0;
 if(r){
  const duration=(r.row.turn?.span??(r.row.frames-1-r.begin))/s.bank.meta.rate;
  const f=Math.min(r.row.frames-1,r.begin+s.elapsed*s.bank.meta.rate),a=Math.floor(f),b=Math.min(a+1,r.row.frames-1);
  base=(s.side*r.row.frames+a)*s.bank.stride;end=(s.side*r.row.frames+b)*s.bank.stride;alpha=f-a;
  const contactBlend=kind==='walk'?smooth((input.speed??0)/.42):1;
  const pivot=kind==='turn'&&input.pivot;
  const partner=kind==='conversation'?(s.role==='mira'?.82:.47):1;
  factor=influence[kind]*contactBlend*partner*smooth(s.elapsed/(pivot?.11:.30))*smooth((duration-s.elapsed)/(pivot?.10:.23));
  s.elapsed+=dt*(kind==='walk'?.72+Math.min(2.5,input.speed??0)*.18:1);
  if(s.elapsed>duration+.08&&s.retry===0&&s.wanted===kind){
   // A newly chosen recording replaces the former only after it arrives.
   s.record=null;s.playing=null;start(s,kind,input);
  }
 }
 for(const j of s.list){
  j.base.copy(j.bone.quaternion);s.tmp.identity();
  if(r&&factor>0){
   const k=4*j.channel;
   readQuat(s.readA,r.data,base+k);
   readQuat(s.readB,r.data,end+k);
   s.readA.slerp(s.readB,alpha);
   s.delta.copy(j.ref).multiply(s.readA).normalize();
   const angle=s.delta.angleTo(neutral),baseFactor=j.bone.name==='Hips'?(kind==='turn'?.52:.30):1;
   const t=angle<1e-5?0:Math.min(1,j.limit/angle)*factor*baseFactor;
   if(s.delta.w<0)s.delta.set(-s.delta.x,-s.delta.y,-s.delta.z,-s.delta.w);
   s.tmp.slerp(s.delta,t);
  }
  j.last.slerp(s.tmp,decay(dt,15));
  j.bone.quaternion.multiply(j.last);
 }
 s.applied=true;
}
export function motionSnapshot(s){return s?{kind:s.cue.kind,id:s.record?.kind===s.cue.kind?s.playing:null,amount:Math.max(0,...s.list.map(j=>j.last.angleTo(neutral))),choices:s.bank.count}:null;}
