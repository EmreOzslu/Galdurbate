import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {cabinLook} from './cabin-look.js';
import {wharfMaps} from './wharf-materials.js';
import {entry,cabinPath} from './cabin-layout.mjs';
import {cabinCues,cueRoute,closestCue,follow} from './cabin-cues.mjs';
import {bindCabinLampMaterials,createCabinProps} from './cabin-props.js';
import {cabinHands,CABIN_HAND_WINDOW,reachWeight} from './cabin-hands.js';
import {cabinAttention,cabinStep,turnToward,yawDelta,CABIN_PREP} from './cabin-motion.js';
const $=x=>document.getElementById(x);
const LAMP_LEVEL=13.2;
const IDLE='Tahtaya dokun · fener vanasına veya seyir defterine yaklaş';
export function createCabin(renderer,character,{step:onStep}={}){
 let state=null,isOpen=false,stage=null,waiting=null,mode='',origin=null,navigation=[],intent=null,friend=null,mixer=null,actions={},moving=false,showNote=false,warm=true,serial=0,framing=0,valveFraming=0,props,hands,attention,reach=null,stepMeters=0,stepSide=0,walkSpeed=0,linger=null;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const cam=new T.PerspectiveCamera(44,1,.06,35),floor=new T.Plane(new T.Vector3(0,1,0),0),hit=new T.Vector3(),ray=new T.Raycaster(),cursor=new T.Vector2(),project=new T.Vector3();
 const track=new T.Vector3(),aim=new T.Vector3(),closeCam=new T.Vector3(1.31,1.98,-.42),closeAim=new T.Vector3(-.24,1.02,-1.14),valveCam=new T.Vector3(-1.53,1.86,-.38),valveAim=new T.Vector3(-.92,1.17,-1.28),valveUniform={value:1},gripPoint=new T.Vector3(),watch=new T.Vector3();
 let lantern;
 function light(scene){
  const ambient=new T.HemisphereLight(0xa9bfcc,0x514233,.56);scene.add(ambient);
  lantern=new T.PointLight(0xffb468,LAMP_LEVEL,7.9,2);lantern.position.set(-1.49,1.85,-1.37);scene.add(lantern);
  const spill=new T.DirectionalLight(0xb2cad6,.97);spill.position.set(3.6,5.3,2.9);spill.castShadow=true;spill.shadow.mapSize.set(1024,1024);spill.shadow.camera.left=-3;spill.shadow.camera.right=3;spill.shadow.camera.top=3;spill.shadow.camera.bottom=-3;spill.shadow.bias=-.00037;spill.shadow.normalBias=.014;scene.add(spill);
  const cold=new T.PointLight(0x91b5d2,7.7,6.0,2);cold.position.set(1.59,1.55,.02);scene.add(cold);
  for(const [x,y,z,w] of [[.55,1.78,-1.76,5.1],[1.47,1.85,-.99,3.2]]){const key=new T.PointLight(0xffa25e,w,5,2);key.position.set(x,y,z);scene.add(key);}
 }
 function setMoving(on){
   if(moving===on)return;moving=on;if(!actions.Walk||!actions.Idle)return;
   const a=on?actions.Walk:actions.Idle,o=on?actions.Idle:actions.Walk;o.fadeOut(.13);a.reset().fadeIn(.13).play();
 }
 async function load(){
   if(stage)return stage;if(waiting)return waiting;
   waiting=Promise.all([new GLTFLoader().loadAsync(new URL('./assets/ferry-cabin.glb',import.meta.url).href),wharfMaps(T)]).then(([g,maps])=>{
    const s=new T.Scene();s.background=new T.Color(0x122027);s.fog=new T.FogExp2(0x1a2a32,.055);s.add(g.scene);
    bindCabinLampMaterials(cabinLook(g.scene,T,maps).lamps,T,valveUniform);props=createCabinProps(T,s);
    g.scene.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true;}});
    friend=clone(character.scene);mixer=new T.AnimationMixer(friend);hands=cabinHands(friend);attention=cabinAttention(friend);friend.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true;}});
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
   if(isOpen)return;const token=++serial;isOpen=true;mode=where;origin=button;showNote=false;warm=true;navigation=[];intent=null;reach=null;stepMeters=0;stepSide=0;walkSpeed=0;linger=null;hands?.restore();attention?.reset();state='loading';framing=0;valveFraming=0;
   if(where==='menu')$('splash').style.visibility='hidden';else $('panel').style.visibility='hidden';
   $('cabin').hidden=false;say('Vapurun kamarası hazırlanıyor…');sync();$('cabinExit').focus({preventScroll:true});
   try{await load();if(!isOpen||serial!==token)return;state='ready';friend.position.set(...entry);friend.rotation.y=Math.PI;setMoving(false);lantern.intensity=LAMP_LEVEL;valveUniform.value=1;props.reset();say(IDLE);sync();}
   catch(err){if(isOpen&&serial===token){state='error';say('Kamara modeli açılmadı; kapatıp güverteye dön.');sync();}}
 }
 function close(){
   if(!isOpen)return;++serial;isOpen=false;state=null;navigation=[];intent=null;reach=null;linger=null;walkSpeed=0;hands?.restore();attention?.reset();$('cabin').hidden=true;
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
 function reachProp(id){
   const p=friend.position,[x,,z]=cabinCues[id].world,heading=Math.atan2(x-p.x,z-p.z);setMoving(false);walkSpeed=0;
   if(reduced.matches){friend.rotation.y=heading;complete(id);return;}
   reach={id,t:0,prep:0,heading,committed:false};
   say(id==='valve'?'El pirinç vanaya uzanıyor…':'El defterin cildine uzanıyor…');
 }
 function interact(id){
   if(state!=='ready'||reach)return;
   const p=friend.position,path=cueRoute(p.x,p.z,id);
   if(!path){say('Masayı dolanarak geçide yaklaş.');return;}
   if(showNote&&id==='valve'){showNote=false;sync();}
   navigation=path;intent=id;linger=null;
   if(!path.length){intent=null;reachProp(id);}
   else say(cabinCues[id].label+' yakınında dur…');
 }
 function render(dt,w,h){
   if(!isOpen)return false;if(state!=='ready')return true;
   const p=friend.position,step=navigation[0],motion=!reduced.matches;
   if(step){
    const dx=step.x-p.x,dz=step.z-p.z,d=Math.hypot(dx,dz),heading=Math.atan2(dx,dz);
    const walk=cabinStep(walkSpeed,d,yawDelta(friend.rotation.y,heading),dt);
    let travelled=walk.distance;
    if(walk.done){
      travelled=d;p.x=step.x;p.z=step.z;navigation.shift();walkSpeed=0;
      if(!navigation.length){setMoving(false);if(intent){const id=intent;intent=null;reachProp(id);}}
    }else{
     walkSpeed=walk.speed;p.x+=walk.distance*dx/d;p.z+=walk.distance*dz/d;
     friend.rotation.y=turnToward(friend.rotation.y,heading,dt);
     setMoving(walk.distance>0);
     actions.Walk?.setEffectiveTimeScale(T.MathUtils.clamp(walkSpeed/.96,.40,2.05));
    }
    stepMeters+=travelled;if(stepMeters>=.49){stepMeters-=.49;onStep?.(stepSide);stepSide=1-stepSide;}
   }
   hands.restore();attention.restore();mixer.update(dt);
   let gaze=null,gain=0;
   if(reach){
    friend.rotation.y=motion?turnToward(friend.rotation.y,reach.heading,dt):reach.heading;
    if(Math.abs(yawDelta(friend.rotation.y,reach.heading))<.042){
      reach.prep+=dt;
      if(reach.prep>=CABIN_PREP)reach.t+=motion?Math.min(.10,dt):CABIN_HAND_WINDOW.end;
    }
    if(!reach.committed&&(reach.t>=CABIN_HAND_WINDOW.touch||!motion)){reach.committed=true;complete(reach.id);}
    gaze=watch.set(...cabinCues[reach.id].world);gain=.58;
    if(reach.t>=CABIN_HAND_WINDOW.end){linger={id:reach.id,time:.42};reach=null;}
   }else if(step){
    if(intent&&navigation.length<2&&Math.hypot(step.x-p.x,step.z-p.z)<.65){
     gaze=watch.set(...cabinCues[intent].world);gain=.51;
    }else {gaze=watch.set(step.x,1.50,step.z);gain=.65;}
   }else if(linger){
    gaze=watch.set(...cabinCues[linger.id].world);gain=.52*T.MathUtils.clamp(linger.time/.42,0,1);
    linger.time-=dt;if(linger.time<=0)linger=null;
   }
   if(motion)attention.update(gaze,gain,dt);else attention.reset();
   lantern.intensity=motion?follow(lantern.intensity,warm?LAMP_LEVEL:0,dt,7):warm?LAMP_LEVEL:0;
   valveUniform.value=lantern.intensity/LAMP_LEVEL;props.update(dt,showNote,warm,motion);
   if(reach&&motion)hands.update(props.grip(reach.id,gripPoint),reachWeight(reach.t),reach.id);
   framing=motion?follow(framing,showNote||reach?.id==='diary'?1:0,dt,10):0;
   valveFraming=motion?follow(valveFraming,reach?.id==='valve'?1:0,dt,11):0;
   cam.aspect=w/Math.max(1,h);cam.fov=(cam.aspect<.82?67:57)-framing*5-valveFraming*5;cam.updateProjectionMatrix();
   track.set(.41+p.x*.15,2.36,1.69);aim.set(-.21+p.x*.32,.79,-.62+p.z*.16);
   track.lerp(closeCam,framing).lerp(valveCam,valveFraming);aim.lerp(closeAim,framing).lerp(valveAim,valveFraming);
   cam.position.copy(track);cam.lookAt(aim);renderer.render(stage,cam);return true;
 }
 renderer.domElement.addEventListener('pointerup',e=>{
   if(!isOpen||state!=='ready'||e.button>0||reach)return;
   cursor.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);
   const cue=closestCue(cursor,at=>project.set(...at).project(cam),e.pointerType==='touch');
   if(cue){interact(cue);return;}
   ray.setFromCamera(cursor,cam);
   if(ray.ray.intersectPlane(floor,hit)&&cabinPath(friend.position.x,friend.position.z,hit.x,hit.z)){
    if(showNote){showNote=false;sync();}
    navigation=[{x:hit.x,z:hit.z}];intent=null;linger=null;say(IDLE);
   }
 });
 $('cabinExit').onclick=close;$('cabinStart').onclick=()=>void open('menu',$('cabinStart'));
 $('cabinLamp').onclick=()=>interact('valve');$('cabinNote').onclick=()=>interact('diary');
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen){e.stopImmediatePropagation();close();}},true);
 return {open,render,get active(){return isOpen;},get depth(){return isOpen&&state==='ready'?Math.max(0,Math.min(1,(1.48-friend.position.z)/1.65)):0;}};
}
