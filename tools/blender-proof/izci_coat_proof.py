import bpy,sys,os
from mathutils import Vector
D=os.path.dirname(os.path.abspath(__file__))
name=sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=D+'/'+name+'.glb')
s=bpy.context.scene
rig=[o for o in s.objects if o.type=='ARMATURE'];assert len(rig)==1
assert len(rig[0].data.bones)==21
assert {a.name.split('_')[0] for a in bpy.data.actions}==set('Guard Gesture Talk Walk Idle'.split())
for b in 'Head Neck Hand.L Hand.R Foot.L Foot.R CoatTail'.split():assert b in rig[0].data.bones
print('ROUNDTRIP PASS 21 bones, all 5 active clips')
r=rig[0]
for tr in r.animation_data.nla_tracks:tr.mute=True
r.animation_data.action=next(a for a in bpy.data.actions if a.name.split('_')[0]=='Idle')
s.frame_set(12)

s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.use_denoising=False
s.render.resolution_x=660;s.render.resolution_y=660;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Cold air');s.world.color=(.07,.075,.085)
point=(0,-.02,1.34)
def look(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.43,-2.35,1.68));c=bpy.context.object;look(c,point);c.data.type='ORTHO';c.data.ortho_scale=1.055;s.camera=c
for loc,energy,co,r in [((-.9,-1.3,2.17),72,(1,.86,.71),.71),((.7,-.55,1.75),35,(.63,.82,1),.51),((.31,.78,2.16),80,(.54,.73,1),.46)]:
 a=bpy.data.lights.new('Atelier portrait','AREA');a.energy=energy;a.color=co;a.shape='DISK';a.size=r;o=bpy.data.objects.new('Atelier light',a);bpy.context.collection.objects.link(o);o.location=loc;look(o,point)
s.render.filepath=D+'/'+name+'-proof.png';bpy.ops.render.render(write_still=True)

