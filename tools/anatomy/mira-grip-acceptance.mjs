/** Current Mira geometry benchmark. Usage: node tools/anatomy/mira-acceptance.mjs glb web3d outdir */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {AnimationMixer,Vector3,Quaternion} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
const [file,modules,out]=process.argv.slice(-3);mkdirSync(out,{recursive:true});
const imp=x=>import(pathToFileURL(resolve(modules,x)).href);
const {prepareFingerRig,articulateFingers}=await imp('finger-rig.mjs');
const {preparePortrait,applyPortrait}=await imp('portrait-acting.mjs');
const b=readFileSync(file),sha256=createHash('sha256').update(b).digest('hex');
if(process.env.MIRA_EXPECT_SHA&&sha256!==process.env.MIRA_EXPECT_SHA)throw Error('Mira benchmark baseline digest mismatch: '+sha256);
const thresholds={minAreaRatio:.20,foldCos:-.18,weldEpsM:.00003,weldSlackM:.001};
const v=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const unpack=p=>Array.from({length:p.count},(_,i)=>v(p.getX(i),p.getY(i),p.getZ(i)));
const round=(v,k=5)=>+v.toFixed(k);
const rawPoints=x=>x.geometry.attributes.position;
const names=process.env.MIRA_ONLY_GRIP?['grip']:process.env.MIRA_ONLY_LIDS?['talk','blink']:['neutral','open','grip','talk','blink','walkA','walkB'];
const scenarios={
 neutral:{time:0,clip:null,grip:0},
 open:{time:.18,clip:'Gesture',grip:0},
 grip:{time:.18,clip:'Gesture',grip:Number(process.env.MIRA_GRIP_TEST??.82)},
 talk:{time:.24,clip:'Talk',grip:0},
 blink:{time:.24,clip:'Talk',grip:0,blink:1},
 walkA:{time:.175,clip:'Walk',grip:0},
 walkB:{time:.66,clip:'Walk',grip:0},
};
const samples={};let poseRef=null;
const faceNormal=(a,b,c)=>b.clone().sub(a).cross(c.clone().sub(a));
const sorted=q=>[...q].sort((a,b)=>a-b);
const q95=q=>q.length?sorted(q)[Math.floor((q.length-1)*.95)]:null;
for(const name of names){
 const scenario=scenarios[name];
 const m=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 const root=m.scene, rig=prepareFingerRig(root,{profile:'mira'}),portrait=preparePortrait(root);
 const mix=new AnimationMixer(root);const clip=m.animations.find(c=>c.name===scenario.clip);
 if(clip){mix.clipAction(clip).play();mix.setTime(scenario.time);}
 if(name!=='neutral')articulateFingers(rig,scenario.time,{grip:scenario.grip,talk:name==='talk'||name==='blink',walk:name.startsWith('walk'),npc:true});
 if(scenario.blink)applyPortrait(portrait,{pitch:0,jaw:0,brow:0,blink:1});
 root.updateWorldMatrix(true,true);
 const positions={},meshProof=[],rows={},weld=new Map(), cuff={L:{palm:[],coat:[]},R:{palm:[],coat:[]}};
 const centers={};const pivots={};
 for(const side of ['L','R']){
  const h=root.getObjectByName('Hand'+side), H=h.getWorldPosition(v());
  centers[side]=rig.descriptors[side==='L'?0:1].center;
  const fingertips=rig.descriptors[side==='L'?0:1].ds.slice(1).map(d=>d.joints.at(-1).bone.getWorldPosition(v()));
  const center=fingertips.reduce((a,q)=>a.add(q),v()).multiplyScalar(1/fingertips.length);
  pivots[side]={position:H.toArray(),focus:H.clone().lerp(center,.71).toArray(),quaternion:h.getWorldQuaternion(new Quaternion()).toArray()};
 }
 root.traverse(x=>{
  if(!x.isSkinnedMesh)return;
  const key=x.material?.name||x.name,p=x.geometry.attributes.position,j=x.geometry.attributes.skinIndex,w=x.geometry.attributes.skinWeight;
  const rest=unpack(p),posed=rest.map((q,i)=>x.applyBoneTransform(i,q.clone()).applyMatrix4(x.matrixWorld));
  positions[key]=posed;
  const idx=x.geometry.index;const triangle=[];
  for(let k=0;k<(idx?.count??p.count);k++)triangle.push(idx?idx.getX(k):k);
  const tags=rest.map(q=>{
   for(const side of ['L','R']){
    const d=q.clone().sub(centers[side]);if(Math.abs(d.x)<.115&&Math.abs(d.z)<.090&&d.y>-.155&&d.y<.110)return {side,d};
   }return null;
  });
  for(let i=0;i<p.count;i++){
   const t=tags[i];if(!t)continue;
   const {side,d}=t, P=posed[i], H=centers[side];
   if(d.y>-.020&&d.y<.036){
    const bone=x.skeleton.bones[j.getX(i)]?.name??'';
    if((bone==='Hand'+side||bone.startsWith('Veyr_'))&&w.getX(i)>.49)cuff[side].palm.push([rest[i],P]);
    else if(bone==='Forearm'+side&&w.getX(i)>.38)cuff[side].coat.push([rest[i],P]);
   }
   // Find duplicate seam vertices of one material; nested shells remain measured separately.
   const weldKey=key+':'+rest[i].toArray().map(z=>Math.round(z/thresholds.weldEpsM)).join(',');
   const g=weld.get(weldKey)??[];g.push(P);weld.set(weldKey,g);
  }
  const stats={seen:0,areaBelow:0,inverted:0,minArea:1,minimumOrientation:1,examples:[]};
  for(let k=0;k<triangle.length;k+=3){
   const q=triangle.slice(k,k+3);if(!q.every(i=>tags[i]))continue;
   const rn=faceNormal(...q.map(i=>rest[i])), pn=faceNormal(...q.map(i=>posed[i]));
   if(rn.length()<1e-9)continue;
   const ratio=pn.length()/rn.length();rn.normalize();
   const normal=v();for(const i of q)normal.add(x.applyBoneTransform(i,rest[i].clone().addScaledVector(rn,.0005)).applyMatrix4(x.matrixWorld).sub(posed[i]));
   const cos=pn.normalize().dot(normal.normalize());
   stats.seen++;stats.minArea=Math.min(stats.minArea,ratio);stats.minimumOrientation=Math.min(stats.minimumOrientation,cos);
   if(ratio<thresholds.minAreaRatio)stats.areaBelow++;
   if(cos<thresholds.foldCos)stats.inverted++;
   if((cos<thresholds.foldCos||ratio<thresholds.minAreaRatio)&&stats.examples.length<8)stats.examples.push({triangle:k/3,ratio:round(ratio),cos:round(cos)});
  }
  if(stats.seen)rows[key]=stats;
  if(['neutral','open','grip','talk','blink'].includes(name))meshProof.push({material:key,vertices:posed.map(z=>z.toArray().map(x=>round(x,6))),indices:triangle});
 });
 const weldErrors=[...weld.values()].filter(x=>x.length>1).map(z=>Math.max(...z.map(q=>q.distanceTo(z[0]))));
 const seam={};
 for(const side of ['L','R']){
  const {palm,coat}=cuff[side],result=[];
  for(const [p,c] of palm){
   let distance=.026,best=null;
   for(const [s,t] of coat){const d=p.distanceTo(s);if(d<distance){best=t;distance=d;}}
   if(best)result.push({rest:distance,pose:c.distanceTo(best)});
  }
  seam[side]={matched:result.length,openSlackP95Mm:result.length?round(1000*q95(result.map(z=>z.pose-z.rest)),3):null};
 }
 const lipCenter=root.getObjectByName('Head').getWorldPosition(v());lipCenter.add(v(0,.115,.03));
 if(name==='talk')poseRef=positions;
 let blinkGeometry=null;
 if(name==='blink'&&poseRef){
  const before=poseRef['Skin — warm rose'],after=positions['Skin — warm rose'];let moved=0,peak=0;
  if(before&&after)for(let i=0;i<before.length;i++){const d=before[i].distanceTo(after[i]);if(d>1e-5)moved++;peak=Math.max(peak,d);}
  blinkGeometry={lidsResolved:portrait.lids.length,skinVerticesMoved:moved,maxMotionMm:round(peak*1000,3)};
 }
 const gripReach=rig.descriptors.map(d=>d.ds.slice(1).map(q=>Math.round(1000*q.joints.at(-1).bone.getWorldPosition(v()).distanceTo(d.h.getWorldPosition(v())))));
 samples[name]={gripReach,clip:scenario.clip,grip:scenario.grip,isSyntheticGripTest:name==='grip',triangles:rows,weldPairs:weldErrors.length,largestWeldOffsetMm:round(1000*Math.max(0,...weldErrors),3),weldAbove1Mm:weldErrors.filter(x=>x>thresholds.weldSlackM).length,seam,blinkGeometry};
 if(meshProof.length&&!process.env.MIRA_ONLY_GRIP)writeFileSync(resolve(out,name+'.json'),JSON.stringify({pose:name,pivots,head:lipCenter.toArray(),meshes:meshProof}));
}
const report={schema:1,sha256,thresholds,samples};
writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log(sha256,Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,{badTriangles:Object.values(v.triangles).reduce((a,t)=>a+t.inverted+t.areaBelow,0),seam:v.seam,weldMaxMm:v.largestWeldOffsetMm,blink:v.blinkGeometry}])));
