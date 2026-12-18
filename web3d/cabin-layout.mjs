// Veyr ferry interior layout in GLB metres (+Z marks the doorway).
export const entry=Object.freeze([0,0,.66]);
export const lampPosition=Object.freeze([-.95,1.18,-1.20]);
const rects=[[-1.64,-.57,-1.70,-.88],[.96,1.65,-1.66,-.55]];
export function cabinWalkable(x,z){return Number.isFinite(x+z)&&Math.abs(x)<=1.51&&z>=-1.59&&z<=1.67&&!rects.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)}
export function cabinPath(x0,z0,x,z){
 if(!cabinWalkable(x,z))return false;const n=Math.max(1,Math.ceil(Math.hypot(x-x0,z-z0)/.055));
 for(let i=1;i<=n;i++){const a=i/n;if(!cabinWalkable(x0+(x-x0)*a,z0+(z-z0)*a))return false;}return true;
}
