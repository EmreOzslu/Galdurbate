// Only hands-free records are assigned during play. Full archive remains in the adjacent atelier.
export const cueCategories=['idle','conversation','walk','sidestep','turn','stairs','balance','start-stop'];
export function eligibleMotion(row){
 if(!row||!cueCategories.includes(row.category))return false;
 const label=(row.label||'').toLowerCase();
 if(/stool|chair|sit down|traffic|crouched|on toes|cross legs|attitude|stern|hopping/.test(label))return false;
 return true;
}
export function motionPool(rows){
 const seen=new Set(),groups=Object.fromEntries(cueCategories.map(k=>[k,[]]));
 for(const r of rows??[]){
  if(!eligibleMotion(r)||seen.has(r.id))continue;
  seen.add(r.id);const fit=r.category==='walk'&&/sideways|backwards/i.test(r.label)?'sidestep':r.category;groups[fit].push(r);
 }
 return groups;
}
export function newCueState(){return {moving:false,transition:0,transitionKind:'',age:0,kind:null,side:0};}
export function controlCue(s,dt,{role='izci',speed=0,turn=0,slope=0,offAxis=0,active=false,battle=false,talk=false,pivot=false,reduced=false}={}){
 if(!active||battle||reduced){Object.assign(s,newCueState());return null;}
 dt=Math.max(0,Math.min(.085,dt||0));
 const moving=s.moving?speed>.11:speed>.22;
 s.transition=Math.max(0,s.transition-dt);
 if(moving!==s.moving){s.transition=moving?.55:.94;s.transitionKind=moving?'start':'stop';s.moving=moving;}
 let kind;
 if(pivot)kind='turn';
 else if(talk)kind='conversation';
 else if(role==='mira')kind='idle';
 else if(moving&&Math.abs(slope)>.245)kind='balance';
 else if(moving&&Math.abs(slope)>.115)kind='stairs';
 else if(moving&&Math.abs(offAxis)>(s.kind==='sidestep'?.58:.89))kind='sidestep';
 else if(moving&&Math.abs(turn)>(s.kind==='turn'?1.04:1.64))kind='turn';
 else if(s.transition>0)kind='start-stop';
 else kind=moving?'walk':'idle';
 s.side=kind==='turn'?Math.sign(turn):0;
 s.age=s.kind===kind?s.age+dt:0;
 s.kind=kind;
 return kind;
}
export function nextTake(group,index,{side=0,speed=0}={}){
 if(!group?.length)return null;
 const all=group;
 const desired=side<0?'right':side>0?'left':null;
 // Alternate all entries (including general-turn takes) with context-preferring entries.
 const prefer=desired?all.filter(x=>x.turn?x.turn.side===side:x.label?.toLowerCase().includes(desired)):
  speed>1.73?all.filter(x=>/fast|quick/i.test(x.label)):speed>.25&&speed<.8?all.filter(x=>/slow/i.test(x.label)):[];
 const preferred=prefer.length&&index%2===0;
 return (preferred?prefer:all)[(preferred||prefer.length?Math.floor(index/2):index)%(preferred?prefer.length:all.length)];
}
