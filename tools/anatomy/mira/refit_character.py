"""Mira's original Veyr anatomy, cloth and fitting detail. Blender 4.3.
Run: blender -b -P this.py -- mira-sculpt.glb mira-veyrliman.glb
"""
import bpy,bmesh,math,sys,json
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from math import exp,cos,sin,pi
src,out=sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
rig=next(o for o in bpy.context.scene.objects if o.type=="ARMATURE")
head=next(o for o in bpy.context.scene.objects if "continuous UV head" in o.name)
body=next(o for o in bpy.context.scene.objects if "wearable character" in o.name)
coat=next(o for o in bpy.context.scene.objects if "shared armholes" in o.name)
hair=next(o for o in bpy.context.scene.objects if "braid" in o.name)
for o in list(bpy.context.scene.objects):
 if o.name.startswith("Icosphere"): bpy.data.objects.remove(o,do_unlink=True)
def sat(v):return max(0,min(1,v))
def sm(v):
 t=sat(v);return t*t*(3-2*t)
def ga(v,c,w):return exp(-((v-c)/w)**2)
def vals(ob,v):return {ob.vertex_groups[g.group].name:g.weight for g in v.groups if g.weight>.00001}
def setv(ob,i,d):
 for g in list(ob.data.vertices[i].groups):ob.vertex_groups[g.group].remove([i])
 tot=sum(w for w in d.values() if w>.00005)
 assert tot>0
 for k,w in d.items():
  if w>.00005:
   g=ob.vertex_groups.get(k) or ob.vertex_groups.new(name=k)
   g.add([i],w/tot,'REPLACE')
def family(ob,v,names,t):
 d=vals(ob,v);w=sum(d.pop(n,0) for n in names)
 if w<.92:return False
 d[names[0]]=w*(1-t);d[names[1]]=w*t;setv(ob,v.index,d);return True

count={}
def inc(k):count[k]=count.get(k,0)+1
# 1–3: small anatomically placed cheek/orbit planes, continuous nape skin
# and previously unbound skinned eyelid margin. Don't change the eye bone.
for v in head.data.vertices:
 x,y,z=v.co; a=abs(x)
 front=sm((-y-.049)/.037)
 cheek=ga(a,.057,.015)*ga(z,1.640,.021)*front
 brow=ga(a,.033,.022)*ga(z,1.682,.011)*front
 jaw=ga(a,.043,.027)*ga(z,1.577,.027)*front
 if max(cheek,brow,jaw)>.015:
  v.co=(x*(1+.034*jaw),y-.0026*cheek-.0014*brow,z-.0012*jaw);inc('face')
 if z<1.585:
  k=1-sm((z-1.526)/.068)
  v.co.x*=1-.044*k;v.co.y*=1-.062*k
  d=vals(head,v);j=d.get('Jaw',0)
  n=(1-j)*(.90-(.90)*sm((z-1.523)/.069))
  setv(head,v.index,{'Head':1-j-n,'Neck':n,'Jaw':j});inc('neck')
 sig='L' if x>0 else 'R';lid='Lid.'+sig
 if not rig.data.bones.get(lid):lid='Lid'+sig
 if rig.data.bones.get(lid) and y<-.064 and z>1.663 and abs(a-.032)<.017:
  vl=.64*ga(a,.032,.0125)*ga(z,1.670,.0062)*sm((z-1.663)/.0035)
  if vl>.075:
   d=vals(head,v);w=d.get('Head',1)*vl;d['Head']=d.get('Head',1)-w;d[lid]=w;setv(head,v.index,d);inc('blink')
head.data.update()
# 4: globe, iris and pupil stay concentric with the same Head driver,
# and the dry glass-like outer contrast is softened.
for i,m in enumerate(body.data.materials):
 if m.name.startswith(('Eye sclera','Iris','Ink —')):
  ids={idx for p in body.data.polygons if p.material_index==i for idx in p.vertices}
  for j in ids:
   v=body.data.vertices[j];v.co.y+=.00085;inc('eyeDepth')
  p=m.node_tree.nodes.get('Principled BSDF')
  if m.name.startswith('Eye sclera'):
   p.inputs['Base Color'].default_value=(.54,.435,.375,1);p.inputs['Roughness'].default_value=.48
  if m.name.startswith('Iris'):
   p.inputs['Base Color'].default_value=(.042,.098,.103,1);p.inputs['Roughness'].default_value=.35
# 5: join the original braid root into the scalp, and bind its ribbon to
# the same tail. A continuous cap by itself doesn't fix a floating braid.
roots=list(range(len(hair.data.vertices)))
def groupof(i):
 while roots[i]!=i:
  roots[i]=roots[roots[i]];i=roots[i]
 return i
for e in hair.data.edges:roots[groupof(e.vertices[0])]=groupof(e.vertices[1])
sizes={}
for v in hair.data.vertices:
 k=groupof(v.index);sizes[k]=sizes.get(k,0)+1
cap=max(sizes,key=sizes.get)
for v in hair.data.vertices:
 x,y,z=v.co
 if groupof(v.index)!=cap:
  top=sm((z-1.577)/.064)
  lower=sm((1.643-z)/.172)*sm((y-.079)/.024)
  v.co.y+=.012*lower-.030*top
  v.co.z+=.028*top
  v.co.x-=.004*lower
  setv(hair,v.index,{'Head':1-.53*lower,'Neck':.53*lower});inc('braid')
tie={i for p in body.data.polygons if body.data.materials[p.material_index].name.startswith('Scarf') for i in p.vertices
     if body.data.vertices[i].co.z<1.49 and body.data.vertices[i].co.y>.043}
for i in tie:
 v=body.data.vertices[i];v.co.y+=.024;v.co.x-=.004;v.co.z+=.010
 setv(body,i,{'Head':.49,'Neck':.51});inc('braidTie')
# 6,7: continuous weighting near wrist, knee and high ankle; sole stays rigid.
for v in body.data.vertices:
 x,y,z=v.co; a=abs(x); side='L' if x>0 else 'R'
 def names(q): return tuple((n+'.'+side) if rig.data.bones.get(n+'.'+side) else n+side for n in q)
 if .930<z<1.002 and .200<a<.305 and family(body,v,names(('Hand','Forearm')),sm((z-.930)/.072)):inc('wrist')
 if .493<z<.612 and .023<a<.164 and family(body,v,names(('Shin','Thigh')),sm((z-.493)/.119)):inc('knee')
 if .118<z<.185 and .027<a<.177 and family(body,v,names(('Foot','Shin')),sm((z-.118)/.067)):inc('ankle')
for v in coat.data.vertices:
 x,y,z=v.co; a=abs(x);side='L' if x>0 else 'R'
 if .955<z<1.010 and a>.211:
  d=vals(coat,v)
  f=next((n for n in ('Forearm.'+side,'Forearm'+side) if n in d),None)
  h=next((n for n in ('Hand.'+side,'Hand'+side) if rig.data.bones.get(n)),None)
  if f and h:
   k=.24*(1-sm((z-.955)/.055));add=d[f]*k;d[f]-=add;d[h]=d.get(h,0)+add;setv(coat,v.index,d);inc('cuff')
# 8: custom waxed sailcloth base-color atlas, UV fitted to coat only.
# Keep lighter stitch/metal from receiving the fabric tint.
res=192
weave=bpy.data.images.new('Veyr fine waxed sailcloth',width=res,height=res,alpha=False)
weave.generated_color=(.23,.39,.41,1)
pixels=[]
for j in range(res):
 for i in range(res):
  u=i/res;v=j/res
  k=.99+.050*sin(u*2*pi*23)*sin(v*2*pi*27)+.100*sin(u*2*pi*3+.65)*cos(v*2*pi*2)
  pixels.extend([.28*k,.44*k,.45*k,1])
weave.pixels.foreach_set(pixels);weave.update();weave.pack()
u=coat.data.uv_layers.new(name='Sailcloth')
for poly in coat.data.polygons:
 for k in poly.loop_indices:
  x,y,z=coat.data.vertices[coat.data.loops[k].vertex_index].co
  u.data[k].uv=((math.atan2(y-.006,x)/(2*pi)+.5)%1,sat((z-.66)/.91))
canvas=coat.data.materials[0].node_tree
p=canvas.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.043,.103,.106,1)
p.inputs['Roughness'].default_value=.71
tex=canvas.nodes.new('ShaderNodeTexImage');tex.image=weave
canvas.links.new(tex.outputs['Color'],p.inputs['Base Color'])
for v in coat.data.vertices:
 x,y,z=v.co
 if abs(x)<.085 and z>1.482:
  front=sm((-y+.020)/.083)
  taper=front*sm((z-1.482)/.065)
  v.co.z-=.015*taper
  v.co.x*=1+.014*taper
  inc('collarRelief')
coat.data.update()
# The old brow was a dotted collection of disjoint cylinders. Remove only
# existing brow-bone faces so its new surface ribbon can stay on the brow.
bm=bmesh.new();bm.from_mesh(body.data)
deform=bm.verts.layers.deform.active
groups={g.index:g.name.replace('.','') for g in body.vertex_groups}
fol=[f for f in bm.faces if all(any(groups.get(k,'').startswith('Brow') and w>.55 for k,w in v[deform].items()) for v in f.verts)]
bmesh.ops.delete(bm,geom=fol,context='FACES');bm.to_mesh(body.data);bm.free()
count['oldBrowFaces']=len(fol)
# 9: raised stitched seams and an original pocket compass, fitted to actual
# garment vertices and given the same skin weights as their local triangle.
def make_mat(name,color,rough,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;s=m.node_tree.nodes.get('Principled BSDF')
 s.inputs['Base Color'].default_value=(*color,1);s.inputs['Roughness'].default_value=rough;s.inputs['Metallic'].default_value=metal
 return m
mats=[make_mat('Hemp saddle stitch',(.43,.32,.18),.78),make_mat('Pewter tide badge',(.31,.27,.17),.49,.62),make_mat('Blackened welt',(.052,.036,.024),.72),make_mat('Root chestnut brow',(.081,.034,.020),.74)]
verts=[];faces=[];weights=[];slots=[]
def mesh_bvh(o):return BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices],[p.vertices[:] for p in o.data.polygons])
bt,ct=mesh_bvh(body),mesh_bvh(coat)
def sample(ob,tree,x,z,offset=.001):
 p,n,i,d=tree.ray_cast((x,-.34,z),(0,1,0),.36)
 if p is None or p.y>-.019:return None
 w={}
 ids=ob.data.polygons[i].vertices
 for j in ids:
  v=ob.data.vertices[j];k=1/max(.0007,(v.co-p).length)
  for g,a in vals(ob,v).items():w[g]=w.get(g,0)+a*k
 return p+Vector((0,-offset,0)),w
def rod(a,b,r,i):
 if a is None or b is None:return
 (p,w),(q,t)=a,b
 if (p-q).length<.0004 or (p-q).length>.033:return
 d=(q-p).normalized();u=d.cross(Vector((0,1,0))).normalized();v=d.cross(u)
 j=len(verts);s=6
 for pos,ww in [(p,w),(q,t)]:
  for k in range(s):verts.append(pos+(cos(k*2*pi/s)*u+sin(k*2*pi/s)*v)*r);weights.append(ww)
 for k in range(s):
  l=(k+1)%s;faces.append((j+k,j+l,j+s+l,j+s+k));slots.append(i)
 for indices in [tuple(j+k for k in range(s-1,-1,-1)),tuple(j+s+k for k in range(s))]:faces.append(indices);slots.append(i)
for side in [-1,1]:
 for k in range(16):
  z=.781+k*.038; x=side*(.086+.014*sin(z*5.2))
  rod(sample(coat,ct,x,z),sample(coat,ct,x+.001*side,z+.011),.00092,0)
 for k in range(4):
  x=side*(.241+k*.009)
  rod(sample(body,bt,x,.929),sample(body,bt,x+.002*side,.913),.0012,2)
 for k in range(6):
  z=.19+k*.016;x=side*(.080+.009*sin(k*.8))
  rod(sample(body,bt,x,z),sample(body,bt,x+.002*side,z+.006),.00095,0)
# The Veyr tide badge uses a split compass, not another title's insignia.
cx,z0=.087,1.337
ring=[sample(coat,ct,cx+.020*cos(2*pi*i/26),z0+.020*sin(2*pi*i/26),.004) for i in range(26)]
for i in range(26):rod(ring[i],ring[(i+1)%26],.0017,1)
for x,z in [(0,.016),(.016,0),(-.016,0),(0,-.016)]:
 rod(sample(coat,ct,cx,z0,.004),sample(coat,ct,cx+x,z0+z,.004),.0018,1)
hbt=mesh_bvh(head)
for side in [-1,1]:
 name='Brow.'+('L' if side>0 else 'R')
 if not rig.data.bones.get(name):name=name.replace('.','')
 prev=None
 for k in range(24):
  t=k/23;x=side*(.0147+.0404*t)
  z=1.684+.0076*sin(pi*t*.87)+.0005*cos(t*7)
  wd=.0013+.0027*sin(pi*t)**.72
  a=hbt.ray_cast((x,-.23,z-wd*.45),(0,1,0),.23)[0];b=hbt.ray_cast((x,-.23,z+wd*.55),(0,1,0),.23)[0]
  if a is None or b is None:continue
  i=len(verts);verts.extend([a+Vector((0,-.0009,0)),b+Vector((0,-.0008,0))])
  w=sm(t/.12)*sm((1-t)/.12)
  weights.extend([{'Head':1-.60*w,name:.60*w},{'Head':1-.64*w,name:.64*w}])
  if prev is not None:faces.append((prev,i,i+1,prev+1));slots.append(3)
  prev=i
mesh=bpy.data.meshes.new('Veyr stitched kit');mesh.from_pydata(verts,[],faces);mesh.update()
for m in mats:mesh.materials.append(m)
parts=bpy.data.objects.new('Veyr stitched kit | cuffs, boots, compass',mesh);bpy.context.collection.objects.link(parts);parts.parent=rig
for p,i in zip(mesh.polygons,slots):p.material_index=i;p.use_smooth=(i!=1)
for i,w in enumerate(weights):setv(parts,i,w)
md=parts.modifiers.new('Surface matched skin','ARMATURE');md.object=rig
mesh.calc_loop_triangles();assert 300<len(mesh.loop_triangles)<2300
# 10: original armature hierarchy/actions retained for gameplay acceptance.
for tr in rig.animation_data.nla_tracks:
 for st in tr.strips:st.action.name=tr.name
assert len(rig.data.bones)==25 and len(rig.animation_data.nla_tracks)==8
assert all(count.get(k,0)>0 for k in ('face','neck','blink','eyeDepth','braid','wrist','knee','ankle','cuff')),count
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS',export_image_format='AUTO')
for tr in rig.animation_data.nla_tracks: tr.mute=True
for b in rig.pose.bones:b.matrix_basis.identity()
bpy.context.scene.frame_set(1);bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=out.rsplit('.',1)[0]+'.blend')
print('MIRA_PROOF',json.dumps({'areas':count,'clothTextureSide':res,'stitchTriangles':len(mesh.loop_triangles),'bones':len(rig.data.bones),'clips':[tr.name for tr in rig.animation_data.nla_tracks]}))
