// Rapier handles a single scenery prop here. Navigation, saves and the
// story route are independent of its optional download.
export function createBarrelPhysics({load=()=>import('@dimforge/rapier3d-compat')}={}){
 let world,body,accum=0,queued=false,attempt=null;
 const shove=()=>{body.applyImpulse({x:-3.8,y:2.8,z:3.1},true);body.applyTorqueImpulse({x:1,y:.8,z:.4},true);};
 function start(prop){
  if(attempt)return attempt;
  attempt=Promise.resolve().then(load).then(async({default:R})=>{
   await R.init();
   const w=new R.World({x:0,y:-9.81,z:0});w.timestep=1/60;
   w.createCollider(R.ColliderDesc.cuboid(75,.15,40).setTranslation(0,-.17,-37.15));
   w.createCollider(R.ColliderDesc.cuboid(75,.15,75).setTranslation(0,-2,0));
   const p=prop.position,b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setCcdEnabled(true));
   w.createCollider(R.ColliderDesc.cylinder(.33,.25).setDensity(.45).setFriction(.78).setRestitution(.18),b);
   world=w;body=b;if(queued){queued=false;shove();}return true;
  }).catch(()=>false);
  return attempt;
 }
 function spill(){if(body)shove();else queued=true;}
 function update(dt,prop){
  if(!world||!prop)return;
  accum=Math.min(accum+dt,5/60);
  for(let steps=0;accum>=1/60&&steps<4;steps++){world.step();accum-=1/60;}
  const p=body.translation(),q=body.rotation();body.resetForces(false);
  if(p.z>2.85&&p.y<.18){const v=body.linvel();body.addForce({x:-v.x*3,y:Math.max(0,2.1+(0.02-p.y)*28-v.y*6),z:-v.z*3},true);}
  prop.position.set(p.x,p.y,p.z);prop.quaternion.set(q.x,q.y,q.z,q.w);
 }
 return {start,spill,update,get ready(){return !!world;}};
}
