import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {shotAt,setTurn,lensFor,exploreDistance} from './director.mjs';
import {makeSound} from './sound.js';
import {createComparison} from './compare.js';
import {createAtlas} from './atlas.js';
import {createCabin} from './cabin.js';
import {STEP,smooth} from './gait.mjs';
import {playerFeet} from './player-feet.js';
import {aimBody,motionStep,startMotion,turnLimit,projectionFactor} from './motion-driver.mjs';
import {newPivot,updatePivot,pivotPose} from './pivot-turn.mjs';
import {createMotionBank,attachMotionLayer,restoreMotionLayer,changeMotionLayer,motionSnapshot} from './mocap-acting.mjs';
import {prepareClothRig,updateClothRig} from './cloth-contact.mjs';
import {prepareFingerRig,articulateFingers} from './finger-rig.mjs';
import {prepareFacialSurface,updateFacialSurface} from './facial-surface.mjs';
import {preparePortrait,compileDialogue,dialogueBeat,applyPortrait,restorePortrait} from './portrait-acting.mjs';
import {capturedWalk} from './walk-capture.mjs';
import {prepareHeadStability,restoreHeadStability,applyHeadStability,measureHeadStability} from './head-stability.mjs';
import {advanceRest,restAfterConversation,makeRestClips,newRestSchedule,restSnapshot,NPC_REST} from './idle-poses.mjs';
const pace=startMotion(),heroPivot=newPivot(),miraPivot=newPivot(),gaitProbe=new URLSearchParams(location.search).get('adim')==='1';
import {createBarrelPhysics} from './harbor-physics.mjs';
import {newFrameQuality,advanceFrameQuality} from './frame-quality.mjs';
import {createWorld} from './world.js';
import {guardIdleCue,guardReadyTracks} from './guard-idle.mjs';
import {dialogueProjection,approachProjection} from './dialogue-framing.mjs';
import {actors,points,walkable,battlePoint,path} from './map.js';
import {fresh,restore,objective,route,resolve,reserveEnding,battleStart,battleStep} from './rules.mjs';
const $=s=>document.getElementById(s), live=['hud','controls','trail'];
const touch=matchMedia('(pointer:coarse)').matches;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const key='veyr-web3d-save-v1';
let state=fresh(), hasSave=false;
try{const raw=localStorage.getItem(key);if(raw){state=restore(JSON.parse(raw));hasSave=true;}}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify({...state,battle:null,route:state.route==='çatışma'&&!state.outcome?null:state.route}));}catch{}refresh();};
let active=false, scene,renderer,camera,stage,hero,mira,guard,mode=null,target=null,remaining=[],hover=null,angle=.70,zoom=1, last=performance.now(),tick=0, silent=false,msgTimer,strideDistance=0,strideWeight=0,moveSpeed=0,course=0,feet,miraFeet,walkData,dialogStart=0,dialogueScore=null,portraitLight,faceFill,groundNormal=0,comparison,atlas,contacts,cabin;
try{silent=localStorage.getItem('veyr-silent')==='1';}catch{}
const faceTowardMira=new T.Vector3(),faceTowardScout=new T.Vector3();
let dialogueBox=null,projectionX=0,projectionY=0;
const look=new T.Vector3(), desired=new T.Vector3(), aim=new T.Vector3(), ray=new T.Raycaster(), floor=new T.Plane(new T.Vector3(0,1,0),0), hit=new T.Vector3(), pointer=new T.Vector2();
const sound=makeSound(silent),physics=createBarrelPhysics();
let requestedSceneryPhysics=false;
const quality=newFrameQuality(globalThis.devicePixelRatio,touch?1.45:1.75);
function tone(hz,vol=.1,decay=.26){const audio=sound.context;if(!audio||silent)return;try{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='sine';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.54,t+decay);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+decay);o.connect(g).connect(audio.destination);o.start();o.stop(t+decay+.02);}catch{}}
function say(s){clearTimeout(msgTimer);$('status').textContent=s;msgTimer=setTimeout(()=>$('status').textContent='',2600);}
function refresh(){$('objective').textContent=objective(state);const notes=[state.manifest?'Yolcu listesi':null,state.seal?'Sahte mühür':null,state.route?'Rota: '+state.route:null].filter(Boolean);$('journal').hidden=!active||!notes.length;$('journal').textContent=notes.join(' · ');const list=$('routeList');list.replaceChildren();for(const [id,p] of Object.entries(points)){if((id==='mira'&&state.outcome)||(id==='ferry'&&!state.route)||(id==='camp'&&!state.outcome))continue;const button=document.createElement('button');button.textContent=p.name;button.onclick=()=>{toggleTrail(false);hover=id;select(p.x,p.z);};list.append(button);}}
function toggleTrail(on){$('routeList').hidden=!on;$('routeToggle').setAttribute('aria-expanded',String(on));}
function film(on){document.body.classList.toggle('cinematic',on);$('filmBars').hidden=!on;}
function dialog(name,title,line,choices,id){if(id!==mode||$('dialog').textContent!==line){dialogStart=tick;dialogueScore=(id==='mira'||(id==='camp'&&name.startsWith('Mira')))?compileDialogue(line):null;}film(id==='mira'||id==='camp');$('trail').hidden=true;toggleTrail(false);mode=id;target=null;remaining=[];if(id!=='battle')setClip(hero,'Idle');$('interact').hidden=true;$('panel').hidden=false;$('speaker').textContent=name;$('dialog-title').textContent=title;$('dialog').textContent=line;$('choices').replaceChildren();for(const [label,fn,disabled] of choices){const b=document.createElement('button');b.textContent=label;b.disabled=!!disabled;b.addEventListener('click',fn);$('choices').append(b);}const btn=$('choices').querySelector('button:not([disabled])');if(btn&&!touch)btn.focus({preventScroll:true});}
function close(){if((mode==='mira'||mode==='camp')&&dialogueScore&&mira){mira.restIndex=restAfterConversation(mira.rest,tick-dialogStart,{reduced});}film(false);mode=null;dialogueScore=null;$('panel').hidden=true;$('trail').hidden=!active;}
function act(id){
 if(id==='mira'&&state.outcome){say('Mira kampa geçti.');return;}
 if(id==='mira')return dialog('Mira · iskele bekçisi','Dönen gemi','Karantina diyorlar. Ama vapur üç gündür görünen hiçbir kıyıya uğramadı. Listede kendi adımı gördüm.',[['“Mührü ve listeyi bulurum.”',()=>{state.met=true;save();close();}]],id);
 if(id==='manifest'){state.manifest=true;save();tone(285);return dialog('Kamış deposu','Eksik yolcu listesi','Listede on sekiz kişi var. Vapurun dönüş sayfasında aynı adlar bu kez “rızası alındı” diye işaretlenmiş.',[['Listeyi sakla',close]],id);}
 if(id==='seal'){state.seal=true;save();tone(285);return dialog('Tuz pazarı','Soğuk pirinç','Karantina mühründeki kırlangıç ters basılmış. Mira’nın işaretinden farklı; resmi mühür değil.',[['Mührü sakla',close]],id);}
 if(id==='set'){if(!state.met){say('Önce iskelede Mira ile konuş.');return;}if(state.route){say('Vapur iskelesinden ilerle.');return;}
 return dialog('Set kapısı','Vapura nasıl gireceksin?','Sahte kararın yazılı kanıtı varsa muhafızı vazgeçirebilirsin. Vanayı açarsan vapur yana oturur ama pazar sular altında kalır.',[['Kanıtı göster',()=>pick('kanıt'),!(state.manifest&&state.seal)],['Vanayı aç',()=>{if(pick('vana'))spill();}],['Bakım kanalına gir',()=>pick('kanal')],['Muhafızla yüzleş',startBattleEntry],['Geri dön',close]],id);}
 if(id==='ferry'){if(!resolve(state)){say(state.outcome?'Kamp seni bekliyor.':'Önce set kapısında bir yol seç.');return;}
 save();mira.root.position.set(-2,0,-8);tone(110,.14,.5);return dialog('Kayıp Vapur','İsimlerin bedeli',state.route==='vana'?'Vapur yana vurdu. Yolcular çıktı ama pazarın alt sokağı su altında. Listede hâlâ isimler var.':state.route==='kanıt'?'Mühür kırıldı. Yolcular sırayla güverteden indi; kimse Çan’a bir isim vermek zorunda kalmadı.':'Vapurun alt güvertesine ulaştın. Bazı yolcular burada. Çan defteri dolu, imza sayfası ise kazınmış.',[['Kamarayı incele',()=>void cabin.open('ferry',$('choices').querySelector('button'))],['Kampa dön',close]],id);}
 if(id==='camp'){if(!state.outcome){say('Mira seni vapurdan sonra kampta bekliyor.');return;}if(state.epilogue){return dialog('Gün doğumu','Veyr’de bir gece',state.choice==='koru'?'Yolcuların adlarını açıklamadın. Sabah meydanda gerçek hikâyeyi bilen yalnızca birkaç kişi vardı.':'Defteri meydanda okudun. Aileler gerçeği öğrendi; isimleri taşıyanlar artık gizlenemeyecek.',[['Dünyaya dön',close]],id);}
 return dialog('Mira · kamp','Bir liste, iki bedel',state.route==='vana'?'Pazarcılar bu gece dükkânlarını kaybetti. Onlara borçluyuz. Ama vapurun listesi hâlâ bizim elimizde.':'Bu defterle yaptıklarını herkese gösterebiliriz. Ama adları okursak kurtardığımız insanları yeniden hedefe koyabiliriz.',[['Yolcuların adlarını koru',()=>{reserveEnding(state,'koru');save();act(id);}],['Defteri meydanda oku',()=>{reserveEnding(state,'yayımla');save();act(id);}],['Düşünmek istiyorum',close]],id);}
}
function pick(method){if(!route(state,method))return false;save();close();tone(method==='vana'?88:195,.1,.5);say(method==='vana'?'Vana açıldı · alt pazar yükselen su altında':method==='kanal'?'Bakım kapısı açık · güverteye geç':'Vapur yolu açıldı');return true;}
let battleEntry=null;
function startBattleEntry(){
 const b=battleStart(),p=battlePoint(b.hero,b.guard);
 const from=hero.root.position,goal=new T.Vector3(...p.hero),mark=new T.Vector3(...p.guard);
 const approach=reduced?[]:path(from.x,from.z,goal.x,goal.z,state);
 if(!reduced&&!approach.length&&from.distanceTo(goal)>.025){say('Avluda saf tutmak için yer aç.');return;}
 state.battle=b;
 if(reduced){
  hero.root.position.copy(goal);guard.root.position.copy(mark);
  hero.root.rotation.y=Math.PI/2;guard.root.rotation.y=-Math.PI/2;updateBattle();return;
 }
 dialog('Taktik sıra · set','Kıyı muhafızı','İzci açık avluya çekiliyor; muhafız karşısına geçiyor.',[],'battle-entry');
 battleEntry={goal,mark};
 hover=null;remaining=approach;target=remaining.shift()??null;
}
function cancelBattleEntry(){
 battleEntry=null;state.battle=null;target=null;remaining=[];hover=null;
 setClip(hero,'Idle');setClip(guard,'Idle');close();say('Yüzleşmeden vazgeçtin.');
}
function settleBattleEntry(dt){
 if(!battleEntry||mode!=='battle-entry')return;
 const {goal,mark}=battleEntry,g=guard.root.position;
 const away=g.distanceTo(mark);
 if(away>.016){
  const to=Math.atan2(mark.x-g.x,mark.z-g.z);
  guard.root.rotation.y=setTurn(guard.root.rotation.y,to,dt);
  g.lerp(mark,Math.min(1,dt*.96/away));setClip(guard,'Walk');
 }else{g.copy(mark);setClip(guard,'Guard');}
 if(target||away>.016)return;
 if(hero.root.position.distanceTo(goal)>.04){cancelBattleEntry();return;}
 hero.root.rotation.y=setTurn(hero.root.rotation.y,Math.PI/2,dt);
 guard.root.rotation.y=setTurn(guard.root.rotation.y,-Math.PI/2,dt);
 const error=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
 if(error(hero.root.rotation.y,Math.PI/2)>.10||error(guard.root.rotation.y,-Math.PI/2)>.10)return;
 hero.root.rotation.y=Math.PI/2;guard.root.rotation.y=-Math.PI/2;
 battleEntry=null;updateBattle();
}
function updateBattle(){
 const b=state.battle;if(b.done){setClip(guard,b.win?'Gesture':'Idle');if(b.win){pick('çatışma');setClip(hero,'Idle');}else{state.battle=null;close();say('Geri çekildin. Diğer yollar açık.');}return;}
 dialog('Taktik sıra · set','Kıyı muhafızı',`Can ${b.hp}/5 · Muhafız ${b.enemy}/3 · Yakınlık ${b.guard-b.hero} adım. İki adım ilerleyip işaret kolunu çekersen dövüşmeden geçebilirsin.`,[['İlerle',()=>turn('move'),b.guard-b.hero<=1],['Vur',()=>turn('attack'),b.guard-b.hero!==1],['Savun',()=>turn('block')],['Kolu çek',()=>turn('lever'),b.hero<2],['Geri çekil',()=>turn('retreat')]],'battle');
}
function turn(a){if(battleEntry||!battleStep(state.battle,a))return;tone(a==='attack'?91:148,.15);if(a==='attack')hero.gripAt=tick;const b=state.battle;const p=battlePoint(b.hero,b.guard);hero.root.position.set(...p.hero);guard.root.position.set(...p.guard);hero.root.rotation.y=Math.PI/2;guard.root.rotation.y=-Math.PI/2;setClip(hero,a==='attack'?'Gesture':'Guard');updateBattle();}
function restoreTurnBody(ch){for(const j of ch?.turnBones??[])if(j.applied){j.b.quaternion.copy(j.saved);j.applied=false;}}
const turnQ=new T.Quaternion(),turnBasis=new T.Quaternion(),turnAxis=new T.Vector3(),worldUp=new T.Vector3(0,1,0);
function turnBody(ch,plan){
 if(!plan||!ch?.turnBones)return;
 const {lead,arms,gaze}=pivotPose(plan),direction=plan.swing===0?1:-1;
 for(const j of ch.turnBones){
  j.saved.copy(j.b.quaternion);j.applied=true;
  j.b.parent.getWorldQuaternion(turnBasis).invert();
  turnAxis.copy(worldUp).applyQuaternion(turnBasis);
  const amount=reduced?.45:1;
  const rad=amount*(j.family==='arm'?arms*direction*j.amount:
    j.b.name==='Head'?gaze-lead*.76:lead*j.amount);
  j.b.quaternion.premultiply(turnQ.setFromAxisAngle(turnAxis,rad));j.b.updateWorldMatrix(false,true);
 }
}
function setClip(char,name){
 if(!char)return;
 const action=(name==='Idle'?char.restActions[char.restIndex]:null)||char.clips[name]||char.restActions[char.restIndex]||char.clips.Idle;
 if(!action)return;
 const old=char.action;
 if(old===action){char.current=name;return;}
 const duration=char.current==='Idle'&&name==='Idle'?.68:char.current==='Walk'&&name==='Idle'?.24:.18;
 if(old)old.fadeOut(duration);
 action.reset().setEffectiveWeight(1).setEffectiveTimeScale(1);
 if(old)action.fadeIn(duration);
 action.play();char.action=action;char.current=name;char.clipSince=tick;
}
function character(copy,tint,role){
 const m=clone(copy.scene);const mixer=new T.AnimationMixer(m),clips={};
 for(const a of copy.animations){
  if(role==='guard'&&a.name==='Guard'){
   const tracks=guardReadyTracks(a.tracks);
   if(tracks.length)clips.Guard=mixer.clipAction(new T.AnimationClip('Guard/ready',a.duration,tracks));
  }else clips[a.name]=mixer.clipAction(a);
 }
 m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(tint&&o.material.name.toLowerCase().match(/coat|cloth|leather|wool|linen|tunic/)){o.material=o.material.clone();o.material.color.lerp(new T.Color(tint),.32);}}});
 const rest=newRestSchedule(role),restActions=makeRestClips(m,{staticBreath:reduced}).map(c=>mixer.clipAction(c));
 scene.add(m);const turnBones=[['Spine',.22],['Chest',.38],['Neck',.16],['Head',.40],['CollarL',.38,'arm'],['CollarR',-.38,'arm'],['UpperArmL',-.54,'arm'],['UpperArmR',.54,'arm']].flatMap(([n,amount,family])=>{
  const b=m.getObjectByName(n);return b?.parent?[{b,amount,family,saved:new T.Quaternion(),applied:false}]:[];
 });const c={root:m,mixer,clips,current:null,turnBones,rest,restActions,restIndex:rest.seed,action:null,clipSince:0,headStability:prepareHeadStability(m),cloth:prepareClothRig(m),finger:prepareFingerRig(m,{profile:role==='mira'?'mira':'default'}),portrait:preparePortrait(m,role==='mira'?{lidTravel:.0145}:{})};setClip(c,'Idle');return c;}
function spill(){physics.spill();}
function session(){
 if(active)return;active=true;$('splash').hidden=true;live.forEach(id=>$(id).hidden=false);sound.begin();refresh();if(hasSave&&state.epilogue)say('Kayıt geri yüklendi · Veyr hâlâ açık');else if(hasSave)say('Yolculuğa bıraktığın yerden devam ediyorsun.');
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.fov=lensFor(camera.aspect);camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
function nearInteract(){const p=hero.root.position;let d=2.10,id=null;for(const [k,q] of Object.entries(points)){const kD=Math.hypot(q.x-p.x,q.z-p.z);if(kD<d&&!(k==='mira'&&state.outcome)){d=kD;id=k;}}return id;}
function select(x,z){const p=hero.root.position;if(hover==='mira'||hover==='camp'){const dx=p.x-x,dz=p.z-z,len=Math.hypot(dx,dz);if(len>1.03){x+=dx/len*.9;z+=dz/len*.9;}}remaining=path(p.x,p.z,x,z,state);target=remaining.shift()||null;if(!target){hover=null;say('Oraya yürünmüyor.');}}
function frame(now){requestAnimationFrame(frame);const elapsed=Math.max(0,Math.min(.25,(now-last)/1000)),dt=Math.min(.085,elapsed);last=now;if(document.hidden)return;if(cabin?.render(dt,innerWidth,innerHeight))return;if(atlas?.render(innerWidth,innerHeight))return;if(comparison?.render(dt,innerWidth,innerHeight))return;tick+=elapsed;
 let moved=0,turnStep=null,miraStep=null;
 if(active&&(!mode||mode==='battle-entry')&&target){
  const p=hero.root.position,dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
  const next=remaining[0], yaw=Math.atan2(dx,dz), nextYaw=next?Math.atan2(next.x-target.x,next.z-target.z):undefined;
  const angleError=Math.abs(Math.atan2(Math.sin(yaw-hero.root.rotation.y),Math.cos(yaw-hero.root.rotation.y)));
  const steer=angleError>1.18?Math.max(.27,1-angleError*.24):1;
  turnStep=walkData?updatePivot(heroPivot,dt,{heading:hero.root.rotation.y,target:yaw,allow:d>.08,support:feet?.support?.(),speed:moveSpeed}):null;
  if(turnStep){
   hero.root.rotation.y=turnStep.yaw;course=yaw;moveSpeed=0;pace.v=0;pace.a=0;pace.yawRate=0;
   setClip(hero,'Idle');
  }else{
  moveSpeed=motionStep(pace,d+(next?1.0:0),dt,{limit:turnLimit(d,yaw,nextYaw)});
  const travel=Math.min(d,Math.max(.105,moveSpeed)*dt*projectionFactor(yaw,hero.root.rotation.y)*steer);
  const x=d<1e-5?target.x:p.x+dx/d*travel,z=d<1e-5?target.z:p.z+dz/d*travel;
  if(walkable(x,z,state)){
   p.x=x;p.z=z;groundNormal=stage.groundY(x,z)??0;p.y+=(groundNormal-p.y)*(1-Math.exp(-dt*22));
   moved=travel;strideDistance+=travel;
   if(d>.015){course=yaw;hero.root.rotation.y=aimBody(pace,hero.root.rotation.y,course,dt,moveSpeed);}
   if(d-travel<=.009){
    p.x=target.x;p.z=target.z;target=remaining.shift()||null;
    if(!target){moveSpeed=0;pace.v=0;setClip(hero,'Idle');if(hover){const id=hover;hover=null;act(id);}}
   }
   if(target){
    setClip(hero,'Walk');
    const strideDuration=hero.clips.Walk?.getClip().duration??1;
    hero.clips.Walk?.setEffectiveTimeScale(walkData?0:Math.max(.1,moved/Math.max(.001,dt)*strideDuration/(2*STEP)));
    // Use the same distance-driven phase for the recorded body and the world-space foot contacts.
    if(walkData)hero.clips.Walk.time=((strideDistance%(2*STEP))/(2*STEP))*strideDuration;
   }
  }else{target=null;remaining=[];hover=null;moveSpeed=0;pace.v=0;setClip(hero,'Idle');say('Engel var · geçide doğru yürü.');}
  }
 }else{moveSpeed=0;pace.v=0;pace.a*=Math.exp(-dt*15);pace.yawRate*=Math.exp(-dt*18);}
 settleBattleEntry(dt);
 if(active&&!mode&&!target&&moved===0){const p=hero.root.position;p.y+=((stage.groundY(p.x,p.z)??p.y)-p.y)*(1-Math.exp(-dt*20));}
 if(active&&!mode){const id=nearInteract(), dom=$('interact');if(dom.dataset.spot!==id&&id){dom.dataset.spot=id;dom.replaceChildren();const b=document.createElement('button');b.textContent=points[id].name;b.onclick=()=>act(id);dom.append(b);}if(!id)dom.dataset.spot='';dom.hidden=!id;}
 const dialogue=mode==='mira'||mode==='camp', actingCue=dialogue?shotAt(tick-dialogStart,camera.aspect<.8,reduced):null;
 const hp=hero.root.position,mp=mira.root.position;
 const dx=hp.x-mp.x,dz=hp.z-mp.z,len=Math.hypot(dx,dz);
 const vx=len>.20?dx/len:.34,vz=len>.20?dz/len:.94;
 if(dialogue){
  const mh=Math.atan2(vx,vz),hh=Math.atan2(-vx,-vz);
  const prevM=mira.root.rotation.y,prevH=hero.root.rotation.y;
  if(walkData){
   miraStep=updatePivot(miraPivot,dt,{heading:prevM,target:mh,support:miraFeet?.support?.()});
   turnStep=updatePivot(heroPivot,dt,{heading:prevH,target:hh,support:feet?.support?.()});
  }
  mira.root.rotation.y=miraStep?.yaw??setTurn(prevM,mh,dt);
  hero.root.rotation.y=turnStep?.yaw??setTurn(prevH,hh,dt);
 }else{
  updatePivot(miraPivot,dt,{allow:false});
  if(!target||(mode&&mode!=='battle-entry'))updatePivot(heroPivot,dt,{allow:false});
 }
 mira.restIndex=advanceRest(mira.rest,dt,{active:active&&!dialogue&&mode!=='battle',reduced});
 guard.restIndex=advanceRest(guard.rest,dt,{active:active&&!mode,reduced});
 setClip(mira,actingCue?(dialogueScore?actingCue.play:'Listen'):'Idle');
 if(dialogue)setClip(hero,'Listen');
 else if(!target&&!mode&&hero.current!=='Idle')setClip(hero,'Idle');
 const guardCue=guardIdleCue(mode,guard.current,tick-guard.clipSince);
 if(guardCue.clip&&mode!=='battle-entry')setClip(guard,guardCue.clip);
 sound.ambience(tick,{x:hp.x,z:hp.z,angle,ferry:!!state.route,breeze:Math.sin(tick*.34)},dialogue,hp.z<-6.8);
 const enter=1-Math.exp(-dt*7);portraitLight.intensity+=((dialogue?5.20:0)-portraitLight.intensity)*enter;
 faceFill.intensity+=((dialogue?1.46:active?.62:0)-faceFill.intensity)*enter;
 faceFill.distance+=((dialogue?5:2.66)-faceFill.distance)*enter;
 if(!dialogue)faceFill.position.set(hp.x+.64,hp.y+1.91,hp.z-.78);
 if(dialogue){portraitLight.position.set(mp.x+vx*.8-vz*.85,2.31,mp.z+vz*.8+vx*.85);faceFill.position.set(mp.x+vx*.35+vz*.64,1.83,mp.z+vz*.35-vx*.64);}
 feet?.restore();miraFeet?.restore();
 for(const c of [hero,mira,guard]){restorePortrait(c.portrait);restoreHeadStability(c?.headStability);restoreTurnBody(c);restoreMotionLayer(c?.mocap);c?.mixer.update(dt);}
 if(hero.mocap||mira.mocap||guard.mocap){
  const a=.12*Math.sin(course),b=.12*Math.cos(course),near=stage.groundY(hp.x-a,hp.z-b),far=stage.groundY(hp.x+a,hp.z+b);
  const slope=near!=null&&far!=null?(far-near)/.24:0;
  changeMotionLayer(hero.mocap,dt,{active,battle:mode==='battle',talk:dialogue,pivot:!!turnStep,reduced,lockPose:!!turnStep||!!(walkData&&hero.current==='Walk'),speed:moveSpeed,turn:turnStep?.sign??pace.yawRate,slope,offAxis:Math.atan2(Math.sin(course-hero.root.rotation.y),Math.cos(course-hero.root.rotation.y))});
  changeMotionLayer(mira.mocap,dt,{active,battle:mode==='battle',talk:dialogue,pivot:!!miraStep,reduced,lockPose:!!miraStep,turn:miraStep?.sign??0});
  changeMotionLayer(guard.mocap,dt,{active:active&&!mode&&guard.current==='Idle',reduced});
 }
 turnBody(hero,turnStep);turnBody(mira,miraStep);
 applyHeadStability(hero.headStability,dt,{locomotion:turnStep||hero.current==='Walk'?1:hero.current==='Idle'?.84:0,intentionalGaze:dialogue||mode==='battle'});
 applyHeadStability(mira.headStability,dt,{locomotion:miraStep?1:mira.current==='Idle'?.84:0,intentionalGaze:dialogue});
 applyHeadStability(guard.headStability,dt,guardCue.head);
 const beat=dialogue?dialogueBeat(tick-dialogStart,actingCue?.play,reduced,dialogueScore):null;
 applyPortrait(mira.portrait,beat?.speaker);applyPortrait(hero.portrait,beat?.listen);
 const targetMira=dialogue&&mira.portrait.head?mira.portrait.head.b.getWorldPosition(faceTowardMira):null;
 const targetScout=dialogue&&hero.portrait.head?hero.portrait.head.b.getWorldPosition(faceTowardScout):null;
 updateFacialSurface(hero.face,dt,{target:targetMira,reduced});
 updateFacialSurface(mira.face,dt,{target:targetScout,jaw:beat?.speaker.jaw,vowel:beat?.speaker.vowel,reduced});
 if(miraStep)miraFeet?.pivot(miraStep);else if(dialogue)miraFeet?.settle(dt,mira.root.rotation.y,{reduced});else miraFeet?.reset();

 const strideTarget=active&&(!mode||mode==='battle-entry')&&target?smooth(moveSpeed/.68):0;
 strideWeight+=(strideTarget-strideWeight)*(1-Math.exp(-dt*(strideTarget>strideWeight?16:21)));
 let footPhase='none';
 if(!active||mode==='battle'){feet?.reset();strideWeight=0;strideDistance=0;}
 else if(turnStep){feet?.pivot(turnStep);footPhase='pivot';strideDistance=0;strideWeight=0;}
 else if(target&&(!mode||mode==='battle-entry')){
  const firstContact=walkData&&strideDistance>0&&strideDistance<.08;
  if(strideWeight>.012||firstContact){
   // World contact only at the very end of a route; the capture clock is unchanged.
   const slowArrival=walkData&&!remaining.length&&strideDistance>.08
    ?smooth((.96-strideWeight)/.14)*smooth((.32-Math.hypot(target.x-hp.x,target.z-hp.z))/.25):0;
   feet?.update(strideDistance,Math.max(.001,strideWeight),course,true,slowArrival);footPhase=strideWeight>.012?'walk':'launch';
  }
 }
 else{
  if(feet?.settle(dt,hero.root.rotation.y,{reduced,groundStart:!!walkData&&!mode}))footPhase='settle';
  strideDistance=0;strideWeight=0;
 }
 for(const c of [hero,mira,guard]){
  const punch=tick-(c.gripAt??-10);
  const grip=punch>=0&&punch<.58?smooth(punch/.13)*(1-smooth((punch-.29)/.29)):0;
  articulateFingers(c.finger,tick,{walk:c.current==='Walk',talk:c===mira&&!!dialogueScore&&actingCue?.play==='Talk',npc:c!==hero,reduced,grip:reduced?0:grip*.82});
  updateClothRig(c.cloth,tick,dt,{reduced,wind:state.epilogue?.28:.65});
 }
 if(gaitProbe){
 const l=hero.root.getObjectByName('ThighL'),r=hero.root.getObjectByName('ThighR');
 const lr=l&&r?l.getWorldPosition(new T.Vector3()).sub(r.getWorldPosition(new T.Vector3())):null;
 const facing=lr?Math.atan2(-lr.z,lr.x):null;
 window.__veyrGait={facing,course,position:hero.root.position.toArray(),heading:hero.root.rotation.y,weight:strideWeight,distance:strideDistance,speed:moveSpeed,footPhase,
  target:target&&{...target},feet:footPhase!=='none'?feet?.sample():null,mode,pivot:turnStep&&{id:turnStep.id,swing:turnStep.swing,u:turnStep.u,source:turnStep.source,angle:turnStep.angle},miraPivot:miraStep&&{id:miraStep.id,swing:miraStep.swing,u:miraStep.u},miraFeet:miraStep?miraFeet?.sample():null,mocap:motionSnapshot(hero.mocap),miraMocap:motionSnapshot(mira.mocap),guardMocap:motionSnapshot(guard.mocap),clip:hero.clips.Walk?.getClip().name,source:walkData?.id??null,head:measureHeadStability(hero.headStability),acting:beat,paintDpr:quality.dpr,sceneryPhysics:physics.ready,faceOptics:[hero.face,mira.face].map(f=>f&&({yaw:f.yaw,pitch:f.pitch,mouth:f.mouth.slice()})),fingerTips:[hero.finger?.segmentCounts,mira.finger?.segmentCounts],fingers:[hero.finger?.counts,mira.finger?.counts],cloth:[hero.cloth?.parts.length,mira.cloth?.parts.length],rest:{hero:restSnapshot(hero),mira:restSnapshot(mira),guard:restSnapshot(guard),catalog:NPC_REST.length}};}
 physics.update(dt,stage.barrel);
 stage.setContacts?.(contacts);
 stage.update(tick,dt,{...state,flooded:state.route==='vana',sky:state.epilogue?'clear':'rain',reducedMotion:reduced});
 const fov=lensFor(camera.aspect);
 if(Math.abs(fov-camera.fov)>.01){camera.fov+=(fov-camera.fov)*(1-Math.exp(-elapsed*9));camera.updateProjectionMatrix();}
 if(!active){aim.set(1.5,.45,2.9);desired.set(15.5+Math.sin(tick*.15)*1.2,7.9,18.4+Math.cos(tick*.13)*1.15);}
 else if(mode==='battle'||mode==='battle-entry'){
  // View the lock from the plaza side. The seaward angle pointed straight
  // through the lintel and wheel, hiding both people during the actual choice.
  aim.set((hp.x+guard.root.position.x)*.5,.78,(hp.z+guard.root.position.z)*.5);
  desired.set(aim.x+3.9,6,aim.z-7.1);
 }
 else{
  // Scale the existing hero-centred camera offset, not its angle, lens or wheel zoom.
  const distance=exploreDistance(innerWidth,innerHeight,touch,dialogue||mode==='set');
  aim.set(hp.x,.55,hp.z);
  desired.set(aim.x+Math.sin(angle)*11*zoom*distance,aim.y+(10.2*zoom-aim.y)*distance,aim.z+Math.cos(angle)*11*zoom*distance);
 }
 desired.lerp(camera.position,reduced?0:Math.exp(-elapsed*6.2));
 camera.position.copy(desired);look.lerp(aim,reduced?1:1-Math.exp(-elapsed*7.4));camera.lookAt(look);
 const off=dialogueProjection(innerWidth,innerHeight,active&&mode&&!cabin?.active?dialogueBox:null);
 projectionX=approachProjection(projectionX,off.x,elapsed,reduced);
 projectionY=approachProjection(projectionY,off.y,elapsed,reduced);
 const ox=Math.abs(projectionX)<.5?0:Math.round(projectionX),oy=Math.abs(projectionY)<.5?0:Math.round(projectionY);
 if(ox||oy){
  if(!camera.view?.enabled||camera.view.offsetX!==ox||camera.view.offsetY!==oy||camera.view.fullWidth!==innerWidth||camera.view.fullHeight!==innerHeight)
   camera.setViewOffset(innerWidth,innerHeight,ox,oy,innerWidth,innerHeight);
 }else if(camera.view?.enabled)camera.clearViewOffset();
 if(gaitProbe){
  camera.updateMatrixWorld();
  const screen=actor=>{
   const head=actor.root.getObjectByName('Head');
   const point=(head??actor.root).getWorldPosition(new T.Vector3()).project(camera);
   return [(point.x+1)*innerWidth*.5,(1-point.y)*innerHeight*.5];
  };
  window.__veyrLedger={off:[ox,oy],scout:screen(hero),mira:screen(mira),guard:screen(guard)};
 }
 const nextDpr=advanceFrameQuality(quality,elapsed,active);if(nextDpr!=null)renderer.setPixelRatio(nextDpr);
 renderer.render(scene,camera);
 // The first submitted 3D frame never waits for optional scenery physics.
 if(!requestedSceneryPhysics){requestedSceneryPhysics=true;setTimeout(()=>void physics.start(stage.barrel),0);}
}
async function boot(){
 scene=new T.Scene();
 renderer=new T.WebGLRenderer({antialias:!touch,powerPreference:'high-performance'});renderer.setPixelRatio(quality.dpr);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;$('viewport').append(renderer.domElement);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();say('Grafik bağlamı kapandı. Kayıt duruyor, sayfayı yenile.');});
 camera=new T.PerspectiveCamera(42,1,.08,130);camera.position.set(17,10,19);
 stage=createWorld(T,scene);resize();
 if(typeof ResizeObserver==='function'){const panel=$('panel');new ResizeObserver(()=>{dialogueBox=panel.hidden?null:panel.getBoundingClientRect();}).observe(panel);}
 portraitLight=new T.PointLight(0xffcda8,0,5,2);faceFill=new T.PointLight(0x8ac9d7,0,4,2);scene.add(portraitLight,faceFill);
 const oak=new T.MeshStandardMaterial({color:0x72533a,roughness:.72}),rim=new T.MeshStandardMaterial({color:0x2c3739,metalness:.6,roughness:.44});const keg=new T.Group();const hull=new T.Mesh(new T.CylinderGeometry(.24,.25,.66,13),oak);keg.add(hull);for(const y of [-.22,.22]){const band=new T.Mesh(new T.CylinderGeometry(.253,.255,.045,13),rim);band.position.y=y;keg.add(band);}keg.position.set(10.3,.37,2.48);keg.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});scene.add(keg);stage.barrel=keg;addEventListener('resize',resize);
 const gltf=new GLTFLoader(),[model,player]=await Promise.all([gltf.loadAsync(new URL('./assets/mira-veyrliman.glb',import.meta.url).href),gltf.loadAsync(new URL('./assets/izci-form.glb',import.meta.url).href),stage.ready??Promise.resolve()]);
 hero=character(player,null,'scout');mira=character(model,null,'mira');guard=character(player,'#392423','guard');hero.face=prepareFacialSurface(hero.root,'scout');mira.face=prepareFacialSurface(mira.root,'mira');hero.root.position.set(...actors.hero);mira.root.position.set(...actors.mira);guard.root.position.set(...actors.guard);if(state.outcome)mira.root.position.set(-2,0,-8);mira.root.rotation.y=.05;guard.root.rotation.y=-.6;contacts=[hero.root.position,mira.root.position,guard.root.position];
 walkData=(new URLSearchParams(location.search).get('yuruyus')!=='eski')?capturedWalk(hero.root):null;
 if(walkData)hero.clips.Walk=hero.mixer.clipAction(walkData.clip);
 if(walkData)miraFeet=playerFeet(mira.root,(x,z)=>stage.groundY(x,z),null,{human:true});
 if(walkData)void createMotionBank(new URL('/prova/mocap-rig/data/',location.href)).then(bank=>{
  hero.mocap=attachMotionLayer(hero.root,'izci',bank);mira.mocap=attachMotionLayer(mira.root,'mira',bank);
  guard.mocap=attachMotionLayer(guard.root,'izci',bank);
  if(guard.mocap){guard.mocap.list=guard.mocap.list.filter(j=>j.bone.name!=='Hips');guard.mocap.count.idle=2;}
  $('load').textContent=bank.count+' insan kaydı · yön ve zemin eşleşmesi açık';
 }).catch(()=>{});
 feet=playerFeet(hero.root,(x,z)=>stage.groundY(x,z),(x,z,i)=>sound.step(z>=2.85,i===0?-.10:.10),{human:!!walkData});
 const markerGeo=new T.TorusGeometry(.31,.025,7,28);const markers=[];for(const [id,p] of Object.entries(points)){const m=new T.Mesh(markerGeo,new T.MeshBasicMaterial({color:p.color||0xdfb887,transparent:true,opacity:.72}));m.rotation.x=-Math.PI/2;m.position.set(p.x,.035,p.z);m.userData.spot=id;scene.add(m);markers.push(m);}
 renderer.domElement.addEventListener('pointerup',e=>{if(!active||mode||cabin?.active||e.button>0)return;pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);ray.setFromCamera(pointer,camera);if(!ray.ray.intersectPlane(floor,hit))return;for(const [id,p] of Object.entries(points)){const test=new T.Vector3(p.x,id==='mira'?1.05:.05,p.z).project(camera);const d=Math.hypot(e.clientX-(test.x*.5+.5)*innerWidth,e.clientY-(-test.y*.5+.5)*innerHeight);if(d<(touch?31:26)){if(Math.hypot(hero.root.position.x-p.x,hero.root.position.z-p.z)<2.15)act(id);else{hover=id;select(p.x,p.z);}return;}}hover=null;select(hit.x,hit.z);});
 renderer.domElement.addEventListener('wheel',e=>{if(active&&!mode){zoom=T.MathUtils.clamp(zoom+e.deltaY*.0008,.72,1.3);e.preventDefault();}},{passive:false});
 addEventListener('keydown',e=>{if(!active||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='Escape'){if(mode==='battle-entry')cancelBattleEntry();else if(mode!=='battle')close();return;}if((e.key==='e'||e.key==='Enter')&&!mode&&nearInteract()){e.preventDefault();act(nearInteract());}if(e.key.toLowerCase()==='q'&&!mode)angle+=Math.PI/3;});
 $('routeToggle').onclick=()=>toggleTrail($('routeList').hidden);
 $('rotate').onclick=()=>angle+=Math.PI/3;$('mute').textContent='Ses · '+(silent?'Kapalı':'Açık');$('mute').onclick=()=>{silent=!silent;sound.set(silent);try{localStorage.setItem('veyr-silent',silent?'1':'0');}catch{} $('mute').textContent='Ses · '+(silent?'Kapalı':'Açık');};
 comparison=createComparison(renderer);atlas=createAtlas(renderer);cabin=createCabin(renderer,player,sound);$('cabinStart').disabled=false;$('compareStart').disabled=false;$('atlasStart').disabled=false;
 const params=new URLSearchParams(location.search);if(params.get('kamara')==='1')void cabin.open('menu',$('cabinStart'));else if(params.get('atlas')==='1')atlas.open($('atlasStart'));else if(params.get('karakter')==='1')comparison.open($('compareStart'));
 $('start').onclick=session;$('start').disabled=false;$('start').childNodes[0].textContent=hasSave?'Yolculuğa devam et ':'İskeleye in ';$('load').textContent='3B sahne hazır · dokunmatik veya fare';requestAnimationFrame(frame);
}
boot().catch(e=>{console.error(e);$('load').textContent='3B sahne başlatılamadı. WebGL 2 etkin bir tarayıcıyla yeniden aç.';});
