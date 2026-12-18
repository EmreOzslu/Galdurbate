/* Reproducible real WebGL A/B: current production frontend, no debug hooks. */
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const cp=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
assert(['127.0.0.1','localhost','::1','[::1]'].includes(url.hostname),'run this on a local deployed build');
url.searchParams.set('atlas','1');
function pixelDelta(old,next){
 const p=cp.spawnSync('python3',['-c',`
from PIL import Image,ImageChops
import sys,json
a=Image.open(sys.argv[1]).convert('RGB')
b=Image.open(sys.argv[2]).convert('RGB')
d=ImageChops.difference(a,b)
channels=d.split()
m=ImageChops.lighter(ImageChops.lighter(channels[0],channels[1]),channels[2]).histogram()
print(json.dumps({'fractionDeltaGT12':sum(m[13:])/(a.width*a.height)}))
`,old,next],{encoding:'utf8'});
 if(p.status!==0)throw Error(p.stderr||'Pillow comparison failed');
 return JSON.parse(p.stdout).fractionDeltaGT12;
}
(async()=>{
 const output=fs.mkdtempSync(path.join(os.tmpdir(),'veyr-proof-'));
 const args=process.env.VEYR_SOFTWARE_GL==='1'?['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']:[];
 const launch={headless:true,args};if(process.env.CHROMIUM_BIN)launch.executablePath=process.env.CHROMIUM_BIN;
 const browser=await chromium.launch(launch),errors=[];
 try{
   const page=await browser.newPage({viewport:{width:980,height:640},deviceScaleFactor:1,reducedMotion:'reduce'});
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   const allTextures=new Set();
   page.on('response',r=>{if(r.ok()&&/quay-(?:normal|diffuse|rough)/.test(r.url()))allTextures.add(r.url());});
   await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:40000});
   await page.getByText('Sonra · Fener Provası',{exact:false}).waitFor({timeout:45000});
   const saveBefore=await page.evaluate(()=>localStorage.getItem('veyr-web3d-save-v1'));
   const tests=[];
   for(const view of ['harbor','coat','paving']){
     await page.locator('[data-atlas-view="'+view+'"]').click();
     const snaps=[];
     for(const [wanted,name] of [['old','Önce · İnsan Yüzü'],['new','Sonra · Fener Provası']]){
       await page.locator('[data-atlas-variant="'+wanted+'"]').click();
       await page.getByText(name,{exact:false}).waitFor({timeout:45000});
       // Let the browser present the stable framebuffer after button input.
       await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
       const out=path.join(output,view+'-'+wanted+'.png');
       // Crop out navigation and labels; prove the geometry/scene, not changed text.
       await page.screenshot({path:out,clip:{x:130,y:118,width:720,height:390},timeout:45000});
       snaps.push(out);
     }
     const moved=pixelDelta(...snaps);
     assert(moved>.014,view+' changed fewer than 1.4% meaningful pixels');
     tests.push({view,changedFraction:Number(moved.toFixed(4))});
   }
   assert.equal(allTextures.size,3,'all three quay channels fetched');
   await page.getByRole('button',{name:'Kapat',exact:true}).click();
   assert(await page.locator('#atlasView').isHidden());
   assert.equal(await page.evaluate(()=>localStorage.getItem('veyr-web3d-save-v1')),saveBefore);
   assert.deepEqual(errors,[]);
   const report={check:'fixed-lens visual difference, no aesthetic score',tests,textures:allTextures.size,recordChanged:false,errors,deviceFpsMeasured:false};
   fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
   console.log(JSON.stringify({output,...report}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
