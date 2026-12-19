"""Take the shipped Scout glTF and adjust neck, jaw, and shoulder weights.
Usage: blender -b -P tailor_posture.py -- input.glb output.glb
"""
import bpy,sys,math
src,out=sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
coat=next(o for o in bpy.context.scene.objects if 'moving shared armholes' in o.name)
body=next(o for o in bpy.context.scene.objects if 'wearable character' in o.name)
def smooth(v):
 v=max(0,min(1,v));return v*v*(3-2*v)
def ga(v,c,w):return math.exp(-((v-c)/w)**2)
def blend(o,v,targets,alpha):
 groups=o.vertex_groups
 weights={groups[g.group].name:g.weight*(1-alpha) for g in v.groups if g.weight>0}
 for n,w in targets.items():weights[n]=weights.get(n,0)+alpha*w
 kept=sorted(((n,w) for n,w in weights.items() if w>.001),key=lambda p:-p[1])[:4]
 total=sum(w for _,w in kept)
 if not total:return
 for n in weights:groups[n].remove([v.index])
 for n,w in kept:groups[n].add([v.index],w/total,'REPLACE')
skin_ids={i for i,m in enumerate(body.data.materials) if m.name.startswith('Skin')}
skin={i for f in body.data.polygons if f.material_index in skin_ids for i in f.vertices}
for i in skin:
 v=body.data.vertices[i];x,y,z=v.co
 if z<1.525 or z>1.655:continue
 # A broad jaw and slightly fuller rear neck, without moving the eyes or mouth seam.
 a=abs(x);jaw=ga(a,.060,.021)*ga(z,1.579,.022)
 neck=ga(z,1.555,.023)*(1-smooth((.008-y)/.038))
 v.co=(x*(1+.058*jaw+.038*neck),y+.0035*neck+.0017*jaw,z-.0015*jaw)
 if 1.527<z<1.586 and y>-.038:
  f=smooth((z-1.528)/.062);blend(body,v,{'Neck':1-f,'Head':f},.27)
body.data.update()
for v in coat.data.vertices:
 x,y,z=v.co;a=abs(x);side='L' if x>0 else 'R'
 # Collar-to-outer-sleeve slope, not a detached shoulder pad. Lower arm and waist stay fixed.
 if 1.317<z<1.49 and .075<a<.268:
  w=ga(a,.185,.063)*ga(z,1.435,.069)
  v.co=(x*(1-.013*w),y+.0045*w,z-.016*w)
  far=smooth((a-.11)/.12);up=smooth((z-1.31)/.14)
  target={f'UpperArm.{side}':far*(1-.40*up),f'Collar.{side}':(.23+.22*far)*up}
  target['Chest']=1-sum(target.values())
  blend(coat,v,target,.36*w)
 elif z>1.475 and a<.074:
  # Let front scarf fold below the chin; preserve the rear rain guard.
  w=smooth((z-1.475)/.072)*smooth((-y+.020)/.076)*(1-.40*smooth(a/.074))
  v.co=(x,y+.002*w,z-.015*w)
coat.data.update()
# Give at least one unaffected neutral support polygon case in tests.
before=sum(len(o.data.polygons) for o in [coat,body])
for o in list(bpy.context.scene.objects):
 if o.name.startswith('Icosphere'):bpy.data.objects.remove(o,do_unlink=True)
for tr in rig.animation_data.nla_tracks:
 tr.name=tr.strips[0].action.name.split('_Veyr')[0]
assert before==sum(len(o.data.polygons) for o in [coat,body])
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS',export_image_format='AUTO')
