import {Euler,Quaternion} from 'three';
const RAD=Math.PI/180;
const limits=[
 // Retain characteristic down/up nods; avoid a near sideways skull on captured steps.
 [8*RAD,14*RAD],[10*RAD,22*RAD],[3*RAD,8*RAD],
];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const softLimit=(x,free,max)=>{
 const d=Math.abs(x)-free,range=max-free;
 return d<=0 ? x : Math.sign(x)*(free+range*Math.tanh(d/range));
};
/** Calibrate in the model's neutral bind pose before the first mixer update. */
export function prepareHeadStability(root){
 const head=root.getObjectByName('Head');
 if(!head?.parent)return null;
 const base=new Quaternion(),world=new Quaternion();
 const rest=root.getWorldQuaternion(base).invert().multiply(head.getWorldQuaternion(world));
 return {root,head,rest,restInverse:rest.clone().invert(),rootQ:new Quaternion(),parentQ:new Quaternion(),headQ:new Quaternion(),target:new Quaternion(),source:new Euler(0,0,0,'YXZ'),limited:new Euler(0,0,0,'YXZ'),saved:new Quaternion(),armed:false,blend:0};
}
export function restoreHeadStability(s){
 if(!s?.armed)return;
 s.head.quaternion.copy(s.saved);
 s.armed=false;
}
/** Post-mixer, post-turn phase; start of next animation frame must restore(). */
export function applyHeadStability(s,dt,{locomotion=0,intentionalGaze=false}={}){
 if(!s)return;
 if(intentionalGaze){s.blend=0;return;}
 const wanted=clamp(Number.isFinite(locomotion)?locomotion:0,0,1);
 const step=Number.isFinite(dt)?clamp(dt,0,.1):0;
 s.blend+=(wanted-s.blend)*(1-Math.exp(-step*(wanted>s.blend?36:14)));
 if(s.blend<.001)return;
 s.root.getWorldQuaternion(s.rootQ);
 s.head.getWorldQuaternion(s.headQ);
 s.target.copy(s.rootQ).invert().multiply(s.headQ).multiply(s.restInverse);
 const a=s.source.setFromQuaternion(s.target,'YXZ');
 const x=softLimit(a.x,...limits[0]),y=softLimit(a.y,...limits[1]),z=softLimit(a.z,...limits[2]);
 if(x===a.x&&y===a.y&&z===a.z)return;
 s.target.setFromEuler(s.limited.set(x,y,z,'YXZ')).multiply(s.rest).premultiply(s.rootQ);
 s.head.parent.getWorldQuaternion(s.parentQ).invert();
 s.target.premultiply(s.parentQ);
 s.saved.copy(s.head.quaternion);
 s.head.quaternion.slerp(s.target,s.blend);
 s.armed=true;
}

export function measureHeadStability(s){
 if(!s)return null;
 const q=s.root.getWorldQuaternion(new Quaternion()).invert().multiply(s.head.getWorldQuaternion(new Quaternion())).multiply(s.restInverse);
 const v=new Euler().setFromQuaternion(q,'YXZ');
 return {pitch:v.x/RAD,yaw:v.y/RAD,roll:v.z/RAD,weight:s.blend};
}
