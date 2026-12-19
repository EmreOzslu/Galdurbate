import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {advanceRest,makeRestClips,newRestSchedule} from '../web3d/idle-poses.mjs';
import {prepareHeadStability,restoreHeadStability,applyHeadStability} from '../web3d/head-stability.mjs';
import {guardIdleCue,guardReadyTracks} from '../web3d/guard-idle.mjs';
import {points,actors,battlePoint} from '../web3d/map.js';
import {fresh,route,battleStart,battleStep} from '../web3d/rules.mjs';
const src=readFileSync(new URL('../web3d/game.js',import.meta.url),'utf8');
function between(source,start,end) {
 const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
 assert(a>=0&&b>a,start);
 return source.slice(a,b);
}
function snippets(source){
 const lines=source.split('\n');
 const actions=between(source,'function close(){','function restoreTurnBody(');
 const character=between(source,'function setClip(','function spill()');
 const rest=lines.find(l=>l.startsWith(' guard.restIndex=advanceRest('));
 const cue=source.includes(' const guardCue=guardIdleCue(')
  ?between(source,' const guardCue=guardIdleCue(', ' sound.ambience(')
  :lines.find(l=>l.startsWith(" if(!mode&&(guard.current==='Idle'"));
 const head=lines.find(l=>l.startsWith(' applyHeadStability(guard.headStability,'));
 assert(rest&&cue&&head);
 return {actions,character,rest,cue,head};
}
const current=snippets(src);
export const actionsCode=current.actions, cueCode=current.cue, headCode=current.head;
function nop(){}
export function createGameFixture(model,source=src){
 const {actions,character,rest,cue,head}=snippets(source);
 const stepCode='(function(dt){tick+=dt;'+rest+'\n'+cue+'\nrestoreHeadStability(guard.headStability);guard.mixer.update(dt);'+head+'\n})';
 const state=fresh();state.met=true;
 const scene=new T.Scene();
 let choices=[];
 const c=createContext({T,clone,advanceRest,makeRestClips,newRestSchedule,prepareHeadStability,restoreHeadStability,applyHeadStability,guardIdleCue,guardReadyTracks,
  points,actors,battlePoint,route,battleStart,battleStep,state,model,scene, mode:null,mira:null,guard:null,hero:null,
  tick:0,active:true,reduced:false,dialogueScore:null, prepareClothRig:nop,prepareFingerRig:nop,preparePortrait:nop,
  save:nop,tone:nop,say:nop,film:nop,$:()=>({}),spill:nop,
  dialog(name,title,line,cs,id){choices=cs;c.mode=id;}
 });
 runInContext(actions+character+"\nguard=character(model,'#392423','guard');hero=character(model,null,'scout');guard.root.position.set(...actors.guard);hero.root.position.set(...actors.hero);",c);
 const step=runInContext(stepCode,c),interact=runInContext('act',c);
 const choose=(name)=>{const a=choices.find(it=>it[0]===name);assert(a&&!a[2],name);a[1]();};
 return {step:()=>step(1/60), state, enter(){interact('set');c.reduced=true;choose('Muhafızla yüzleş');c.reduced=false;}, choose,
         get guard(){return c.guard;},get hero(){return c.hero;},get mode(){return c.mode;}};
}
