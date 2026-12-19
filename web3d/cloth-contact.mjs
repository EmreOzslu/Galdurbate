import {
  MeshPhysicalMaterial, MeshStandardMaterial, MeshDepthMaterial, RGBADepthPacking,
  Vector3, Matrix4, Float32BufferAttribute,
} from 'three';
import {prepareStrapContinuity} from './garment-layer.mjs';

const V=()=>new Vector3();
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=(a,b,n)=>{const x=clamp((n-a)/(b-a),0,1);return x*x*(3-2*x);};
const damp=(dt,k)=>1-Math.exp(-dt*k);
const span=V(),near=V(),difference=V(),fallbackL=new Vector3(1,0,0),fallbackR=new Vector3(-1,0,0);
const contactName='aVeyrClothContact';
const hemRadiusFor=name=>name==='Coat — navy waxed sailcloth'?.107:.085; // İzci shell only; Mira's cut needs the original clearance.

export function projectCapsule(p,a,b,r,push=fallbackL){
  span.copy(b).sub(a);
  const t=clamp(difference.copy(p).sub(a).dot(span)/Math.max(.000001,span.lengthSq()),0,1);
  near.copy(a).addScaledVector(span,t);
  const len=difference.copy(p).sub(near).length();
  if(len<r)p.copy(near).addScaledVector(len>.0001?difference.divideScalar(len):push,r);
  return p;
}

// Keep attachment rows and the cuffs still. The same packed buffer is shared by
// clones and color/depth shaders; the deformation receives per-actor uniforms.
function selectCloth(m,arms){
  const g=m.geometry;
  if(g.getAttribute(contactName))return;
  const pos=g.getAttribute('position'),ids=g.getAttribute('skinIndex'),w=g.getAttribute('skinWeight');
  if(!pos||!ids||!w)return;
  const [l0,l1,r0,r1]=arms.map(b=>m.skeleton.bones.indexOf(b));
  const out=new Float32Array(2*pos.count);
  for(let i=0;i<pos.count;i++){
    let l=0,r=0;
    for(let k=0;k<4;k++){
      const id=ids.getComponent(i,k), v=w.getComponent(i,k);
      if(id===l0||id===l1)l+=v;
      if(id===r0||id===r1)r+=v;
    }
    const y=pos.getY(i),arm=Math.max(l,r);
    out[2*i]=smooth(.55,.66,y)*(1-smooth(.86,1.012,y))*(1-smooth(.08,.5,arm));
    const sleeve=smooth(.34,.92,arm)*smooth(.965,1.035,y)*(1-smooth(1.305,1.455,y));
    out[2*i+1]=(l>r?1:-1)*sleeve;
  }
  g.setAttribute(contactName,new Float32BufferAttribute(out,2));
}
const operation=`
attribute vec2 ${contactName};
uniform vec3 uClothA0,uClothB0,uClothA1,uClothB1;
uniform vec3 uClothCenter,uClothTorsoX,uClothTorsoY,uClothTorsoZ;
uniform vec3 uClothFore0,uClothWrist0,uClothFore1,uClothWrist1;
uniform float uClothLength,uClothSwing,uClothSide,uClothHemRadius;
vec3 veyrKeepOutside(vec3 p, vec3 a, vec3 b, float r, vec3 fallbackDir){
  vec3 d=b-a;
  float s=clamp(dot(p-a,d)/max(dot(d,d),0.000001),0.,1.);
  vec3 n=p-a-d*s;
  float l2=dot(n,n);
  if(l2>=r*r)return p;
  float len=sqrt(l2);
  return p+(len>.0001?n/len:fallbackDir)*(r-len);
}
vec3 veyrSleeveTorso(vec3 p,float side,float strength){
  vec3 d=p-uClothCenter;
  float h=dot(d,uClothTorsoY);
  float taper=smoothstep(.05,uClothLength,h);
  float rx=mix(.116,.164,taper),rz=mix(.092,.109,taper);
  vec3 radial=vec3(dot(d,uClothTorsoX),h-clamp(h,.065,uClothLength*.91),dot(d,uClothTorsoZ));
  vec3 q=radial/vec3(rx,.078,rz);
  float l2=dot(q,q);
  if(l2>=1.)return p;
  float len=sqrt(l2);
  vec3 stepVec=len>.0001?
    (radial.x*uClothTorsoX+radial.y*uClothTorsoY+radial.z*uClothTorsoZ)*(1./len-1.):
    side*rx*uClothTorsoX;
  return p+stepVec*min(1.,.050/max(length(stepVec),.0001))*strength;
}
`;
const solve=`
#include <skinning_vertex>
float hem=aVeyrClothContact.x, sleeve=aVeyrClothContact.y;
if (hem>.002) {
  transformed.z+=hem*uClothSwing;
  transformed.x+=hem*uClothSide;
  float join=smoothstep(.015,.58,hem);
  if(join>.001){
    float radius=mix(.065,uClothHemRadius,join);
    vec3 q=veyrKeepOutside(transformed,uClothA0,uClothB0,radius,uClothTorsoX);
    q=veyrKeepOutside(q,uClothA1,uClothB1,radius,-uClothTorsoX);
    q=veyrKeepOutside(q,uClothA0,uClothB0,radius,uClothTorsoX);
    transformed=mix(transformed,q,join);
  }
}
if(abs(sleeve)>.006){
  float st=abs(sleeve),side=sign(sleeve);
  vec3 q=veyrSleeveTorso(transformed,side,st);
  vec3 a=side>0.?uClothFore1:uClothFore0;
  vec3 b=side>0.?uClothWrist1:uClothWrist0;
  vec3 sh=veyrKeepOutside(q,a,b,.053,side*uClothTorsoX)-q;
  q+=sh*min(1.,.027/max(length(sh),.0001))*st;
  transformed=veyrSleeveTorso(q,side,st*.65);
}
`;
function hooks(material,uniforms){
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader=operation+'\n'+s.vertexShader.replace('#include <skinning_vertex>',solve);
  };
  material.customProgramCacheKey=()=> 'veyr-cloth-contact-v3';
  return material;
}
const uniform=(value)=>({value});
const bonePos=(b,out,inv)=>out.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv);

export function prepareClothRig(root){
  const get=n=>root.getObjectByName(n);
  const hips=get('Hips'),thighs=['ThighL','ThighR'].map(get),knees=['ShinL','ShinR'].map(get);
  const arms=['UpperArmL','ForearmL','UpperArmR','ForearmR'].map(get),wrists=['HandL','HandR'].map(get);
  if(!hips||[...thighs,...knees,...arms,...wrists].some(b=>!b))return null;
  prepareStrapContinuity(root);
  const parts=[];
  root.traverse(m=>{
    const orig=m.material;
    if(!m.isSkinnedMesh||!orig?.isMeshStandardMaterial||!/(coat|waxed canvas|sailcloth|woven seam|weave backing)/i.test(orig.name))return;
    selectCloth(m,arms);
    if(!m.geometry.getAttribute(contactName))return;
    const physical=new MeshPhysicalMaterial(),defines=physical.defines;
    MeshStandardMaterial.prototype.copy.call(physical,orig);physical.defines=defines;
    // Preserve the existing waxed-fabric response and all original Standard parameters.
    physical.sheen=.20;physical.sheenRoughness=.77;physical.sheenColor.setHex(0xaebbb0);
    physical.clearcoat=.19;physical.clearcoatRoughness=.58;
    const u={
      uClothA0:uniform(V()),uClothB0:uniform(V()),uClothA1:uniform(V()),uClothB1:uniform(V()),
      uClothCenter:uniform(V()),uClothTorsoX:uniform(V()),uClothTorsoY:uniform(V()),uClothTorsoZ:uniform(V()),
      uClothFore0:uniform(V()),uClothWrist0:uniform(V()),uClothFore1:uniform(V()),uClothWrist1:uniform(V()),
      uClothLength:uniform(.5),uClothSwing:uniform(0),uClothSide:uniform(0),
      uClothHemRadius:uniform(hemRadiusFor(orig.name)),
    };
    m.material=hooks(physical,u);
    m.customDepthMaterial=hooks(new MeshDepthMaterial({
      depthPacking:RGBADepthPacking,side:orig.side,map:orig.map,alphaMap:orig.alphaMap,alphaTest:orig.alphaTest,
    }),u);
    parts.push({m,u,inv:new Matrix4()});
  });
  return {root,hips,thighs,knees,arms,wrists,parts,last:root.position.clone(),yaw:root.rotation.y,
    left:V(),right:V(),sx:0,sz:0,vx:0,vz:0,turn:0,primed:false};
}
export function updateClothRig(s,t,dt,{reduced=false,wind=.3}={}){
  if(!s||!s.parts.length)return;
  dt=clamp(dt||.016,.001,.065);
  const yaw=s.root.rotation.y,dx=s.root.position.x-s.last.x,dz=s.root.position.z-s.last.z;
  const jump=!s.primed||dx*dx+dz*dz>1;
  const deltaAngle=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw));
  s.last.copy(s.root.position);s.yaw=yaw;s.primed=true;
  if(jump||reduced){s.sx=s.sz=s.vx=s.vz=s.turn=0;}
  if(!jump&&!reduced){
    s.vx+=(clamp(dx/dt,-3,3)-s.vx)*damp(dt,7);
    s.vz+=(clamp(dz/dt,-3,3)-s.vz)*damp(dt,7);
    s.turn+=(clamp(deltaAngle/dt,-7,7)-s.turn)*damp(dt,10);
    const along=s.vx*Math.sin(yaw)+s.vz*Math.cos(yaw), lateral=s.vx*Math.cos(yaw)-s.vz*Math.sin(yaw);
    const x=clamp(.012*Math.sin(t*3.6+s.root.position.x*.13)*wind-lateral*.012-s.turn*.006,-.039,.039);
    const z=clamp(-Math.abs(along)*.024+.012*Math.sin(t*4.5+yaw)*wind,-.064,.013);
    s.sx+=(x-s.sx)*damp(dt,11);s.sz+=(z-s.sz)*damp(dt,8);
  }
  s.root.updateWorldMatrix(true,true);
  for(const {m,u,inv} of s.parts){
    inv.copy(m.matrixWorld).invert();
    bonePos(s.thighs[0],u.uClothA0.value,inv);bonePos(s.thighs[1],u.uClothA1.value,inv);
    bonePos(s.knees[0],u.uClothB0.value,inv);bonePos(s.knees[1],u.uClothB1.value,inv);
    bonePos(s.hips,u.uClothCenter.value,inv);
    bonePos(s.arms[0],s.left,inv);bonePos(s.arms[2],s.right,inv);
    const y=u.uClothTorsoY.value.copy(s.left).add(s.right).multiplyScalar(.5).sub(u.uClothCenter.value);
    u.uClothLength.value=Math.max(.28,y.length());y.normalize();
    const x=u.uClothTorsoX.value.copy(s.left).sub(s.right);
    x.addScaledVector(y,-x.dot(y)).normalize();u.uClothTorsoZ.value.crossVectors(x,y).normalize();
    bonePos(s.arms[1],u.uClothFore0.value,inv);bonePos(s.arms[3],u.uClothFore1.value,inv);
    bonePos(s.wrists[0],u.uClothWrist0.value,inv);bonePos(s.wrists[1],u.uClothWrist1.value,inv);
    u.uClothSwing.value=s.sz;u.uClothSide.value=s.sx;
  }
}
