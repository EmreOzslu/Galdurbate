"""Original Scout gate brace. No captured performance or third-party data."""
import bpy, sys, math
from mathutils import Vector, Quaternion
src,out=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
rig=next(x for x in bpy.context.scene.objects if x.type=='ARMATURE' and 'Hand.R' in x.pose.bones)
print('BONES', [b.name for b in rig.pose.bones])
for obj in bpy.context.scene.objects:
 if obj.animation_data: obj.animation_data_clear()
for action in list(bpy.data.actions): bpy.data.actions.remove(action)
scene=bpy.context.scene
scene.render.fps=24;scene.frame_start=1;scene.frame_end=48
upper,fore,hand=(rig.pose.bones[n] for n in ['UpperArm.R','Forearm.R','Hand.R'])
spine,chest,head,collar,thigh,shin,foot=(rig.pose.bones[n] for n in ['Spine','Chest','Head','Collar.R','Thigh.R','Shin.R','Foot.R'])
bones=[upper,fore,hand,spine,chest,head,collar,thigh,shin,foot]
for b in bones: b.rotation_mode='QUATERNION'
# Avatar frontal +Y in Blender, lateral -X on its right. Set actual segment
# direction as opposed to guessing the exported bone’s local Euler convention.
def aim(b,direction,blend):
 bpy.context.view_layer.update()
 base=b.rotation_quaternion.copy()
 rest=b.matrix.to_quaternion()
 v=(b.tail-b.head).normalized()
 target=Vector(direction).normalized()
 turn=v.rotation_difference(target)
 b.rotation_quaternion=base @ rest.inverted() @ Quaternion().slerp(turn,blend) @ rest
# A tired harbor worker braces a sprung fictional lock lever, deliberately
# holds at first contact, then regains balance. This is not captured motion.
for frame,reach,brace,windup in [(1,0,0,0),(7,.06,0,1),(14,.52,.30,.12),(20,1,1,0),(28,1,1,0),(33,.74,.4,0),(40,.17,.08,0),(48,0,0,0)]:
 scene.frame_set(frame)
 for b in bones: b.rotation_quaternion=Quaternion()
 for b,axis,val in [
  (spine,(1,0,0),.25*brace-.16*windup),(chest,(0,0,1),-.13*brace+.10*windup),
  (head,(1,0,0),-.12*brace+.06*windup),(collar,(0,1,0),.12*reach),
  (thigh,(1,0,0),.15*brace-.05*windup),(shin,(1,0,0),-.24*brace+.08*windup),
  (foot,(1,0,0),.09*brace-.03*windup)]:
  b.rotation_quaternion=Quaternion(axis,val)
 aim(upper,(-.33,-.91,-.24),reach)
 aim(fore,(.02,-.99,.12),reach*.92)
 aim(hand,(0,-.89,.45),reach*.73)
 bpy.context.view_layer.update()
 for b in bones: b.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=b.name)
rig.animation_data.action.name='Izci_Kapak_Destegi'
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=out+'.blend')
bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=out+'.glb',export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS')
