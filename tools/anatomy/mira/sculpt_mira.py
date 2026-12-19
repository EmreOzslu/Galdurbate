"""Blender 4.3: refine the existing licensed Veyr mesh without replacing its rig.
blender -b -P tools/anatomy/mira/sculpt_mira.py -- input.glb output.glb
"""
import bpy, bmesh, sys, math
from math import sin, cos, pi, exp
from mathutils import Vector
from mathutils.bvhtree import BVHTree

source,dest=sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
skin=next(o for o in bpy.context.scene.objects if 'continuous UV head' in o.name)
body=next(o for o in bpy.context.scene.objects if 'wearable character' in o.name)
def ga(v,c,w):return exp(-((v-c)/w)**2)
def sat(v):return max(0,min(1,v))
def smooth(v):
 v=sat(v);return v*v*(3-2*v)
def face(x,y,z):
 a=abs(x)
 f=smooth((-y-.042)/.043)
 # The cheek plane and mandibular contour stay broad; the bridge is less flat.
 cheek=ga(a,.057,.024)*ga(z,1.635,.026)
 mandible=ga(a,.049,.027)*ga(z,1.582,.028)
 bridge=ga(a,.008,.012)*ga(z,1.644,.032)
 chin=ga(a,0,.037)*ga(z,1.558,.024)
 eye=ga(a,.032,.020)*ga(z,1.664,.014)
 temple=ga(a,.068,.023)*ga(z,1.687,.026)
 return Vector((x*(1+.045*mandible-.025*temple),
  y+f*(-.0038*cheek-.0016*bridge-.0020*chin+.00125*eye),
  z+f*(.0015*cheek-.0012*chin)))
for v in skin.data.vertices: v.co=face(*v.co)
skin.data.update()
skin_tree=BVHTree.FromPolygons([v.co.copy() for v in skin.data.vertices],[p.vertices[:] for p in skin.data.polygons])
scalp_origin=Vector((0,.011,1.690))
def fit_boundary(v,w,lift):
 direction=(v-scalp_origin).normalized()
 hit=skin_tree.ray_cast(v+direction*.05,-direction,.19)[0]
 if hit is None or hit.z<1.56:return v
 return v.lerp(hit+direction*lift,w)
# Preserve eyebrow fibres weighted to facial joints. Replace head-weighted cap,
# engraved straight strokes and braid beads with new swept volume and cable.
bm=bmesh.new();bm.from_mesh(body.data); deform=bm.verts.layers.deform.active
groups={g.index:g.name for g in body.vertex_groups}
old=[f for f in bm.faces if body.data.materials[f.material_index].name.startswith('Hair —')
 and not any(any(groups.get(k,'').startswith('Brow') and w>.1 for k,w in v[deform].items()) for v in f.verts)]
bmesh.ops.delete(bm,geom=old,context='FACES')
bm.to_mesh(body.data);bm.free()
for o in bpy.context.scene.objects:
 if o.name.startswith('Icosphere'):bpy.data.objects.remove(o,do_unlink=True)
def principled(n):return n.node_tree.nodes.get('Principled BSDF')
for m in body.data.materials:
 p=principled(m)
 if m.name.startswith('Hair —'):
  p.inputs['Base Color'].default_value=(.055,.027,.018,1)
  p.inputs['Roughness'].default_value=.72
 if m.name.startswith('Eye sclera'):
  p.inputs['Base Color'].default_value=(.49,.4,.32,1);p.inputs['Roughness'].default_value=.38
 if m.name.startswith('Iris'):
  p.inputs['Base Color'].default_value=(.034,.066,.070,1);p.inputs['Roughness'].default_value=.40
 if m.name.startswith('Ink —'):
  p.inputs['Roughness'].default_value=.32
# Shorter old high collar, with one cloth value across the front instead of
# alternating horizontal stripes. Preserve rig weights and back-neck support.
coat=next(o for o in bpy.context.scene.objects if 'shared armholes' in o.name)
front_collar=lambda x,y,z: abs(x)<.068 and -.084<y<.023 and z>1.486
for f in coat.data.polygons:
 if all(front_collar(*coat.data.vertices[i].co) for i in f.vertices):
  f.material_index=0
for v in coat.data.vertices:
 x,y,z=v.co
 if front_collar(x,y,z):
  f=smooth((-y+.019)/.072)*smooth((z-1.486)/.063)
  v.co=(x*(1-.023*f),y+.0034*f,z-.014*f)
coat.data.update()
eye_slots={i for i,m in enumerate(body.data.materials) if m.name.startswith(('Eye sclera','Iris','Ink —'))}
eye_verts={i for p in body.data.polygons if p.material_index in eye_slots for i in p.vertices}
for i in eye_verts:
 v=body.data.vertices[i];x,y,z=v.co
 c=.032 if x>0 else -.032
 # Set the eye behind the soft tissue instead of increasing the lens size.
 v.co=(c+(x-c)*.98,y+.00115,1.663+(z-1.663)*.974)

mat=bpy.data.materials.new('Mira swept chestnut | root and highlight');mat.use_nodes=True
p=principled(mat);p.inputs['Roughness'].default_value=.68
t=mat.node_tree.nodes.new('ShaderNodeVertexColor');t.layer_name='TressTint';mat.node_tree.links.new(t.outputs['Color'],p.inputs['Base Color'])
V=[]; F=[]; C=[]
def add(v,c):
 V.append(tuple(v));C.append(c);return len(V)-1
def scalp(a,t,offset=0):
 # Long oblique flow from the left front part towards the rear bun.
 w=sin(a);sweep=t-.34*sin(1.07*a)
 d=(sin(13*sweep)+.37*sin(29*sweep+1.24)+.19*cos(61*sweep))*(.0018*w)+.0014*cos(3*t+a)*w
 return Vector(((.1045+d+offset)*w*cos(t),(.125+d+offset)*w*sin(t)+.008,1.681+(.115+d+offset)*cos(a)))
def limit(t):
 front=max(0,-sin(t));back=max(0,sin(t))
 return 1.43-.23*front+.63*back+.20*abs(cos(t))+.083*sin(2*t+.25)-.019*sin(11*t)
N,R=176,39
for j in range(R+1):
 for i in range(N):
  t=2*pi*i/N;a=.025+(limit(t)-.025)*j/R
  v=scalp(a,t)
  taper=smooth((j-R+9)/9)
  sweep=t-.34*sin(1.07*a)
  body_lift=.0087+.0034*sin(13*sweep)+.0013*sin(29*sweep+1.24)
  v=fit_boundary(v,.76+.22*taper,.0015+(1-taper)*body_lift)
  sweep=t-.34*sin(1.07*a);flow=.5+.5*sin(13*sweep);micro=.5+.5*cos(47*sweep+3*a)
  gain=(.42+.26*flow+.22*micro)*(.58+.42*sin(pi*.86*j/R))*(1-.20*smooth((j-R+3)/3))
  add(v,(.091*gain,.040*gain,.024*gain,1))
for j in range(R):
 for i in range(N):
  a=j*N+i;b=j*N+(i+1)%N;F.append((a,a+N,b+N,b))
F.append(tuple(reversed(range(N))))
# Three continuous intertwined tapered strands rather than stacked beads.
for strand in range(3):
 origin=len(V);M=39;K=10
 for j in range(M+1):
  u=j/M;ang=u*12*pi+strand*2*pi/3
  t=smooth(u);width=.0101*(1-.53*t)
  center=Vector((-.014+.010*sin(u*pi)+(width*.62)*cos(ang),
   .122+.022*sin(pi*u)-.022*u+(width*.54)*sin(ang),1.638-.171*u))
  for k in range(K):
   a=2*pi*k/K;g=.73+.18*cos(a)+.08*sin(ang+strand)
   add(center+Vector((width*cos(a),width*sin(a),.0025*sin(a+ang))),(.093*g,.043*g,.023*g,1))
 for j in range(M):
  for k in range(K):
   a=origin+j*K+k;b=origin+j*K+(k+1)%K;F.append((a,b,b+K,a+K))
 F.append(tuple(reversed([origin+i for i in range(K)])))
 F.append(tuple(origin+M*K+i for i in range(K)))
me=bpy.data.meshes.new('Sculpted swept volume and braid');me.from_pydata(V,[],F);me.update()
ob=bpy.data.objects.new(me.name,me);bpy.context.scene.collection.objects.link(ob)
ob.data.materials.append(mat);vcol=me.color_attributes.new(name='TressTint',type='FLOAT_COLOR',domain='POINT')
for e,c in zip(vcol.data,C):e.color=c
for f in me.polygons:f.use_smooth=True
ob.parent=rig;ob.matrix_parent_inverse=rig.matrix_world.inverted()
g=ob.vertex_groups.new(name='Head');g.add(list(range(len(V))),1,'REPLACE')
mod=ob.modifiers.new('Carry on the original head rig','ARMATURE');mod.object=rig
if rig.animation_data:
 for tr in rig.animation_data.nla_tracks:
  tr.name=tr.strips[0].action.name.split('_Mira')[0]
bpy.ops.export_scene.gltf(filepath=dest,export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS',export_image_format='AUTO')
