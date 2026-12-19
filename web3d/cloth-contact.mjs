import {MeshPhysicalMaterial,MeshDepthMaterial,RGBADepthPacking,Vector3,Matrix4,Color} from 'three';
const V=()=>new Vector3();
const damp=(dt,k)=>1-Math.exp(-dt*k);
const span=V(),near=V(),difference=V();
export function projectCapsule(p,a,b,r,push=new Vector3(1,0,0)){
 span.copy(b).sub(a);const den=Math.max(.000001,span.lengthSq());
 const t=Math.max(0,Math.min(1,difference.copy(p).sub(a).dot(span)/den));
 near.copy(a).addScaledVector(span,t);difference.copy(p).sub(near);
 const n=difference.length();if(n<r)p.copy(near).addScaledVector(n>.0001?difference.divideScalar(n):push,r);
 return p;
}
const operation=`
uniform vec3 uClothA0,uClothB0,uClothA1,uClothB1;
uniform float uClothSwing,uClothSide;
vec3 veyrKeepOutside(vec3 p,vec3 a,vec3 b,float r,vec3 fallbackDir){
  vec3 d=b-a;float s=clamp(dot(p-a,d)/max(dot(d,d),0.000001),0.,1.);
  vec3 n=p-a-d*s;float len=length(n);
  return p+(len>.0001?n/len:fallbackDir)*max(r-len,0.);
}
`;
const solve=`
#include <skinning_vertex>
float hem=smoothstep(.55,.68,position.y)*(1.-smoothstep(.82,1.022,position.y));
if (hem>.002) {
  transformed.z+=hem*uClothSwing;
  transformed.x+=hem*uClothSide;
  vec3 q=transformed;
  q=veyrKeepOutside(q,uClothA0,uClothB0,.084,vec3(1.,0.,0.));
  q=veyrKeepOutside(q,uClothA1,uClothB1,.084,vec3(-1.,0.,0.));
  q=veyrKeepOutside(q,uClothA0,uClothB0,.084,vec3(1.,0.,0.));
  transformed=mix(transformed,q,smoothstep(0.01,0.42,hem));
}
`;
function hooks(material,uniforms){
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms);
  s.vertexShader=operation+'\n'+s.vertexShader.replace('#include <skinning_vertex>',solve);
 };
 material.customProgramCacheKey=()=> 'veyr-cloth-capsule-v1';
 return material;
}
export function prepareClothRig(root){
 const thighs=['ThighL','ThighR'].map(n=>root.getObjectByName(n));
 const knees=['ShinL','ShinR'].map(n=>root.getObjectByName(n));
 if([...thighs,...knees].some(b=>!b))return null;
 const parts=[];
 root.traverse(m=>{
  const orig=m.material;
  if(!m.isSkinnedMesh||!orig?.isMeshStandardMaterial||!/(coat|waxed canvas|sailcloth|woven seam|weave backing)/i.test(orig.name))return;
  const physical=new MeshPhysicalMaterial({
   color:orig.color,map:orig.map,roughness:orig.roughness,roughnessMap:orig.roughnessMap,metalness:orig.metalness,
   metalnessMap:orig.metalnessMap,vertexColors:orig.vertexColors,normalMap:orig.normalMap,side:orig.side,
   name:orig.name,sheen:.20,sheenRoughness:.77,sheenColor:new Color(0xaebbb0),clearcoat:.19,clearcoatRoughness:.58
  });
  const u={uClothA0:{value:V()},uClothB0:{value:V()},uClothA1:{value:V()},uClothB1:{value:V()},uClothSwing:{value:0},uClothSide:{value:0}};
  m.material=hooks(physical,u);
  m.customDepthMaterial=hooks(new MeshDepthMaterial({depthPacking:RGBADepthPacking,side:orig.side}),u);
  parts.push({m,u,inv:new Matrix4()});
 });
 return {root,thighs,knees,parts,last:root.position.clone(),sx:0,sz:0,vx:0,vz:0,acc:0};
}
export function updateClothRig(s,t,dt,{reduced=false,wind=.3}={}){
 if(!s||!s.parts.length)return;
 dt=Math.max(.001,Math.min(.065,dt||.016));
 const velocityX=Math.max(-3,Math.min(3,(s.root.position.x-s.last.x)/dt));
 const velocityZ=Math.max(-3,Math.min(3,(s.root.position.z-s.last.z)/dt));
 s.last.copy(s.root.position);s.vx+=(velocityX-s.vx)*damp(dt,7);s.vz+=(velocityZ-s.vz)*damp(dt,7);
 const yaw=s.root.rotation.y,along=s.vx*Math.sin(yaw)+s.vz*Math.cos(yaw),lateral=s.vx*Math.cos(yaw)-s.vz*Math.sin(yaw);
 const x=reduced?0:.012*Math.sin(t*3.6+s.root.position.x*.13)*wind-lateral*.012;
 const z=reduced?0:-Math.abs(along)*.027+.012*Math.sin(t*4.5+yaw)*wind;
 s.sx+=(x-s.sx)*damp(dt,11);s.sz+=(z-s.sz)*damp(dt,8);
 s.root.updateWorldMatrix(true,true);
 for(const {m,u,inv} of s.parts){
  inv.copy(m.matrixWorld).invert();
  s.thighs[0].getWorldPosition(u.uClothA0.value).applyMatrix4(inv);
  s.thighs[1].getWorldPosition(u.uClothA1.value).applyMatrix4(inv);
  s.knees[0].getWorldPosition(u.uClothB0.value).applyMatrix4(inv);
  s.knees[1].getWorldPosition(u.uClothB1.value).applyMatrix4(inv);
  u.uClothSwing.value=s.sz;u.uClothSide.value=s.sx;
 }
}
