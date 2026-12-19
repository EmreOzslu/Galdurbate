import {Vector3,Quaternion} from 'three';
const unit=x=>Math.max(0,Math.min(1,x));
const swell=(t,at,width)=>Math.exp(-(((t-at)/width)**2));

// Separate performance tracks even when the stage director reverses the camera.
export function dialogueBeat(t,play,reduced=false){
 t=Math.max(0,t||0);
 const speaking=play==='Talk'&&!reduced;
 const syll=Math.max(0,Math.sin(t*12.8+.4)*(.64+.35*Math.sin(t*2.13)));
 const nod=reduced?0:.7*swell(t,6.24,.26)+swell(t,10.88,.35)+.62*swell(t,17.67,.29)+.39*swell(t,22.01,.37);
 const blink=(n,offset,period)=>swell((n+offset)%period,period*.68,.044);
 return {
  speaker:{jaw:speaking?(.024+.066*syll):0,pitch:reduced?0:.021*Math.sin(t*1.97),blink:blink(t,1.01,5.73)},
  listen:{jaw:0,pitch:nod*.078,blink:blink(t,.27,6.83)}
 };
}
const axis=new Vector3(),parent=new Quaternion(),d=new Quaternion();
export function preparePortrait(root){
 const pick=name=>{const b=root.getObjectByName(name);return b?.parent?{b,q:b.quaternion.clone(),p:b.position.clone(),used:false}:null;};
 return {root,head:pick('Head'),jaw:pick('Jaw'),lids:[pick('LidL'),pick('LidR')].filter(Boolean)};
}
export function restorePortrait(s){
 for(const x of [s.head,s.jaw,...s.lids])if(x?.used){x.b.quaternion.copy(x.q);x.b.position.copy(x.p);x.used=false;}
}
function spin(s,x,v){
 if(!x||Math.abs(v)<.00002)return;
 x.q.copy(x.b.quaternion);x.p.copy(x.b.position);x.used=true;
 s.root.getWorldQuaternion(d);axis.set(1,0,0).applyQuaternion(d);
 x.b.parent.getWorldQuaternion(parent).invert();axis.applyQuaternion(parent);
 x.b.quaternion.premultiply(d.setFromAxisAngle(axis,v));
}
export function applyPortrait(s,p){
 if(!p)return;
 spin(s,s.head,p.pitch);spin(s,s.jaw,-p.jaw);
 for(const x of s.lids)if(p.blink>.008){
  x.q.copy(x.b.quaternion);x.p.copy(x.b.position);x.used=true;
  x.b.parent.getWorldQuaternion(parent).invert();axis.set(0,-1,0).applyQuaternion(parent);
  x.b.position.addScaledVector(axis,.007*unit(p.blink));
 }
}
