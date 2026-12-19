import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
const dir=process.argv[2];
if(!dir)throw Error('usage: node tools/mocap/verify.mjs PATH');
const a=JSON.parse(readFileSync(path.join(dir,'index.json')));
assert.equal(new Set(a.clips.map(x=>x.id)).size,a.clips.length);
assert.equal(new Set(a.clips.map(x=>x.rig)).size,a.sourceRigs);
assert.equal(a.names.length,2);assert.equal(a.channels,19);
const bins=new Map();let frames=0,checked=0;
for(const row of a.clips){
 assert(row.seconds>0&&row.frames>=6&&row.frames<=289);
 const stride=a.channels*4+3;
 assert.equal(row.bytes,row.frames*stride*2*2);
 if(!bins.has(row.part))bins.set(row.part,readFileSync(path.join(dir,'pack-'+row.part+'.bin')));
 const b=bins.get(row.part);
 assert(row.offset>=0&&row.offset+row.bytes<=b.byteLength);
 assert(row.stats.every(x=>x.peak>0&&x.peak<=2.95));
 for(let role=0;role<2;role++)for(let f=0;f<row.frames;f++){
  const offset=row.offset+(row.frames*role+f)*stride*2;frames++;
  for(let k=0;k<a.channels*4;k+=4){
   const q=[0,2,4,6].map(z=>b.readInt16LE(offset+k*2+z)/32767);
   assert(Math.abs(q.reduce((sum,v)=>sum+v*v,0)-1)<.00013);checked++;
  }
  assert(Math.abs(b.readInt16LE(offset+a.channels*8+2))<2100);
 }
}
console.log(JSON.stringify({takes:a.clips.length,sourceRigs:a.sourceRigs,targetRigs:2,retargets:a.clips.length*2,frames,quaternions:checked,packs:bins.size,skipped:a.failed.length,mappedBones:a.channels}));
