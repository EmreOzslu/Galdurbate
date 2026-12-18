import {roomProfile,cabinImpulse,creakParameters} from './acoustics.mjs';

// Original procedural audio: no external recording or synthetic imitation of an actor.
export function makeSound(initiallySilent=false){
 let ctx,bus,outsideFX,outsideFilter,cabinFX,roomVerb,roomNear,rain,sea,near,noise,silent=initiallySilent;
 let depth=0, acousticAt=0, creakAt=0, side=0;
 function source(buffer,type,freq,volume,destination=bus,loop=true){
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),a=ctx.createGain();
  s.buffer=buffer;s.loop=loop;f.type=type;f.frequency.value=freq;a.gain.value=volume;
  s.connect(f).connect(a).connect(destination);s.start();return {src:s,filter:f,gain:a};
 }
 function begin(){
  if(silent)return;
  if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return;}
  try{
   ctx=new (window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();bus.gain.value=.81;bus.connect(ctx.destination);
   outsideFX=ctx.createGain();outsideFilter=ctx.createBiquadFilter();outsideFilter.type='lowpass';
   outsideFilter.frequency.value=10400;outsideFX.connect(outsideFilter).connect(bus);
   cabinFX=ctx.createGain();cabinFX.gain.value=0;cabinFX.connect(bus);
   roomVerb=ctx.createGain();roomVerb.gain.value=.22;roomVerb.connect(cabinFX);
   if(ctx.createConvolver){
    const con=ctx.createConvolver(), impulse=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*.28),ctx.sampleRate);
    for(let channel=0;channel<2;channel++)impulse.copyToChannel(cabinImpulse(ctx.sampleRate,channel),channel);
    con.buffer=impulse;con.normalize=false;roomVerb.disconnect();roomVerb.connect(con).connect(cabinFX);
   }
   noise=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);const d=noise.getChannelData(0);
   let seed=74873,arg=0;for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;const v=seed/2147483648;arg=.93*arg+.07*v;d[i]=v*.41+arg*.57;}
   rain=source(noise,'bandpass',3040,.055,outsideFX);sea=source(noise,'lowpass',192,.19,outsideFX);near=source(noise,'bandpass',1020,0,outsideFX);
   roomNear=source(noise,'lowpass',126,.16,cabinFX);
   ctx.resume().catch(()=>{});
  }catch{}
 }
 function step(wood,pan,inside=false){
  if(!ctx||silent||!noise)return;const now=ctx.currentTime;
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),p=ctx.createStereoPanner?.();n.buffer=noise;n.playbackRate.value=.83+Math.random()*.34;n.connect(f).connect(g);
  const dry=inside?cabinFX:bus;
  if(p){p.pan.value=pan;g.connect(p).connect(dry);}else g.connect(dry);
  if(inside)g.connect(roomVerb);
  f.type='bandpass';f.frequency.value=wood?340:1090;f.Q.value=wood?1.6:.72;
  g.gain.setValueAtTime(inside?.104:wood?.15:.086,now);g.gain.exponentialRampToValueAtTime(.0002,now+.098);
  n.start(now,.1+Math.random()*2.8,.13);n.stop(now+.14);
 }
 function hull(t){
  if(!noise||!ctx||!cabinFX)return;
  const v=creakParameters(t,depth,side), now=ctx.currentTime;
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),p=ctx.createStereoPanner?.();
  source.buffer=noise;source.playbackRate.value=.66;
  filter.type='bandpass';filter.Q.value=4.9;
  filter.frequency.setValueAtTime(v.frequency*.88,now);filter.frequency.exponentialRampToValueAtTime(v.frequency*1.83,now+.24);
  filter.frequency.exponentialRampToValueAtTime(v.frequency*.66,now+.61);
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(v.gain,now+.19);
  gain.gain.exponentialRampToValueAtTime(.00015,now+.72);
  source.connect(filter).connect(gain);gain.connect(roomVerb);
  if(p){p.pan.value=v.pan;gain.connect(p).connect(cabinFX);}else gain.connect(cabinFX);
  source.start(now,.5+side*1.5);source.stop(now+.76);side=1-side;
 }
 function room(t,amount){
  depth=amount;
  if(!ctx||silent||!roomNear||t-acousticAt<.041)return;
  acousticAt=t;const now=ctx.currentTime, p=roomProfile(amount);
  outsideFilter.frequency.setTargetAtTime(p.openAirCut,now,.14);
  cabinFX.gain.setTargetAtTime(p.room,now,.14);
  roomNear.gain.gain.setTargetAtTime(p.roomLow,now,.29);
  roomVerb.gain.setTargetAtTime(.15+p.body,now,.19);
  if(p.room>.32&&t>creakAt){hull(t);creakAt=t+5.2+1.8*(1+Math.sin(t*.81));}
  if(p.room<.025)creakAt=t+1.2;
 }
 let updateAt=0;
 function ambience(t,water,conversation,underAwning){
  if(!ctx||t-updateAt<.065||!near)return;updateAt=t;const now=ctx.currentTime, p=roomProfile(depth);
  rain.gain.gain.setTargetAtTime((conversation?.043:.062)*(underAwning?.40:1)*p.rain,now,.17);
  sea.gain.gain.setTargetAtTime((.06+water*(.12+.034*Math.sin(t*.82)+.017*Math.sin(t*1.33)))*p.sea,now,.26);
  near.gain.gain.setTargetAtTime(water*(.022+.02*Math.sin(t*1.01+.2))*p.rain,now,.22);
 }
 function set(flag){silent=flag;if(!silent)begin();if(ctx){if(silent)ctx.suspend().catch(()=>{});else ctx.resume().catch(()=>{});}}
 return {begin,step,ambience,room,set,get context(){return ctx;}};
}
