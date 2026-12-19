const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  for(const block of [false,true]){
   const p=await b.newPage({viewport:{width:730,height:420},hasTouch:true});
   p.setDefaultTimeout(45000);
   await p.addInitScript(()=>{let cb,t; const gl=WebGL2RenderingContext.prototype;
    for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
      const f=gl[name];gl[name]=function(...a){if(!window.skipDraw)return f.apply(this,a);};
    }
    window.requestAnimationFrame=f=>(cb=f,1);
    window.advanceCold=(n,toPanel=false)=>{t??=performance.now();for(let i=0;i<n;i++){if(toPanel&&!document.querySelector('#panel').hidden)break;window.skipDraw=i<n-1;const run=cb;cb=null;run?.(t+=16.6667);}window.skipDraw=false;};
   });
   let blocked=false,failed=false,release;const gate=new Promise(r=>release=r);const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/assets/rapier-*.js',async r=>{
    if(block){failed=true;return r.abort();}
    blocked=true;await gate;return r.continue();
   });
   await p.goto((process.argv[2]||'http://127.0.0.1:8871/')+'?adim=1',{waitUntil:'domcontentloaded'});
   await p.locator('#start:not([disabled])').waitFor();
   await p.evaluate(()=>window.advanceCold(3));
   assert(await p.evaluate(()=>window.__veyrGait?.sceneryPhysics===false));
   await p.locator('#start').tap();
   await p.locator('#routeToggle').evaluate(e=>e.click());
   await p.getByRole('button',{name:'Mira’yla konuş',exact:true}).evaluate(e=>e.click());
   await p.evaluate(()=>window.advanceCold(1400,true));
   await p.getByRole('heading',{name:'Dönen gemi'}).waitFor({timeout:15000});
   assert(await p.evaluate(()=>window.__veyrGait.sceneryPhysics===false));
   if(!block){
    assert(blocked,'actual physics module requested lazily');
    release();
    await p.waitForFunction(()=>{window.advanceCold(2);return window.__veyrGait?.sceneryPhysics===true;},null,{polling:150});
   }else assert(failed,'physics isolation test must hit failure');
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({block,dialogue:true,physics:await p.evaluate(()=>window.__veyrGait.sceneryPhysics),pageErrors:errors.length}));
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
