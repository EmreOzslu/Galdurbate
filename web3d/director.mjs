// Camera and acting cues for the playable conversation, in seconds.
export const cueEnd=23.5;
const cues=[
 [0,3.0,'Listen','paired',.34,2.75,1.65,1.26],
 [3.0,9.1,'Talk','speaker',.43,1.77,1.61,1.45],
 [9.1,12.3,'Listen','reverse',.31,2.12,1.65,1.44],
 [12.3,18.25,'Talk','speaker',.51,1.60,1.59,1.46],
 [18.25,23.5,'Concern','speaker',.30,1.76,1.56,1.44],
 [23.5,Infinity,'Listen','paired',.27,2.58,1.64,1.27],
];
export function shotAt(t,portrait=false,reduce=false){
 t=Math.max(0,Number.isFinite(t)?t:0);
 let c=cues.find(c=>t>=c[0]&&t<c[1]);if(reduce)c=cues[5];
 const age=reduce?0:t-c[0],easing=Math.min(1,age/4);
 const roll=reduce?0:Math.sin(easing*Math.PI*.5)*.10;
 return {id:c[0],play:reduce?'Listen':c[2],framing:c[3],side:(c[4]+roll)*(portrait?.65:1),dist:c[5]*(portrait?1.24:1),height:c[6],focus:c[7],label:c[3]==='reverse'?'Karşı plan':c[3]==='paired'?'İkili plan':'Yakın plan'};
}
export function setTurn(current,target,dt){return current+Math.atan2(Math.sin(target-current),Math.cos(target-current))*(1-Math.exp(-Math.max(0,dt)*8));}
export function lensFor(aspect,shot){return (aspect<.8?52:42)+(shot?.framing==='speaker'?-5:0);}

// Keep the cos/sin offset and the lens intact. A compact touch screen gets
// a closer base framing; a conversation still moves 15% closer than that base.
export function exploreDistance(width,height,touch,conversation=false){
 const shortSide=Math.min(width,height);
 const focus=touch&&Number.isFinite(shortSide)?Math.min(1,Math.max(0,(620-shortSide)/240)):0;
 return (1-.105*focus)*(conversation?.85:1);
}
