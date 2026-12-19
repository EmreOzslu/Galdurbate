const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8802/';
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   let cb,t;window.requestAnimationFrame=f=>(cb=f,1);
   const W=WebGL2RenderingContext.prototype;
   for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const fn=W[k];W[k]=function(...args){if(!window.stepSilent)return fn.apply(this,args);};
   }
   window.advance=(n,ms=1000/60)=>{
    t??=performance.now();const rows=[];
    for(let i=0;i<n;i++){window.stepSilent=i<n-1;const f=cb;cb=null;f?.(t+=ms);if(window.__veyrGait)rows.push(window.__veyrGait);}
    window.stepSilent=false;return rows;
   };
  });
  await p.goto(base+'?adim=1');await p.getByText('186 insan kaydı',{exact:false}).waitFor();
  await p.locator('#start:not([disabled])').tap();
  const seen={mira:new Set(),guard:new Set()};
  const batches=[];
  for(let i=0;i<5;i++)batches.push(await p.evaluate(()=>advance(310,83)));
  let min=1;
  for(const f of batches.flat())for(const n of Object.keys(seen)){
   const r=f.rest[n];assert.match(r.pose,/^Rest\//);assert(r.down.every(x=>x>.82),JSON.stringify(r));min=Math.min(min,...r.down);seen[n].add(r.pose);
  }
  assert.equal(seen.mira.size,15);assert.equal(seen.guard.size,15);
  const idle=batches.at(-1).at(-1).rest.hero;assert.match(idle.pose,/Rest\/liman-nefes/);
  await p.locator('#routeToggle').evaluate(x=>x.click());
  await p.getByRole('button',{name:'Set kapısı',exact:true}).evaluate(x=>x.click());
  const travel=[];for(let i=0;i<7;i++)travel.push(...await p.evaluate(()=>advance(90)));
  const steady=travel.filter(f=>f.footPhase==='walk'&&f.head?.weight>.95&&f.speed>1);
  assert(steady.length>100);
  const maxRoll=Math.max(...steady.map(f=>Math.abs(f.head.roll)));
  assert(maxRoll<8.25);
  const stop=travel.slice(-50);assert(stop.every(f=>f.rest.hero.pose==='Rest/liman-nefes'&&f.rest.hero.down.every(x=>x>.85)),JSON.stringify(stop.at(-1)));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({mira:seen.mira.size,guard:seen.guard.size,minArmDown:min,stableWalkFrames:steady.length,maxRoll,stopFrames:stop.length}));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
