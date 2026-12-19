import {harborAcoustics} from './harbor-acoustics.mjs';
// Original synthesized, spatial game ambience. This module contains no dialogue or external samples.
export function makeSound(initiallySilent=false){
 let ctx,bus,rain,sea,near,wind,hullBed,noise,music,silent=initiallySilent;
 let noteAt=-1,phrase=0,cabin=false;
 const modes=[[146.83,220,261.63],[130.81,196,246.94],[116.54,174.61,220],[130.81,196,293.66],[146.83,220,293.66],[174.61,220,261.63],[130.81,196,246.94],[116.54,174.61,220]],pulse=[1.5,1.5,2.4];
 function pluck(t,hz,amp,pan){
  const s=ctx.createOscillator(),v=ctx.createGain(),p=ctx.createStereoPanner?.();
  s.type='sine';s.frequency.value=hz;s.connect(v);
  if(p){p.pan.value=pan;v.connect(p).connect(music);}else v.connect(music);
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(amp,t+.035);v.gain.exponentialRampToValueAtTime(.0001,t+1.32);
  s.onended=()=>{s.disconnect();v.disconnect();p?.disconnect();};s.start(t);s.stop(t+1.36);
 }
 function score(now){
  if(noteAt<now-.25)noteAt=now+.13;
  while(noteAt<now+.31){
   const n=phrase++,i=n%3,k=Math.floor(n/3)%modes.length,hz=modes[k][[0,2,1][i]],pan=i===1?.23:-.18;
   pluck(noteAt,hz,i===0?.017:.011,pan);pluck(noteAt,hz*2.005,.0035,-pan);
   if(i===0&&k%2===0)pluck(noteAt+.07,hz*.5,.011,0);
   noteAt+=pulse[i];
  }
 }
 let hidden=typeof document!=='undefined'&&document.hidden,pageAway=false;
 function audible(){return !silent&&!hidden&&!pageAway;}
 function wake(){if(ctx&&audible()&&ctx.state!=='closed')ctx.resume().catch(()=>{});}
 function syncPage(){if(!ctx||ctx.state==='closed')return;if(audible())wake();else ctx.suspend().catch(()=>{});}
 if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',()=>{hidden=document.hidden;syncPage();});
  window.addEventListener?.('pagehide',()=>{pageAway=true;syncPage();});
  window.addEventListener?.('pageshow',()=>{pageAway=false;hidden=document.hidden;syncPage();});
 }
 function source(buffer,type,freq,volume,offset=0,pan=0){
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),a=ctx.createGain();s.buffer=buffer;s.loop=true;f.type=type;f.frequency.value=freq;a.gain.value=volume;s.connect(f).connect(a);
  const p=ctx.createStereoPanner?.();if(p){p.pan.value=pan;a.connect(p).connect(bus);}else a.connect(bus);
  s.start(0,offset);return {src:s,filter:f,gain:a,pan:p};
 }
 function begin(){
  if(!audible())return;if(ctx){wake();return;}
  try{ctx=new (window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();bus.gain.value=.81;bus.connect(ctx.destination);music=ctx.createGain();music.gain.value=.50;music.connect(bus);
  noise=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);const d=noise.getChannelData(0);
  let seed=74873,arg=0;for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;const v=seed/2147483648;arg=.93*arg+.07*v;d[i]=v*.41+arg*.57;}
  // Taper into the first sample instead of clicking at a loop boundary.
  const seam=Math.min(240,d.length-1);for(let j=0;j<seam;j++){const a=(j+1)/seam,k=d.length-seam+j;d[k]=d[k]*(1-a)+d[0]*a;}
  rain=source(noise,'bandpass',3040,.055,.17,-.18);
  sea=source(noise,'lowpass',192,.19,1.83);
  near=source(noise,'bandpass',1020,0,3.24,.24);
  wind=source(noise,'bandpass',480,.028,2.67,-.22);wind.filter.Q.value=.57;
  hullBed=source(noise,'bandpass',168,0,4.02);hullBed.filter.Q.value=2.05;
  wake();
  }catch{}
 }
 function step(wood,pan){
  if(!ctx||!audible()||ctx.state!=='running'||!noise)return;const now=ctx.currentTime;
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),p=ctx.createStereoPanner?.();n.buffer=noise;n.playbackRate.value=.83+Math.random()*.34;n.connect(f).connect(g);
  if(p){p.pan.value=pan;g.connect(p).connect(bus);}else g.connect(bus);
  f.type='bandpass';f.frequency.value=wood?(cabin?285:340):1090;f.Q.value=wood?1.6:.72;
  g.gain.setValueAtTime(wood?.15:.086,now);g.gain.exponentialRampToValueAtTime(.0002,now+.098);
  n.start(now,.1+Math.random()*2.8,.13);n.stop(now+.14);
  const s=ctx.createBufferSource(),q=ctx.createBiquadFilter(),a=ctx.createGain();s.buffer=noise;s.playbackRate.value=wood?.63:1.24;
  q.type='bandpass';q.frequency.value=wood?178:2210;q.Q.value=wood?1.9:.82;s.connect(q).connect(a).connect(p||bus);
  a.gain.setValueAtTime(wood?(cabin?.041:.032):.022,now+.018);a.gain.exponentialRampToValueAtTime(.0002,now+.105);
  s.onended=()=>{s.disconnect();q.disconnect();a.disconnect();p?.disconnect();n.disconnect();f.disconnect();g.disconnect();};
  s.start(now+.018,2.3,.10);s.stop(now+.126);
 }
 let updateAt=0;
 function ambience(t,position,conversation,underAwning){
  if(!ctx||!audible()||ctx.state!=='running'||(t>=updateAt&&t-updateAt<.09)||!near)return;updateAt=t;const now=ctx.currentTime;
  const {shore:water,hull,shorePan,hullPan,windPan}=harborAcoustics(position);
  score(now);
  if(cabin){
   // A closed space retains structure-borne surf without bright exterior hiss.
   rain.gain.gain.setTargetAtTime(.011,now,.38);rain.filter.frequency.setTargetAtTime(590,now,.42);
   sea.gain.gain.setTargetAtTime(.078,now,.46);sea.filter.frequency.setTargetAtTime(92,now,.51);
   near.gain.gain.setTargetAtTime(.004,now,.39);wind.gain.gain.setTargetAtTime(.004,now,.43);
   hullBed.gain.gain.setTargetAtTime(.009+hull*.012,now,.58);
   hullBed.filter.frequency.setTargetAtTime(121,now,.54);
   hullBed.pan?.pan.setTargetAtTime(0,now,.4);
   music.gain.setTargetAtTime(.36,now,.51);
   return;
  }
  sea.filter.frequency.setTargetAtTime(192,now,.45);

  const gust=.5+.28*Math.sin(t*.44)+.22*Math.sin(t*.97+.7);
  wind.gain.gain.setTargetAtTime((underAwning?.005:.021+water*.021)*(conversation?.65:1)*(.55+.45*gust),now,.53);
  wind.filter.frequency.setTargetAtTime(underAwning?260:390+gust*290,now,.54);
  wind.pan?.pan.setTargetAtTime(windPan,now,.85);
  near.pan?.pan.setTargetAtTime(shorePan,now,.47);
  hullBed.pan?.pan.setTargetAtTime(hullPan,now,.64);
  hullBed.filter.frequency.setTargetAtTime(158+23*Math.sin(t*.62),now,.8);
  const swell=.54+.29*Math.sin(t*.73+.8)+.15*Math.sin(t*1.31);
  hullBed.gain.gain.setTargetAtTime(hull*(.008+.020*swell)*(conversation?.42:1),now,.51);
  music.gain.setTargetAtTime(conversation?.17:.47,now,.45);
  rain.filter.frequency.setTargetAtTime(underAwning?1370:3040,now,.38);
  near.filter.frequency.setTargetAtTime(underAwning?615:810+water*380,now,.42);
  rain.gain.gain.setTargetAtTime((conversation?.043:.062)*(underAwning?.40:1),now,.2);
  sea.gain.gain.setTargetAtTime(.06+water*(.12+.034*Math.sin(t*.82)+.017*Math.sin(t*1.33)),now,.37);
  near.gain.gain.setTargetAtTime(water*(.022+.02*Math.sin(t*1.01+.2)),now,.3);

 }
 function setCabin(flag){cabin=!!flag;updateAt=-Infinity;}
 function set(flag){silent=flag;if(!ctx&&audible())begin();else syncPage();}
 return {begin,step,ambience,setCabin,set,get context(){return ctx;}};
}
