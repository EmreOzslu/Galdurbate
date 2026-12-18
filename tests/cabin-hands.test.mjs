import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {cabinHands,CABIN_HAND_WINDOW,reachWeight} from '../web3d/cabin-hands.js';
import {createCabinProps} from '../web3d/cabin-props.js';
import {cabinCues} from '../web3d/cabin-cues.mjs';

test('hand reach has anticipation, contact hold and a stable release window',()=>{
 assert.equal(reachWeight(0),0);
 assert.equal(reachWeight(CABIN_HAND_WINDOW.touch),1);
 assert.equal(reachWeight(CABIN_HAND_WINDOW.hold),1);
 assert.equal(reachWeight(CABIN_HAND_WINDOW.end),0);
 assert(reachWeight(.14)<1);
});

test('the shipped Scout reaches both moving grips with no bone stretch or residual overrides',async()=>{
 const b=readFileSync(new URL('../web3d/assets/izci-human.glb',import.meta.url));
 // In Node this test is about rig geometry, not image decoding. The browser
 // acceptance checks the exported textures on the rendered, unmodified GLB.
 const priorSelf=globalThis.self,priorImage=globalThis.createImageBitmap;
 let g;
 try{globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');}
 finally{globalThis.self=priorSelf;globalThis.createImageBitmap=priorImage;}
 const scene=new T.Scene(),actor=g.scene;scene.add(actor);const props=createCabinProps(T,scene),mixer=new T.AnimationMixer(actor);
 mixer.clipAction(g.animations.find(a=>a.name==='Idle')).play();
 const rig=cabinHands(actor),pt=new T.Vector3(),restLength={};
 for(const name of ['ForearmL','ForearmR','HandL','HandR']){
  const k=actor.getObjectByName(name);assert(k,name);restLength[name]=k.position.length();
 }
 const worst={};
 for(const id of ['valve','diary']){
  const cue=cabinCues[id],[x,z]=cue.approach;actor.position.set(x,0,z);actor.rotation.y=Math.atan2(cue.world[0]-x,cue.world[2]-z);
  worst[id]=0;
  for(const opened of [true,false]){
   props.reset();if(!opened)props.update(.05,true,false,false);
   for(let i=0;i<9;i++){
    rig.restore();mixer.setTime(.13+i*.235);
    const arm=actor.getObjectByName(id==='valve'?'UpperArmL':'UpperArmR'),base=arm.quaternion.clone();
    if(i)props.update(.04,opened,!opened,true);
    for(const n of Object.keys(restLength))restLength[n]=actor.getObjectByName(n).position.length();
    const target=props.grip(id,pt);
    const m=rig.update(target,1,id);assert(m, id);
    worst[id]=Math.max(worst[id],m.palmError);
    for(const [n,l] of Object.entries(restLength))assert.equal(actor.getObjectByName(n).position.length(),l);
    rig.restore();assert(Math.abs(arm.quaternion.dot(base)-1)<.000001);
   }
  }
 }
 assert(worst.valve<.018,JSON.stringify(worst));
 assert(worst.diary<.035,JSON.stringify(worst));
 console.log('palm error metres',worst);
});
