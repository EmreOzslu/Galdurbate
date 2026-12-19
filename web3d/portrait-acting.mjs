import {Vector3,Quaternion} from 'three';
const unit=x=>Math.max(0,Math.min(1,x));
const swell=(t,at,width)=>Math.exp(-(((t-at)/width)**2));
const ease=x=>{const v=unit(x);return v*v*(3-2*v);};
const dialogueWindows=[[3.08,8.89],[12.38,18.04]], vowels={a:.086,â:.081,e:.062,ı:.038,i:.037,o:.073,ö:.061,u:.052,ü:.047};

export function compileDialogue(text){
 const words=(text||'').toLocaleLowerCase('tr').match(/[a-zâçğıîöşüû]+[.!?,;:]?/gu)||[];
 if(!words.length)return null;
 const wordWeight=w=>[...w].reduce((a,c)=>a+(vowels[c]?1:/[!?.,;:]/.test(c)?.84:.43),0)+.34;
 const weights=words.map(wordWeight),total=weights.reduce((x,y)=>x+y);
 let acc=0,cut=words.length,best=Infinity;
 for(let i=0;i+1<words.length;i++){
  acc+=weights[i];const e=Math.abs(.5-acc/total)+(/[.!?]$/.test(words[i])?-.11:0);
  if(e<best){cut=i+1;best=e;}
 }
 const wordsByShot=[words.slice(0,cut),words.slice(cut)];
 const syllables=[],emphases=[],reactions=[];
 for(let j=0;j<wordsByShot.length;j++){
  const [start,end]=dialogueWindows[j],phrase=wordsByShot[j];
  const length=phrase.reduce((sum,w)=>sum+wordWeight(w),0);
  if(!length)continue;
  const rate=Math.min(.20,(end-start)/length);
  let now=start;
  for(const word of phrase){
   const startWord=now;
   for(const c of word){
    if(vowels[c]){
     const width=rate*.46;
     syllables.push({at:now+rate*.50,width,open:vowels[c],vowel:c});
     now+=rate;
    }else now+=rate*(/[!?.,;:]/.test(c)?.84:.43);
   }
   now+=rate*.34;
   if(/(kendi|adım|çan|borç|kurta|isim|rızas)/u.test(word))emphases.push((startWord+now)*.5);
   if(/[.!?]$/.test(word))reactions.push(now+.31);
  }
 }
 return {syllables,emphases,reactions};
}
const sampleMax=(values,fn)=>values.reduce((n,x)=>Math.max(n,fn(x)),0);
// Subtitle-led, silent performance cue: it does not claim timed lip sync to speech.
export function dialogueBeat(t,play,reduced=false,cues=null){
 t=Math.max(0,t||0);
 const speaking=play==='Talk'&&!reduced;
 let jaw=0,vowel='';
 if(cues&&speaking)for(const x of cues.syllables){
  if(Math.abs(t-x.at)>=x.width*2.7)continue;
  const amplitude=x.open*swell(t,x.at,x.width);
  if(amplitude>jaw){jaw=amplitude;vowel=x.vowel;}
 }
 const stress=cues?sampleMax(cues.emphases,x=>swell(t,x,.36)):0;
 const concern=cues&&play==='Concern'?ease((t-18.25)/.65)*ease((23.5-t)/.9):0;
 const nod=cues&&!reduced?sampleMax(cues.reactions,x=>swell(t,x,.25)):0;
 const blink=(n,offset,period)=>swell((n+offset)%period,period*.68,.044);
 return {
  speaker:{jaw:speaking?jaw:0,vowel,pitch:reduced?0:.013*Math.sin(t*1.97)+stress*.014,blink:blink(t,1.01,5.73),brow:reduced?0:stress*.0023-concern*.0013},
  listen:{jaw:0,pitch:nod*.071,blink:blink(t,.27,6.83),brow:reduced?0:nod*.0012}
 };
}
const axis=new Vector3(),parent=new Quaternion(),d=new Quaternion(),world=new Quaternion();
export function preparePortrait(root,{lidTravel=.007}={}){
 const pick=name=>{const b=root.getObjectByName(name);return b?.parent?{b,q:b.quaternion.clone(),p:b.position.clone(),used:false}:null;};
 return {root,lidTravel:Math.min(.0145,Math.max(.007,Number.isFinite(lidTravel)?lidTravel:.007)),head:pick('Head'),jaw:pick('Jaw'),lids:[pick('LidL'),pick('LidR')].filter(Boolean),brows:[pick('BrowL'),pick('BrowR')].filter(Boolean)};
}
function remember(x){if(!x.used){x.q.copy(x.b.quaternion);x.p.copy(x.b.position);x.used=true;}}
export function restorePortrait(s){
 for(const x of [s.head,s.jaw,...s.lids,...s.brows])if(x?.used){x.b.quaternion.copy(x.q);x.b.position.copy(x.p);x.used=false;}
}
function localAxis(s,x,a,b,c){
 s.root.getWorldQuaternion(world);
 x.b.parent.getWorldQuaternion(parent).invert();
 return axis.set(a,b,c).applyQuaternion(world).applyQuaternion(parent);
}
function spin(s,x,v){
 if(!x||Math.abs(v)<.00002)return;
 remember(x);x.b.quaternion.premultiply(d.setFromAxisAngle(localAxis(s,x,1,0,0),v));
}
function shift(s,x,v){
 if(Math.abs(v)<.000015)return;remember(x);x.b.position.addScaledVector(localAxis(s,x,0,1,0),v);
}
export function applyPortrait(s,p){
 if(!p)return;
 spin(s,s.head,p.pitch);spin(s,s.jaw,-p.jaw);
 for(let i=0;i<s.brows.length;i++)shift(s,s.brows[i],(p.brow||0)*(i===0?1:.78));
 for(const x of s.lids)if(p.blink>.008)shift(s,x,-s.lidTravel*unit(p.blink));
}
