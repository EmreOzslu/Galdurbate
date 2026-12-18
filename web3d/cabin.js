import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {cabinLook} from './cabin-look.js';
import {entry,cabinPath} from './cabin-layout.mjs';
import {cabinCues,cueRoute,closestCue,follow} from './cabin-cues.mjs';
import {bindCabinLampMaterials,createCabinProps} from './cabin-props.js';
const $=x=>document.getElementById(x);
const IDLE='Tahtaya dokun · fener vanasına veya seyir defterine yaklaş';
export function createCabin(renderer,character){
 let state=null,isOpen=false,stage=null,waiting=null,mode='',origin=null,navigation=[],intent=null,friend=null,mixer=null,actions={},moving=false,showNote=false,warm=true,serial=0,framing=0,props;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const cam=new T.PerspectiveCamera(44,1,.06,35),floor=new T.Plane(new T.Vector3(0,1,0),0),hit=new T.Vector3(),ray=new T.Raycaster(),cursor=new T.Vector2(),project=new T.Vector3();
 const track=new T.Vector3(),aim=new T.Vector3(),closeCam=new T.Vector3(.45,2.16,1.22),closeAim=new T.Vector3(-.15,.90,-1.10),valveUniform={value:1};
 let lantern;
 function light(scene){
  const ambient=new T.HemisphereLight(0xa8c3d2,0x77634e,.73);scene.add(ambient);
  lantern=new T.PointLight(0xffb468,17,9,2);lantern.position.set(-1.49,1.85,-1.37);scene.add(lantern);
  const spill=new T.DirectionalLight(0xabcce8,1.80);spill.position.set(3.6,5.3,2.9);spill.castShadow=true;spill.shadow.mapSize.set(1024,1024);spill.shadow.camera.left=-3;spill.shadow.camera.right=3;spill.shadow.camera.top=3;spill.shadow.camera.bottom=-3;spill.shadow.bias=-.00037;spill.shadow.normalBias=.014;scene.add(spill);
  const cold=new T.PointLight(0x87b9d7,11.4,7,2);cold.position.set(1.59,1.55,.02);scene.add(cold);
  for(const [x,y,z,w] of [[.55,1.78,-1.76,6.8],[1.47,1.85,-.99,4.6]]){const key=new T.PointLight(0xffa25e,w,5,2);key.position.set(x,y,z);scene.add(key);}
 }
 function setMoving(on){
   if(moving===on)return;moving=on;if(!actions.Walk||!actions.Idle)return;
   const a=on?actions.Walk:actions.Idle,o=on?actions.Idle:actions.Walk;o.fadeOut(.13);a.reset().fadeIn(.13).play();
 }
 async function load(){
   if(stage)return stage;if(waiting)return waiting;
   waiting=new GLTFLoader().loadAsync(new URL('./assets/ferry-cabin.glb',import.meta.url).href).then(g=>{
    const s=new T.Scene();s.background=new T.Color(0x122027);s.fog=new T.FogExp2(0x1a2a32,.055);s.add(g.scene);
    bindCabinLampMaterials(cabinLook(g.scene,T).lamps,T,valveUniform);props=createCabinProps(T,s);
    g.scene.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true;}});
    friend=clone(character.scene);mixer=new T.AnimationMixer(friend);friend.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true;}});
    for(const a of character.animations)actions[a.name]=mixer.clipAction(a);
    actions.Idle?.play();s.add(friend);light(s);stage=s;return s;
   }).finally(()=>waiting=null);return waiting;
 }
 function say(text){$('cabinStatus').textContent=text;}
 function sync(){
  const lamp=$('cabinLamp'),note=$('cabinNote');
  lamp.textContent=warm?'Fener · Açık':'Fener · Kapalı';
  lamp.setAttribute('aria-pressed',String(warm));lamp.disabled=state!=='ready';
  note.textContent=showNote?'Defteri kapat':'Seyir defteri';note.setAttribute('aria-expanded',String(showNote));
  note.setAttribute('aria-controls','cabinNoteText');note.disabled=state!=='ready';$('cabinNoteText').hidden=!showNote;
 }
 async function open(where,button){
   if(isOpen)return;const token=++serial;isOpen=true;mode=where;origin=button;showNote=false;warm=true;navigation=[];intent=null;state='loading';framing=0;
   if(where==='menu')$('splash').style.visibility='hidden';else $('panel').style.visibility='hidden';
   $('cabin').hidden=false;say('Vapurun kamarası hazırlanıyor…');sync();$('cabinExit').focus({preventScroll:true});
   try{await load();if(!isOpen||serial!==token)return;state='ready';friend.position.set(...entry);friend.rotation.y=Math.PI;setMoving(false);lantern.intensity=17;valveUniform.value=1;props.reset();say(IDLE);sync();}
   catch(err){if(isOpen&&serial===token){state='error';say('Kamara modeli açılmadı; kapatıp güverteye dön.');sync();}}
 }
 function close(){
   if(!isOpen)return;++serial;isOpen=false;state=null;navigation=[];intent=null;$('cabin').hidden=true;
   if(mode==='menu')$('splash').style.visibility='';else $('panel').style.visibility='';
   origin?.focus({preventScroll:true});
 }
 function complete(id){
   if(id==='valve'){
    warm=!warm;
    say(warm?'Pirinç vana döndü · fener yeniden yandı':'Pirinç vana döndü · sol fener söndü');
   }else{
    showNote=!showNote;say(showNote?'Seyir defteri açıldı · masadaki kayıt':'Seyir defteri kapandı');
   }
   sync();
 }
 function interact(id){
   if(state!=='ready')return;
   const p=friend.position,[x,,z]=cabinCues[id].world,path=cueRoute(p.x,p.z,id);
   if(!path){say('Masayı dolanarak geçide yaklaş.');return;}
   if(showNote&&id==='valve'){showNote=false;sync();}
   navigation=path;intent=id;
   if(!path.length){intent=null;friend.rotation.y=Math.atan2(x-p.x,z-p.z);setMoving(false);complete(id);}
   else say(cabinCues[id].label+' yakınında dur…');
 }
 function render(dt,w,h){
   if(!isOpen)return false;if(state!=='ready')return true;
   const p=friend.position,step=navigation[0];
   if(step){
    const dx=step.x-p.x,dz=step.z-p.z,d=Math.hypot(dx,dz);
    if(d<.045){
      navigation.shift();if(!navigation.length){setMoving(false);if(intent){const id=intent;intent=null;const [x,,z]=cabinCues[id].world;friend.rotation.y=Math.atan2(x-p.x,z-p.z);complete(id);}}
    }else{
     const speed=Math.min(d,2.1*dt);p.x+=speed*dx/d;p.z+=speed*dz/d;
     const heading=Math.atan2(dx,dz);friend.rotation.y+=Math.atan2(Math.sin(heading-friend.rotation.y),Math.cos(heading-friend.rotation.y))*Math.min(1,dt*10);
     setMoving(true);
    }
   }
   mixer.update(dt);
   const motion=!reduced.matches;
   lantern.intensity=motion?follow(lantern.intensity,warm?17:0,dt,7):warm?17:0;
   valveUniform.value=lantern.intensity/17;props.update(dt,showNote,warm,motion);
   framing=motion?follow(framing,showNote?1:0,dt,5):0;
   cam.aspect=w/Math.max(1,h);cam.fov=(cam.aspect<.82?67:57)-framing*5;cam.updateProjectionMatrix();
   track.set(.41+p.x*.15,2.36,1.69);aim.set(-.21+p.x*.32,.79,-.62+p.z*.16);
   track.lerp(closeCam,framing);aim.lerp(closeAim,framing);
   cam.position.copy(track);cam.lookAt(aim);renderer.render(stage,cam);return true;
 }
 renderer.domElement.addEventListener('pointerup',e=>{
   if(!isOpen||state!=='ready'||e.button>0)return;
   cursor.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);
   const cue=closestCue(cursor,at=>project.set(...at).project(cam),e.pointerType==='touch');
   if(cue){interact(cue);return;}
   ray.setFromCamera(cursor,cam);
   if(ray.ray.intersectPlane(floor,hit)&&cabinPath(friend.position.x,friend.position.z,hit.x,hit.z)){
    if(showNote){showNote=false;sync();}
    navigation=[{x:hit.x,z:hit.z}];intent=null;say(IDLE);
   }
 });
 $('cabinExit').onclick=close;$('cabinStart').onclick=()=>void open('menu',$('cabinStart'));
 $('cabinLamp').onclick=()=>interact('valve');$('cabinNote').onclick=()=>interact('diary');
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen){e.stopImmediatePropagation();close();}},true);
 return {open,render,get active(){return isOpen;}};
}
