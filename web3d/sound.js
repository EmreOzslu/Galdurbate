// Original synthesized, spatial game ambience. This module contains no dialogue or external samples.
export function makeSound(initiallySilent=false){
 let ctx,bus,rain,sea,near,noise,silent=initiallySilent;
 function source(buffer,type,freq,volume,loop=true){
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),a=ctx.createGain();s.buffer=buffer;s.loop=loop;f.type=type;f.frequency.value=freq;a.gain.value=volume;s.connect(f).connect(a).connect(bus);s.start();return {src:s,filter:f,gain:a};
 }
 function begin(){
  if(ctx||silent)return;
  try{ctx=new (window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();bus.gain.value=.81;bus.connect(ctx.destination);
  noise=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);const d=noise.getChannelData(0);
  let seed=74873,arg=0;for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;const v=seed/2147483648;arg=.93*arg+.07*v;d[i]=v*.41+arg*.57;}
  rain=source(noise,'bandpass',3040,.055);sea=source(noise,'lowpass',192,.19);near=source(noise,'bandpass',1020,0);
  ctx.resume().catch(()=>{});
  }catch{}
 }
 function step(wood,pan){
  if(!ctx||silent||!noise)return;const now=ctx.currentTime;
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),p=ctx.createStereoPanner?.();n.buffer=noise;n.playbackRate.value=.83+Math.random()*.34;n.connect(f).connect(g);
  if(p){p.pan.value=pan;g.connect(p).connect(bus);}else g.connect(bus);
  f.type='bandpass';f.frequency.value=wood?340:1090;f.Q.value=wood?1.6:.72;
  g.gain.setValueAtTime(wood?.15:.086,now);g.gain.exponentialRampToValueAtTime(.0002,now+.098);
  n.start(now,.1+Math.random()*2.8,.13);n.stop(now+.14);
 }
 let updateAt=0;
 function ambience(t,water,conversation,underAwning){
  if(!ctx||t-updateAt<.09||!near)return;updateAt=t;const now=ctx.currentTime;
  rain.gain.gain.setTargetAtTime((conversation?.043:.062)*(underAwning?.40:1),now,.2);
  sea.gain.gain.setTargetAtTime(.06+water*(.12+.034*Math.sin(t*.82)+.017*Math.sin(t*1.33)),now,.37);
  near.gain.gain.setTargetAtTime(water*(.022+.02*Math.sin(t*1.01+.2)),now,.3);
 }
 function set(flag){silent=flag;if(!silent)begin();if(ctx){if(silent)ctx.suspend().catch(()=>{});else ctx.resume().catch(()=>{});}}
 return {begin,step,ambience,set,get context(){return ctx;}};
}
