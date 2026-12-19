import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {prepareScoutPosture,restoreScoutPosture,applyScoutPosture} from './scout-posture.mjs';
import {splitView,cameraPose,clipForMode} from './compare.mjs';
const $=id=>document.getElementById(id),cache=new Map(),loader=new GLTFLoader();
const assets={
 mira:[new URL('./assets/mira-atlas.glb',import.meta.url).href,new URL('./assets/mira-sculpt.glb',import.meta.url).href],
 izci:[new URL('./assets/izci-human.glb',import.meta.url).href,new URL('./assets/izci-posture.glb',import.meta.url).href],
};
export function createComparison(renderer){
 let active=false,dialogOwner=null,mode=new URLSearchParams(location.search).get('izci')==='1'?'listen':'face',figure=new URLSearchParams(location.search).get('izci')==='1'?'izci':'mira',pair=[],yaw=0,request=0;
 let camera=new T.PerspectiveCamera(34,1,.03,12);
 const env=new T.Scene(); env.background=new T.Color(0x273034);
 const hemi=new T.HemisphereLight(0xeff8ff,0x526064,2.12);env.add(hemi);
 const key=new T.DirectionalLight(0xffe8d4,2.04);key.position.set(-2,3,4);env.add(key);
 const fill=new T.DirectionalLight(0xaed8f1,.77);fill.position.set(2,2,2);env.add(fill);
 const rim=new T.DirectionalLight(0xc8e4fa,.96);rim.position.set(0,3,-2);env.add(rim);
 const base=new T.Mesh(new T.CircleGeometry(2.8,48),new T.MeshStandardMaterial({color:0x344045,roughness:.87}));
 base.rotation.x=-Math.PI/2;base.position.y=-.015;env.add(base);
 function setClips(){
  for(const r of pair){r.mixer.stopAllAction();const action=r.clips[clipForMode(mode)]||r.clips.Idle;r.action=action;r.action?.reset().play();}
  document.querySelectorAll('[data-compare-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.compareView===mode)));
 }
 async function choose(who){
  if(!assets[who])return;figure=who;const id=++request;
  document.querySelectorAll('[data-compare-person]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.comparePerson===figure)));
  $('compareStatus').textContent='İki kaynak ağ yükleniyor…';
 const labels=document.querySelectorAll('.compare-labels span');
 [labels[0].textContent,labels[1].textContent]=who==='mira'?['Önce · Mevcut Mira','Sonra · Yeni Mira']:['Önce · Mevcut İzci','Sonra · Yeni İzci'];

  let models;
  try{models=await Promise.all(assets[who].map(url=>{if(!cache.has(url))cache.set(url,loader.loadAsync(url).catch(e=>{cache.delete(url);throw e;}));return cache.get(url);}));}
  catch(e){if(request===id)$('compareStatus').textContent='Karakter ağı yüklenemedi. Oyun çalışmaya devam ediyor.';return;}
  if(!active||id!==request)return;
  for(const r of pair){r.mixer.stopAllAction();r.mixer.uncacheRoot(r.object);env.remove(r.object);}
  pair=models.map((m,i)=>{const object=clone(m.scene),mixer=new T.AnimationMixer(object),clips={};m.animations.forEach(c=>clips[c.name]=mixer.clipAction(c));env.add(object);return {object,mixer,clips,posture:who==='izci'&&i===1?prepareScoutPosture(object):null};});
  setClips();$('compareStatus').textContent='Aynı hareket · aynı lens · aynı ışık';
 }
 function open(origin){if(active)return;active=true;dialogOwner=origin;$('compare').hidden=false;$('splash').style.visibility='hidden';$('compareExit').focus({preventScroll:true});void choose(figure);}
 function close(){if(!active)return;active=false;request++;$('splash').style.visibility='';$('compare').hidden=true;dialogOwner?.focus({preventScroll:true});}
 function render(dt,w,h){
  if(!active)return false;
  renderer.setScissorTest(true);
  yaw=mode==='profile'?1.24:mode==='listen'?.55:0;
  for(const r of pair){r.object.rotation.y=yaw;restoreScoutPosture(r.posture);const t=Math.max(0,Math.min(.05,dt));r.mixer.update(t);applyScoutPosture(r.posture,t,{listening:mode==='listen',speed:mode==='full'?1.5:0,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches});}
  const oldExposure=renderer.toneMappingExposure;
  renderer.toneMappingExposure=.92;
  splitView(w,h).forEach(([x,y,vw,vh],i)=>{
   renderer.setViewport(x,y,vw,vh);renderer.setScissor(x,y,vw,vh);
   const p=cameraPose(vw,vh,mode);camera.aspect=p.aspect;camera.fov=p.fov;camera.updateProjectionMatrix();
   camera.position.set(.075,p.height+.025,p.dist);camera.lookAt(0,p.height,0);
   for(let j=0;j<pair.length;j++)pair[j].object.visible=j===i;
   renderer.render(env,camera);
  });
  renderer.toneMappingExposure=oldExposure;renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);
  return true;
 }
 document.querySelectorAll('[data-compare-view]').forEach(b=>b.onclick=()=>{mode=b.dataset.compareView;setClips();});
 document.querySelectorAll('[data-compare-person]').forEach(b=>b.onclick=()=>void choose(b.dataset.comparePerson));
 $('compareExit').onclick=close;$('compareStart').onclick=()=>open($('compareStart'));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.stopImmediatePropagation();close();}},true);
 return {render,open,close,get active(){return active;}};
}
