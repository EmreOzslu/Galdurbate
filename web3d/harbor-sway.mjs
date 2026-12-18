import {AnimationClip,QuaternionKeyframeTrack} from 'three';
import {harborSway} from './harbor-sway-data.mjs';

// On purpose preserve every leg/contact channel at the original neutral frame.
// Use only on standing actors; do not layer on top of another upper-body drive.
export function harborIdle(original) {
 if(!original||original.name!=='Idle')return original;
 const tracks=new Map(harborSway.tracks.map(t=>[t[0],t]));
 if([...tracks.keys()].some(n=>!original.tracks.some(t=>t.name===n)))return original;
 const dur=harborSway.duration;
 const out=original.tracks.map(t=>{
  const newBody=tracks.get(t.name);
  if(newBody)return new QuaternionKeyframeTrack(...newBody);
  const k=t.clone(),size=t.getValueSize();
  const first=t.values.slice(0,size);
  k.times=new Float32Array([0,dur]);
  k.values=new Float32Array([...first,...first]);
  return k;
 });
 return new AnimationClip(original.name,dur,out,original.blendMode);
}

