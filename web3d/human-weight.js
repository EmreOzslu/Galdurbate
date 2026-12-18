import {Quaternion,Vector3} from 'three';
import {STEP} from './gait.mjs';
import {MAX_SPEED,angle,clamp} from './motion-driver.mjs';

const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1);
function joint(root,n){return root.getObjectByName(n)??root.getObjectByName(n.replace('.',''));}
export function prepareWeight(root,who){
 const names=['Spine','Chest','Collar.L','Collar.R'];
 const entries=names.map(n=>joint(root,n)).filter(Boolean).map(b=>({b,base:new Quaternion()}));
 return {who,entries,last:false,lag:0,lean:0,twist:0,tilt:0,mix:new Quaternion()};
}
export function beforeWeight(w){
 if(!w?.last)return;
 for(const i of w.entries)i.b.quaternion.copy(i.base);
 w.last=false;
}
export function applyWeight(w,t,dt,{walk=0,distance=0,accel=0,rate=0,course=0,heading=0,listening=false,reduce=false,enabled=true}={}){
 if(!w)return;
 if(reduce||!enabled){w.lag=w.lean=w.twist=w.tilt=0;return;}
 const speed=clamp(walk/MAX_SPEED,0,1),wave=distance*Math.PI/STEP;
 const breath=(Math.sin(t*1.82)+.32*Math.sin(t*.73+.44))*(w.who==='mira'?.009:.007)*(1-speed*.86);
 const accelerate=clamp(accel*.0085,-.067,.088);
 const oppose=clamp(rate*.038,-.096,.096);
 const lateral=clamp(angle(course-heading)*speed*.105,-.061,.061);
 const response=1-Math.exp(-dt*11);
 w.lean+=(accelerate-w.lean)*response;
 w.twist+=(-oppose-w.twist)*response;
 w.tilt+=(lateral-w.tilt)*response;
 const listen=w.who==='izci'&&listening ? .026*Math.sin(t*.84+.7):0;
 for(const [k,e] of w.entries.entries()){
  e.base.copy(e.b.quaternion);
  if(k===0){
   e.b.quaternion.multiply(w.mix.setFromAxisAngle(X,w.lean*.61+breath));
   e.b.quaternion.multiply(w.mix.setFromAxisAngle(Z,-w.tilt*.65+Math.sin(wave)*.021*speed));
  }else if(k===1){
   e.b.quaternion.multiply(w.mix.setFromAxisAngle(Y,w.twist+Math.sin(wave+.31)*.024*speed+listen));
   e.b.quaternion.multiply(w.mix.setFromAxisAngle(X,w.lean*.39+breath*.48));
  }else e.b.quaternion.multiply(w.mix.setFromAxisAngle(X,(k===2?1:-1)*(.015*speed*Math.cos(wave+.39))+breath*.22));
 }
 w.last=true;
}
