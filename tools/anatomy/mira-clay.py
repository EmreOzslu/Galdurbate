"""Blender neutral clay from exact Three.js captured skinned positions, no re-posing."""
import bpy,sys,math,json
from pathlib import Path
from mathutils import Vector,Quaternion
folder,out=map(Path,sys.argv[-2:]);out.mkdir(exist_ok=True,parents=True)
angles={'front':(0,3.1,.12),'quarter':(2.4,3,.15),'profile':(3.1,0,.09),'rear':(0,-3.1,.13)}
views={'neutral':list(angles),'open':['left-hand','right-hand'],'grip':['left-hand','right-hand'],'talk':['lids'],'blink':['lids']}
fixed_open=json.loads((folder/'open.json').read_text())['pivots']
for pose, shots in views.items():
 if len(sys.argv)>3 and len(sys.argv[-3])>1 and sys.argv[-3]!='--' and pose not in sys.argv[-3].split(','): continue
 doc=json.loads((folder/(pose+'.json')).read_text())
 bpy.ops.wm.read_factory_settings(use_empty=True)
 mat=bpy.data.materials.new('matte neutral clay')
 mat.diffuse_color=(.65,.64,.60,1)
 for i,o in enumerate(doc['meshes']):
  # glTF Three.js Y-up, Blender Z-up; keep actual triangle winding with a proper basis.
  vv=[(x,-z,y) for x,y,z in o['vertices']]; ix=o['indices']; tri=[tuple(ix[k:k+3]) for k in range(0,len(ix),3)]
  mesh=bpy.data.meshes.new(str(i));mesh.from_pydata(vv,[],tri);mesh.update()
  for f in mesh.polygons:f.use_smooth=True
  ob=bpy.data.objects.new(o['material'],mesh);bpy.context.collection.objects.link(ob);mesh.materials.append(mat)
 sc=bpy.context.scene;sc.render.engine='BLENDER_WORKBENCH'
 sh=sc.display.shading;sh.color_type='MATERIAL';sh.light='STUDIO';sh.show_shadows=True;sh.show_cavity=True;sh.cavity_type='BOTH';sh.background_type='WORLD'
 sc.world=bpy.data.worlds.new('photo booth');sc.world.color=(.13,.14,.15)
 sc.render.resolution_x=380;sc.render.resolution_y=420;sc.render.resolution_percentage=100
 for shot in shots:
  if shot=='lids':
   head=doc['head'];t=Vector((head[0],-head[2],head[1]+.035));offset=Vector((.08,-1.1,.03)); scale=.23
  elif shot in ('left-hand','right-hand'):
   side='L' if shot.startswith('left') else 'R'; pivot=fixed_open[side];x,y,z=pivot['focus']; q=pivot['quaternion']
   rot=Quaternion((q[3],q[0],q[1],q[2]))
   t=Vector((x,-z,y))
   c=rot@Vector((.21 if side=='L' else -.21,.04,.25))
   offset=Vector((c.x,-c.z,c.y)); scale=.215
  else:
   t=Vector((0,0,.91));x,y,z=angles[shot];offset=Vector((x,-y,z));scale=1.94
  bpy.ops.object.camera_add(location=t+offset);cam=bpy.context.object;cam.rotation_euler=(t-cam.location).to_track_quat('-Z','Y').to_euler()
  cam.data.type='ORTHO';cam.data.ortho_scale=scale;sc.camera=cam
  sc.render.filepath=str(out/f'{pose}-{shot}.png');bpy.ops.render.render(write_still=True)
  bpy.data.objects.remove(cam,do_unlink=True)
