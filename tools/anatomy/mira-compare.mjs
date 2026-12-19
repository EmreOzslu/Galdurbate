/** Fail on worsening hand deformation versus a frozen report. Optional --strict-grip rejects known synthetic grip limits. */
import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [oldPath,newPath,...flags]=process.argv.slice(2);
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const a=read(oldPath),b=read(newPath);
assert.equal(a.schema,b.schema);
const required=['neutral','open','grip','talk','blink','walkA','walkB'];
function stats(x){return {
 inversion:Object.values(x.triangles).reduce((n,z)=>n+z.inverted,0),
 collapse:Object.values(x.triangles).reduce((n,z)=>n+z.areaBelow,0),
};}
console.log('Comparison baseline',a.sha256,'candidate',b.sha256);
for(const p of required){
 const x=a.samples[p],y=b.samples[p];assert(x&&y,p+' pose omitted');
 assert.equal(x.clip,y.clip);assert.equal(x.grip,y.grip);
 const prior=stats(x),next=stats(y);
 for(const k of ['inversion','collapse'])
  assert(next[k]<=prior[k],p+' regressed '+k+' '+prior[k]+' -> '+next[k]);
 for(const side of ['L','R']){
  assert(y.seam[side].matched>0, 'No skin/cuff sample overlap for '+side);
  assert(y.seam[side].openSlackP95Mm<=x.seam[side].openSlackP95Mm+.2, p+' dynamic cuff opening');
 }
 assert(y.largestWeldOffsetMm<=Math.max(.02,x.largestWeldOffsetMm+.1),p+' split seam');
 if(p==='blink'){
  assert.equal(y.blinkGeometry.lidsResolved,2,'missing eyelid aliases');
  assert(y.blinkGeometry.skinVerticesMoved>=.90*x.blinkGeometry.skinVerticesMoved,'inactive eyelid deformation');
 }
 if(p!=='grip'||flags.includes('--strict-grip'))assert.equal(next.inversion+next.collapse,0,p+' must pass zero-failure gate');
 console.log(p,next);
}
