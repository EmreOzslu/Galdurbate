import {test} from 'node:test';import assert from 'node:assert/strict';
import {shotAt,setTurn,lensFor,cueEnd} from '../web3d/director.mjs';
test('three coverage positions, no endless talk loop',()=>{assert.equal(shotAt(0).framing,'paired');assert.equal(shotAt(3).framing,'speaker');assert.equal(shotAt(10).framing,'reverse');assert.equal(shotAt(15).play,'Talk');assert.equal(shotAt(cueEnd+1).play,'Listen');});
test('framing handles touch portrait and reduced motion',()=>{assert(shotAt(5,true).dist>shotAt(5,false).dist);assert.deepEqual(shotAt(0,false,true),shotAt(500,false,true));assert(lensFor(.6,shotAt(1))>lensFor(1.4,shotAt(1)));});
test('actors take the shortest turn even near ±pi',()=>{const s=setTurn(3.12,-3.12,.08);assert(s>3.12&&s<3.17);assert.equal(setTurn(0,1,0),0);});
