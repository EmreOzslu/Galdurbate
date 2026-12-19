const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,isMobile:true});
  const errors=[],failed=[],assets=new Set();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>failed.push(r.url()));
  page.on('response',r=>{if(r.ok()&&r.url().includes('.glb'))assets.add(r.url());});
  await page.goto((process.argv[2]||'http://127.0.0.1:8271/prova/adim-temasi/')+'?karakter=1&izci=1');
  await page.getByText('Aynı hareket · aynı lens · aynı ışık',{exact:true}).waitFor({timeout:20000});
  assert([...assets].some(x=>x.includes('izci-posture')));assert([...assets].some(x=>x.includes('izci-human')));
  for(const label of ['Dinleme','Profil','Yürüyüş','Yüz']){
   const btn=page.getByRole('button',{name:label,exact:true});await btn.click();assert.equal(await btn.getAttribute('aria-pressed'),'true');
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   if(process.env.VEYR_SHOTS)await page.screenshot({path:process.env.VEYR_SHOTS+'/'+label+'.png'});
  }
  await page.getByRole('button',{name:'Kapat',exact:true}).click();
  await page.locator('#start').click();
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  console.log('İki kaynak GLB gerçekten yüklendi. Yüz, profil ve yürüyüş oynatıldı; oyun açıldı.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
