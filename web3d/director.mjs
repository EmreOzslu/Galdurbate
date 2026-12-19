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
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const aspectValue=x=>Number.isFinite(x)&&x>0?clamp(x,.42,3):1.45;
const smooth=x=>x*x*(3-2*x);

// A continuous lens avoids jumping across .8 during rotation/split view.
export function lensFor(aspect,shot){
 const a=aspectValue(aspect),n=smooth(clamp((1.35-a)/.8,0,1));
 return 42+10*n-(shot?.framing==='speaker'?4:0);
}
function blocking(hero,mira){
 const hx=hero.x-mira.x,hz=hero.z-mira.z,gap=Math.hypot(hx,hz);
 const fx=gap>.20?hx/gap:.34,fz=gap>.20?hz/gap:Math.sqrt(1-fx*fx);
 return {fx,fz,rightX:-fz,rightZ:fx,gap};
}

export function dialogueFrame(shot,hero,mira,{aspect=1.45,panelCover=0}={}){
 const a=aspectValue(aspect),fov=lensFor(a,shot),tan=Math.tan(fov*Math.PI/360);
 const {fx,fz,rightX,rightZ,gap}=blocking(hero,mira);
 const paired=shot.framing==='paired',reverse=shot.framing==='reverse';
 const centre=paired?
  {x:(hero.x+mira.x)*.5,y:(hero.y+mira.y)*.5,z:(hero.z+mira.z)*.5}:
  reverse?hero:mira;
 let x,z;
 if(paired){
  // A real two-shot: aim midway between the actual actors and leave room for
  // both shoulders, instead of targeting a fixed offset from Mira.
  const across=.81,along=Math.sqrt(1-across*across);
  const clear=(.41*gap+.42)/(Math.max(.22,a*tan)*.82)+gap*.29;
  const distance=Math.max(shot.dist*1.05,clear);
  x=centre.x+(fx*along+rightX*across)*distance;
  z=centre.z+(fz*along+rightZ*across)*distance;
 }else{
  // Reverse stays on the same screen side; it faces the other speaker rather
  // than jumping the dialogue axis.
  const facing=reverse?-1:1;
  x=centre.x+fx*facing*shot.dist+rightX*shot.side;
  z=centre.z+fz*facing*shot.dist+rightZ*shot.side;
 }
 const cover=Number.isFinite(panelCover)?clamp(panelCover,0,.62):0;
 const safeTop=.10,safeBottom=Math.max(.17,1-cover-.07);
 const eyeRow=clamp((safeTop+safeBottom)*.5-.045,.19,.45);
 const depth=Math.hypot(x-centre.x,z-centre.z);
 const eye=centre.y+Math.max(shot.focus,1.51);
 // Aim below the eye line so faces rise above the existing decision controls.
 const aimY=eye-(.5-eyeRow)*2*tan*depth;
 return {aim:[centre.x,aimY,centre.z],position:[x,centre.y+shot.height,z],fov};
}

export function dialogueLights(shot,hero,mira){
 const {fx,fz,rightX,rightZ}=blocking(hero,mira);
 const reverse=shot.framing==='reverse',paired=shot.framing==='paired';
 const p=paired?{x:(hero.x+mira.x)*.5,y:(hero.y+mira.y)*.5,z:(hero.z+mira.z)*.5}:reverse?hero:mira;
 const face=reverse?-1:1;
 // Keep the pre-existing two lamps. Key stays warm, fill stays cool. Lower
 // the combined power to keep forehead/cheek detail instead of whitening it.
 return {key:[p.x+fx*.91*face+rightX*.71,p.y+2.36,p.z+fz*.91*face+rightZ*.71],
  fill:[p.x+fx*.47*face-rightX*.88,p.y+1.72,p.z+fz*.47*face-rightZ*.88],
  keyPower:paired?3.04:3.30,fillPower:paired?.84:.92};
}
