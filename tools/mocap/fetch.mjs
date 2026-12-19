import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const [out,manifestPath]=process.argv.slice(2);
if(!out)throw Error('usage: node tools/mocap/fetch.mjs PATH [manifest.json]');
mkdirSync(out,{recursive:true});
const {clips}=JSON.parse(readFileSync(manifestPath||new URL('./sources.json',import.meta.url),'utf8'));
let next=0,n=0;const errors=[];
const digest=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
await Promise.all(Array.from({length:6},async()=>{
 while(next<clips.length){
  const r=clips[next++];const file=path.join(out,r.id+'.bvh');
  try{
   if(!/^\d{2,3}_\d{2,3}$/.test(r.id)||!r.url.startsWith('https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/'))throw Error('Geçersiz veri kaynağı');
   if(existsSync(file)&&digest(readFileSync(file))===r.blob){n++;continue;}
   const res=await fetch(r.url,{signal:AbortSignal.timeout(45000)});if(!res.ok)throw Error('HTTP '+res.status);
   const b=Buffer.from(await res.arrayBuffer());if(digest(b)!==r.blob)throw Error('Git blob uyuşmuyor');
   writeFileSync(file,b);n++;
  }catch(e){errors.push({id:r.id,error:e.message});}
 }
}));
console.log(JSON.stringify({downloaded:n,errors}));if(errors.length)process.exitCode=1;
