export function createHarborDressing(T,root){
 const group=new T.Group();group.name='harbor-dressing';root.add(group);
 const o=new T.Object3D();
 function batch(name,geo,color,items){
  const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color,roughness:.90}),items.length);
  m.name=name;items.forEach(([x,y,z,sx,sy,sz,rx=0,ry=0,rz=0],i)=>{o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.computeBoundingSphere();m.receiveShadow=true;group.add(m);
 }
 const ridge=[],boards=[],rivets=[];
 const homes=[[-14,-13.6,3.8,3.65,4.9],[-10,-14.3,3.95,4.7,5.5],[-5.87,-14.8,4.1,4.5,4.4],[-1.85,-15.1,3.9,4.35,4.95],[2.16,-15.6,4.1,3.9,5.8],[6.75,-16.1,4.9,4.1,4.55],[11.8,-15.1,4.7,4.4,5.15]];
 homes.forEach(([x,z,w,d,y],i)=>{const h=1.18+i%3*.28,slope=Math.atan2(h,(w+.28)/2),edge=z+(d+.44)/2+.072;
  for(const side of [-1,1]){
   ridge.push([x+side*(w+.28)*.25,y+h*.50-.14,edge,Math.hypot((w+.28)/2,h),.13,.11,0,0,-side*slope]);
   for(let j=0;j<8;j++){const f=(j+.4)/9,dx=(w+.28)/2*(1-f),Y=y+h*f+.037;rivets.push([x+side*dx,Y,edge-.017,.067,.071,.105,0,0,-side*slope]);}
  }
 });
 for(const [x,z] of [[1.85,4.4],[4.13,6.72],[1.9,8.4],[4.12,9.65]]){boards.push([x,.13,z,.14,.11,.62]);for(const dz of [-.20,.20])rivets.push([x,.192,z+dz,.052,.022,.052]);}
 const box=new T.BoxGeometry(1,1,1);
 batch('roof-verges',box,0x392b28,ridge);batch('weathered-fasteners',box,0x556662,rivets);
 const geo=new T.PlaneGeometry(.21,.31),mat=new T.MeshStandardMaterial({color:0x8b4f39,roughness:1,side:T.DoubleSide,forceSinglePass:true});
 const flags=[[1.68,.53,6.94],[4.30,.63,8.7]].map(([x,y,z])=>{const holder=new T.Group();holder.position.set(x,y,z);const cloth=new T.Mesh(geo,mat);cloth.position.set(.092,-.14,0);holder.add(cloth);group.add(holder);return holder;});
 // A single station-repair net layer, anchored in the existing rack
 // footprints. Opposite strands drape into a shared slightly sagging surface.
 const knot=[];
 const point=(x,z,c,r)=>{
  const u=c/20,v=r/18,slack=Math.sin(u*Math.PI)*Math.sin(v*Math.PI);
  return [x+(u-.5)*(1.22-.20*v),1.63-1.11*v-.067*slack,z+.072+.11*slack+.017*Math.sin(c*.81+r*.54)];
 };
 for(const [x,z] of [[-5.95,-5.1],[-12.38,-3.67],[5.5,1.94]])for(let r=0;r<=18;r++)for(let c=0;c<=20;c++){
  const a=point(x,z,c,r);
  if(c<20&&!(r>11&&c===6&&r%3===0))knot.push(...a,...point(x,z,c+1,r));
  if(r<18&&!(c>15&&r===9))knot.push(...a,...point(x,z,c,r+1));
 }
 const lines=new T.BufferGeometry();lines.setAttribute('position',new T.Float32BufferAttribute(knot,3));
 const fibers=new T.LineSegments(lines,new T.LineBasicMaterial({color:0x857867,transparent:true,opacity:.67,depthWrite:false}));
 fibers.name='Hand-mended dock nets';group.add(fibers);
 // Two working mooring lines loop around the existing post and lie on the dock.
 // Both are one baked mesh; no collision surface or animation is added.
 const positions=[],normals=[],grit=[];
 const boardTint=new T.Color(0x68503f),ropeTint=new T.Color(0x75614d);
 const colorize=(c,count)=>{for(let i=0;i<count;i++)grit.push(c.r,c.g,c.b);};
 const board=box.toNonIndexed(),bpos=board.attributes.position,bnorm=board.attributes.normal;
 for(const [x,y,z,sx,sy,sz] of boards){
  for(let j=0;j<bpos.count;j++){
   positions.push(x+bpos.getX(j)*sx,y+bpos.getY(j)*sy,z+bpos.getZ(j)*sz);
   normals.push(bnorm.getX(j),bnorm.getY(j),bnorm.getZ(j));
  }
  colorize(boardTint,bpos.count);
 }
 board.dispose();
 for(const [x,z,side] of [[1.86,4.04,-1],[4.15,5.88,1]]){
  const points=[];
  for(let i=0;i<=16;i++){const t=i/16,a=t*Math.PI*1.58+side*.7;points.push(new T.Vector3(x+.205*Math.cos(a),.403-.035*t,z+.205*Math.sin(a)));}
  const end=points.at(-1);points.push(end.clone().lerp(new T.Vector3(x-side*.23,.09,z+.44),.50));
  for(let i=0;i<=27;i++){const t=i/27,a=t*Math.PI*4.35-Math.PI*.63,r=.19-.117*t;
   points.push(new T.Vector3(x-side*.23+r*Math.cos(a),.092+.014*t,z+.48+r*Math.sin(a)));}
  const tube=new T.TubeGeometry(new T.CatmullRomCurve3(points,false,'centripetal'),52,.0145,5,false);
  const plain=tube.toNonIndexed();positions.push(...plain.attributes.position.array);normals.push(...plain.attributes.normal.array);colorize(ropeTint,plain.attributes.position.count);tube.dispose();plain.dispose();
 }
 const mooringMesh=new T.BufferGeometry();mooringMesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));mooringMesh.setAttribute('normal',new T.Float32BufferAttribute(normals,3));mooringMesh.setAttribute('color',new T.Float32BufferAttribute(grit,3));
 const mooring=new T.Mesh(mooringMesh,new T.MeshStandardMaterial({vertexColors:true,roughness:.90}));mooring.name='Working hemp lines on existing ferry posts';mooring.receiveShadow=true;group.add(mooring);
 let last=-1,stopped=false;
 return {group,update(t,state={}){const frozen=!!(state.reducedMotion||state.interior);
 if(frozen){if(!stopped){for(const f of flags)f.rotation.y=.07;stopped=true;}return;}
 const stamp=Math.floor(t*12);if(!stopped&&stamp===last)return;last=stamp;stopped=false;const strength=state.sky==='storm'?.46:.19;
 for(let i=0;i<flags.length;i++)flags[i].rotation.y=.07+Math.sin(t*2.1+i*.72)*strength+Math.sin(t*4.1+i)*.055;}};
}
