import {installWharfWood} from './wharf-materials.js';
// Material-only cabin lookdev: no added meshes or texture requests.
export function cabinLook(root,T,maps){
 const wood=new Set(),lamps=new Set();
 root.traverse(o=>{
   if(!o.isMesh)return;
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
     if(!m?.isMeshStandardMaterial)continue;
     if(/Vapor lamp diffuser/i.test(m.name)){lamps.add(m);m.emissive.setHex(0xffa769);m.emissiveIntensity=Math.max(.60,m.emissiveIntensity);continue;}
     if(wood.has(m)||!/(?:wood|oak|timber|teak)/i.test(m.name))continue;
     wood.add(m);
     const tint=/teak/.test(m.name.toLowerCase())?0xe3c194:/dark|charred/.test(m.name.toLowerCase())?0xbca898:0xf0d3ad;
     if(installWharfWood(T,maps,m,{interior:true,tint}))continue;
     m.onBeforeCompile=sh=>{
       sh.vertexShader='varying vec3 vCabinPos; varying vec3 vCabinAxis;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCabinPos=(modelMatrix*vec4(position,1.)).xyz; vCabinAxis=abs(normalize(mat3(modelMatrix)*normal));');
       sh.fragmentShader='varying vec3 vCabinPos; varying vec3 vCabinAxis;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float wall=smoothstep(.33,.74,vCabinAxis.y);
 float back=smoothstep(.3,.72,vCabinAxis.z);
 vec2 grain=mix(vec2(vCabinPos.y,mix(vCabinPos.z,vCabinPos.x,back)),vCabinPos.xz,wall);
 float d=grain.x*139.+3.4*sin(grain.y*1.36+grain.x*12.)+1.4*sin(grain.y*8.2+grain.x*5.);
 float g=.82+.14*cos(d)+.085*sin(d*.34+grain.x*88.);
 float seam=.89+.09*sin(grain.x*25.1+floor(grain.x*9.)*.41);
 float damp=1.-.23*wall*smoothstep(.37,1.6,vCabinPos.z)*(1.-smoothstep(.7,1.5,abs(vCabinPos.x)));
 diffuseColor.rgb*=clamp(g*seam*damp+.15,.53,1.21);
 `);
     };
     m.customProgramCacheKey=()=> 'veyr-cabin-wood-v1';
   }
 });
 return {wood:wood.size,lamps:[...lamps]};
}
