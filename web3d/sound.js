// Original synthesized, spatial game ambience. This module contains no dialogue or external samples.
export function makeSound(initiallySilent=false){
 let ctx,bus,rain,sea,near,noise,music,silent=initiallySilent;
 let noteAt=-1,phrase=0;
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
 function wake(){if(ctx&&!silent&&ctx.state!=='closed')ctx.resume().catch(()=>{});}
 function source(buffer,type,freq,volume,loop=true){
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),a=ctx.createGain();s.buffer=buffer;s.loop=loop;f.type=type;f.frequency.value=freq;a.gain.value=volume;s.connect(f).connect(a).connect(bus);s.start();return {src:s,filter:f,gain:a};
 }
 function begin(){
  if(silent)return;if(ctx){wake();return;}
  try{ctx=new (window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();bus.gain.value=.81;bus.connect(ctx.destination);music=ctx.createGain();music.gain.value=.50;music.connect(bus);
  noise=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);const d=noise.getChannelData(0);
  let seed=74873,arg=0;for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;const v=seed/2147483648;arg=.93*arg+.07*v;d[i]=v*.41+arg*.57;}
  rain=source(noise,'bandpass',3040,.055);sea=source(noise,'lowpass',192,.19);near=source(noise,'bandpass',1020,0);
  wake();
  }catch{}
 }
 function step(wood,pan){
  if(!ctx||silent||ctx.state!=='running'||!noise)return;const now=ctx.currentTime;
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),p=ctx.createStereoPanner?.();n.buffer=noise;n.playbackRate.value=.83+Math.random()*.34;n.connect(f).connect(g);
  if(p){p.pan.value=pan;g.connect(p).connect(bus);}else g.connect(bus);
  f.type='bandpass';f.frequency.value=wood?340:1090;f.Q.value=wood?1.6:.72;
  g.gain.setValueAtTime(wood?.15:.086,now);g.gain.exponentialRampToValueAtTime(.0002,now+.098);
  n.start(now,.1+Math.random()*2.8,.13);n.stop(now+.14);
  const s=ctx.createBufferSource(),q=ctx.createBiquadFilter(),a=ctx.createGain();s.buffer=noise;s.playbackRate.value=wood?.63:1.24;
  q.type='bandpass';q.frequency.value=wood?178:2210;q.Q.value=wood?1.9:.82;s.connect(q).connect(a).connect(p||bus);
  a.gain.setValueAtTime(wood?.032:.022,now+.018);a.gain.exponentialRampToValueAtTime(.0002,now+.105);
  s.onended=()=>{s.disconnect();q.disconnect();a.disconnect();p?.disconnect();n.disconnect();f.disconnect();g.disconnect();};
  s.start(now+.018,2.3,.10);s.stop(now+.126);
 }
 let updateAt=0;
 function ambience(t,water,conversation,underAwning){
  if(!ctx||silent||ctx.state!=='running'||t-updateAt<.09||!near)return;updateAt=t;const now=ctx.currentTime;
  score(now);music.gain.setTargetAtTime(conversation?.20:.50,now,.45);
  rain.filter.frequency.setTargetAtTime(underAwning?1370:3040,now,.38);
  near.filter.frequency.setTargetAtTime(underAwning?615:810+water*380,now,.42);
  rain.gain.gain.setTargetAtTime((conversation?.043:.062)*(underAwning?.40:1),now,.2);
  sea.gain.gain.setTargetAtTime(.06+water*(.12+.034*Math.sin(t*.82)+.017*Math.sin(t*1.33)),now,.37);
  near.gain.gain.setTargetAtTime(water*(.022+.02*Math.sin(t*1.01+.2)),now,.3);
 }
 function set(flag){silent=flag;if(!silent)begin();else if(ctx)ctx.suspend().catch(()=>{});}
 return {begin,step,ambience,set,get context(){return ctx;}};
}
