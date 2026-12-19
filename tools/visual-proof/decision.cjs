const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8224/prova/adim-temasi/';
const key='veyr-web3d-adim-temasi-v1';
const routes=[['kanıt','Kanıtı göster'],['vana','Vanayı aç'],['kanal','Bakım kanalına gir'],['çatışma','Muhafızla yüzleş']];
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-gl=angle']});
try{for(const [route,button] of routes){
 const p=await b.newPage({viewport:{width:route==='çatışma'?390:844,height:route==='çatışma'?844:390},hasTouch:true,isMobile:true});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.addInitScript(({route,key})=>{
  localStorage.setItem('veyr-web3d-save-v1','OLD-ROOT');localStorage.setItem('veyr-web3d-motion-v1','OLD-MOTION');
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({met:true,manifest:route!=='vana',seal:route==='kanıt'}));
  let t,cb;const w=WebGL2RenderingContext.prototype;
  for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const f=w[key];w[key]=function(...a){if(!window.skipFrame)return f.apply(this,a);};
  }
  window.requestAnimationFrame=f=>(cb=f,1);
  window.advance=(n,stop=false)=>{t??=performance.now();for(let i=0;i<n;i++){
   if(stop&&!document.querySelector('#panel').hidden)break;
   window.skipFrame=i<n-1;const f=cb;cb=null;f?.(t+=85);
  }window.skipFrame=false;};
 },{route,key});
 await p.goto(url,{waitUntil:'networkidle'});await p.locator('#start:not([disabled])').waitFor();await p.locator('#start').tap();
 const go=async n=>{await p.locator('#routeToggle').evaluate(e=>e.click());await p.locator('#routeList').getByRole('button',{name:n,exact:true}).evaluate(e=>e.click());await p.evaluate(()=>advance(500,true));};
 const pick=n=>p.locator('#choices').getByRole('button',{name:n,exact:true}).evaluate(e=>e.click());
 await go('Set kapısı');
 assert(await p.getByRole('heading',{name:'Vapura nasıl gireceksin?'}).isVisible());
 const can=p.getByRole('button',{name:'Kanıtı göster',exact:true});
 assert.equal(await can.isEnabled(),route==='kanıt');
 if(route==='vana')assert.match(await can.innerText(),/Yolcu listesi ve Sahte mühür/);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth),true);
 await pick(button);
 if(route==='çatışma'){
  assert(await p.getByRole('heading',{name:'Kıyı muhafızı'}).isVisible());
  assert.equal(await p.getByRole('button',{name:'Vur',exact:true}).isDisabled(),true);
  await pick('İlerle');await pick('İlerle');await pick('Savun');
  assert(await p.getByText('Karşılık hazır',{exact:true}).isVisible());
  assert.match(await p.getByRole('button',{name:'Vur',exact:true}).innerText(),/−2 can/);
  await pick('Kolu çek');
 }
 await go('Vapur güvertesi');
 assert(await p.getByRole('heading',{name:'İsimlerin bedeli'}).isVisible());
 assert.match(await p.locator('#decision-context').innerText(),new RegExp(({kanıt:'Kanıtla açtın',vana:'Vanayla açtın',kanal:'Kanaldan geçtin',çatışma:'Muhafızın hattını geçtin'})[route]));
 await pick('Kampa dön');await go('Kamp ateşi');
 assert(await p.getByRole('heading',{name:'Bir liste, iki bedel'}).isVisible());
 await pick(route==='kanal'?'Defteri meydanda oku':'Yolcuların adlarını koru');
 assert(await p.getByRole('heading',{name:'Veyr’de bir gece'}).isVisible());
 const s=await p.evaluate(k=>[JSON.parse(localStorage.getItem(k)),localStorage.getItem('veyr-web3d-save-v1'),localStorage.getItem('veyr-web3d-motion-v1')],key);
 assert.equal(s[0].route,route);assert(s[0].epilogue);assert.deepEqual(s.slice(1),['OLD-ROOT','OLD-MOTION']);assert.deepEqual(errs,[]);
 console.log('PASS',route,'evidence/forecast, original route, epilogue, isolated save, no JS/GL errors');
 await p.close();
}
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
