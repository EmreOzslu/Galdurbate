import {aimBody,angle,clamp,locomotionModes,motionStep,projectionFactor,startMotion,turnLimit} from '../../web3d/motion-driver.mjs';
const PI=Math.PI;
const alternatives=['instant','legacy','max-step','critically-damped','distance-warp','faster-at-rest','lean-limited','shortest-spring','anticipatory','angular-ramp'];
const cases=[
 ['stone',[[8,0]],[1/60]],
 ['approach',[[.8,.35]],[1/60]],
 ['short-tap',[[.20,0]],[1/60]],
 ['narrow-ramp',[[0,2],[2,2.25],[3.9,2.25]],[1/60]],
 ['s-curve',[[1,1],[2,.2],[3,1.15],[4,.2]],[1/60]],
 ['reverse',[[2,0],[.3,.1],[-.7,.2]],[1/60]],
 ['slow-frame-rate',[[0,2],[2,2],[2,4]],[1/12]],
 ['tablet-30',[[0,2],[2,2],[2,4]],[1/30]],
 ['high-frame-rate',[[0,2],[2,2],[2,4]],[1/120]],
 ['variable-frame-time',[[0,2],[2,2],[2,4]],[.0167,.032,.012,.045,.022]]
];
function steer(kind,s,current,heading,dt,v,d,next){
 const error=angle(heading-current);
 if(kind==='instant')return current+error;
 if(kind==='legacy')return current+error*Math.min(1,13*dt);
 if(kind==='max-step')return current+clamp(error,-5.3*dt,5.3*dt);
 if(kind==='critically-damped')return current+error*(1-Math.exp(-12*dt));
 if(kind==='distance-warp')return current+error*(1-Math.exp(-dt*(5+v*2.5)));
 if(kind==='faster-at-rest')return current+clamp(error,-dt*(6.8-v),dt*(6.8-v));
 if(kind==='lean-limited')return current+clamp(error*(1-Math.exp(-9*dt)),-4.4*dt,4.4*dt);
 if(kind==='shortest-spring'){
  s.yawRate+=dt*(35*error-10*s.yawRate);return current+clamp(s.yawRate*dt,-Math.abs(error),Math.abs(error));
 }
 if(kind==='anticipatory')return aimBody(s,current,heading+(Number.isFinite(next)?angle(next-heading)*.45*Math.max(0,1-d/.75):0),dt,v);
 return aimBody(s,current,heading,dt,v);
}
function trial(speed,turn,[name,points,delta]){
 const p=startMotion(),xy=[0,0],before={speed:0,accel:0,yaw:0},samples=[];
 let i=0,k=0,jerks=[],arrivals=[],yawMax=0,elapsed=0,absSlip=0,maxV=0;
 while(i<points.length&&elapsed<22){
  const dt=delta[k++%delta.length], goal=points[i], ahead=points[i+1];
  const dx=goal[0]-xy[0],dz=goal[1]-xy[1], d=Math.hypot(dx,dz), heading=Math.atan2(dx,dz);
  const next=ahead?Math.atan2(ahead[0]-goal[0],ahead[1]-goal[1]):undefined;
  const limit=speed==='turn-aware'?turnLimit(d,heading,next):2.45;
  const v=motionStep(p,d+(ahead?1:0),dt,{mode:speed,limit});
  const travel=Math.min(d,Math.max(speed==='turn-aware'?.105:.08,v)*dt*(speed==='turn-aware'?projectionFactor(heading,before.yaw):1));
  const y=steer(turn,p,before.yaw,heading,dt,v,d,next), yawRate=Math.abs(angle(y-before.yaw))/dt;
  if(d>0){xy[0]+=dx/d*travel;xy[1]+=dz/d*travel;}
  const a=(v-before.speed)/dt;
  jerks.push(Math.abs(a-before.accel)/dt);yawMax=Math.max(yawMax,yawRate);
  before.speed=v;before.accel=a;before.yaw=y;
  absSlip+=Math.abs(angle(y-heading))*travel;maxV=Math.max(v,maxV);
  if(d-travel<=.009){xy[0]=goal[0];xy[1]=goal[1];i++;if(!ahead)arrivals.push(v);}
  elapsed+=dt;samples.push(dt);
 }
 jerks.sort((a,b)=>a-b);
 return {name,ok:i===points.length,elapsed,maxV,stopV:arrivals.at(-1)??3,
  j95:jerks[Math.floor((jerks.length-1)*.95)]??0,yawMax,integratedHeading:absSlip};
}
const results=locomotionModes.flatMap(speed=>alternatives.map(turn=>{
 const r=cases.map(c=>trial(speed,turn,c)),mean=(key)=>r.reduce((n,t)=>n+t[key],0)/r.length;
 return {speed,turn,completed:r.filter(a=>a.ok).length,seconds:mean('elapsed'),stop:mean('stopV'),jerk95:mean('j95'),peakTurn:Math.max(...r.map(t=>t.yawMax)),headingIntegral:mean('integratedHeading'),tests:r};
}));
const current=results.find(x=>x.speed==='turn-aware'&&x.turn==='angular-ramp');
const before=results.find(x=>x.speed==='linear'&&x.turn==='legacy');
console.log(JSON.stringify({meaning:'100 parameterized controller pairings; 1000 simulated scenarios, not 100 shipped techniques',combinations:results.length,totalCases:results.length*cases.length,
 acceptedFinish:results.filter(t=>t.completed===cases.length).length,current,before,all:results},null,2));
if(current.completed!==10||current.peakTurn>7.25||current.jerk95>before.jerk95*1.1)process.exitCode=1;
