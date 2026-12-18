import test from 'node:test';import assert from 'node:assert/strict';import {cabinPath,cabinWalkable,entry} from '../web3d/cabin-layout.mjs';
test('cabin visitor cannot walk through body, desk or wall',()=>{assert(cabinWalkable(entry[0],entry[2]));assert(cabinPath(0,1.56,0,-1.3));assert(!cabinPath(0,1.56,-1.4,-1.4));assert(!cabinWalkable(1.7,.6));assert(!cabinWalkable(NaN,0));});
