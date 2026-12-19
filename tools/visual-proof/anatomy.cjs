const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const root=process.argv[2]||'http://127.0.0.1:8805/';
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:920,height:620},hasTouch:true});
  const errs=[],models=new Set();
  p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.ok()&&r.url().includes('.glb'))models.add(r.url());});
  await p.goto(root+'?karakter=1');
  const wait=()=>p.getByText('Aynı hareket · aynı lens · aynı ışık',{exact:true}).waitFor({timeout:20000});
  await wait();
  for(const who of ['Mira','İzci']){
   await p.getByRole('button',{name:who,exact:true}).evaluate(e=>e.click());await wait();
   for(const view of ['Yüz','Profil','Yürüyüş']){
    const btn=p.getByRole('button',{name:view,exact:true});await btn.evaluate(e=>e.click());
    assert.equal(await btn.getAttribute('aria-pressed'),'true');
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    if(process.env.TAKE_FORM_SHOTS)await p.screenshot({path:process.env.TAKE_FORM_SHOTS+'/'+who+'-'+view+'.png'});
   }
  }
  for(const n of ['mira-veyrliman','mira-atlas','izci-form','izci-human'])assert([...models].some(url=>url.includes(n)),n);
  await p.getByRole('button',{name:'Kapat',exact:true}).click();await p.locator('#start').click();
  assert(await p.locator('#hud').isVisible());assert.deepEqual(errs,[]);
  console.log('Mira + İzci: 2 models each, face/side/walk with fixed light, play entry, no JS errors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
