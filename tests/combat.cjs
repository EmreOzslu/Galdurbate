const assert=require('node:assert/strict'),G=require('../combat.js');
const start=G.create(45,['mira','erel'],'setci');
const apply=(s,a)=>{const [type,x,y,target]=a; const next=G.act(s,{type,x,y,target});assert.notEqual(next,s,JSON.stringify(a));return next;};
assert.equal(start.tiles.length,48);assert.deepEqual(G.hydrate(JSON.stringify(start)),start);assert.equal(G.act(start,{type:'move',x:-1,y:8}),start);assert.equal(G.act(start,{type:'withdraw'}).status,'retract');
const end=['end'];const run=(steps,job)=>steps.reduce(apply,G.create(45,['mira','erel'],job));
const battle=[end,end,end,['attack',2,4,'warden'],end,['move',2,5],['attack',2,4,'warden'],end,['attack',2,4,'warden'],end,end,['move',3,5],['push',3,4,'watcher']];assert.equal(run(battle,'setci').status,'win');assert.deepEqual(run(battle,'setci'),run(battle,'setci'));
const levers=[['move',2,4],['move',3,4],['move',4,4],end,end,end,['move',4,5],['move',5,5],['move',6,5],end,['move',2,5],['move',3,5],['move',4,5],end,['move',1,4],['move',2,4],['move',2,5],end,['move',6,4],['lever',6,4],end,['support',4,5,'mira'],['guard'],end,['move',1,5],['move',0,5],end,['move',5,4],['move',5,3],['move',5,2],end,['support',4,5,'mira'],['guard'],end,['move',0,4],['move',1,4],['move',2,4],end,['move',5,1],['move',6,1],['lever',6,1]];for(const job of ['setci','katip']){const result=run(levers,job);assert.equal(result.status,'win');assert.equal(result.signal,3);}
let lost=start;for(let i=0;i<60&&lost.status==='playing';i++)lost=apply(lost,end);assert.equal(lost.status,'loss');
console.log('Combat: 8×6, save hydration, legal moves, withdrawal, two non-attacking lever victories, battle victory and loss.');
