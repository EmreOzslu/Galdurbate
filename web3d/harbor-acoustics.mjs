// A compact, zone-aware acoustic map, independent of navigation and rendering.
// The sea and dock use the same local coordinates as the visible harbor.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const panning=(dx,dz,angle)=>{
 const d=Math.hypot(dx,dz);
 return d<.04?0:clamp((dx*Math.cos(angle)-dz*Math.sin(angle))/d,-1,1)*.68;
};
const line=(x,z,ax,az,bx,bz)=>{
 const dx=bx-ax,dz=bz-az;
 const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
 return [ax+dx*t-x,az+dz*t-z];
};
export function harborAcoustics({x=0,z=0,angle=0,ferry=false,breeze=0}={}){
 x=Number.isFinite(x)?x:0;z=Number.isFinite(z)?z:0;angle=Number.isFinite(angle)?angle:0;
 const edges=[[-14.4,2.75,1.89,2.75],[4.12,2.75,14.4,2.75],[1.89,2.75,1.89,10.85],[4.12,2.75,4.12,9.79]];
 if(ferry)edges.push([5.96,9.17,9.28,9.17],[9.28,9.17,9.28,11.22],[5.96,11.23,9.28,11.23]);
 let best=Infinity,sx=0,sz=0;
 for(const e of edges){
  const [dx,dz]=line(x,z,...e),r2=dx*dx+dz*dz;
  if(r2<best){best=r2;sx=dx;sz=dz;}
 }
 const distance=Math.sqrt(best), hullDistance=Math.hypot(x-7.84,(z-10.15)*1.20);
 const shore=Math.exp(-.31*distance);
 const hull=ferry?Math.exp(-.45*hullDistance):.30*Math.exp(-.48*hullDistance);
 return {
  shore,hull,distance,shorePan:panning(sx,sz,angle)*.85,
  hullPan:panning(7.84-x,10.15-z,angle),windPan:panning(-1,.54+breeze*.14,angle)*.78
 };
}
