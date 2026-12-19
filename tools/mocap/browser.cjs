const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const assert=require('node:assert/strict');
(async()=>{
 const url=process.argv[2]||'http://127.0.0.1:8288/prova/mocap/';
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errs=[],packs=new Set();
  p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.ok()&&r.url().endsWith('.bin'))packs.add(r.url());});
  await p.goto(url);await p.locator('#stage[data-active]').waitFor({timeout:20000});
  assert.equal(await p.locator('#play').innerText(),'Oynat');
  const ids=await p.locator('#take option').evaluateAll(xs=>xs.map(x=>x.value));
  assert(ids.length>100);assert.equal(new Set(ids).size,ids.length);
  for(const id of ids){
   await p.locator('#take').selectOption(id);
   await p.locator('#stage[data-active="'+id+'"]').waitFor({timeout:5000});
  }
  assert(packs.size>=13);
  await p.locator('#filter').selectOption('conversation');
  assert((await p.locator('#take option').count())>8);
  await p.locator('#stage[data-active]').waitFor();
  await p.locator('#seek').evaluate(e=>{e.value=.65;e.dispatchEvent(new Event('input'));});
  assert.equal(await p.locator('#play').innerText(),'Oynat');
  await p.locator('#play').click();
  assert.equal(await p.locator('#play').innerText(),'Duraklat');
  await p.locator('#view').selectOption('1.57');
  assert.equal(await p.locator('#stage canvas').count(),1);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errs,[]);
  console.log('PASS touch layout, '+ids.length+' selectable human takes, '+packs.size+' streamed packs, seek/play/orbit and reduced-motion default.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
