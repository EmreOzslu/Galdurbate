// A small wood cabin: estimated early reflections, not a recorded IR.
const clamp=x=>Math.min(1,Math.max(0,Number.isFinite(x)?x:0));
export function roomProfile(depth){
 const x=clamp(depth), d=x*x*(3-2*x);
 return {rain:1-.81*d,sea:1-.46*d,openAirCut:10400-9400*d,
  room:d,roomLow:.12*d,body:.20*d};
}
export function cabinImpulse(rate,side=0){
 const n=Math.ceil(rate*.28), impulse=new Float32Array(n);
 let seed=187653+side*9559, slow=0;
 // Half wavelengths roughly one cabin width/height/depth (3.4 × 2.36 × 3.7 m).
 const harmonics=[50,73,46];
 for(let i=0;i<n;i++){
  const t=i/rate;seed=(Math.imul(seed,1664525)+1013904223)|0;
  slow=.79*slow+.21*(seed/2147483648);
  if(t>.009){
   const ring=harmonics.reduce((a,f,k)=>a+Math.sin(Math.PI*2*f*t+(k+side)*.24),0);
   impulse[i]=(.028*slow+.006*ring)*Math.exp(-t*28);
  }
 }
 for(const [path,amp] of [[3.4,.31],[4.7,-.18],[5.7,.14],[7.4,.094],[9.9,-.05]]){
  const i=Math.round((path+.16*side)*rate/343);
  if(i<n)impulse[i]+=amp;
 }
 return impulse;
}
export function creakParameters(now,position,side=0){
 const x=clamp(position), t=Number.isFinite(now)?now:0;
 return {frequency:97+35*x+6*Math.sin(t*.6+side),
  gain:.017+.023*x,pan:side===0?-.48:.48};
}
