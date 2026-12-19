import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {shotAt,setTurn,lensFor,dialogueFrame,dialogueLights} from './director.mjs';
import {makeSound} from './sound.js';
import {prepareFace,beforeFaceMixer,applyFace} from './performance.mjs';
import {prepareCloth,beforeClothMixer,driveCloth} from './cloth.mjs';
import {createComparison} from './compare.js';
import {createAtlas} from './atlas.js';
import {createCabin} from './cabin.js';
import {STEP,smooth} from './gait.mjs';
import {playerFeet} from './player-feet.js';
import {aimBody,motionStep,startMotion,turnLimit,projectionFactor} from './motion-driver.mjs';
import {prepareWeight,beforeWeight,applyWeight} from './human-weight.js';
import {prepareScoutPosture,restoreScoutPosture,applyScoutPosture} from './scout-posture.mjs';
import {harborIdle} from './harbor-sway.mjs';
import {createMotionBank,attachMotionLayer,restoreMotionLayer,changeMotionLayer,motionSnapshot} from './mocap-acting.mjs';
import {gateCards,ferryMemory,closingCards,battleCards,tacticalSlots} from './decision-layer.mjs';
const pace=startMotion();
import Rapier from '@dimforge/rapier3d-compat';
import {createWorld} from './world.js';
import {actors,points,walkable,battlePoint,path} from './map.js';
import {fresh,restore,objective,route,resolve,reserveEnding,battleStart,battleStep} from './rules.mjs';
const $=s=>document.getElementById(s), live=['hud','controls','trail'];
const touch=matchMedia('(pointer:coarse)').matches;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const isPreview=/^\/prova(?:\/|$)/.test(location.pathname);
const motionPreview=/^\/prova\/hareket(?:\/|$)/.test(location.pathname);
const decisionPreview=/^\/prova\/adim-temasi(?:\/|$)/.test(location.pathname);
const humanPreview=/^\/prova\/insan-hareketi(?:\/|$)/.test(location.pathname);
const key=humanPreview?'veyr-web3d-insan-v1':decisionPreview?'veyr-web3d-adim-temasi-v1':motionPreview?'veyr-web3d-motion-v1':isPreview?'veyr-web3d-prove-gait-v1':'veyr-web3d-save-v1';
let state=fresh(), hasSave=false;
try{const raw=localStorage.getItem(key);if(raw){state=restore(JSON.parse(raw));hasSave=true;}}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify({...state,battle:null,route:state.route==='çatışma'&&!state.outcome?null:state.route}));}catch{}refresh();};
let active=false, scene,renderer,camera,stage,hero,mira,guard,mode=null,target=null,remaining=[],hover=null,angle=.70,zoom=1, engine, barrel, last=performance.now(),tick=0,accum=0, silent=false,msgTimer,strideDistance=0,moveSpeed=0,strideWeight=0,course=0,feet,dialogStart=0,lastSceneShot=-1,portraitLight,faceFill,groundNormal=0,comparison,atlas,contacts,cabin,turnBoard;
try{silent=localStorage.getItem('veyr-silent')==='1';}catch{}
const look=new T.Vector3(), desired=new T.Vector3(), aim=new T.Vector3(), ray=new T.Raycaster(), floor=new T.Plane(new T.Vector3(0,1,0),0), hit=new T.Vector3(), pointer=new T.Vector2();
const sound=makeSound(silent);
const gaitProbe=new URLSearchParams(location.search).get('adim')==='1';
let panelCover=0;
function measureDialoguePanel(){const panel=$('panel');panelCover=panel.hidden?0:Math.max(0,1-panel.getBoundingClientRect().top/Math.max(1,innerHeight));}
function tone(hz,vol=.1,decay=.26){const audio=sound.context;if(!audio||silent)return;try{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='sine';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.54,t+decay);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+decay);o.connect(g).connect(audio.destination);o.start();o.stop(t+decay+.02);}catch{}}
function say(s){clearTimeout(msgTimer);$('status').textContent=s;msgTimer=setTimeout(()=>$('status').textContent='',2600);}
function refresh(){$('objective').textContent=objective(state);const notes=[state.manifest?'Yolcu listesi':null,state.seal?'Sahte mühür':null,state.route?'Rota: '+state.route:null].filter(Boolean);$('journal').hidden=!active||!notes.length;$('journal').textContent=notes.join(' · ');const list=$('routeList');list.replaceChildren();for(const [id,p] of Object.entries(points)){if((id==='mira'&&state.outcome)||(id==='ferry'&&!state.route)||(id==='camp'&&!state.outcome))continue;const button=document.createElement('button');button.textContent=p.name;button.onclick=()=>{toggleTrail(false);hover=id;select(p.x,p.z);};list.append(button);}}
function toggleTrail(on){$('routeList').hidden=!on;$('routeToggle').setAttribute('aria-expanded',String(on));}
function film(on){document.body.classList.toggle('cinematic',on);$('filmBars').hidden=!on;}
function dialog(name,title,line,choices,id,context=null){if(id!==mode){dialogStart=tick;lastSceneShot=-1;}film(id==='mira'||id==='camp');$('trail').hidden=true;toggleTrail(false);mode=id;target=null;remaining=[];if(id!=='battle')setClip(hero,'Idle');$('interact').hidden=true;$('panel').hidden=false;$('speaker').textContent=name;$('dialog-title').textContent=title;$('dialog').textContent=line;
 const contextEl=$('decision-context');contextEl.hidden=!context;contextEl.replaceChildren();
 if(context){for(const item of context){const span=document.createElement('span');span.textContent=item;contextEl.append(span);}}
 $('choices').replaceChildren();$('panel').dataset.mode=id;
 for(const [index,[label,fn,disabled,meta]] of choices.entries()){
  const b=document.createElement('button');b.disabled=Boolean(disabled);b.addEventListener('click',fn);
  if(meta){
   b.className='intent-card';b.setAttribute('aria-label',label);
   const title=document.createElement('strong');title.textContent=label;
   const flag=document.createElement('small');flag.textContent=meta.kind;
   const desc=document.createElement('span');desc.textContent=meta.hint;desc.id='decision-hint-'+index;
   b.setAttribute('aria-describedby',desc.id);b.append(flag,title,desc);
  }else b.textContent=label;
  $('choices').append(b);
 }
 const btn=$('choices').querySelector('button:not([disabled])');if(btn&&!touch)btn.focus({preventScroll:true});}
function close(){film(false);if(turnBoard)turnBoard.visible=false;mode=null;$('panel').hidden=true;$('trail').hidden=!active;}
function act(id){
 if(id==='mira'&&state.outcome){say('Mira kampa geçti.');return;}
 if(id==='mira')return dialog('Mira · iskele bekçisi','Dönen gemi','Karantina diyorlar. Ama vapur üç gündür görünen hiçbir kıyıya uğramadı. Listede kendi adımı gördüm.',[['“Mührü ve listeyi bulurum.”',()=>{state.met=true;save();close();}]],id);
 if(id==='manifest'){state.manifest=true;save();tone(285);return dialog('Kamış deposu','Eksik yolcu listesi','Listede on sekiz kişi var. Vapurun dönüş sayfasında aynı adlar bu kez “rızası alındı” diye işaretlenmiş.',[['Listeyi sakla',close]],id);}
 if(id==='seal'){state.seal=true;save();tone(285);return dialog('Tuz pazarı','Soğuk pirinç','Karantina mühründeki kırlangıç ters basılmış. Mira’nın işaretinden farklı; resmi mühür değil.',[['Mührü sakla',close]],id);}
 if(id==='set'){if(!state.met){say('Önce iskelede Mira ile konuş.');return;}if(state.route){say('Vapur iskelesinden ilerle.');return;}
 const action={'kanıt':()=>pick('kanıt'),vana:()=>{if(pick('vana'))spill();},kanal:()=>pick('kanal'),'çatışma':()=>{state.battle=battleStart();placeBattle();updateBattle();}};
 const cards=gateCards(state).map(m=>[m.label,action[m.key],m.blocked,m]);cards.push(['Geri dön',close]);
 return dialog('Set kapısı','Vapura nasıl gireceksin?','Muhafız yolu kapatmış. Aradaki aletler ve bulduğun belgeler nasıl yaklaşabileceğini belirliyor.',cards,id,
  [state.manifest?'Liste sende':'Liste eksik',state.seal?'Mühür sende':'Mühür eksik']);
 }

 if(id==='ferry'){if(!resolve(state)){say(state.outcome?'Kamp seni bekliyor.':'Önce set kapısında bir yol seç.');return;}
 save();mira.root.position.set(-2,0,-8);tone(110,.14,.5);return dialog('Kayıp Vapur','İsimlerin bedeli',state.route==='vana'?'Vapur yana vurdu. Yolcular çıktı ama pazarın alt sokağı su altında. Listede hâlâ isimler var.':state.route==='kanıt'?'Mühür kırıldı. Yolcular sırayla güverteden indi; kimse Çan’a bir isim vermek zorunda kalmadı.':'Vapurun alt güvertesine ulaştın. Bazı yolcular burada. Çan defteri dolu, imza sayfası ise kazınmış.',[['Kamarayı incele',()=>void cabin.open('ferry',$('choices').querySelector('button'))],['Kampa dön',close]],id,ferryMemory(state.route));}
 if(id==='camp'){if(!state.outcome){say('Mira seni vapurdan sonra kampta bekliyor.');return;}if(state.epilogue){return dialog('Gün doğumu','Veyr’de bir gece',state.choice==='koru'?'Yolcuların adlarını açıklamadın. Sabah meydanda gerçek hikâyeyi bilen yalnızca birkaç kişi vardı.':'Defteri meydanda okudun. Aileler gerçeği öğrendi; isimleri taşıyanlar artık gizlenemeyecek.',[['Dünyaya dön',close]],id);}
 const endings=closingCards.map(([choice,label,kind,hint])=>[label,()=>{reserveEnding(state,choice);save();act(id);},false,{kind,hint}]);
 endings.push(['Düşünmek istiyorum',close]);
 return dialog('Mira · kamp','Bir liste, iki bedel',state.route==='vana'?'Pazarcılar bu gece dükkânlarını kaybetti. Onlara borçluyuz. Ama vapurun listesi hâlâ bizim elimizde.':'Bu defterle yaptıklarını herkese gösterebiliriz. Ama adları okursak kurtardığımız insanları yeniden hedefe koyabiliriz.',endings,id,ferryMemory(state.route));}

}
function pick(method){if(!route(state,method))return false;save();close();tone(method==='vana'?88:195,.1,.5);say(method==='vana'?'Vana açıldı · alt pazar yükselen su altında':method==='kanal'?'Bakım kapısı açık · güverteye geç':'Vapur yolu açıldı');return true;}
function placeBattle(){
 const b=state.battle;if(!b||b.done)return;
 const p=battlePoint(b.hero,b.guard);
 hero.root.position.set(...p.hero);guard.root.position.set(...p.guard);
 hero.root.rotation.y=Math.PI/2;guard.root.rotation.y=-Math.PI/2;
 turnBoard.visible=true;
 tacticalSlots(b).forEach(({i,hero:h,guard:g,lever})=>{
  turnBoard.children[i].material.color.setHex(h?0xa4c3a1:g?0xd1715e:lever?0xdab778:0x668583);
  turnBoard.children[i].material.opacity=(h||g||lever) ? .84 : .32;
 });
}
function updateBattle(){
 const b=state.battle;if(b.done){turnBoard.visible=false;setClip(guard,'Idle');if(b.win){pick('çatışma');setClip(hero,'Idle');}else{state.battle=null;close();say('Geri çekildin. Diğer yollar açık.');}return;}
 placeBattle();
 const cards=battleCards(b).map(m=>[m.label,()=>turn(m.key),m.blocked,m]);
 const status=['İzci '+b.hp+'/5','Muhafız '+b.enemy+'/3','Mesafe '+(b.guard-b.hero)+' adım',b.riposte?'Karşılık hazır':b.hero>=2?'Kol erişilebilir':'Kola ilerle'];
 dialog('Taktik sıra · set','Kıyı muhafızı','İşaret kolunu çekerek bu karşılaşmayı yere kimse düşmeden bitirebilirsin.',cards,'battle',status);
}
function turn(a){
 if(!battleStep(state.battle,a))return;
 tone(a==='attack'?91:148,.15);
 setClip(hero,a==='attack'?'Gesture':'Guard');updateBattle();
}
function setClip(char,name){if(!char||name===char.current)return;const action=char.clips[name]||char.clips.Idle;if(!action)return;const old=char.clips[char.current]||char.clips.Idle;if(old===action&&char.current){char.current=name;return;}const duration=char.current==='Walk'&&name!=='Walk'?.24:.14;if(old&&old!==action)old.fadeOut(duration);action.reset().fadeIn(duration).play();char.current=name;}
function character(copy,tint,role){const m=clone(copy.scene);const mixer=new T.AnimationMixer(m),clips={};for(const a of copy.animations)clips[a.name]=mixer.clipAction(role==='izci'&&!reduced?harborIdle(a):a);m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(tint&&o.material.name.toLowerCase().match(/coat|cloth|leather|wool|linen|tunic/)){o.material=o.material.clone();o.material.color.lerp(new T.Color(tint),.32);}}});scene.add(m);const c={root:m,mixer,clips,current:null,face:role?prepareFace(m,role):null,cloth:role?prepareCloth(m,role):null,human:role?prepareWeight(m,role):null};setClip(c,'Idle');return c;}
function spill(){if(barrel){barrel.applyImpulse({x:-3.8,y:2.8,z:3.1},true);barrel.applyTorqueImpulse({x:1,y:.8,z:.4},true);}}
function session(){
 if(active)return;active=true;$('splash').hidden=true;live.forEach(id=>$(id).hidden=false);sound.begin();refresh();if(hasSave&&state.epilogue)say('Kayıt geri yüklendi · Veyr hâlâ açık');else if(hasSave)say('Yolculuğa bıraktığın yerden devam ediyorsun.');
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.fov=lensFor(camera.aspect);camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
function nearInteract(){const p=hero.root.position;let d=2.10,id=null;for(const [k,q] of Object.entries(points)){const kD=Math.hypot(q.x-p.x,q.z-p.z);if(kD<d&&!(k==='mira'&&state.outcome)){d=kD;id=k;}}return id;}
function select(x,z){const p=hero.root.position;if(hover==='mira'||hover==='camp'){const dx=p.x-x,dz=p.z-z,len=Math.hypot(dx,dz);if(len>1.03){x+=dx/len*.9;z+=dz/len*.9;}}remaining=path(p.x,p.z,x,z,state);target=remaining.shift()||null;if(!target){hover=null;say('Oraya yürünmüyor.');}}
function frame(now){requestAnimationFrame(frame);const elapsed=Math.max(0,Math.min(.25,(now-last)/1000)),dt=Math.min(.085,elapsed);last=now;if(document.hidden)return;if(cabin?.active){
  sound.room(now/1000,.20+.80*(cabin.depth??1));
  sound.ambience(now/1000,.92,false,false);
  if(cabin.render(dt,innerWidth,innerHeight))return;
 }
 sound.room(now/1000,0);if(atlas?.render(innerWidth,innerHeight))return;if(comparison?.render(dt,innerWidth,innerHeight))return;tick+=elapsed;
 let moved=0;
 if(active&&!mode&&target){
  const p=hero.root.position,dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
  const upcoming=remaining[0], bearing=Math.atan2(dx,dz);
  const next=upcoming?Math.atan2(upcoming.x-target.x,upcoming.z-target.z):undefined;
  moveSpeed=motionStep(pace,d+(upcoming?1.0:0),dt,{limit:turnLimit(d,bearing,next)});
  const travel=Math.min(d,Math.max(.105,moveSpeed)*dt*projectionFactor(bearing,hero.root.rotation.y));
  const x=d<.00001?target.x:p.x+dx/d*travel,z=d<.00001?target.z:p.z+dz/d*travel;
  if(walkable(x,z,state)){
   p.x=x;p.z=z;groundNormal=stage.groundY(x,z)??0;p.y+=(groundNormal-p.y)*(1-Math.exp(-dt*22));
   moved=travel;strideDistance+=travel;
   if(d>.015){course=Math.atan2(dx,dz);hero.root.rotation.y=aimBody(pace,hero.root.rotation.y,course,dt,moveSpeed);}
   if(d-travel<=.009){
    p.x=target.x;p.z=target.z;target=remaining.shift()||null;
    if(!target){moveSpeed=0;pace.v=0;setClip(hero,'Idle');if(hover){const id=hover;hover=null;act(id);}}
   }
   if(target){setClip(hero,'Walk');const duration=hero.clips.Walk?.getClip().duration??1;
    hero.clips.Walk?.setEffectiveTimeScale(Math.max(.12,moved/Math.max(.001,dt)*duration/(2*STEP)));}
  }else{target=null;remaining=[];hover=null;moveSpeed=0;pace.v=0;setClip(hero,'Idle');say('Engel var · geçide doğru yürü.');}
 }else{moveSpeed=0;pace.v=0;pace.a*=Math.exp(-dt*15);pace.yawRate*=Math.exp(-dt*18);}
 if(active&&!mode&&!target&&moved===0){const p=hero.root.position;p.y+=((stage.groundY(p.x,p.z)??p.y)-p.y)*(1-Math.exp(-dt*20));}
 if(active&&!mode){const id=nearInteract(), dom=$('interact');if(dom.dataset.spot!==id&&id){dom.dataset.spot=id;dom.replaceChildren();const b=document.createElement('button');b.textContent=points[id].name;b.onclick=()=>act(id);dom.append(b);}if(!id)dom.dataset.spot='';dom.hidden=!id;}
 const dialogue=mode==='mira'||mode==='camp', shot=dialogue?shotAt(tick-dialogStart,camera.aspect<.8,reduced):null;
 const hp=hero.root.position,mp=mira.root.position;
 const dx=hp.x-mp.x,dz=hp.z-mp.z,len=Math.hypot(dx,dz);
 const vx=len>.20?dx/len:.34,vz=len>.20?dz/len:.94;
 if(dialogue){mira.root.rotation.y=setTurn(mira.root.rotation.y,Math.atan2(vx,vz),dt);
 hero.root.rotation.y=setTurn(hero.root.rotation.y,Math.atan2(-vx,-vz),dt);}
 setClip(mira,shot?.play??'Idle');if(dialogue)setClip(hero,'Listen');
 sound.ambience(now/1000,Math.max(0,1-(Math.abs(hp.z-3)*.11)),dialogue,hp.z<-6.8);
 const enter=1-Math.exp(-dt*7),lights=shot?dialogueLights(shot,hp,mp):null;
 portraitLight.intensity+=((lights?.keyPower??0)-portraitLight.intensity)*enter;
 faceFill.intensity+=((lights?.fillPower??0)-faceFill.intensity)*enter;
 if(lights){portraitLight.position.set(...lights.key);faceFill.position.set(...lights.fill);}
 feet?.restore();
 for(const c of [hero,mira,guard]){beforeFaceMixer(c?.face);restoreMotionLayer(c?.mocap);restoreScoutPosture(c?.posture);beforeClothMixer(c?.cloth);beforeWeight(c?.human);c?.mixer.update(dt);}
 const beat=tick-dialogStart;
 applyWeight(mira.human,tick,dt,{listening:dialogue,reduce:reduced,enabled:mode!=='battle'});
 applyWeight(hero.human,tick,dt,{walk:moveSpeed,distance:strideDistance,accel:pace.a,rate:pace.yawRate,course,heading:hero.root.rotation.y,listening:dialogue,reduce:reduced,enabled:mode!=='battle'&&(hero.current!=='Idle'||dialogue)});

 applyScoutPosture(hero.posture,dt,{enabled:active&&mode!=='battle',listening:dialogue,speed:moveSpeed,reduced});
 if(hero.mocap||mira.mocap){
  const a=.12*Math.sin(course),b=.12*Math.cos(course),near=stage.groundY(hp.x-a,hp.z-b),far=stage.groundY(hp.x+a,hp.z+b);
  const slope=near!=null&&far!=null?(far-near)/.24:0;
  changeMotionLayer(hero.mocap,dt,{active,battle:mode==='battle',talk:dialogue,reduced,speed:moveSpeed,turn:pace.yawRate,slope,offAxis:Math.atan2(Math.sin(course-hero.root.rotation.y),Math.cos(course-hero.root.rotation.y))});
  changeMotionLayer(mira.mocap,dt,{active,battle:mode==='battle',talk:dialogue,reduced});
 }
 applyFace(mira.face,mira.root,dialogue?hero.face?.head:null,dt,beat,'mira',shot?.framing,reduced);
 applyFace(hero.face,hero.root,dialogue?mira.face?.head:null,dt,beat,'izci',shot?.framing,reduced);
 for(const c of [mira,hero])driveCloth(c.cloth,tick,dt,{wet:!state.epilogue,reduce:reduced,active});
 const strideTarget=active&&!mode&&target?smooth(moveSpeed/.75):0;
 strideWeight+=(strideTarget-strideWeight)*(1-Math.exp(-dt*(strideTarget>strideWeight?16:21)));
 let footPhase='none';
 if(!active||mode==='battle'){feet?.reset();strideWeight=0;strideDistance=0;}
 else if(target&&!mode){if(strideWeight>.012){feet?.update(strideDistance,strideWeight,course,true);footPhase='walk';}}
 else{
  if(feet?.settle(dt,hero.root.rotation.y,{reduced}))footPhase='settle';
  strideDistance=0;strideWeight=0;
 }
 if(gaitProbe)window.__veyrGait={position:hp.toArray(),heading:hero.root.rotation.y,weight:strideWeight,distance:strideDistance,speed:moveSpeed,footPhase,
  target:target&&{...target},feet:footPhase!=='none'?feet?.sample():null,mode,mocap:motionSnapshot(hero.mocap),miraMocap:motionSnapshot(mira.mocap)};
 accum+=dt;let steps=0;while(accum>=1/60&&steps++<4){engine.step();accum-=1/60;}
 if(barrel&&stage.barrel){const p=barrel.translation(),q=barrel.rotation();barrel.resetForces(false);if(p.z>2.85&&p.y<.18){const v=barrel.linvel();barrel.addForce({x:-v.x*3,y:Math.max(0,2.1+(0.02-p.y)*28-v.y*6),z:-v.z*3},true);}stage.barrel.position.set(p.x,p.y,p.z);stage.barrel.quaternion.set(q.x,q.y,q.z,q.w);}
 stage.setContacts?.(contacts);
 stage.update(tick,dt,{...state,flooded:state.route==='vana',sky:state.epilogue?'clear':'rain',reducedMotion:reduced});
 const framing=shot?dialogueFrame(shot,hp,mp,{aspect:camera.aspect,panelCover}):null;
 const fov=framing?.fov??lensFor(camera.aspect,null);
 if(Math.abs(fov-camera.fov)>.01){camera.fov+=(fov-camera.fov)*(1-Math.exp(-elapsed*9));camera.updateProjectionMatrix();}
 if(!active){aim.set(1.5,.45,2.9);desired.set(15.5+Math.sin(tick*.15)*1.2,7.9,18.4+Math.cos(tick*.13)*1.15);}
 else if(framing){aim.set(...framing.aim);desired.set(...framing.position);}
 else if(mode==='battle'){aim.set((hp.x+guard.root.position.x)/2,.6,hp.z);desired.set(aim.x+4,6,aim.z+7);}
 else{aim.set(hp.x,.55,hp.z);desired.set(hp.x+Math.sin(angle)*11*zoom,10.2*zoom,hp.z+Math.cos(angle)*11*zoom);}
 const cut=shot&&lastSceneShot!==shot.id&&lastSceneShot>=0&&!reduced;lastSceneShot=shot?.id??-1;
 desired.lerp(camera.position,reduced||cut?0:Math.exp(-elapsed*6.2));
 camera.position.copy(desired);look.lerp(aim,reduced||cut?1:1-Math.exp(-elapsed*7.4));camera.lookAt(look);
 renderer.render(scene,camera);
}
async function boot(){
 scene=new T.Scene();
 renderer=new T.WebGLRenderer({antialias:!touch,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(touch?1.45:1.75,devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;$('viewport').append(renderer.domElement);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();say('Grafik bağlamı kapandı. Kayıt duruyor, sayfayı yenile.');});
 camera=new T.PerspectiveCamera(42,1,.08,130);camera.position.set(17,10,19);
 stage=createWorld(T,scene);resize();
 const panelWatch=new ResizeObserver(measureDialoguePanel);panelWatch.observe($('panel'));addEventListener('resize',measureDialoguePanel,{passive:true});
 turnBoard=new T.Group();turnBoard.visible=false;
 const turnTile=new T.RingGeometry(.235,.270,32);
 for(let i=0;i<5;i++){const m=new T.Mesh(turnTile,new T.MeshBasicMaterial({color:0x668583,transparent:true,depthWrite:false,opacity:.35}));
  m.rotation.x=-Math.PI/2;m.position.set(7+i*.65,.065,.55);turnBoard.add(m);}
 scene.add(turnBoard);
 portraitLight=new T.PointLight(0xffdfbd,0,5,2);faceFill=new T.PointLight(0x9cbdc9,0,4,2);scene.add(portraitLight,faceFill);
 const oak=new T.MeshStandardMaterial({color:0x72533a,roughness:.72}),rim=new T.MeshStandardMaterial({color:0x2c3739,metalness:.6,roughness:.44});const keg=new T.Group();const hull=new T.Mesh(new T.CylinderGeometry(.24,.25,.66,13),oak);keg.add(hull);for(const y of [-.22,.22]){const band=new T.Mesh(new T.CylinderGeometry(.253,.255,.045,13),rim);band.position.y=y;keg.add(band);}keg.position.set(10.3,.37,2.48);keg.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});scene.add(keg);stage.barrel=keg;addEventListener('resize',resize);
 const gltf=new GLTFLoader(),[model,player]=await Promise.all([gltf.loadAsync(new URL('./assets/mira-sculpt.glb',import.meta.url).href),gltf.loadAsync(new URL('./assets/izci-posture.glb',import.meta.url).href),Rapier.init(),stage.ready??Promise.resolve()]);
 hero=character(player,null,'izci');hero.posture=prepareScoutPosture(hero.root);mira=character(model,null,'mira');guard=character(player,'#392423');hero.root.position.set(...actors.hero);mira.root.position.set(...actors.mira);guard.root.position.set(...actors.guard);if(state.outcome)mira.root.position.set(-2,0,-8);mira.root.rotation.y=.05;guard.root.rotation.y=-.6;
 feet=playerFeet(hero.root,(x,z)=>stage.groundY(x,z),(x,z,i)=>sound.step(z>=2.85,i===0?-.10:.10));
 if(humanPreview&&!reduced)void createMotionBank(new URL('../mocap/data/',location.href)).then(bank=>{
  hero.mocap=attachMotionLayer(hero.root,'izci',bank);
  mira.mocap=attachMotionLayer(mira.root,'mira',bank);
  $('load').textContent=bank.count+' insan kaydı · prova kaydı ayrı';
 }).catch(()=>{$('load').textContent='İnsan hareketi yüklenemedi; mevcut animasyonlar açık.';});
 contacts=[hero.root.position,mira.root.position,guard.root.position];
 engine=new Rapier.World({x:0,y:-9.81,z:0});engine.timestep=1/60;engine.createCollider(Rapier.ColliderDesc.cuboid(75,.15,40).setTranslation(0,-.17,-37.15));engine.createCollider(Rapier.ColliderDesc.cuboid(75,.15,75).setTranslation(0,-2,0));if(stage.barrel){const p=stage.barrel.position;barrel=engine.createRigidBody(Rapier.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setCcdEnabled(true));engine.createCollider(Rapier.ColliderDesc.cylinder(.33,.25).setDensity(.45).setFriction(.78).setRestitution(.18),barrel);}
 const markerGeo=new T.TorusGeometry(.31,.025,7,28);const markers=[];for(const [id,p] of Object.entries(points)){const m=new T.Mesh(markerGeo,new T.MeshBasicMaterial({color:p.color||0xdfb887,transparent:true,opacity:.72}));m.rotation.x=-Math.PI/2;m.position.set(p.x,.035,p.z);m.userData.spot=id;scene.add(m);markers.push(m);}
 renderer.domElement.addEventListener('pointerup',e=>{if(!active||mode||cabin?.active||e.button>0)return;pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);ray.setFromCamera(pointer,camera);if(!ray.ray.intersectPlane(floor,hit))return;for(const [id,p] of Object.entries(points)){const test=new T.Vector3(p.x,id==='mira'?1.05:.05,p.z).project(camera);const d=Math.hypot(e.clientX-(test.x*.5+.5)*innerWidth,e.clientY-(-test.y*.5+.5)*innerHeight);if(d<(touch?31:26)){if(Math.hypot(hero.root.position.x-p.x,hero.root.position.z-p.z)<2.15)act(id);else{hover=id;select(p.x,p.z);}return;}}hover=null;select(hit.x,hit.z);});
 renderer.domElement.addEventListener('wheel',e=>{if(active&&!mode){zoom=T.MathUtils.clamp(zoom+e.deltaY*.0008,.72,1.3);e.preventDefault();}},{passive:false});
 addEventListener('keydown',e=>{if(!active||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='Escape'){if(mode!=='battle')close();return;}if((e.key==='e'||e.key==='Enter')&&!mode&&nearInteract()){e.preventDefault();act(nearInteract());}if(e.key.toLowerCase()==='q'&&!mode)angle+=Math.PI/3;});
 $('routeToggle').onclick=()=>toggleTrail($('routeList').hidden);
 $('rotate').onclick=()=>angle+=Math.PI/3;$('mute').textContent='Ses · '+(silent?'Kapalı':'Açık');$('mute').onclick=()=>{silent=!silent;sound.set(silent);try{localStorage.setItem('veyr-silent',silent?'1':'0');}catch{} $('mute').textContent='Ses · '+(silent?'Kapalı':'Açık');};
 comparison=createComparison(renderer);atlas=createAtlas(renderer);cabin=createCabin(renderer,player,{step:i=>sound.step(true,i===0?-.09:.09,true)});$('cabinStart').disabled=false;$('compareStart').disabled=false;$('atlasStart').disabled=false;
 $('cabin').addEventListener('pointerdown',()=>sound.begin(),{passive:true});
 $('cabin').addEventListener('keydown',()=>sound.begin());
 $('cabinStart').addEventListener('click',()=>sound.begin());
 const params=new URLSearchParams(location.search);if(params.get('kamara')==='1')void cabin.open('menu',$('cabinStart'));else if(params.get('atlas')==='1')atlas.open($('atlasStart'));else if(params.get('karakter')==='1')comparison.open($('compareStart'));
 $('start').onclick=session;$('start').disabled=false;$('start').childNodes[0].textContent=hasSave?'Yolculuğa devam et ':'İskeleye in ';$('load').textContent=humanPreview?'İnsan Hareketi · prova kaydı ayrıdır':isPreview?'Adım Teması · prova kaydı ayrıdır':'3B sahne hazır · dokunmatik veya fare';requestAnimationFrame(frame);
}
boot().catch(e=>{console.error(e);$('load').textContent='3B sahne başlatılamadı. WebGL 2 etkin bir tarayıcıyla yeniden aç.';});
