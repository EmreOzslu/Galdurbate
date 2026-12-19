import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AnimationMixer, Vector3, Ray} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareClothRig,updateClothRig,projectCapsule} from '../web3d/cloth-contact.mjs';

globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=(a,b,n)=>{const x=clamp((n-a)/(b-a),0,1);return x*x*(3-2*x);};
const v=(x=0,y=0,z=0)=>new Vector3(x,y,z);
async function rig(name){
  const b=readFileSync(new URL('../web3d/assets/'+name+'.glb',import.meta.url));
  return await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
}
const val=(u,n)=>u['uCloth'+n].value;
function torsoCoordinates(p,u){
  const d=p.clone().sub(val(u,'Center')),Y=val(u,'TorsoY'),h=d.dot(Y),len=val(u,'Length'),st=smooth(.05,len,h);
  const rx=.116+(.164-.116)*st,rz=.092+(.109-.092)*st,radial=v(d.dot(val(u,'TorsoX')),h-clamp(h,.065,len*.91),d.dot(val(u,'TorsoZ')));
  return {radial,length:Math.hypot(radial.x/rx,radial.y/.078,radial.z/rz),rx};
}
function torso(p,u,side,st){
  const {radial,length,rx}=torsoCoordinates(p,u);
  if(length>=1)return p;
  const X=val(u,'TorsoX'),Y=val(u,'TorsoY'),Z=val(u,'TorsoZ');
  const d=length>.0001?X.clone().multiplyScalar(radial.x).addScaledVector(Y,radial.y).addScaledVector(Z,radial.z).multiplyScalar(1/length-1):X.clone().multiplyScalar(side*rx);
  return p.addScaledVector(d,Math.min(1,.050/Math.max(d.length(),.0001))*st);
}
function deform(p,hem,sleeve,u){
  const X=val(u,'TorsoX'),neg=X.clone().negate();
  if(hem>.002){
    p.z+=hem*val(u,'Swing');p.x+=hem*val(u,'Side');
    const join=smooth(.015,.58,hem);
    if(join>.001){
      const end=CAP,r=.065+(end-.065)*join,q=p.clone();
      projectCapsule(q,val(u,'A0'),val(u,'B0'),r,X);
      projectCapsule(q,val(u,'A1'),val(u,'B1'),r,neg);
      projectCapsule(q,val(u,'A0'),val(u,'B0'),r,X);
      p.lerp(q,join);
    }
  }
  if(Math.abs(sleeve)>.006){
    const st=Math.abs(sleeve),side=Math.sign(sleeve),opp=side>0?'1':'0';
    torso(p,u,side,st);
    const sh=projectCapsule(p.clone(),val(u,'Fore'+opp),val(u,'Wrist'+opp),.053,side>0?X:neg).sub(p);
    p.addScaledVector(sh,Math.min(1,.027/Math.max(sh.length(),.0001))*st);
    torso(p,u,side,st*.65);
  }
  return p;
}
let CAP=.085;
const ray=new Ray(),hit=v(),dir=v();
function geom(mesh,solve=false,u=null){
 const at=mesh.geometry.getAttribute('position'),i=mesh.geometry.index,n=i?.count??at.count,m=mesh.geometry.getAttribute('aVeyrClothContact');
 const pos=Array.from({length:at.count},(_,j)=>{
  const p=mesh.applyBoneTransform(j,v().fromBufferAttribute(at,j));
  if(solve)deform(p,m.getX(j),m.getY(j),u);
  return p.applyMatrix4(mesh.matrixWorld);
 });
 const t=[];
 for(let j=0;j<n;j+=3){
  const ids=[j,j+1,j+2].map(x=>i?i.getX(x):x);
  if(m&&!ids.some(x=>m.getX(x)>.58))continue;
  const p=ids.map(x=>pos[x]);const bb=['x','y','z'].flatMap(k=>[Math.min(...p.map(v=>v[k])),Math.max(...p.map(v=>v[k]))]);t.push({p,bb});
 }
 return t;
}
function edge(a,b,t){
 dir.copy(b).sub(a);
 const length=dir.length();if(length<1e-8)return false;
 ray.set(a,dir.divideScalar(length));if(!ray.intersectTriangle(...t,false,hit))return false;
 const tA=a.distanceTo(hit);return tA>1e-5&&tA<length-1e-5;
}
function crossed(A,B){
 const lhs=A.bb,rhs=B.bb;
 for(let k=0;k<6;k+=2)if(lhs[k+1]<rhs[k]||rhs[k+1]<lhs[k])return false;
 return A.p.some((p,i)=>edge(p,A.p[(i+1)%3],B.p))||B.p.some((p,i)=>edge(p,B.p[(i+1)%3],A.p));
}
for(const name of ['izci-form','mira-veyrliman']){
 const {scene,animations}=await rig(name),s=prepareClothRig(scene),mixer=new AnimationMixer(scene);
 const legs=[];scene.traverse(m=>{if(m.isSkinnedMesh&&/trousers/i.test(m.material?.name))legs.push(m);});
 const rows=[];
 for(const clip of animations.filter(c=>['Idle','Talk','Gesture','Guard','Walk'].includes(c.name))){
  const a=mixer.clipAction(clip).reset().play();let pre=0,base=0,post=0, maxChange=0;
  for(let i=0;i<24;i++){
   a.time=clip.duration*(i+.13)/24;mixer.update(0);scene.rotation.y+=.035;scene.position.x+=clip.name==='Walk'?.025:0;updateClothRig(s,i/60,1/60,{reduced:i%2===0,wind:.65});
   const L=legs.flatMap(m=>geom(m));
   for(const {m,u} of s.parts){
    pre+=geom(m).reduce((n,t)=>n+Number(L.some(q=>crossed(t,q))),0);
    CAP=.085;const ref=geom(m,true,u);CAP=val(u,'HemRadius');const cand=geom(m,true,u);
    base+=ref.reduce((n,t)=>n+Number(L.some(q=>crossed(t,q))),0);
    post+=cand.reduce((n,t)=>n+Number(L.some(q=>crossed(t,q))),0);
    for(let j=0;j<ref.length;j++)for(let k=0;k<3;k++)maxChange=Math.max(maxChange,ref[j].p[k].distanceTo(cand[j].p[k]));
   }
  }
  a.stop();assert.ok(post<=base,JSON.stringify({clip:clip.name,name,base,post}));assert.ok(maxChange<.032,maxChange);rows.push({clip:clip.name,pre,base,post,maxChange});
 }
 if(name==='izci-form')assert.ok(rows.reduce((a,r)=>a+r.post,0)<rows.reduce((a,r)=>a+r.base,0));
 else assert.ok(rows.every(x=>x.base===x.post&&x.maxChange===0));
 console.log(JSON.stringify({name,tolerance:'strict segment penetration >1e-5 from vertices; not solid, not on-screen pixels',rows}));
}
