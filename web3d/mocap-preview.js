import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const $=id=>document.getElementById(id);
const category={all:'Tümü',walk:'Yürüyüş',turn:'Dönüş',sidestep:'Yan ve geri adım',balance:'Ağırlık aktarımı',stairs:'Merdiven','start-stop':'Kalkış / duruş',carry:'Taşıma',conversation:'Konuşma',idle:'Bekleme','sit-stand':'Oturma / kalkma'};
const assetBase=new URL('data/',location.href);
const format=v=>Math.floor(v/60)+':'+(v%60).toFixed(1).padStart(4,'0');
const clips=new Map(),buffers=new Map();
let current,actors,manifest,selected,clock=0,heading=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,stamp=0,request=0;
function supported(){return Promise.resolve().then(()=>fetch(new URL('index.json',assetBase))).then(r=>{if(!r.ok)throw Error('Kayıt dizini açılmadı.');return r.json();});}
function option(value,text){const o=document.createElement('option');o.value=value;o.textContent=text;return o;}
function list(){
 const group=$('filter').value;
 const candidates=manifest.clips.filter(c=>group==='all'||c.category===group);
 $('take').replaceChildren(...candidates.map(c=>option(c.id,c.id+' · '+c.label)));
 if(candidates.some(c=>c.id===selected))$('take').value=selected;
 void choose($('take').value);
}
function bounds(row,bytes){
 if(row.offset<0||row.offset+row.bytes>bytes.byteLength||row.offset%2||row.bytes%2)throw Error('Kayıt boyutu doğrulanmadı.');
 return new Int16Array(bytes,row.offset,row.bytes/2);
}
async function choose(id){
 const row=clips.get(id);if(!row)return;
 const token=++request;selected=id;$('loading').hidden=false;$('loading').textContent='Kayıt yükleniyor…';
 try{
  if(!buffers.has(row.part)){
   const p=fetch(new URL('pack-'+row.part+'.bin',assetBase)).then(r=>{if(!r.ok)throw Error('Hareket paketi açılamadı.');return r.arrayBuffer()});
   buffers.set(row.part,p);p.catch(()=>buffers.delete(row.part));
  }
  const bytes=await buffers.get(row.part);if(token!==request)return;
  const q=bounds(row,bytes);
  if(q.length!==2*row.frames*(manifest.channels*4+3))throw Error('Beklenen kemik verisi eksik.');
  current={row,q};clock=0;stamp=0;apply(0,0);
  const front=new T.Vector3(0,0,1).applyQuaternion(actors[0].hip.getWorldQuaternion(new T.Quaternion()));
  heading=Math.atan2(front.x,front.z);$('seek').max=String((row.frames-1)/manifest.rate);$('seek').value=0;$('seek').disabled=false;$('play').disabled=false;$('play').textContent=playing?'Duraklat':'Oynat';
  $('source').href=(row.source??'').match(/^https:\/\/raw\.githubusercontent\.com\/una-dinosauria\/cmu-mocap\//)?row.source:'https://mocap.cs.cmu.edu/';
  $('loading').hidden=true;
  $('stage').dataset.active=id;
 }catch(e){if(token===request){$('loading').textContent=e.message;$('loading').hidden=false;}}
}
const q0=new T.Quaternion(),q1=new T.Quaternion();
function apply(i,t){
 const {row,q}=current,D=manifest.channels*4+3,f=Math.min(row.frames-1,t*manifest.rate),a=Math.floor(f),b=Math.min(a+1,row.frames-1),u=f-a;
 const base=(i*row.frames+a)*D,end=(i*row.frames+b)*D;
 const {bones,hip}=actors[i];
 for(let j=0;j<bones.length;j++){const k=4*j;
  q0.set(q[base+k],q[base+k+1],q[base+k+2],q[base+k+3]).normalize();
  q1.set(q[end+k],q[end+k+1],q[end+k+2],q[end+k+3]).normalize();
  bones[j].quaternion.copy(q0).slerp(q1,u);
 }
 const k=manifest.channels*4;
 hip.position.set(...[0,1,2].map(j=>(q[base+k+j]+(q[end+k+j]-q[base+k+j])*u)*.001));
}
async function main(){
 let renderer;
 try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}
 catch{$('loading').textContent='Bu prova için WebGL 2 gerekli.';return;}
 const scene=new T.Scene();scene.background=new T.Color(0x223237);
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio||1));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 $('stage').append(renderer.domElement);
 scene.add(new T.HemisphereLight(0xeff5f6,0x324034,1.5));
 for(const [c,v,x,y,z] of [[0xffdfb3,2.9,-2.2,3,4.4],[0xa5ccf5,1.7,2.6,2,-3]]){const l=new T.DirectionalLight(c,v);l.position.set(x,y,z);scene.add(l);}
 const floor=new T.GridHelper(12,38,0x586962,0x38484a);floor.position.y=.042;scene.add(floor);
 const camera=new T.PerspectiveCamera(34,1,.05,20);
 const loader=new GLTFLoader();
 const [m,mira,izci]=await Promise.all([supported(),loader.loadAsync(new URL('./assets/mira-atlas.glb',import.meta.url).href),loader.loadAsync(new URL('./assets/izci-human.glb',import.meta.url).href)]);
 manifest=m;
 actors=[mira,izci].map((x,i)=>{
  scene.add(x.scene);x.scene.visible=false;
  const bones=manifest.names[i].map(n=>x.scene.getObjectByName(n));
  if(bones.some(b=>!b))throw Error('İskelet eşleşemedi.');
  return {root:x.scene,bones,hip:bones[0]};
 });
 for(const c of manifest.clips)clips.set(c.id,c);
 $('stats').textContent=manifest.clips.length+' insan kaydı · 2 oyun iskeleti · '+manifest.rate+' fps örnekleme';
 const groups=new Set(manifest.clips.map(c=>c.category));
 $('filter').replaceChildren(...Object.entries(category).filter(([k])=>k==='all'||groups.has(k)).map(([k,v])=>option(k,v)));
 $('filter').onchange=list;$('take').onchange=()=>void choose($('take').value);$('take').disabled=false;
 const next=d=>{const el=$('take');el.selectedIndex=(el.options.length+el.selectedIndex+d)%el.options.length;void choose(el.value);};
 $('next').onclick=()=>next(1);$('prev').onclick=()=>next(-1);
 $('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'Duraklat':'Oynat';};
 $('seek').oninput=()=>{clock=Number($('seek').value);playing=false;$('play').textContent='Oynat';};
 list();
 let width=0,height=0;
 const size=()=>{const el=$('stage');width=el.clientWidth;height=el.clientHeight;renderer.setSize(width,height,false);};
 new ResizeObserver(size).observe($('stage'));size();
 let angle=.45;
 renderer.setScissorTest(true);
 function frame(now){
  requestAnimationFrame(frame);
  const dt=stamp?Math.min(.07,(now-stamp)*.001):0;stamp=now;
  if(!current||!width||!height)return;
  const length=(current.row.frames-1)/manifest.rate;
  if(playing)clock=(clock+dt*Number($('rate').value))%(length+.00001);
  $('seek').value=clock;$('time').textContent=format(clock);
  const target=Number($('view').value);
  angle+=(target-angle)*(1-Math.exp(-dt*12));
  const w=Math.floor(width/2);
  for(let i=0;i<2;i++){
   const vw=i?width-w:w;
   apply(i,clock);
   actors.forEach((x,j)=>x.root.visible=i===j);
   camera.aspect=vw/height;camera.fov=camera.aspect<.65?41:34;camera.updateProjectionMatrix();
   const d=Math.max(3.8,1.58/(camera.aspect*.74));
   camera.position.set(Math.sin(angle+heading)*d,1.31,Math.cos(angle+heading)*d);camera.lookAt(0,.91,0);
   renderer.setViewport(i*w,0,vw,height);renderer.setScissor(i*w,0,vw,height);renderer.render(scene,camera);
  }
 }
 requestAnimationFrame(frame);
}
main().catch(e=>{$('loading').textContent='Prova açılamadı: '+e.message;});
