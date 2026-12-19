"""Original Mira signal. No captured performance or third-party data."""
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
scene.render.fps=24;scene.frame_start=1;scene.frame_end=43
upper,fore,hand=(rig.pose.bones[n] for n in ['UpperArm.R','Forearm.R','Hand.R'])
for b in [upper,fore,hand]: b.rotation_mode='QUATERNION'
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
for frame,amount in [(1,0),(6,.18),(13,1),(21,1),(28,.83),(36,.17),(43,0)]:
 scene.frame_set(frame)
 for b in [upper,fore,hand]: b.rotation_quaternion=Quaternion()
 aim(upper,(-.63,-.43,-.39),amount)
 aim(fore,(-.13,-.6,.79),amount)
 aim(hand,(.01,-.20,.98),amount*.72)
 bpy.context.view_layer.update()
 for b in [upper,fore,hand]: b.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=b.name)
rig.animation_data.action.name='Mira_Rihtim_Dur_Isareti'
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=out+'.blend')
bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=out+'.glb',export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS')
