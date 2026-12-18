import {cabinPath,cabinWalkable} from './cabin-layout.mjs';

const spot=(world,approach,label)=>Object.freeze({world:Object.freeze(world),approach:Object.freeze(approach),label});
export const cabinCues=Object.freeze({
 valve:spot([-.95,1.108,-1.489],[-.78,-.86],'Fener vanası'),
 diary:spot([.02,.991,-1.094],[.04,-.86],'Seyir defteri')
});
const near=(x,z,a,b)=>Math.hypot(x-a,z-b)<.045;
const via=Object.freeze([Object.freeze([.18,.70]),Object.freeze([-.18,.08]),Object.freeze([.14,-.43])]);

export function cueRoute(x,z,id){
 if(!Object.hasOwn(cabinCues,id)||!cabinWalkable(x,z))return null;
 const [a,b]=cabinCues[id].approach;
 if(near(x,z,a,b))return [];
 if(cabinPath(x,z,a,b))return [{x:a,z:b}];
 for(const [c,d] of via)if(cabinPath(x,z,c,d)&&cabinPath(c,d,a,b))return [{x:c,z:d},{x:a,z:b}];
 return null;
}

export function closestCue(point,sample,touch){
 const limit=touch ? .19 : .13;
 let match=null,best=limit;
 for(const id of Object.keys(cabinCues)){
  const at=sample(cabinCues[id].world);
  if(at.z < -1||at.z>1)continue;
  const d=Math.hypot(point.x-at.x,(point.y-at.y)*.75);
  if(d<best){best=d;match=id;}
 }
 return match;
}

export const follow=(from,to,dt,speed=8)=>to+(from-to)*Math.exp(-Math.max(0,Math.min(.10,dt))*speed);
