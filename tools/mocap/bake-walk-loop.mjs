import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {BVHLoader} from 'three/addons/loaders/BVHLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {retargetCapture} from '../../web3d/mocap-retarget.mjs';
const source=process.argv[2];
if(!source)throw Error('Run with the licensed CMU BVH directory.');
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
const b=readFileSync(new URL('../../web3d/assets/izci-human.glb',import.meta.url));
const rig=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
const candidates=['133_21','133_22','133_23','114_13','114_14','114_15','132_45','132_46','132_47','139_28','139_30','113_25'];
const output=[];
for(const id of candidates){
 const raw=readFileSync(path.join(source,id+'.bvh'),'utf8');
 const a=retargetCapture(new BVHLoader().parse(raw),clone(rig),id,{contact:true});
 function distance(first,last){
  let v=0;
  a.rot.forEach((r,i)=>{
   let dot=0;for(let j=0;j<4;j++)dot+=r[4*first+j]*r[4*last+j];
   const w=a.names[i].startsWith('Thigh')||a.names[i].startsWith('Shin')?2.5:1;
   v+=w*(1-Math.abs(dot));
  });
  return v;
 }
 let pick;
 for(let begin=4;begin<=Math.min(90,a.frames-32);begin++){
  for(let gap=19;gap<=Math.min(34,a.frames-begin-4);gap++){
   const end=begin+gap;let v=0,contrast=0;
   for(let d=-2;d<=2;d++)v+=distance(begin+d,end+d);
   for(let k=3;k<gap;k+=3)contrast=Math.max(contrast,distance(begin,begin+k));
   if(contrast<.23)continue;
   const score=v*.2+.032/contrast+.0016*Math.abs(gap-25);
   if(!pick||score<pick.score)pick={begin,end,gap,score,contrast};
  }
 }
 if(pick)output.push({id,...pick,a});
}
output.sort((a,b)=>a.score-b.score);
console.table(output.map(({id,gap,begin,score,contrast})=>({id,gap,begin,score,contrast})));
const unique=[output[0],output.find(x=>x.id.startsWith('132_'))].filter(Boolean);
const data=unique.map(({id,begin,gap,a,score,contrast})=>{
 // Close seam only in the last four samples. Original data remains in the middle.
 const values=a.rot.map(r=>{
  const q=Array.from(r.slice(begin*4,(begin+gap+1)*4));
  let dot=0;for(let k=0;k<4;k++)dot+=q[k]*q[4*gap+k];
  const sign=dot<0?-1:1;
  for(let i=gap-3;i<=gap;i++){
   const weight=(i-gap+4)/4;
   let m=0;for(let k=0;k<4;k++){const j=4*i+k;q[j]=q[j]*(1-weight)+sign*q[k]*weight;m+=q[j]*q[j];}
   for(let k=0;k<4;k++)q[4*i+k]/=Math.sqrt(m);
  }
  return q.map(x=>+x.toFixed(5));
 });
 return {id,fps:a.frameRate,duration:gap/a.frameRate,frames:gap+1,names:a.names,values,seam:+score.toFixed(6),motion:+contrast.toFixed(6)};
});
writeFileSync(new URL('../../web3d/walk-capture-data.mjs',import.meta.url),'// Derived short loop embedded in this game; CMU Graphics Lab / NSF EIA-0196217.\n// See docs/YURUYUS-ANA.md.\nexport default '+JSON.stringify(data)+';\n');
