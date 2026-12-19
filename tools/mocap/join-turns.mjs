import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import path from 'node:path';
const [one,two,out]=process.argv.slice(2);
if(!out)throw Error('usage: node tools/mocap/join-turns.mjs base extra output');
mkdirSync(out,{recursive:true});
const merged={...JSON.parse(readFileSync(path.join(one,'index.json'))),clips:[],failed:[]};
let next=0;
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const used=new Set();
for(const dir of [one,two]){
 const idx=JSON.parse(readFileSync(path.join(dir,'index.json')));
 if(JSON.stringify(idx.names)!==JSON.stringify(merged.names))throw Error('rig signature mismatch');
 const bins=new Map();
 const offset=next;
 for(const r of idx.clips){
  if(used.has(r.id))throw Error('duplicated motion '+r.id);
  used.add(r.id);
  let b=bins.get(r.part);
  if(!b){
   const file=path.join(dir,'pack-'+r.part+'.bin');
   b=readFileSync(file);bins.set(r.part,b);
   copyFileSync(file,path.join(out,'pack-'+(offset+r.part)+'.bin'));
  }
  const stride=2*(idx.channels*4+3),angleAt=f=>{
   const k=r.offset+f*stride;
   const [x,y,z,w]=[0,2,4,6].map(p=>b.readInt16LE(k+p)/32767);
   return Math.atan2(2*(w*y+x*z),1-2*(y*y+x*x));
  };
  let turn=null;
  if(r.category==='turn'){
   const span=11;let best=0;
   for(let i=1;i<r.frames-span-1;i++){
    const size=wrap(angleAt(i+span)-angleAt(i)),strength=Math.abs(size);
    if(strength>best&&strength<2.6){best=strength;turn={frame:i,span,side:Math.sign(size),radians:+strength.toFixed(3)};}
   }
   if(turn&&turn.radians<.16)turn=null;
  }
  merged.clips.push({...r,part:offset+r.part,...(turn?{turn}:{})});
 }
 next+=bins.size;merged.failed.push(...idx.failed);
}
merged.sourceRigs=new Set(merged.clips.map(x=>x.rig)).size;
writeFileSync(path.join(out,'index.json'),JSON.stringify(merged,null,2));
console.log(JSON.stringify({captures:merged.clips.length,sourceRigs:merged.sourceRigs,turnWindows:merged.clips.filter(c=>c.turn).length,rejected:merged.failed.length,packs:next}));
