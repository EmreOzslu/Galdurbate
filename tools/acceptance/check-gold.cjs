const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const location=process.argv[2]||'http://127.0.0.1:8890/prova/kabul/';
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  for(const [width,height,isReduced] of [[780,500,false],[390,740,true]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:isReduced?'reduce':'no-preference'});
   p.setDefaultTimeout(40000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{
    if(window===top){localStorage.setItem('veyr-web3d-save-v1','acceptance-sentinel');localStorage.setItem('veyr-silent','unchanged');return;}
    let f,t;const gl=WebGL2RenderingContext.prototype;
    for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const fn=gl[name];gl[name]=function(...a){if(!window.suppressDraw)return fn.apply(this,a);};}
    window.requestAnimationFrame=cb=>(f=cb,1);
    window.advanceGold=(n)=>{t??=performance.now();const values=[];for(let i=0;i<n;i++){window.suppressDraw=i<n-1;const cb=f;f=null;cb?.(t+=1000/60);if(window.__veyrGait)values.push(window.__veyrGait);}window.suppressDraw=false;return values;};
   });
   await p.goto(location,{waitUntil:'domcontentloaded'});
   const f=()=>p.frames().find(x=>x.url().includes('/oyun/'));
   await p.frameLocator('#game').locator('#start:not([disabled])').waitFor();
   const a=async n=>f().evaluate(n=>window.advanceGold(n),n);
   const choose=async n=>{await p.getByRole('button',{name:n,exact:true}).click();await p.waitForTimeout(85);};
   await a(15);await choose('Provayı başlat');await a(42);
   await choose('Yürü');const walk=await a(56);assert(walk.some(x=>x.footPhase==='walk'&&x.speed>.65&&x.source==='113_25'),'real accepted walk');
   await choose('Dur');const stop=await a(36);assert(stop.at(-1).speed<.05&&!stop.at(-1).target);
   await choose('Dön');const turn=await a(53);assert(turn.filter(x=>x.footPhase==='pivot').length>7||turn.some(x=>Math.abs(x.heading-stop.at(-1).heading)>.7),'actual navigation turn');
   await choose('Mira’yla konuş');let talking=false;
   for(let i=0;i<16&&!talking;i++){await a(38);await p.waitForTimeout(90);talking=await p.frameLocator('#game').locator('#dialog-title').textContent()==='Dönen gemi';}
   assert(talking,'actual Mira dialogue');
   await a(225);await p.waitForTimeout(120);
   assert.equal(await p.locator('#camera').textContent(),'İzometrik · %15 yakın');
   await choose('Diyaloğu kapat');await a(30);
   if(isReduced){assert(await p.getByRole('button',{name:'El işareti'}).isDisabled());assert(await p.getByRole('button',{name:'İzci’nin uzanışı'}).isDisabled());}
   else{
    await choose('El işareti');await a(30);await p.waitForTimeout(100);assert.equal(await p.locator('#mira').textContent(),'El işareti');
    await a(100);await p.waitForTimeout(100);assert.equal(await p.locator('#mira').textContent(),'Bekleme');
    await choose('İzci’nin uzanışı');await a(50);await p.waitForTimeout(120);assert.equal(await p.locator('#scout').textContent(),'Uzanıyor');
    assert.equal(await p.evaluate(()=>window.goldProof.braceApplied),10);
    await a(100);await p.waitForTimeout(120);assert.equal(await p.evaluate(()=>window.goldProof.braceApplied),0);
   }
   assert.equal(await p.evaluate(()=>localStorage.getItem('veyr-web3d-save-v1')),'acceptance-sentinel');
   assert.equal(await p.evaluate(()=>localStorage.getItem('veyr-silent')),'unchanged');
   assert.deepEqual(errors,[]);console.log(JSON.stringify({width,height,isReduced,walk:walk.length,stop:stop.at(-1).speed,turnFrames:turn.filter(x=>x.footPhase==='pivot').length,mira:true,saveUntouched:true,errors}));
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
