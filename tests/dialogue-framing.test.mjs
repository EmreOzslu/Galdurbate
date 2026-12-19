import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dialogueProjection,approachProjection} from '../web3d/dialogue-framing.mjs';

test('right ledger centers actors in remaining desktop stage instead of masking them',()=>{
 assert.deepEqual(dialogueProjection(1366,768,{left:936,right:1355,top:10,bottom:758,width:419,height:748}),{x:215,y:0});
 assert.deepEqual(dialogueProjection(760,440,{left:440,right:750,top:8,bottom:434,width:310,height:426}),{x:160,y:0});
});
test('portrait folio keeps framing above choices and never zooms the lens',()=>{
 const p=dialogueProjection(390,844,{left:12,right:378,top:489,bottom:844,width:366,height:355});
 assert.equal(p.x,0);assert.equal(p.y,156.2);assert(p.y<844*.20);
 assert.deepEqual(dialogueProjection(390,844,null),{x:0,y:0});
 assert.deepEqual(dialogueProjection(390,844,{width:80,height:90,left:4,top:754,right:84,bottom:844}),{x:0,y:0});
});
test('transition is monotonic and reduced-motion updates in one frame',()=>{
 const m=approachProjection(0,180,1/60);assert(m>0&&m<180);
 assert(approachProjection(m,180,1/60)>m);
 assert(approachProjection(m,0,1/60)<m);
 assert.equal(approachProjection(m,180,0,true),180);
});
