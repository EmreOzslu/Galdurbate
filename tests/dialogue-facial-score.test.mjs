import assert from 'node:assert/strict';
import test from 'node:test';
import {Bone, Group} from 'three';
import {compileDialogue,dialogueBeat,preparePortrait,applyPortrait,restorePortrait} from '../web3d/portrait-acting.mjs';
test('Mira uses line content, closes on pauses, and does not give the player her mouth track',()=>{
 const a=compileDialogue('Karantina diyorlar. Ama vapur üç gündür görünen hiçbir kıyıya uğramadı. Listede kendi adımı gördüm.');
 const b=compileDialogue('Bu defterle yaptıklarını herkese gösterebiliriz. Ama adları okursak kurtardığımız insanları yeniden hedefe koyabiliriz.');
 assert(a.syllables.length>25&&b.syllables.length>30);
 assert.notDeepEqual(a,b);assert(a.emphases.length>=2);
 let open=0,closed=0,peaks=new Set();
 for(let i=0;i<1500;i++){
  const t=i/60,talk=t>=3&&t<9.1||t>=12.3&&t<18.25;
  const x=dialogueBeat(t,talk?'Talk':'Listen',false,a);
  assert.equal(x.listen.jaw,0);
  if(!talk)assert.equal(x.speaker.jaw,0);
  if(talk&&x.speaker.jaw>.025){open++;peaks.add(Math.floor(x.speaker.jaw*100));}
  if(talk&&x.speaker.jaw<.004)closed++;
 }
 assert(open>75&&closed>75&&peaks.size>=5);
 assert.equal(dialogueBeat(a.syllables[0].at,'Talk',true,a).speaker.jaw,0);
 assert.equal(dialogueBeat(a.syllables[0].at,'Talk',false,null).speaker.jaw,0);
});
test('real cue offsets do not accumulate or flip on turned characters',()=>{
 const root=new Group(),head=new Bone(),jaw=new Bone(),brow=new Bone(),lid=new Bone();
 for(const [name,b] of [['Head',head],['Jaw',jaw],['BrowL',brow],['LidL',lid]])b.name=name;
 root.rotation.set(.2,2.4,.12);root.add(head);head.add(jaw,brow,lid);head.rotation.z=.11;
 const state=preparePortrait(root), q=jaw.quaternion.toArray(), y=brow.position.y;
 for(let i=0;i<80;i++){
  applyPortrait(state,{jaw:.076,pitch:.013,brow:.0023,blink:1});
  assert(jaw.quaternion.angleTo(state.jaw.q)>.065);
  assert(brow.position.y>y&&lid.position.y<0);
  restorePortrait(state);assert.deepEqual(jaw.quaternion.toArray(),q);assert.equal(brow.position.y,y);assert.equal(lid.position.length(),0);
 }
});
