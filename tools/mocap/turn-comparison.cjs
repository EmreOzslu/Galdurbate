const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const bootSlip=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.reduce((sum,x,i)=>sum+x*b[i],0))))*180/Math.PI;
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{
 const out={};
 for(const [label,url] of [['before',process.argv[2]],['after',process.argv[3]]]){
  const p=await b.newPage({viewport:{width:980,height:640},hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   let cb,t;window.requestAnimationFrame=f=>(cb=f,1);
   const W=WebGL2RenderingContext.prototype;
   for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const fn=W[k];W[k]=function(...args){if(!window.measuring)return fn.apply(this,args);};
   }
   window.advance=n=>{t??=performance.now();const out=[];
    for(let i=0;i<n;i++){window.measuring=i<n-1;const f=cb;cb=null;f?.(t+=1000/60);if(window.__veyrGait)out.push(window.__veyrGait);}
    window.measuring=false;return out;
   };
  });
  await p.goto(url+'?adim=1');await p.getByText('186 insan kaydı',{exact:false}).waitFor();
  await p.locator('#start:not([disabled])').evaluate(x=>x.click());
  await p.evaluate(()=>advance(52));
  await p.locator('canvas').first().dispatchEvent('wheel',{deltaY:-900});
  await p.evaluate(()=>advance(36));
  await p.locator('#routeToggle').evaluate(x=>x.click());
  await p.getByRole('button',{name:'Mira’yla konuş',exact:true}).evaluate(x=>x.click());
  const rows=[];
  for(let i=0;i<12;i++){
   rows.push(...await p.evaluate(()=>advance(6)));
   if(process.env.VEYR_AB_SHOTS&&i%2===0)await p.screenshot({path:process.env.VEYR_AB_SHOTS+'/'+label+i+'.png',clip:{x:365,y:230,width:250,height:230}});
  }
  let max=0, displacement=0;const segments=new Map();
  for(const r of rows){
   if(!r.pivot)continue;
   const f=r.feet[1-r.pivot.swing];assert(f.stance);
   if(!segments.has(r.pivot.id))segments.set(r.pivot.id,f.bootQ);
   const prev=segments.get(r.pivot.id);
   max=Math.max(max,bootSlip(prev,f.bootQ));
   displacement=Math.max(displacement,Math.hypot(...f.foot.map((x,j)=>x-f.planted[j])));
  }
  assert(rows.some(r=>r.pivot));assert.deepEqual(errors,[]);
  out[label]={supportSwivelDeg:+max.toFixed(3),supportAnchorErrorMm:+(displacement*1000).toFixed(3),
   steps:segments.size,sourceFrames:rows.filter(r=>r.pivot?.source).length};
  await p.close();
 }
 assert(out.before.supportSwivelDeg>20,JSON.stringify(out));
 assert(out.after.supportSwivelDeg<.25,JSON.stringify(out));
 assert(out.after.supportAnchorErrorMm<27,JSON.stringify(out));
 console.log(JSON.stringify(out,null,2));
 if(process.env.VEYR_AB_JSON)fs.writeFileSync(process.env.VEYR_AB_JSON,JSON.stringify(out,null,2));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
