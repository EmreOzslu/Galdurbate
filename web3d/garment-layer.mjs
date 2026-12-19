import {BufferGeometry} from 'three';

const derived=new WeakMap();
// The source Scout crossbody webbing is two eight-sided leather tubes.
// Bind-space ring box excludes the back pack, hip belt, mantle and gloves.
const jointBox=(p,i)=>p.getX(i)>.008&&p.getX(i)<.041&&p.getY(i)>1.147&&p.getY(i)<1.167&&p.getZ(i)>.100&&p.getZ(i)<.140;

function withStrapSocket(source,hips,spine,chest){
  const p=source.getAttribute('position');
  const ids=source.getAttribute('skinIndex'),weights=source.getAttribute('skinWeight');
  if(!p||!ids||!weights)return null;
  const upper=[],lower=[];
  for(let i=0;i<p.count;i++){
    if(!jointBox(p,i)||weights.getX(i)<.999)continue;
    const id=ids.getX(i);
    if(id===chest)upper.push(i);else if(id===hips)lower.push(i);
  }
  // Fail closed if an alternate costume even resembles the Scout layout.
  if(upper.length!==8||lower.length!==8)return null;
  const mean=(ring,name)=>ring.reduce((sum,i)=>sum+p[name](i),0)/ring.length;
  const cx=mean(upper,'getX'),cy=mean(upper,'getY'),cz=mean(upper,'getZ');
  const hx=mean(lower,'getX'),hy=mean(lower,'getY'),hz=mean(lower,'getZ');
  if(Math.abs(cx-.026)+Math.abs(cy-1.156)+Math.abs(cz-.122)>.002||
     Math.abs(hx-.024)+Math.abs(hy-1.157)+Math.abs(hz-.118)>.002)return null;
  const result=new BufferGeometry();
  result.name=source.name;
  result.setIndex(source.index);
  for(const [name,attribute] of Object.entries(source.attributes))result.setAttribute(name,attribute);
  result.groups=source.groups.map(x=>({...x}));
  result.setDrawRange(source.drawRange.start,source.drawRange.count);
  result.boundingBox=source.boundingBox?.clone()??null;
  result.boundingSphere=source.boundingSphere?.clone()??null;
  result.morphAttributes={...source.morphAttributes};
  result.morphTargetsRelative=source.morphTargetsRelative;
  result.userData={...source.userData,veyrStrapSocket:true};
  const j=ids.clone(),w=weights.clone();
  for(const i of [...upper,...lower]){
    // The coat at this height is approximately 96% Spine, 4% Chest.
    // The two original caps share that channel mix, with endpoints untouched.
    j.setXYZW(i,spine,chest,hips,hips);
    w.setXYZW(i,.96,.04,0,0);
  }
  result.setAttribute('skinIndex',j);result.setAttribute('skinWeight',w);
  return result;
}
export function prepareStrapContinuity(root){
  let matched=0;
  root.traverse(m=>{
    if(!m.isSkinnedMesh||m.material?.name!=='Belt — cordovan'||m.geometry.userData.veyrStrapSocket)return;
    const names=m.skeleton.bones.map(b=>b.name);
    const hips=names.indexOf('Hips'),spine=names.indexOf('Spine'),chest=names.indexOf('Chest');
    if(Math.min(hips,spine,chest)<0)return;
    const source=m.geometry,key=hips+':'+spine+':'+chest;
    let family=derived.get(source);
    if(!family){family=new Map();derived.set(source,family);}
    if(!family.has(key))family.set(key,withStrapSocket(source,hips,spine,chest));
    const g=family.get(key);
    if(g){m.geometry=g;matched++;}
  });
  return matched;
}
