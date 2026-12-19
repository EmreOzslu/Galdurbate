import test from 'node:test';
import assert from 'node:assert/strict';
import {shotAt,lensFor,dialogueFrame,dialogueLights} from '../web3d/director.mjs';
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>v.map(x=>x/Math.hypot(...v));
function project(point,frame,aspect){
 const forward=norm(sub(frame.aim,frame.position)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward),
  p=sub(point,frame.position),depth=dot(p,forward),r=depth*Math.tan(frame.fov*Math.PI/360);
 return [(.5+dot(p,right)/(r*aspect*2)),(.5-dot(p,up)/(r*2))];
}
const mira={x:0,y:.03,z:0};
const hero={x:.35,y:.11,z:1.18};
const eye=p=>[p.x,p.y+1.60,p.z];
test('01 lens is continuous at aspect .8 and wider in portrait',()=>{
 assert(lensFor(.6)>lensFor(1.6));
 assert(Math.abs(lensFor(.799)-lensFor(.801))<.05);
 for(const aspect of [0,NaN,.45,.7,.799,.801,1.6,3])assert(Number.isFinite(lensFor(aspect,shotAt(4))));
});
test('02 actual projected speaker and reverse eyes remain above the decision sheet',()=>{
 for(const [aspect,cover] of [[390/800,.38],[568/320,.48],[667/320,.43],[.85,.44]]){
  for(const t of [4,11,16,20]){
   const c=shotAt(t,aspect<.8),frame=dialogueFrame(c,hero,mira,{aspect,panelCover:cover});
   const p=project(eye(c.framing==='reverse'?hero:mira),frame,aspect);
   assert(p[0]>.17&&p[0]<.83,p);
   assert(p[1]>.06&&p[1]<1-cover-.065,p);
   const bare=project(eye(c.framing==='reverse'?hero:mira),dialogueFrame(c,hero,mira,{aspect}),aspect);
   assert(p[1]<bare[1],p);
  }
 }
});
test('03 paired shot projects both eyes/shoulders with actual actor spacing',()=>{
 for(const gap of [.45,1.25,2.45]){
  for(const aspect of [.46,.7,1.4,2]){
   const p={x:gap*.26,y:.06,z:gap*.965};
   const frame=dialogueFrame(shotAt(1,aspect<.8),p,mira,{aspect,panelCover:.41});
   assert.equal(frame.aim[0],p.x/2);assert.equal(frame.aim[2],p.z/2);
   for(const actor of [p,mira])for(const off of [-.27,0,.27]){
    const v=project([actor.x+off,actor.y+1.60,actor.z],frame,aspect);
    assert(v[0]>.035&&v[0]<.965,[gap,aspect,...v]);
    assert(v[1]>.06&&v[1]<.54,[gap,aspect,...v]);
   }
  }
 }
});
test('04 light retains face tone with bounded warm and fill powers',()=>{
 for(const t of [1,6,11,19,24]){
  const l=dialogueLights(shotAt(t),hero,mira);
  assert(l.keyPower+l.fillPower<=4.23);
  assert(l.keyPower/l.fillPower>3&&l.keyPower/l.fillPower<4);
  assert(l.key[1]>l.fill[1]);
 }
});
test('05 reverse weights active actor and keeps camera on same screen side; quiet does not drift',()=>{
 const side=(v)=>dot(v,[-(hero.z-mira.z),0,hero.x-mira.x]);
 const speaker=dialogueFrame(shotAt(4),hero,mira,{}),reverse=dialogueFrame(shotAt(11),hero,mira,{});
 assert(side(sub(speaker.position,[mira.x,mira.y,mira.z]))>0);
 assert(side(sub(reverse.position,[hero.x,hero.y,hero.z]))>0);
 const s=dialogueLights(shotAt(4),hero,mira),r=dialogueLights(shotAt(11),hero,mira);
 assert(r.key[1]>s.key[1]);assert(r.fill[1]>s.fill[1]);
 assert.deepEqual(dialogueFrame(shotAt(0,true,true),hero,mira,{aspect:.55,panelCover:.4}),
    dialogueFrame(shotAt(22,true,true),hero,mira,{aspect:.55,panelCover:.4}));
});
