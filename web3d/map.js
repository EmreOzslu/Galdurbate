export const actors={hero:[0,0,-.5],mira:[-3,0,-1],guard:[10.85,0,.1]};
export const points={mira:{x:-3,z:-1,name:'Mira’yla konuş'},manifest:{x:-4.9,z:.45,name:'Listeyi incele'},seal:{x:-8,z:-7,name:'Mührü incele'},set:{x:10.15,z:.56,name:'Set kapısı'},ferry:{x:7.3,z:10.35,name:'Vapur güvertesi'},camp:{x:-2,z:-8,name:'Kamp ateşi'}};
export function walkable(x,z,s){if(!Number.isFinite(x+z)||x<-13.7||x>13.7||z<-10.9||z>11.3)return false;if(z<2.85){if(s.route==='vana'&&x<-8.7&&z>.7)return false;if(z<-6.85&&[[-10.8,-7.3],[-7.7,-8.9],[-4.4,-9.25]].some(([a,b])=>Math.abs(x-a)<1.4&&Math.abs(z-b)<.85))return false;if(x>8.4&&x<12&&z>1)return false;return true;}if(x>=1.95&&x<=4.22)return true;if(s.route&&x>=4.1&&x<6.08&&Math.abs(z-10.27)<.45)return true;if(s.route&&x>=5.95&&x<=9.3&&z>=9.12&&z<=11.2)return true;return false;}
export const battlePoint=(h,g)=>({hero:[7+h*.65,0,.55],guard:[7+g*.65,0,.55]});
export function path(sx,sz,x,z,state){
 if(!walkable(x,z,state))return [];
 function line(x0,z0,x1,z1){const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/.045);for(let i=1;i<=n;i++)if(!walkable(x0+(x1-x0)*i/n,z0+(z1-z0)*i/n,state))return false;return true;}
 if(line(sx,sz,x,z))return [{x,z}];
 const step=.35, key=(a,b)=>a+','+b;const q=[[Math.round(sx/step),Math.round(sz/step)]],parents=new Map([[key(...q[0]),null]]);let end=null;
 for(let i=0;i<q.length&&i<7200;++i){const [a,b]=q[i], wx=a*step,wz=b*step;if(Math.hypot(wx-x,wz-z)<.56&&line(wx,wz,x,z)){end=[a,b];break;}
 for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]){const u=a+dx,v=b+dz,k=key(u,v);if(parents.has(k)||!line(wx,wz,u*step,v*step))continue;parents.set(k,q[i]);q.push([u,v]);}}
 if(!end)return [];
 const route=[{x,z}];while(parents.get(key(...end))){route.push({x:end[0]*step,z:end[1]*step});end=parents.get(key(...end));}route.reverse();
 const result=[];let a={x:sx,z:sz};for(let i=0;i<route.length;){let j=route.length-1;while(j>i&&!line(a.x,a.z,route[j].x,route[j].z))--j;result.push(a=route[j]);i=j+1;}return result;
}
