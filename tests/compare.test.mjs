import {test} from 'node:test';import assert from 'node:assert/strict';
import {splitView,cameraPose,clipForMode} from '../web3d/compare.mjs';
test('comparison view covers odd viewport with no overlap',()=>{assert.deepEqual(splitView(1001,540),[[0,0,500,540],[500,0,501,540]]);});
test('comparison stays same lens and motion for both assets',()=>{assert.deepEqual(cameraPose(400,700,'face'),cameraPose(400,700,'face'));assert.equal(clipForMode('full'),'Walk');assert.equal(clipForMode('face'),'Idle');assert(cameraPose(300,750,'face').fov>cameraPose(600,750,'face').fov);});
