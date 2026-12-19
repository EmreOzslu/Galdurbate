// Physical floodgate control/water gauge. Driven by the world’s existing eased gate.
export function addFloodGauge(T,world){
  const group=new T.Group(); group.name='Veyr · headwater gauge'; group.position.set(10.82,0,.96); world.add(group);
  const box=new T.BoxGeometry(1,1,1);
  const iron=new T.MeshStandardMaterial({color:0x292a28,roughness:.63,metalness:.33});
  const brass=new T.MeshStandardMaterial({color:0xa27d4d,roughness:.52,metalness:.42});
  const panel=document.createElement('canvas'); panel.width=256;panel.height=512;
  const ctx=panel.getContext('2d');
  ctx.fillStyle='#382e24';ctx.fillRect(0,0,256,512);
  ctx.strokeStyle='#977750';ctx.lineWidth=7;ctx.strokeRect(12,12,232,488);
  ctx.font='bold 29px serif';ctx.textAlign='center';ctx.fillStyle='#ecd6a6';
  ctx.fillText('SU KAPAĞI',128,67);
  ctx.fillText('AÇIK',128,138);ctx.fillText('KAPALI',128,427);
  ctx.fillStyle='#7fb8a8';ctx.fillRect(65,165,126,8);
  ctx.fillStyle='#c58957';ctx.fillRect(65,366,126,8);
  ctx.textAlign='left';ctx.font='bold 23px serif';ctx.fillStyle='#ddc5a0';
  for(let i=0;i<5;i++){ctx.fillRect(151,184+40*i,22,4);}
  ctx.textAlign='center';ctx.fillText('VEYR',128,477);
  const tex=new T.CanvasTexture(panel);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
  function part(geom,mat,x,y,z,sx,sy,sz){
    const m=new T.Mesh(geom,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);group.add(m);return m;
  }
  part(box,iron,0,.90,0,.14,1.70,.15);
  part(box,brass,0,1.54,.045,.55,.92,.085);
  const plane=new T.PlaneGeometry(.51,.88);
  const face=part(plane,new T.MeshStandardMaterial({map:tex,roughness:.84}),0,1.54,.091,1,1,1);
  part(box,iron,.11,1.54,.102,.035,.37,.016);
  const needle=part(box,brass,.045,1.35,.117,.11,.026,.022);
  part(box,brass,.24,.88,.02,.044,1.76,.043);
  part(box,iron,.24,1.75,-.22,.06,.055,.43);
  part(box,brass,.24,1.74,-.435,.10,.075,.06);
  const drum=part(new T.CylinderGeometry(.066,.066,.068,12),brass,0,1.84,-.435,1,1,1);drum.rotation.z=Math.PI/2;
  const rod=part(box,brass,0,1.10,-.435,.028,1.02,.029);
  const move=(p)=>{p=T.MathUtils.clamp(p,0,1); needle.position.y=1.365+.351*p; rod.position.y=1.10+.24*p;};
  move(0);
  return {move};
}
