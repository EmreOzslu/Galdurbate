import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {cabinLook} from './cabin-look.js';
import {entry,cabinPath} from './cabin-layout.mjs';
const $=x=>document.getElementById(x);
export function createCabin(renderer,character,sound){
 let floorDistance=0,leftFoot=false,lastAspect=null;
 let state=null,isOpen=false,stage=null,waiting=null,mode='',origin=null,navigation=null,friend=null,mixer=null,actions={},moving=false,showNote=false,warm=true;
 const cam=new T.PerspectiveCamera(44,1,.06,35),floor=new T.Plane(new T.Vector3(0,1,0),0),hit=new T.Vector3(),ray=new T.Raycaster(),cursor=new T.Vector2();
 const track=new T.Vector3(),aim=new T.Vector3();
 let lantern,lamps=[];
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
    const s=new T.Scene();s.background=new T.Color(0x122027);s.fog=new T.FogExp2(0x1a2a32,.055);s.add(g.scene);lamps=cabinLook(g.scene,T).lamps;
    g.scene.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true;}});
    friend=clone(character.scene);mixer=new T.AnimationMixer(friend);friend.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true;}});
    for(const a of character.animations)actions[a.name]=mixer.clipAction(a);
    actions.Idle?.play();s.add(friend);light(s);stage=s;return s;
   }).finally(()=>waiting=null);return waiting;
 }
 function sync(){$('cabinLamp').textContent=warm?'Fener · Açık':'Fener · Kapalı';$('cabinLamp').setAttribute('aria-pressed',String(warm));$('cabinLamp').disabled=!stage;
  $('cabinNote').disabled=!stage;$('cabinNoteText').hidden=!showNote;}
 async function open(where,button){
   if(isOpen)return;isOpen=true;floorDistance=0;leftFoot=false;sound?.setCabin(true);sound?.begin();mode=where;origin=button;showNote=false;warm=true;navigation=null;state='loading';
   if(where==='menu')$('splash').style.visibility='hidden';else $('panel').style.visibility='hidden';
   $('cabin').hidden=false;$('cabinStatus').textContent='Vapurun kamarası hazırlanıyor…';sync();$('cabinExit').focus({preventScroll:true});
   try{await load();if(!isOpen)return;state='ready';friend.position.set(...entry);friend.rotation.y=Math.PI;setMoving(false);lantern.intensity=17;$('cabinStatus').textContent='Tahtaya dokun · masaya veya pencereye yaklaş';sync();}
   catch(err){if(isOpen){state='error';$('cabinStatus').textContent='Kamara modeli açılmadı; kapatıp güverteye dön.';}}
 }
 function close(){
   if(!isOpen)return;isOpen=false;sound?.setCabin(false);state=null;navigation=null;$('cabin').hidden=true;
   if(mode==='menu')$('splash').style.visibility='';else $('panel').style.visibility='';
   origin?.focus({preventScroll:true});
 }
 function render(dt,w,h){
   if(!isOpen)return false;sound?.ambience(performance.now()/1000,.43,showNote,true);if(state!=='ready')return true;
   const p=friend.position;
   if(navigation){const dx=navigation.x-p.x,dz=navigation.z-p.z,d=Math.hypot(dx,dz);if(d<.045){navigation=null;setMoving(false);}else{
     const speed=Math.min(d,2.1*dt);floorDistance+=speed;if(floorDistance>=.61){floorDistance-=.61;leftFoot=!leftFoot;sound?.step(true,leftFoot?-.12:.12);}p.x+=speed*dx/d;p.z+=speed*dz/d;friend.rotation.y+=Math.atan2(Math.sin(Math.atan2(dx,dz)-friend.rotation.y),Math.cos(Math.atan2(dx,dz)-friend.rotation.y))*Math.min(1,dt*10);setMoving(true);
   }}
   mixer.update(dt);lantern.intensity+=((warm?17:0)-lantern.intensity)*Math.min(1,dt*7);
   const aspect=w/Math.max(1,h);if(aspect!==lastAspect){lastAspect=cam.aspect=aspect;cam.fov=aspect<.82?67:57;cam.updateProjectionMatrix();}
   track.set(.41+p.x*.15,2.36,1.69);aim.set(-.21+p.x*.32,.79,-.62+p.z*.16);cam.position.copy(track);cam.lookAt(aim);
   for(const lm of lamps)lm.emissiveIntensity=.22+(lantern.intensity/17)*.49;renderer.render(stage,cam);return true;
 }
 renderer.domElement.addEventListener('pointerup',e=>{
   if(!isOpen||state!=='ready'||e.button>0)return;
   sound?.begin(); // Pointer activation can unlock a direct-link cabin session.
   cursor.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);ray.setFromCamera(cursor,cam);
   if(ray.ray.intersectPlane(floor,hit)&&cabinPath(friend.position.x,friend.position.z,hit.x,hit.z))navigation={x:hit.x,z:hit.z};
 });
 $('cabinExit').onclick=close;$('cabinStart').onclick=()=>void open('menu',$('cabinStart'));
 $('cabinLamp').onclick=()=>{if(state==='ready'){warm=!warm;sync();}};
 $('cabinNote').onclick=()=>{if(state==='ready'){showNote=!showNote;sync();}};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen){e.stopImmediatePropagation();close();}},true);
 return {open,render,get active(){return isOpen;}};
}
