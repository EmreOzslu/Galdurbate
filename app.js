(function(){
 "use strict";
 const S=globalThis.KGStory,C=globalThis.KGCombat, $=id=>document.getElementById(id);
 const KEY="kayip-gelgit-v1", BACK=KEY+"-backup", SET=KEY+"-settings";
 let state=null,screen="home",job="setci",tag=null,lastName="",timer=null,actions=[],focusTitle=false,ctx=null;
 const val=(v)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function data(k){try{return localStorage.getItem(k);}catch{return null;}}
 function write(k,v){try{localStorage.setItem(k,v);return true;}catch{return false;}}
 function read(){
  for(const k of [KEY,BACK])try{
   const q=JSON.parse(data(k)||"null");
   if(!q||q.version!==1||!S.LOC[q.loc]||!S.PROF[q.prof]||!["story","combat"].includes(q.mode)||!["rescue","intro","open","resolve","ended"].includes(q.quest)||typeof q.name!=="string"||!Number.isInteger(q.rng)||!Array.isArray(q.log)||q.log.length>36||!q.e||!q.flags||!q.team)continue;
   if(q.quest==="ended"&&!S.RESULT[q.result]||q.quest==="resolve"&&!S.RESULT[q.pendingRoute])continue;
   if(q.mode==="combat"){q.combat=C.hydrate(q.combat);if(!q.combat||q.combat.status!=="playing")continue;}
   return q;
  }catch{}
  return null;
 }
 let prefs={sound:35,motion:true};try{const q=JSON.parse(data(SET)||"null");if(q&&Number.isFinite(q.sound))prefs={sound:Math.max(0,Math.min(100,q.sound)),motion:q.motion!==false};}catch{}
 function toast(s){const el=$("toast");el.textContent=s;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>{el.hidden=true},2400);}
 function save(notify=false){
  if(!state)return;
  state.savedAt=Date.now();
  const old=data(KEY);try{if(old&&JSON.parse(old)?.version===1)write(BACK,old);}catch{}
  const ok=write(KEY,JSON.stringify(state));if(notify||!ok)toast(ok?"Sefer kaydedildi.":"Bu tarayıcıda kayıt tutulamadı.");
 }
 function tone(kind="click"){
  if(prefs.sound<=0)return;
  try{
   if(!ctx){const F=window.AudioContext||window.webkitAudioContext;if(!F)return;ctx=new F();}
   if(ctx.state==="suspended")ctx.resume().catch(()=>{});
   const notes=kind==="victory"?[196,262,392]:kind==="move"?[92]:[148];
   for(let i=0;i<notes.length;i++){
    const n=ctx.createOscillator(),gg=ctx.createGain(),t=ctx.currentTime+i*.145; n.type="sine";n.frequency.value=notes[i];
    gg.gain.setValueAtTime(.0001,t);gg.gain.exponentialRampToValueAtTime(Math.max(.00013,prefs.sound/2200),t+.024);gg.gain.exponentialRampToValueAtTime(.0001,t+(notes.length>1?.8:.23));
    n.connect(gg).connect(ctx.destination);n.start(t);n.stop(t+(notes.length>1?.83:.26));
   }
  }catch{}
 }
 const main=$("game"),scene=$("scene"), dlg=$("dialog"), db=$("dialogBody");
 function prefsApply(){document.documentElement.classList.toggle("nomotion",!prefs.motion);}
 function dialog(html){db.innerHTML=html;if(!dlg.open){if(dlg.showModal)dlg.showModal();else dlg.setAttribute("open","");}}
 function close(){if(dlg.close)dlg.close();else dlg.removeAttribute("open");}
 $("closeDialog").onclick=close;
 $("settings").onclick=()=>dialog('<p class="kicker">Erİşİlebİlİrlİk</p><h3>Ayarlar</h3><label class="modal-label" for="vol">Oyun sesi <output id="voltext">'+prefs.sound+'%</output></label><input id="vol" type="range" min="0" max="100" value="'+prefs.sound+'"><p><label><input id="motion" type="checkbox" '+(prefs.motion?"checked":"")+'> Hafif animasyona izin ver</label></p><p class="muted">Oyun sesi yalnız düğme ve sahne vurgularında kullanılır.</p>');
 db.oninput=e=>{if(e.target.id==="vol"){prefs.sound=+e.target.value;$("voltext").textContent=prefs.sound+"%";tone();}if(e.target.id==="motion")prefs.motion=e.target.checked;prefsApply();write(SET,JSON.stringify(prefs));};
 $("home").onclick=e=>{e.preventDefault();if(state)save();screen="home";render(true);};
 $("save").onclick=()=>save(true);
 $("journal").onclick=()=>{if(!state)return;const notes=Object.keys(state.e).map(k=>S.EV[k]).filter(Boolean);dialog('<p class="kicker">SEYİR KAYDI</p><h3>Defter</h3><h4>Bulunan izler</h4>'+(notes.length?'<ul class="note-list">'+notes.map(([t,d])=>'<li><b>'+val(t)+'</b><br>'+val(d)+'</li>').join("")+'</ul>':'<p class="muted">İlk ipucunu henüz bulmadın.</p>')+'<h4>Son kararlar</h4><ul class="note-list">'+state.log.slice(-10).reverse().map(x=>'<li>'+val(x)+'</li>').join("")+'</ul>');};
 const button=(id,l,desc="",pill="",n="")=>'<button class="choice" data-do="'+val(id)+'" type="button"><span class="mark">'+val(n||"◇")+'</span><span><strong>'+val(l)+'</strong>'+(desc?'<span class="explain">'+val(desc)+'</span>':"")+'</span>'+(pill?'<span class="tag">'+val(pill)+'</span>':"<span></span>")+'</button>';
 const intro=()=>'<section class="menu"><p class="kicker">Veyr · birinci bölüm</p><h1 tabindex="-1">Kayıp<br>Gelgit</h1><div class="hairline"></div><p class="intro">Deniz bir mahalleyi geri verdi. Şehir, içinde kimin yaşadığını unuttu.</p><p class="muted">Kayıp Vapur · Özgün, tek kişilik taktik rol yapma oyunu</p><div class="menu-buttons"><button class="primary" data-do="select">Yeni sefer</button>'+(read()?'<button class="flat" data-do="continue">Kaldığın yerden devam et</button>':"")+'</div><p class="footer-note">Türkçe · Tarayıcıda oynanır · Yerel kayıt</p></section>';
 const chooser=()=>'<section class="menu panel"><p class="kicker">Yolcu kaydı</p><h2 tabindex="-1">Kim olarak döndün?</h2><label for="traveler">Yolcunun adı</label><input type="text" maxlength="24" id="traveler" value="'+val(lastName)+'" placeholder="Adsız Yolcu" autocomplete="off"><div class="classes">'+Object.entries(S.PROF).map(([id,r])=>'<button type="button" class="choice '+(job===id?"selected":"")+'" data-do="job:'+id+'" aria-pressed="'+(job===id)+'"><span class="mark">◇</span><span><strong>'+val(r.name)+'</strong><span class="explain">'+val(r.desc)+'</span></span><span></span></button>').join("")+'</div><div class="menu-buttons"><button class="primary" data-do="start">İskeleye in</button><button class="flat" data-do="back">Geri</button></div></section>';
 function statusName(n){return n>=2?"Yanında duruyor":n<0?"Kararına kırgın":"Sözünü dinliyor";}
 function story(){
  const r=S.locationText(state);scene.dataset.art=r.art||S.LOC[state.loc].art;
  const x=S.rows(state);
  const npc=r.npc?'<div class="npc"><img src="assets/'+val(r.npc)+'.svg" alt=""><div><strong>'+val(r.npc==="mira"?"Kaptan Mira":"Erel, Çancı")+'</strong><p class="muted">'+val(r.line)+'</p></div></div>':"";
  const places=S.canMove(state)?'<nav class="places" aria-label="Yakın bölgeler">'+Object.entries(S.LOC).map(([k,d])=>'<button type="button" data-do="go:'+k+'" '+(k===state.loc?'aria-current="page"':'')+'>'+val(d.label)+'</button>').join("")+'</nav>':"";
  const rr=state.roll?'<div class="paper"><div class="dice">'+state.roll.xs.map(v=>'<span class="die">'+v+'</span>').join("")+' + '+state.roll.b+' · '+val({full:"Tam başarı",cost:"Bedelli ilerleme",fail:"Başarısızlık: yeni ipucu"}[state.roll.kind])+'</div><span class="muted">7 ve üstü bedelli ilerleme, 10 ve üstü tam başarı.</span></div>':"";
  let ending="";
  if(state.result){
   const e=S.RESULT[state.result];ending='<div class="paper"><span class="tag">Kalıcı sonuç</span><p style="margin:.5em 0 0">'+val(e.cost)+'</p></div>';
  }
  return '<div class="layout"><div>'+places+'<article class="panel"><p class="kicker">'+val(r.k)+'</p><h2 tabindex="-1">'+val(r.title)+'</h2><p class="story">'+val(r.p)+'</p>'+npc+rr+ending+'<div class="choices" aria-label="Eylemler">'+x.map((a,i)=>button("story:"+a.id,a.label,a.sub,a.tag,String(i+1).padStart(2,"0"))).join("")+'</div></article></div><aside class="aside"><div class="side-card"><p class="kicker">Yolcu</p><h3>'+val(state.name)+'</h3><p>'+val(S.PROF[state.prof].name)+' · '+Object.keys(state.e).length+' iz</p></div><div class="side-card"><p class="kicker">Beraberindekiler</p>'+(state.flags.mira?comp("mira","Mira"):"")+(state.flags.erel?comp("erel","Erel"):"")+(!state.flags.mira&&!state.flags.erel?'<p>Henüz yalnızsın.</p>':"")+'</div></aside></div>';
 }
 function comp(id,label){return '<div class="comp"><img alt="" src="assets/'+id+'.svg"><div><b>'+label+'</b><span>'+statusName(state.team[id])+'</span></div></div>';}
 function battle(){
  scene.dataset.art="arena";
  const s=state.combat,active=s.units.find(u=>u.id===s.active), legend={deck:"Güverte",water:"Su",cover:"Siper",lever:"İşaret kolu"};
  actions=C.legal(s);
  const tile=s.tiles.map(t=>{
   const u=s.units.find(u=>u.hp>0&&u.x===t.x&&u.y===t.y), find=actions.findIndex(a=>a.type==="move"&&a.x===t.x&&a.y===t.y);
   let role=u?(u.id==="player"?"S":u.id==="warden"?"N":u.id==="watcher"?"F":u.name[0]):t.type==="lever"?"⊕":t.type==="cover"?"▦":"";
   return '<button type="button" class="tile '+(u?.id===s.active?"active ":"")+(find>=0?"offer":"")+'" data-kind="'+val(t.type)+'" data-do="tile:'+t.x+':'+t.y+'" aria-label="'+val((u?u.name+" "+u.hp+" can · ":"")+legend[t.type]+" "+(t.x+1)+"/"+(t.y+1)+(find>=0?" · İlerle":""))+'">'+(u?'<span class="unit '+(u.side==="enemy"?"enemy":"")+'">'+val(role)+'</span><small>'+u.hp+'</small>':val(role))+'</button>';
  }).join("");
  const menu=actions.map((a,i)=>a.type==="move"?"":button("combat:"+i,a.label,a.detail,a.cost?a.cost+" Tempo":"")).join("");
  return '<article class="panel arena"><p class="kicker">Sıra tabanlı karşılaşma</p><h2 tabindex="-1">Set Muhafızları</h2><p class="muted">Sarı halkalı kişi sırada. İşaret kollarını birlikte çekerek çatışmayı bitirebilir veya nöbetçileri etkisiz bırakabilirsin.</p><div class="turn"><span class="tag">Tur '+s.round+'</span><span class="tag">'+val(active?.name)+' · '+s.tempo+'/3 Tempo</span><span class="tag">Kollar '+((s.signal&1)+(s.signal>>1&1))+'/2</span></div><div class="arena-body"><div><div class="board" aria-label="8 sütun 6 satır çatışma alanı">'+tile+'</div><p class="partners">'+s.units.filter(u=>u.side==="ally").map(u=>val(u.name)+": "+u.hp+"/"+u.maxHp).join(" · ")+'</p><p class="combat-log" aria-live="polite">'+s.log.slice(-4).map(val).join("<br>")+'</p></div><div class="combat-actions" aria-label="Taktik eylemler">'+menu+'</div></div><p class="footer-note">Açık çerçeveli komşu kareye tıklayarak ilerle. Siper, eylem ve kollar için sağdaki düğmeleri kullan. Yer yetersizse liste alta iner.</p></article>';
 }
 function render(f=false){
  prefsApply();
  $("journal").hidden=screen!=="play";$("save").hidden=screen!=="play";
  if(screen==="home"){scene.dataset.art="quay";main.innerHTML=intro();}
  else if(screen==="choose"){scene.dataset.art="market";main.innerHTML=chooser();}
  else main.innerHTML=state.mode==="combat"?battle():story();
  if(f){const h=main.querySelector("h1,h2");h?.focus({preventScroll:true});window.scrollTo?.({top:0,left:0,behavior:"instant"});}
 }
 function perform(a){const before=state.combat,next=C.act(before,a);if(next===before)return;state.combat=next;const done=next.status!=="playing";if(done){tone(next.status==="win"?"victory":"click");S.combatDone(state,next.status,next.signal===3?"lever":next.reason);}else tone(a.type==="move"?"move":"click");save();render(done);}
 main.addEventListener("input",e=>{if(e.target.id==="traveler")lastName=e.target.value;});
 main.addEventListener("click",e=>{
  const b=e.target.closest("button[data-do]");if(!b)return;
  const [k,...rest]=b.dataset.do.split(":"),id=rest.join(":");
  if(k==="tile"){
   const [x,y]=rest.map(Number),a=actions.find(a=>a.type==="move"&&a.x===x&&a.y===y);
   if(a){perform(a);main.querySelector('[data-do="tile:'+x+':'+y+'"]')?.focus({preventScroll:true});}
   else {const u=state.combat.units.find(u=>u.x===x&&u.y===y&&u.hp>0);if(u)toast(u.name+" · "+u.hp+" can");}
   return;
  }
  if(k==="combat"){const a=actions[+id];if(a)perform(a);return;}
  tone();
  if(k==="select"){screen="choose";render(true);return;}
  if(k==="back"){screen="home";render(true);return;}
  if(k==="job"&&S.PROF[id]){job=id;render();main.querySelector('[data-do="job:'+id+'"]')?.focus();return;}
  if(k==="start"){
   if(read()&&!tag){tag="new";dialog('<p class="kicker">Yeni sefer</p><h3>Önceki kaydın yedeğe alınacak.</h3><p class="muted">Bu prototipte bir aktif sefer ve son iyi yedek var.</p><button class="primary" id="confirmStart" type="button">Yeni seferi başlat</button>');$("confirmStart").onclick=()=>{close();start();};return;}
   start();return;
  }
  if(k==="continue"){state=read();if(!state){toast("Açılabilir kayıt yok.");return;}screen="play";render(true);return;}
  if(k==="go"&&S.canMove(state)&&S.LOC[id]){state.loc=id;state.roll=null;save();render(true);return;}
  if(k==="story"){
   state.roll=null;if(!S.act(state,id))return;
   if(state.mode==="combat")state.combat=C.create(state.rng,state.flags.erel?["mira","erel"]:["mira"],state.prof);
   save();render(true);
  }
 });
 function start(){state=S.fresh(lastName,job,(Date.now()&0xffffffff)>>>0);screen="play";tag=null;save();render(true);}
 dlg.addEventListener("close",()=>{tag=null;});
 document.addEventListener("keydown",e=>{
  if(screen!=="play"||state.mode!=="story"||dlg.open||e.altKey||e.ctrlKey||e.metaKey||e.target?.matches?.("input,textarea,select"))return;
  if(/^[1-6]$/.test(e.key)){const b=main.querySelectorAll('[data-do^="story:"]')[+e.key-1];if(b){e.preventDefault();b.click();}}
 });
 render();
})();
