import {AnimationClip,QuaternionKeyframeTrack,Quaternion,Vector3} from 'three';

// Each row is intentionally authored: two upper arms, two forearms, torso roll
// and yaw, and breath phase. No source clip is substituted for these poses.
export const NPC_REST=Object.freeze([
 ['liman-nefes','Kollar serbest',.18,.18,.04,.08,.14,.20,0,0],
 ['agirlik-sol','Sol omuz gevşek',.15,.24,.12,-.08,.36,.13,-.047,.014],
 ['agirlik-sag','Sağ omuz gevşek',.24,.15,-.08,.12,.13,.36,.047,-.014],
 ['cepte-sol','Sol el cebe yakın',.24,.16,.07,-.03,.68,.19,-.030,.035],
 ['cepte-sag','Sağ el cebe yakın',.16,.24,-.03,.07,.19,.68,.030,-.035],
 ['kemer-sol','Sol el kemer yanında',.32,.17,.03,.11,.88,.24,-.045,-.054],
 ['kemer-sag','Sağ el kemer yanında',.17,.32,.11,.03,.24,.88,.045,.054],
 ['mont-sol','Sol kol mont çizgisinde',.11,.23,-.13,.05,.23,.49,-.059,.061],
 ['mont-sag','Sağ kol mont çizgisinde',.23,.11,.05,-.13,.49,.23,.059,-.061],
 ['destek-sol','Sola yaslanan omuz',.20,.32,.17,-.12,.42,.29,-.064,.096],
 ['destek-sag','Sağa yaslanan omuz',.32,.20,-.12,.17,.29,.42,.064,-.096],
 ['elles-gevsesin','İki dirsek gevşek',.22,.17,.13,.10,.46,.44,.015,.017],
 ['palto-dinlenme','Eller paltonun yanında',.12,.12,-.09,-.09,.32,.32,0,-.046],
 ['rihtim-bekleyis','Rıhtımda bekleyiş',.16,.29,-.14,.18,.08,.56,-.049,-.092],
 ['nobet-gevsedi','Nöbette dinleniş',.29,.16,.18,-.14,.56,.08,.049,.092]
].map(r=>Object.freeze(r)));
export const roleRestSeed=Object.freeze({mira:3,guard:9,scout:0});
const V=(x,y,z)=>new Vector3(x,y,z);
const trackBones=['Spine','Chest','CollarL','UpperArmL','ForearmL','HandL','CollarR','UpperArmR','ForearmR','HandR'];
export const restIndex=(seed,n)=>((seed+7*Math.max(0,Math.floor(n)))%NPC_REST.length+NPC_REST.length)%NPC_REST.length;
export function newRestSchedule(role){return {role,seed:roleRestSeed[role]??0,turn:0,elapsed:0};}
export function advanceRest(s,dt,{active=true,reduced=false}={}){
 if(active&&!reduced&&s.role!=='scout'){
  s.elapsed+=Math.max(0,Math.min(.1,dt||0));
  const wait=6.8+((s.turn*11+s.seed*7)%6)*.7;
  if(s.elapsed>=wait){s.elapsed-=wait;s.turn++;}
 }
 return restIndex(s.seed,s.turn);
}
// After a considered conversation, return to the next authored rest pose
// instead of re-starting the exact same shoulder/wrist pose on every small visit.
export function restAfterConversation(s,seconds,{reduced=false}={}){
 if(!reduced&&s.role==='mira'&&Number.isFinite(seconds)&&seconds>=1.2){s.turn++;s.elapsed=0;}
 return restIndex(s.seed,s.turn);
}
export function makeRestClips(root,{staticBreath=false}={}){
 const slots=Object.fromEntries(trackBones.map(n=>[n,root.getObjectByName(n)]));
 if(trackBones.some(n=>!slots[n]?.parent))return [];
 const bones=Object.values(slots),save=bones.map(b=>b.quaternion.clone());
 const parent=new Quaternion(),world=new Quaternion(),delta=new Quaternion(),rootQ=new Quaternion();
 const a=new Vector3(),b=new Vector3();
 root.getWorldQuaternion(rootQ);
 function aim(f,parentBone,target){
  const bone=slots[f],child=slots[parentBone];
  bone.getWorldPosition(a);child.getWorldPosition(b);b.sub(a).normalize();
  target.normalize().applyQuaternion(rootQ);
  delta.setFromUnitVectors(b,target);bone.getWorldQuaternion(world);bone.parent.getWorldQuaternion(parent).invert();
  bone.quaternion.copy(parent.multiply(delta).multiply(world));bone.updateWorldMatrix(true,true);
 }
 function rotate(name,axis,radians){
  const bone=slots[name];bone.parent.getWorldQuaternion(parent).invert();
  axis.applyQuaternion(rootQ).applyQuaternion(parent);
  bone.quaternion.premultiply(delta.setFromAxisAngle(axis,radians));bone.updateWorldMatrix(true,true);
 }
 const clips=[];
 try{
  for(const [id,,l,r,lz,rz,el,er,roll,yaw] of NPC_REST){
   for(let i=0;i<bones.length;i++)bones[i].quaternion.copy(save[i]);
   root.updateWorldMatrix(true,true);
   rotate('Spine',V(0,0,1),roll*.56);rotate('Chest',V(0,1,0),yaw);
   rotate('CollarL',V(0,0,1),-.032+roll*.17);rotate('CollarR',V(0,0,1),.032+roll*.17);
   aim('UpperArmL','ForearmL',V(l,-1,lz));aim('UpperArmR','ForearmR',V(-r,-1,rz));
   aim('ForearmL','HandL',V(.045-el*.28,-1,el));aim('ForearmR','HandR',V(-.045+er*.28,-1,er));
   // Final glove crease follows the forearm, but individual poses also get
   // their own small wrist flex rather than identical rigid wrists.
   rotate('HandL',V(1,0,0),.055+el*.145);rotate('HandR',V(1,0,0),.055+er*.145);
   rotate('HandL',V(0,0,1),-.035-l*.18);rotate('HandR',V(0,0,1),.035+r*.18);
   const base=bones.map(b=>b.quaternion.clone()),period=3.65+clips.length%4*.36,shots=[base];
   for(let k=1;k<=3;k++){
    for(let i=0;i<bones.length;i++)bones[i].quaternion.copy(base[i]);
    root.updateWorldMatrix(true,true);
    if(!staticBreath){
     const wave=k===1?1:k===2?.28:-.67,lead=clips.length%2===0?1:-1,left=lead===1?1:.36,right=lead===-1?1:.36;
     rotate('Spine',V(0,0,1),lead*wave*.045);rotate('Chest',V(1,0,0),-.044*wave);
     rotate('CollarL',V(0,0,1),wave*left*.034);rotate('CollarR',V(0,0,1),-wave*right*.034);
     rotate('UpperArmL',V(1,0,0),wave*left*.092);rotate('UpperArmR',V(1,0,0),wave*right*.092);
     rotate('ForearmL',V(1,0,0),wave*left*.14);rotate('ForearmR',V(1,0,0),wave*right*.14);
     rotate('HandL',V(0,1,0),wave*left*.085);rotate('HandR',V(0,1,0),-wave*right*.085);
    }
    shots.push(bones.map(b=>b.quaternion.clone()));
   }
   shots.push(base);
   clips.push(new AnimationClip('Rest/'+id,period,bones.map((b,i)=>new QuaternionKeyframeTrack(b.name+'.quaternion',[0,period*.24,period*.51,period*.76,period],shots.flatMap(q=>q[i].toArray())))));
  }
 }finally{
  for(let i=0;i<bones.length;i++)bones[i].quaternion.copy(save[i]);
  root.updateWorldMatrix(true,true);
 }
 return clips;
}
export function restSnapshot(c){
 if(!c?.root)return null;
 const arm=['L','R'].map(s=>{
  const a=c.root.getObjectByName('UpperArm'+s)?.getWorldPosition(new Vector3());
  const f=c.root.getObjectByName('Forearm'+s)?.getWorldPosition(new Vector3());
  return a&&f?-f.sub(a).normalize().y:null;
 });
 return {pose:c.action?.getClip().name??null,state:c.current,index:c.restIndex,down:arm};
}
