import test from 'node:test';
import assert from 'node:assert/strict';
import {makeSound} from '../web3d/sound.js';

function stub({stereo=true}={}){
 const gains=[],pans=[],sources=[];
 function param(){return {value:0,events:[],setTargetAtTime(value,at,smoothing){this.events.push([value,at,smoothing]);},setValueAtTime(){},exponentialRampToValueAtTime(){}};}
 function node(){return {connect(target){return target;},disconnect(){},start(){},stop(){}};}
 class Audio {
  constructor(){
   this.destination=node();this.state='running';this.sampleRate=320;this.currentTime=10;
   if(stereo)this.createStereoPanner=()=>{const x={...node(),pan:param()};pans.push(x);return x;};
  }
  createGain(){const x={...node(),gain:param()};gains.push(x);return x;}
  createBuffer(n,size){const data=new Float32Array(size);return {getChannelData:()=>data};}
  createBufferSource(){const x={...node(),playbackRate:param()};sources.push(x);return x;}
  createBiquadFilter(){return {...node(),frequency:param(),Q:param()};}
  createOscillator(){return {...node(),frequency:param()};}
  resume(){this.state='running';return Promise.resolve();}
  suspend(){this.state='suspended';return Promise.resolve();}
 }
 return {Audio,gains,pans,sources};
}
const last=p=>p.events.at(-1)?.[0];
test('real game audio graph pans shore bed and scales ship timbre; cabin and muted modes still work',()=>{
 const previous=globalThis.window;const f=stub();globalThis.window={AudioContext:f.Audio};
 try{
  const sound=makeSound(false);sound.begin();
  assert.equal(f.sources.filter(s=>s.loop).length,5);
  const nearGain=f.gains[4].gain,hullGain=f.gains[6].gain,nearPan=f.pans[2].pan;
  sound.ambience(.35,{x:1,z:0,angle:Math.PI/2},false,false);
  assert(last(nearGain)>0&&last(nearPan)<-.3);
  sound.ambience(.58,{x:1,z:0,angle:-Math.PI/2},false,false);
  assert(last(nearPan)>.3);
  const remote=last(hullGain);
  sound.ambience(.80,{x:7.8,z:10.16,ferry:true},false,false);
  assert(last(hullGain)>remote+.01);
  sound.setCabin(true);sound.ambience(1.1,{x:7.8,z:10.16,ferry:true},false,false);
  assert(last(hullGain)<.022);
  sound.set(true);const n=hullGain.events.length;sound.ambience(2,{x:7.8,z:10.16,ferry:true},false,false);
  assert.equal(n,hullGain.events.length);
  sound.set(false);assert.equal(sound.context.state,'running');
 }finally{globalThis.window=previous;}
});
test('mono WebAudio fallback and silent startup do not lose audible controls',()=>{
 const previous=globalThis.window;const f=stub({stereo:false});globalThis.window={AudioContext:f.Audio};
 try{
  const sound=makeSound(true);sound.begin();assert.equal(f.sources.length,0);
  sound.set(false);sound.ambience(.3,{x:2,z:5,ferry:true},true,false);
  assert.equal(f.sources.filter(s=>s.loop).length,5);assert.equal(f.pans.length,0);
  assert(f.gains[6].gain.events.length>0);
 }finally{globalThis.window=previous;}
});
