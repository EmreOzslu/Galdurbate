export function newFrameQuality(nativeDpr,maxDpr,minDpr=1){
 const max=Math.min(nativeDpr||1,maxDpr),min=Math.min(max,minDpr);
 return {dpr:max,max,min,wait:0,fast:0,samples:[]};
}
export function advanceFrameQuality(q,elapsed,active){
 if(!active||q.max-q.min<.03){q.samples.length=0;q.fast=0;return null;}
 if(!Number.isFinite(elapsed)||elapsed<.003||elapsed>.085){q.samples.length=0;q.fast=0;return null;}
 if(q.wait>0){q.wait--;return null;}
 q.samples.push(elapsed);
 if(q.samples.length<45)return null;
 const a=q.samples.sort((x,y)=>x-y);const median=a[22],p85=a[38];q.samples=[];
 const down=median>.0198&&p85>.023,up=median<.017&&p85<.0182;
 q.fast=up?q.fast+1:0;
 const dpr=down?Math.max(q.min,q.dpr-.15):q.fast>=3?Math.min(q.max,q.dpr+.10):q.dpr;
 if(Math.abs(dpr-q.dpr)<.03)return null;
 q.dpr=dpr;q.wait=60;q.fast=0;return dpr;
}
