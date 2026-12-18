import {cabinCues,follow} from './cabin-cues.mjs';

function textTexture(T){
 if(typeof document!=='object')return null;
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=192;
 const g=canvas.getContext('2d');if(!g)return null;
 const gradient=g.createLinearGradient(0,0,256,192);
 gradient.addColorStop(0,'#dfbd88');gradient.addColorStop(.56,'#b88b58');gradient.addColorStop(1,'#cca66f');
 g.fillStyle=gradient;g.fillRect(0,0,256,192);
 for(let i=0;i<860;i++){
  const x=(i*83.173)%256,y=(i*61.422)%192;
  g.fillStyle=i%3?'#52351a14':'#ffedd328';g.fillRect(x,y,.55+(i%4)*.57,.55+(i%5)*.11);
 }
 g.strokeStyle='#74502a95';g.lineWidth=1.2;g.strokeRect(13,12,229,164);
 g.font='italic 16px serif';g.fillStyle='#38261a';g.fillText('Veyr · Seyir',23,37);
 g.font='11px Georgia, serif';g.fillText('XVIII · DÖNÜŞ',24,58);
 g.lineWidth=.72;g.strokeStyle='#653717a8';
 for(let j=0;j<8;j++){
  g.beginPath();g.moveTo(25,73+j*11);g.lineTo(178+(j*39)%51,73+j*11);g.stroke();
 }
 g.strokeStyle='#743d32';g.lineWidth=1.4;
 g.beginPath();g.ellipse(203,143,20,16,.41,0,Math.PI*2);g.stroke();
 g.beginPath();g.moveTo(188,141);g.quadraticCurveTo(206,151,218,135);g.moveTo(195,137);g.lineTo(204,146);g.stroke();
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=3;return tex;
}

export function createCabinProps(T,scene){
 const matte=(color,r=.72,metal=0)=>new T.MeshStandardMaterial({color,roughness:r,metalness:metal});
 const leather=matte(0x56402a,.82),edge=matte(0x9f7244,.79),paper=matte(0xb59264,.82),ink=matte(0x784e29,.85);
 const brass=matte(0xaf763c,.40,.58),pointer=matte(0xe6ad64,.39,.42),iron=matte(0x331f14,.50,.48);
 const pg=paper.clone(),tex=textTexture(T);if(tex){pg.map=tex;pg.color.setHex(0xfff4d8);}
 const unit=new T.BoxGeometry(1,1,1),page=new T.PlaneGeometry(.142,.203);page.rotateX(-Math.PI/2);
 const make=(parent,geo,m,x,y,z,sx=1,sy=1,sz=1)=>{
  const q=new T.Mesh(geo,m);q.position.set(x,y,z);q.scale.set(sx,sy,sz);q.castShadow=geo!==page;q.receiveShadow=true;parent.add(q);return q;
 };
 const box=(p,m,x,y,z,sx,sy,sz)=>make(p,unit,m,x,y,z,sx,sy,sz);
 const journal=new T.Group();journal.name='Seyir Defteri · fiziksel cilt';
 journal.position.set(-.069,.952,-1.094);journal.rotation.y=.12;scene.add(journal);
 box(journal,leather,.085,.002,0,.177,.010,.226);
 box(journal,edge,.085,.015,0,.159,.020,.207);
 box(journal,paper,.087,.024,0,.150,.016,.201);
 for(let i=0;i<6;i++)box(journal,i%2?paper:edge,.088,.011+i*.003,.1002,.153,.0015,.0031);
 box(journal,leather,.000,.013,0,.022,.026,.229);
 make(journal,page,pg,.086,.032,0);
 const leaf=new T.Group();leaf.position.set(.007,.039,0);journal.add(leaf);
 box(leaf,leather,.084,0,0,.175,.009,.231);
 box(leaf,edge,.084,.006,0,.142,.002,.197);
 box(leaf,leather,.084,.0078,0,.135,.002,.189);
 const pattern=new T.Group();pattern.rotation.z=Math.PI;leaf.add(pattern);
 make(pattern,page,pg,-.084,.006,0);
 for(const z of [-.082,-.060,.060,.082])box(leaf,ink,.083,.010,z,.12,.0018,.0022);
 box(leaf,brass,.127,.009,.0,.013,.003,.144);
 for(const x of [.031,.135])for(const z of [-.094,.094])box(leaf,brass,x,.010,z,.017,.002,.010);
 const wheel=new T.Group();wheel.name='Fener vanası · pirinç kol';
 wheel.position.set(...cabinCues.valve.world);wheel.position.z+=.060;scene.add(wheel);
 const torus=new T.TorusGeometry(.097,.012,8,24);
 make(wheel,torus,brass,0,0,0);
 for(let j=0;j<3;j++){
  const a=j*2*Math.PI/3;
  const handle=box(wheel,iron,Math.cos(a)*.052,Math.sin(a)*.052,.002,.10,.015,.022);
  handle.rotation.z=a;
 }
 make(wheel,new T.SphereGeometry(.023,12,8),pointer,0,0,.008,1,1,.8);
 const knob=make(wheel,new T.SphereGeometry(.020,12,8),pointer,.097,0,.006,1,1,1.15);
 knob.name='Valve lever grip';
 let book=0,turn=0,st=0;
 const reset=()=>{
  st=0;book=0;turn=0;leaf.rotation.z=0;wheel.rotation.z=.29;
 };
 reset();
 function update(dt,opened,lit,allowMotion=true){
  const f=allowMotion?dt:1;
  st+=dt;
  book=allowMotion?follow(book,opened?1:0,f,9):+opened;
  turn=allowMotion?follow(turn,lit?0:1,f,10):+!lit;
  leaf.rotation.z=Math.PI*.985*book;
  wheel.rotation.z=.29+turn*1.51;
  return {book,turn,time:st};
 }
 function grip(kind,out){
  if(kind==='valve')return knob.localToWorld(out.set(0,0,.013));
  return leaf.localToWorld(out.set(.091,.009,.021));
 }
 return {journal,leaf,wheel,update,reset,grip};
}

export function bindCabinLampMaterials(materials,T,state){
 const warm=new T.Color(0xffac62);
 for(const m of materials){
  m.emissive=warm.clone();m.emissiveIntensity=.67;
  m.onBeforeCompile=sh=>{
   sh.uniforms.uCabinValve=state;
   sh.vertexShader='varying vec3 vLampCabin;\n'+sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n vLampCabin=(modelMatrix*vec4(position,1.)).xyz;');
   sh.fragmentShader='varying vec3 vLampCabin; uniform float uCabinValve;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',
   `#include <emissivemap_fragment>
   float lampL=step(vLampCabin.x,-1.43)*step(vLampCabin.z,-1.19)*step(1.55,vLampCabin.y);
   totalEmissiveRadiance*=mix(1.,mix(.085,1.92,uCabinValve),lampL);
   diffuseColor.rgb*=mix(1.,mix(.28,1.00,uCabinValve),lampL);`);
  };
  m.customProgramCacheKey=()=> 'veyr-regulator-physical-fixture-v1';
  m.needsUpdate=true;
 }
}
