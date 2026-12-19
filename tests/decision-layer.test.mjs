import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,route,resolve,battleStart,battleStep} from '../web3d/rules.mjs';
import {gateCards,ferryMemory,battleCards,tacticalSlots,closingCards} from '../web3d/decision-layer.mjs';
test('all four routes retain their original keys, and exactly the missing evidence is named',()=>{
 for(const manifest of [false,true])for(const seal of [false,true]){
  const s={...fresh(),met:true,manifest,seal},rows=gateCards(s);
  assert.equal(rows.length,4);assert.equal(rows[0].blocked,!(manifest&&seal));
  assert.equal(rows[0].hint.includes('Yolcu listesi'),!manifest);
  assert.equal(rows[0].hint.includes('Sahte mühür'),!seal);
  for(const m of rows)assert.equal(route({...s},m.key),!m.blocked,m.key);
 }
});
test('outcome reminders match the resolved route and never overwrite it',()=>{
 for(const method of ['kanıt','vana','kanal','çatışma']){
  const s={...fresh(),met:true,manifest:true,seal:true};assert(route(s,method));assert(resolve(s));
  const before={...s},words=ferryMemory(s.route);
  assert.equal(words[1].includes('su altında'),method==='vana');
  assert.deepEqual(s,before);
 }
 assert.equal(ferryMemory(null),null);assert.deepEqual(closingCards.map(o=>o[0]),['koru','yayımla']);
});
test('tactical projections never mutate live battle and obey the action rule',()=>{
 const b=battleStart();
 for(const state of [b,{...b,hero:2,guard:3},{...b,hero:2,guard:3,riposte:true},{...b,hp:1,hero:2,guard:3}]){
  const before={...state},rows=battleCards(state);assert.deepEqual(state,before);
  for(const m of rows)assert.equal(!m.blocked,battleStep({...state},m.key),m.key);
  const slots=tacticalSlots(state);assert.equal(slots.filter(v=>v.hero||v.guard).length,2);
  assert.equal(slots[2].lever,true);
 }
});
test('a close block grants one counter, not a permanent damage bonus',()=>{
 const b={...battleStart(),hero:2,guard:3};assert(battleStep(b,'block'));assert.equal(b.hp,5);
 assert.equal(b.riposte,true);assert.match(battleCards(b).find(m=>m.key==='attack').hint,/−2 can/);
 assert(battleStep(b,'attack'));assert.equal(b.enemy,1);assert.equal(b.riposte,false);assert.equal(b.hp,4);
 assert(battleStep(b,'attack'));assert(b.win);
 const near={...battleStart(),hero:2,guard:3};assert(battleStep(near,'lever'));assert.equal(near.hp,5);assert(near.win);
});
