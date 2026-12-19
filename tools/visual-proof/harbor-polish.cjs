const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:760,height:440},hasTouch:true,isMobile:true});p.setDefaultTimeout(45000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
 await p.addInitScript(()=>{
  const C=window.AudioContext||window.webkitAudioContext;window.audioStarts=0;
  if(C){const orig=C.prototype.createOscillator;if(orig)C.prototype.createOscillator=function(){window.audioStarts++;window.ctx=this;return orig.call(this);};}
  const cg=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,a){return cg.call(this,k,k.startsWith('webgl')?{...a,preserveDrawingBuffer:true}:a);};
  let cb,t;window.requestAnimationFrame=f=>(cb=f,1);
  const W=WebGL2RenderingContext.prototype;
  for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
   const f=W[k];W[k]=function(...args){if(!window.noDraw)return f.apply(this,args);};
  }
  window.tickTest=(n,ms=1000/60,shot=false)=>{
   t??=performance.now();const s=[];
   for(let i=0;i<n;i++){window.noDraw=i<n-1;const f=cb;cb=null;f?.(t+=ms);if(window.__veyrGait)s.push(window.__veyrGait);}
   window.noDraw=false;return shot?document.querySelector('#viewport canvas').toDataURL('image/jpeg',.77):s;
  };
 });
 const url=process.argv[2]||'http://127.0.0.1:8810/';await p.goto(url+'?adim=1');
 await p.getByText('186 insan kaydı',{exact:false}).waitFor();
 await p.locator('#start:not([disabled])').tap();
 const img=async(name,n=1)=>{const d=await p.evaluate(n=>tickTest(n,1000/60,true),n);if(process.env.POLISH_SHOTS)fs.writeFileSync(process.env.POLISH_SHOTS+'/'+name+'.jpg',Buffer.from(d.split(',')[1],'base64'));};
 await img('rihtim',45);
 const control=p.locator('#fullScene');const size=await control.boundingBox();assert(size.width>=44&&size.height>=44);
 await p.locator('#routeToggle').evaluate(b=>b.click());
 await p.getByRole('button',{name:'Mira’yla konuş',exact:true}).evaluate(b=>b.click());
 let reached=false;for(let i=0;i<8&&!reached;i++){await p.evaluate(()=>tickTest(24,66));reached=await p.locator('#panel').isVisible();}
 assert(reached,'dialogue actual entry');
 const windowA=await p.evaluate(()=>tickTest(65,66));
 await img('dialog');
 const windowB=await p.evaluate(()=>tickTest(50,66));
 const frames=[...windowA,...windowB];assert(frames.some(f=>f.acting?.speaker.jaw>.035&&f.acting?.listen.jaw===0));
 assert(frames.some(f=>f.faceOptics?.[1]?.mouth[0]>.11));
 assert(frames.every(f=>!f.faceOptics?.[0]?.mouth[0]),'listener stays silent');
 assert(frames.some(f=>f.faceOptics?.every(x=>x&&(Math.abs(x.yaw)+Math.abs(x.pitch)>.003))),'both characters track the other actor');
 assert(frames.some(f=>f.fingerTips?.every(x=>x.flat().filter(d=>d.length===3).every(d=>d[2]>=29))),'both actors use weighted distal joints');
 const pairs=frames.filter(f=>f.mocap?.id&&f.miraMocap?.id&&f.mocap.kind==='conversation'&&f.miraMocap.kind==='conversation');
 assert(pairs.length>0);assert(pairs.every(f=>f.mocap.id!==f.miraMocap.id));
 assert(windowA.some(f=>f.fingers.every(arr=>arr.flat().every(v=>v>10))&&f.cloth.every(n=>n>0)));
 const audio=await p.evaluate(()=>({starts:window.audioStarts,state:window.ctx?.state}));assert(audio.starts>1&&audio.state==='running',JSON.stringify(audio));
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({distinctActingFrames:pairs.length,clothMeshes:windowA.at(-1).cloth,fingers:windowA.at(-1).fingers,audio,fullscreenTarget:size,consoleErrors:errors.length}));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
