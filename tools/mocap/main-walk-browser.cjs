const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const assert=require('node:assert/strict');
const url=(process.argv[2]||'http://127.0.0.1:8186/prova/')+'?adim=1';
const isPreview=new URL(url).pathname.startsWith('/prova/');
const isMotion=new URL(url).pathname.startsWith('/prova/hareket/');
const isDecision=new URL(url).pathname.startsWith('/prova/karar/');
const isSettling=true;
const isHuman=new URL(url).pathname.startsWith('/prova/insan-hareketi/');
const key='veyr-web3d-save-v1';
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
try{const p=await b.newPage({viewport:{width:980,height:640},hasTouch:true});p.setDefaultTimeout(30000);const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await p.addInitScript(()=>{let cb,t;const W=WebGL2RenderingContext.prototype;for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const fn=W[key];W[key]=function(...args){if(!window.stepping)return fn.apply(this,args);};}window.requestAnimationFrame=f=>(cb=f,1);window.advance=(n,waitPanel=false)=>{t??=performance.now();const data=[];for(let i=0;i<n;i++){if(waitPanel&&!document.querySelector('#panel').hidden)break;window.stepping=i<n-1;const f=cb;cb=null;f?.(t+=16.66667);if(window.__veyrGait)data.push(window.__veyrGait);}window.stepping=false;return data;};});
await p.goto(url,{waitUntil:'networkidle'});await p.locator('#start:not([disabled])').waitFor();if(isPreview)await p.evaluate(()=>localStorage.setItem('veyr-web3d-save-v1','unchanged-existing-entry'));if(isMotion)await p.evaluate(()=>localStorage.setItem('veyr-web3d-prove-gait-v1','unchanged-visual-preview'));await p.getByText('186 insan kaydı',{exact:false}).waitFor();await p.locator('#start').tap();
const go=async n=>{await p.locator('#routeToggle').evaluate(b=>b.click());await p.locator('#routeList').getByRole('button',{name:n,exact:true}).evaluate(b=>b.click());const data=await p.evaluate(()=>advance(1400,true));assert(await p.locator('#panel').isVisible(),n+' '+await p.locator('#status').innerText());return data;};
const choose=n=>p.locator('#choices').getByRole('button',{name:n,exact:false}).evaluate(b=>b.click());
const street=await go('Mira’yla konuş');
assert(street.filter(x=>x.footPhase==='walk'&&x.clip==='CapturedWalk'&&x.source==='113_25').length>30,'actual game frames must be driven by recorded gait');
assert(street.some(x=>x.speed>.25&&x.speed<1.4),'approach ramps speed');
console.log('PASS: actual main entry uses recorded leg and body clip CMU 113_25');
if(isSettling){
 let data=[];
 if(true){
  for(let i=0;i<9;i++)data.push(...await p.evaluate(()=>advance(27)));
  assert(data.some(s=>s.mocap?.kind==='conversation'&&s.mocap?.id&&s.mocap?.amount>.024),'Scout human conversation plays');
  assert(data.some(s=>s.miraMocap?.kind==='conversation'&&s.miraMocap?.id&&s.miraMocap?.amount>.024),'Mira human conversation plays');
  console.log('PASS: real human motion visibly influences both character skeletons during dialogue.');
  const pivots=[...street,...data].filter(q=>q.footPhase==='pivot'&&q.pivot);
  assert(pivots.length>8,'the new turn must play through root gameplay');
  for(const q of pivots){const f=q.feet[1-q.pivot.swing];assert(f.stance);assert(Math.hypot(...f.foot.map((x,j)=>x-f.planted[j]))<.027);}
  console.log('PASS: explicit turning segments retain the support boot during travel and dialogue.',pivots.length);

 }else data=await p.evaluate(()=>advance(155));
 const watch=data.filter(s=>s.mode==='mira'&&s.footPhase==='settle').slice(-65);
 assert(watch.length>50,'real talk played with active two-foot planting');
 const anchor=watch[0].feet;
 for(const t of watch)for(let i=0;i<2;i++){
  const f=t.feet[i];assert(f.stance);
  assert(Math.hypot(...f.foot.map((v,j)=>v-anchor[i].foot[j]))<.009);
 }
 console.log('PASS: approach to Mira, pivot, settle and planted feet during dialogue.');
}
await choose('Mührü ve listeyi bulurum');const gate=await go('Set kapısı');await choose('Vanayı aç');const ferry=await go('Vapur güvertesi');
const stats={};for(const [name,data] of [['street',street],['gate',gate],['ferry',ferry],['ramp',ferry.filter(s=>s.position[0]>4.26&&s.position[0]<6.0&&s.position[2]>9.9)]]){
const xz=[],y=[],worldDX=[];let prev=null,n=0;for(const q of data){if(q.weight<.97||!q.feet)continue;for(let i=0;i<2;i++){const f=q.feet[i];if(!f.stance)continue;const [a,h,c]=f.foot,[x,k,z]=f.planted;xz.push(Math.hypot(a-x,c-z));y.push(h-k);const old=prev?.feet?.[i];if(old?.stance&&old.planted.every((k,j)=>k===f.planted[j]))worldDX.push(Math.hypot(a-old.foot[0],c-old.foot[2]));n++;}prev=q;}
const max=p=>p.length?Math.max(...p):null, min=p=>p.length?Math.min(...p):null;stats[name]={n,maxXZ:max(xz),minY:min(y),maxY:max(y),maxFrameSlip:max(worldDX),last:data.at(-1)?.position};
}
console.log(JSON.stringify(stats));assert(stats.ramp.n>8);assert(stats.street.n>8);
for(const s of Object.values(stats)){assert.ok(s.maxXZ<.03,JSON.stringify(s));assert.ok(s.minY>-.01,JSON.stringify(s));}
const walking=[...street,...gate,...ferry].filter(f=>f.footPhase==='walk'&&f.weight>.96&&f.speed>1.05&&Number.isFinite(f.facing));
const bodyErrors=walking.map(f=>Math.abs(Math.atan2(Math.sin(f.facing-f.course),Math.cos(f.facing-f.course)))*180/Math.PI).sort((a,b)=>a-b);
assert(bodyErrors.length>80);const p95=bodyErrors[Math.floor(.95*bodyErrors.length)];
assert(p95<16, 'pelvis versus route p95 '+p95);
console.log('PASS storefront body facing: '+walking.length+' actual game frames, '+p95.toFixed(2)+'° p95.');
assert.deepEqual(errors,[]);
const saved=await p.evaluate(k=>localStorage.getItem(k),key);
await choose('Kamarayı incele');await p.locator('#cabin').waitFor();await p.locator('#cabinLamp:not([disabled])').waitFor();
await p.locator('#cabinLamp').evaluate(b=>b.click());await p.evaluate(()=>advance(260));
await p.getByRole('button',{name:'Fener · Kapalı'}).waitFor();
await p.locator('#cabinNote').evaluate(b=>b.click());await p.evaluate(()=>advance(260));
assert(await p.locator('#cabinNoteText').isVisible());
await p.locator('#cabinExit').evaluate(b=>b.click());assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),saved);
await choose('Kampa dön');await go('Kamp ateşi');await choose('Yolcuların adlarını koru');
if(isPreview)assert.equal(await p.evaluate(()=>localStorage.getItem('veyr-web3d-save-v1')),'unchanged-existing-entry');
if(isMotion)assert.equal(await p.evaluate(()=>localStorage.getItem('veyr-web3d-prove-gait-v1')),'unchanged-visual-preview');
await p.goto(url,{waitUntil:'networkidle'});await p.locator('#start:not([disabled])').waitFor();
assert.match(await p.locator('#start').innerText(),/devam/);assert.deepEqual(errors,[]);
console.log('PASS: touch entry, stone/gate/ramp, cabin valve/book, camp and reload; no change to existing save; zero JS/shader errors.');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
