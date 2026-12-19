import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {BVHLoader} from 'three/addons/loaders/BVHLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {retargetCapture,encodeTake,roles,channels,FRAME_RATE} from '../../web3d/mocap-retarget.mjs';

const [manifestPath,dataDir,outDir]=process.argv.slice(2);
if(!outDir)throw Error('node tools/mocap/bake.mjs manifest.json captures-path output-path');
mkdirSync(outDir,{recursive:true});
const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
const gltf=new GLTFLoader();
const rigs=await Promise.all(['mira-atlas','izci-human'].map(async name=>{
 const b=readFileSync(new URL('../../web3d/assets/'+name+'.glb',import.meta.url));
 return (await gltf.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
}));
const verified=[],failed=[],rigsSeen=new Set(),seen=new Set(),packs=[],names=[];
const writes=[];
for(const row of manifest.clips){
 if(!/^\d{2,3}_\d{2,3}$/.test(row.id)||seen.has(row.id))throw Error('Geçersiz kimlik: '+row.id);
 seen.add(row.id);
 try{
  const primary=path.join(dataDir,row.id+'.bvh');
  const file=existsSync(primary)?primary:path.join(dataDir,row.path);
  const raw=readFileSync(file);
  const hash=createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex');
  if(row.blob&&row.blob!==hash)throw Error('Git blob parmak izi eşleşmedi');
  const bvh=raw.toString('utf8');
  const source=new BVHLoader().parse(bvh);
  const sig=source.skeleton.bones.filter(b=>b.name!=='ENDSITE').map(b=>[b.name,[...b.position].map(x=>+x.toFixed(3))]);
  const rigId=createHash('sha256').update(JSON.stringify(sig)).digest('hex').slice(0,16);
  const data=rigs.map((root,k)=>retargetCapture(source,clone(root),row.id,{contact:['walk','start-stop','turn','stairs','sidestep','balance','idle','carry'].includes(row.category)}));
  if(data.some(d=>!d.stats.dynamic||d.stats.maximumFrameTurn>2.95||!d.stats.ankleLimits.every(Number.isFinite)))throw Error('Sabit, bozuk veya aşırı eklem sıçraması');
  for(let i=0;i<data.length;i++){
   if(names[i]&&JSON.stringify(names[i])!==JSON.stringify(data[i].names))throw Error('Kemik dizisi değişti');
   else names[i]=data[i].names;
  }
  const bits=data.map(encodeTake);writes.push(Buffer.concat(bits.map(a=>Buffer.from(a.buffer))));
  rigsSeen.add(rigId);
  verified.push({id:row.id,category:row.category,label:row.label,source:row.url,rig:rigId,frames:data[0].frames,seconds:+data[0].stats.seconds.toFixed(3),part:Math.floor((verified.length)/8)+1,stats:data.map(d=>({peak:+d.stats.maximumFrameTurn.toFixed(3),ankle:d.stats.ankleLimits.map(v=>+v.toFixed(4))}))});
  if(verified.length%10===0)console.log('retargeted',verified.length,row.id);
 }catch(e){failed.push({id:row.id,error:String(e.message)});}
}
for(let i=0;i<writes.length;i+=8){
 let offset=0;const batch=writes.slice(i,i+8);
 batch.forEach((b,j)=>{verified[i+j].offset=offset;verified[i+j].bytes=b.length;offset+=b.length;});
 writeFileSync(path.join(outDir,'pack-'+(i/8+1)+'.bin'),Buffer.concat(batch));
}
const out={version:1,rate:FRAME_RATE,roles,channels:channels.length,names,source:manifest.source,commit:manifest.commit,
 sourceRigs:rigsSeen.size,clips:verified,failed};
writeFileSync(path.join(outDir,'index.json'),JSON.stringify(out,null,2));
console.log(JSON.stringify({verified:verified.length,sourceRigs:rigsSeen.size,failed:failed.length,examples:failed.slice(0,5)}));
if(!verified.length)process.exitCode=1;
