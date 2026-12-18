import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {createWorld as before} from './world-before-atlas.js';
import {createWorld as after} from './world.js';
import {atlasShot,atlasState,atlasTime,miraMark} from './atlas-shot.mjs';

const $=id=>document.getElementById(id);
const versions={
 old:{create:before,asset:new URL('./assets/mira-human.glb',import.meta.url).href,label:'Önce · İnsan Yüzü'},
 new:{create:after,asset:new URL('./assets/mira-atlas.glb',import.meta.url).href,label:'Sonra · Fener Provası'}
};

export function createAtlas(renderer){
 let isOpen=false,variant='new',view='harbor',requested=0,shown=null,origin=null,dirty=false,loadError=false;
 const camera=new T.PerspectiveCamera(39,1,.06,130);
 const loader=new GLTFLoader(),cached={};
 function sceneFor(key){
   if(cached[key])return cached[key];
   const item=versions[key], pending=(async()=>{
     const asset=await loader.loadAsync(item.asset);
     const scene=new T.Scene(),world=item.create(T,scene);
     if(world.ready)await world.ready;
     const actor=clone(asset.scene),mixer=new T.AnimationMixer(actor);
     actor.position.set(...miraMark);world.setContacts?.([actor.position]);actor.rotation.y=.47;actor.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
     const action=asset.animations.find(a=>a.name==='Idle');
     if(action)mixer.clipAction(action).play();
     scene.add(actor);
     // Identical small, unshadowed local bounce light on both scene versions.
     const bounce=new T.PointLight(0xffb886,3.4,3.5,2);
     bounce.position.set(-4.62,1.83,1.80);scene.add(bounce);
     const fill=new T.PointLight(0x9bc3cf,1.15,3.5,2);
     fill.position.set(-3.16,1.95,1.46);scene.add(fill);
     // Settle weather position/intensity without using wall time.
     for(let i=0;i<52;i++)world.update(atlasTime,1/30,atlasState);
     return {scene,world,mixer};
   })();
   cached[key]=pending.catch(err=>{delete cached[key];throw err;});
   return cached[key];
 }
 function controls(){
   document.querySelectorAll('[data-atlas-variant]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.atlasVariant===variant)));
   document.querySelectorAll('[data-atlas-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.atlasView===view)));
 }
 async function select(key){
   if(!versions[key])return;variant=key;controls();
   const token=++requested;loadError=false;
   $('atlasStatus').textContent='Sahne hazırlanıyor…';
   try{
      const result=await sceneFor(key);
      if(!isOpen||token!==requested)return;
      shown=result;dirty=true;
      $('atlasStatus').textContent=versions[key].label+' · Aynı kamera, poz ve yağmur anı';
   }catch(err){
      if(!isOpen||token!==requested)return;
      loadError=true;$('atlasStatus').textContent='Kıyas yüklenemedi; menüden oyuna dönebilirsin.';
   }
 }
 function open(button){
   if(isOpen)return;isOpen=true;origin=button;shown=null;view='harbor';
   $('splash').style.visibility='hidden';$('atlasView').hidden=false;$('atlasClose').focus({preventScroll:true});void select('new');
 }
 function close(){
   if(!isOpen)return;isOpen=false;requested++;shown=null;dirty=false;loadError=false;
   $('atlasView').hidden=true;$('splash').style.visibility='';origin?.focus({preventScroll:true});
 }
 let lastW=0,lastH=0;
 function render(w,h){
   if(!isOpen)return false;
   if(lastW!==w||lastH!==h){lastW=w;lastH=h;dirty=true;}
   if(!shown||loadError||!dirty)return true;
   const s=atlasShot(view,w/Math.max(1,h));
   camera.aspect=w/Math.max(1,h);camera.fov=s.fov;camera.updateProjectionMatrix();camera.position.set(...s.position);camera.lookAt(...s.focus);
   shown.mixer.setTime(s.pose);shown.world.update(atlasTime,0,atlasState);
   const e=renderer.toneMappingExposure;renderer.toneMappingExposure=s.exposure;
   renderer.render(shown.scene,camera);renderer.toneMappingExposure=e;dirty=false;
   return true;
 }
 document.querySelectorAll('[data-atlas-variant]').forEach(b=>b.onclick=()=>void select(b.dataset.atlasVariant));
 document.querySelectorAll('[data-atlas-view]').forEach(b=>b.onclick=()=>{view=b.dataset.atlasView;controls();dirty=true;});
 $('atlasClose').onclick=close;$('atlasStart').onclick=()=>open($('atlasStart'));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen){e.stopImmediatePropagation();close();}},true);
 return {open,render,get active(){return isOpen;}};
}
