// These are presentation cues only. The guard occupies the same tiles and
// uses the same story/round state as the rest of Veyr.
const steadyHead=Object.freeze({locomotion:.84});
const looseHead=Object.freeze({locomotion:0});
const calm=Object.freeze({clip:'Idle',head:steadyHead});
const ready=Object.freeze({clip:'Guard',head:steadyHead});
const holdCalm=Object.freeze({clip:null,head:steadyHead});
const holdGesture=Object.freeze({clip:null,head:looseHead});
export function guardIdleCue(mode,current,seconds){
 if(mode==='battle')return ready;
 if(current==='Guard'||(!mode&&(current==='Idle'||seconds>.84)))return calm;
 return current==='Idle'?holdCalm:holdGesture;
}

const upper=new Set(['Spine','Chest','Neck','Head','CollarL','UpperArmL','ForearmL','HandL','CollarR','UpperArmR','ForearmR','HandR']);
export function guardReadyTracks(tracks){
 // Keep hips, legs, feet, jaws, positions and scales out of the overlay.
 return tracks.filter(t=>t.name.endsWith('.quaternion')&&upper.has(t.name.slice(0,-'.quaternion'.length).replace(/\./g,'')));
}
