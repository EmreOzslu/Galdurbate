const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const out=process.env.ART_PROOF_DIR||'/tmp/veyr-art-proof';
const urls=process.argv.slice(2);
if(urls.length!==2)throw Error('Pass old and new local build URLs.');
mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,
 args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{for(let i=0;i<2;i++){
  const p=await b.newPage({viewport:{width:1180,height:720}}),errors=[],woods=new Set();
  const label=i?'sonra':'once';
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.on('response',r=>{if(r.ok()&&/wharf-(diff|normal|rough)/.test(r.url()))woods.add(r.url())});
  p.setDefaultTimeout(35000);
  await p.addInitScript(()=>{
   let frame,time=0;window.requestAnimationFrame=f=>(frame=f,1);
   const gl=WebGL2RenderingContext.prototype;
   for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const render=gl[key];gl[key]=function(...a){if(!window.skipping)return render.apply(this,a);};
   }
   window.advance=(n,dialog=false)=>{time||=performance.now();for(let j=0;j<n;j++){
    if(dialog&&!document.querySelector('#panel').hidden)break;
    window.skipping=j<n-1;const f=frame;frame=null;f?.(time+=1000/60);
   }window.skipping=false;};
  });
  await p.goto(urls[i],{waitUntil:'networkidle'});await p.locator('#start:not([disabled])').waitFor();
  await p.evaluate(()=>advance(24));await p.screenshot({path:`${out}/${label}-liman.png`});
  await p.locator('#cabinStart').evaluate(x=>x.click());await p.getByText('Tahtaya dokun',{exact:false}).waitFor();
  await p.evaluate(()=>advance(8));await p.screenshot({path:`${out}/${label}-kamara.png`});
  await p.locator('#cabinExit').evaluate(x=>x.click());await p.locator('#start').evaluate(x=>x.click());
  await p.locator('#routeToggle').evaluate(x=>x.click());
  await p.locator('#routeList').getByRole('button',{name:'Mira’yla konuş',exact:true}).evaluate(x=>x.click());
  await p.evaluate(()=>{advance(350,true);advance(45)});
  assert(await p.getByRole('heading',{name:'Dönen gemi'}).isVisible());
  await p.screenshot({path:`${out}/${label}-mira.png`});
  await p.evaluate(()=>advance(235));await p.screenshot({path:`${out}/${label}-izci.png`});
  assert.deepEqual(errors,[]);if(i)assert.equal(woods.size,3);
  console.log(label,'PNG',4,'lokal ahşap kanalı',woods.size,'GL/JS hata',errors.length);
  await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
