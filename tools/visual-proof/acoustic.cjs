const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8194/prova/?kamara=1';
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.addInitScript(()=>{
   window.__acoustic={targets:[],contexts:[],impulses:[]};
   const C=window.AudioContext, makeConvolver=C.prototype.createConvolver, target=AudioParam.prototype.setTargetAtTime;
   window.AudioContext=class extends C{constructor(...a){super(...a);__acoustic.contexts.push(this);}};
   C.prototype.createConvolver=function(...a){const n=makeConvolver.apply(this,a);__acoustic.impulses.push(n);return n;};
   AudioParam.prototype.setTargetAtTime=function(v,t,tc){__acoustic.targets.push([v,tc]);return target.call(this,v,t,tc);};
   const W=WebGL2RenderingContext.prototype;
   for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const f=W[name];W[name]=function(...a){if(!window.__stepSkip)return f.apply(this,a);};
   }
   let frame,now;window.requestAnimationFrame=f=>(frame=f,1);
   window.advance=n=>{now??=performance.now();for(let i=0;i<n;i++){
    window.__stepSkip=i<n-1;const f=frame;frame=null;f?.(now+=1000/60);
   }window.__stepSkip=false;};
  });
  await p.goto(url,{waitUntil:'networkidle'});await p.getByText('Tahtaya dokun',{exact:false}).waitFor();
  await p.evaluate(()=>advance(2));await p.locator('#cabinLamp').tap();await p.evaluate(()=>advance(210));
  await p.getByRole('button',{name:'Fener · Kapalı'}).waitFor();
  const current=await p.evaluate(()=>{
   const a=__acoustic;
   return {states:a.contexts.map(c=>c.state),filters:a.targets.filter(([v,tc])=>v>600&&tc===.14).map(([v])=>v),
      ir:a.impulses.map(z=>[z.buffer.numberOfChannels,z.buffer.duration])};
  });
  assert.equal(current.ir[0][0],2);assert.ok(current.ir[0][1]>.27&&current.ir[0][1]<.29);
  assert.ok(current.states.includes('running'),JSON.stringify(current));
  assert.ok(Math.min(...current.filters)<2000,JSON.stringify(current));
  const start=Math.max(...current.filters),end=Math.min(...current.filters);
  assert.ok(start-end>1000,JSON.stringify(current));
  await p.locator('#cabinExit').tap();await p.evaluate(()=>advance(55));
  assert.equal(await p.evaluate(()=>__acoustic.targets.some(([x,tc])=>x===10400&&tc===.14)),true);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({start,end,restored:10400,ir:current.ir,errors}));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
