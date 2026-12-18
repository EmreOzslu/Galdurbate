import bpy, math, os
from mathutils import Vector
from math import pi,sin,cos
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(n,c,metal=0,rough=.7):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 return m
skin=mat('Skin — warm rose',(.53,.29,.20));skin2=mat('Skin — dark tint',(.37,.17,.12));ink=mat('Ink — walnut',(.025,.013,.012));hair=mat('Hair — chestnut',(.056,.020,.013));hairlight=mat('Hair — copper highlight',(.18,.064,.032));white=mat('Eye sclera',(.70,.54,.43),rough=.42);iris=mat('Iris — bluegrey',(.09,.20,.21),rough=.3);lip=mat('Lip — brick',(.34,.12,.10));coat=mat('Coat — navy waxed sailcloth',(.031,.072,.095));coat2=mat('Coat — lapel blue',(.048,.148,.17));bronze=mat('Burnished brass',(.43,.24,.085),.78,.36);linen=mat('Undershirt — salt linen',(.59,.43,.29));leather=mat('Belt — cordovan',(.118,.043,.024));boots=mat('Boots — earthy leather',(.050,.027,.021));pants=mat('Trousers — peat',(.079,.070,.063));red=mat('Scarf — iron oxide',(.32,.049,.034));silver=mat('Dagger — steel',(.43,.48,.52),.8,.32)
ad=bpy.data.armatures.new('Veyr deform bones');arm=bpy.data.objects.new('Mira | Veyr rig',ad);bpy.context.collection.objects.link(arm);bpy.context.view_layer.objects.active=arm;arm.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
def bn(n,h,t,p=None):
 b=ad.edit_bones.new(n);b.head=h;b.tail=t
 if p:b.parent=ad.edit_bones[p]
 return b
bn('Hips',(0,0,.93),(0,0,1.04));bn('Spine',(0,0,1.04),(0,0,1.20),'Hips');bn('Chest',(0,0,1.20),(0,0,1.46),'Spine');bn('Neck',(0,0,1.46),(0,0,1.55),'Chest');bn('Head',(0,0,1.55),(0,0,1.76),'Neck');bn('Jaw',(0,-.012,1.587),(0,-.08,1.558),'Head');bn('Brow.L',(.032,-.069,1.668),(.032,-.091,1.668),'Head');bn('Brow.R',(-.032,-.069,1.668),(-.032,-.091,1.668),'Head');bn('Lid.L',(.032,-.075,1.659),(.032,-.096,1.659),'Head');bn('Lid.R',(-.032,-.075,1.659),(-.032,-.096,1.659),'Head');bn('CoatTail',(0,.075,1.06),(0,.15,.65),'Hips')
for side,s in [('L',1),('R',-1)]:
 bn('Collar.'+side,(0,0,1.43),(s*.162,0,1.43),'Chest');bn('UpperArm.'+side,(s*.162,0,1.43),(s*.232,-.001,1.17),'Collar.'+side);bn('Forearm.'+side,(s*.232,-.001,1.17),(s*.253,-.023,.961),'UpperArm.'+side);bn('Hand.'+side,(s*.253,-.023,.961),(s*.251,-.034,.86),'Forearm.'+side);bn('Thigh.'+side,(s*.085,.008,.96),(s*.094,-.011,.54),'Hips');bn('Shin.'+side,(s*.094,-.011,.54),(s*.100,.005,.15),'Thigh.'+side);bn('Foot.'+side,(s*.100,.005,.15),(s*.100,-.10,.080),'Shin.'+side)
bpy.ops.object.mode_set(mode='OBJECT')
objs=[]
def bind(o,m,b):
 o.data.materials.append(m);o.vertex_groups.new(name=b).add(list(range(len(o.data.vertices))),1,'REPLACE');objs.append(o)
 return o
def ell(n,loc,sc,m,b,seg=12,rings=8):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,radius=1,location=loc);o=bpy.context.object;o.name=n;o.scale=sc
 for p in o.data.polygons:p.use_smooth=True
 return bind(o,m,b)
def mesh(n,v,f,m,b,smooth=False):
 d=bpy.data.meshes.new(n);d.from_pydata(v,[],f);d.update();o=bpy.data.objects.new(n,d);bpy.context.collection.objects.link(o)
 for p in d.polygons:p.use_smooth=smooth
 return bind(o,m,b)
def tube(n,a,b,ra,rb,m,bone,rad=10):
 a,b=Vector(a),Vector(b);axis=(b-a).normalized();u=axis.cross(Vector((0,1,0))).normalized();w=axis.cross(u);vs=[]
 if u.length<0.01:u=Vector((1,0,0));w=axis.cross(u)
 for p,r in [(a,ra),(b,rb)]:
  for k in range(rad):vs.append(p+r*(u*cos(2*pi*k/rad)+w*sin(2*pi*k/rad)))
 fs=[tuple(reversed(range(rad))),tuple(range(rad,2*rad))]+[(k,(k+1)%rad,(k+1)%rad+rad,k+rad) for k in range(rad)]
 return mesh(n,vs,fs,m,bone,True)
def torso(n,rows,m,b):
 vs=[(x+rx*cos(i*pi/12), y+ry*sin(i*pi/12), z) for z,x,y,rx,ry in rows for i in range(24)]
 fs=[tuple(reversed(range(24)))]+[(j*24+i,j*24+(i+1)%24,(j+1)*24+(i+1)%24,(j+1)*24+i) for j in range(len(rows)-1) for i in range(24)]+[tuple(range((len(rows)-1)*24,len(rows)*24))]
 return mesh(n,vs,fs,m,b,True)
def panel(n,verts,m,b):
 k=len(verts);v=verts+[(x,y+.009,z) for x,y,z in verts];f=[tuple(range(k)),tuple(reversed(range(k,2*k)))]+[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)]
 return mesh(n,v,f,m,b)
# Tailored coat, continuity under deformation
ell('Pelvis',(0,.009,.945),(.149,.101,.125),pants,'Hips')
o=torso('Sailcloth coat',[(.94,0,0,.142,.091),(1.04,0,0,.126,.094),(1.17,0,.01,.134,.094),(1.29,0,.006,.165,.101),(1.39,0,.012,.178,.094),(1.44,0,.017,.119,.076),(1.46,0,0,.071,.054)],coat,'Chest')
# blended bind on lower coat
gc=o.vertex_groups['Chest'];gs=o.vertex_groups.new(name='Spine');gh=o.vertex_groups.new(name='Hips')
for ve in o.data.vertices:
 z=ve.co.z;c=max(0,min(1,(z-1.15)/.14));h=max(0,min(1,(1.105-z)/.13));sp=1-c-h
 for g,w in [(gc,c),(gs,sp),(gh,h)]:g.add([ve.index],w,'REPLACE')
torso('Lower coat',[(.63,0,.065,.157,.095),(.75,0,.032,.151,.102),(.91,0,.016,.154,.104),(1.02,0,.006,.136,.095)],coat,'CoatTail')
panel('Linen bib',[(-.046,-.103,1.43),(0,-.105,1.33),(.029,-.099,1.43)],linen,'Chest')
for s in [-1,1]:
 v=[(s*.037,-.076,1.45),(s*.086,-.087,1.38),(s*.066,-.104,1.31),(s*.018,-.104,1.245),(s*.020,-.11,1.357)]
 panel('Fold-back lapel',v,coat2,'Chest')
 for a,b in zip(v,v[1:]):tube('Lapel stitch',a,b,.0023,.0021,bronze,'Chest',5)
for j in range(6):ell('Coat toggle',(.033,-.108,1.055+j*.038),(.011,.004,.005),bronze,'Spine' if j<3 else 'Chest',8,5)
torso('Heavy waist belt',[(.982,0,.001,.143,.103),(1.026,0,.001,.145,.103)],leather,'Hips')
for x,z1,z2 in [(-.025,.985,1.022),(.025,.985,1.022)]:
 tube('Buckle stile',(x,-.108,z1),(x,-.108,z2),.004,.004,bronze,'Hips',6)
for z in [.985,1.022]:tube('Buckle crossbar',(-.025,-.108,z),(.025,-.108,z),.004,.004,bronze,'Hips',6)
tube('Buckle pin',(-.015,-.111,1.004),(.027,-.111,1.004),.002,.002,bronze,'Hips',5)
ell('Hip pouch',(.13,-.06,.942),(.058,.042,.061),leather,'Hips');ell('Pouch clasp',(.142,-.092,.968),(.011,.004,.009),bronze,'Hips')
panel('Scabbard',[(-.132,.052,.99),(-.166,.061,.982),(-.185,.067,.718),(-.171,.064,.69),(-.159,.055,.72)],leather,'Hips')
tube('Knife hilt',(-.148,.058,.985),(-.146,.062,1.054),.012,.010,boots,'Hips');tube('Knife guard',(-.167,.058,.991),(-.129,.058,.991),.006,.006,bronze,'Hips')
for side,s in [('L',1),('R',-1)]:
 u='UpperArm.'+side;f='Forearm.'+side;h='Hand.'+side;t='Thigh.'+side;q='Shin.'+side;foo='Foot.'+side
 ell('Shoulder round',(s*.168,.009,1.405),(.060,.066,.058),coat,u)
 tube('Coat sleeve',(s*.175,.007,1.43),(s*.23,.001,1.165),.062,.044,coat,u)
 tube('Layered forearm',(s*.233,.002,1.18),(s*.252,-.019,.959),.044,.032,coat,f)
 tube('Sleeve cuff',(s*.248,-.017,1.013),(s*.253,-.022,.962),.038,.036,leather,f)
 tube('Cuff piping',(s*.253,-.022,.972),(s*.253,-.022,.968),.037,.037,bronze,f,12)
 ell('Glove palm',(s*.252,-.023,.926),(.030,.023,.042),leather,h)
 for i in range(4):ell('Glove finger',(s*.252+(i-1.5)*.010,-.027,.894+abs(i-1.4)*.006),(.007,.009,.023),leather,h,8,6)
 ell('Thumb',(s*.228,-.027,.931),(.013,.011,.022),leather,h)
 tube('Tapered leg',(s*.083,.003,.975),(s*.092,-.012,.545),.076,.052,pants,t)
 ell('Fabric knee',(s*.093,-.017,.546),(.055,.05,.070),pants,q)
 tube('Boot calf',(s*.095,-.008,.48),(s*.100,.003,.14),.059,.035,boots,q,12)
 for z in [.39,.445,.47]:
  tube('Boot strap',(s*.095,-.009,z),(s*.095,-.009,z+.011),.062,.062,leather,q,12)
  ell('Boot nail',(s*.115,-.065,z+.006),(.008,.004,.007),bronze,q,8,6)
 ell('Boot foot',(s*.100,-.047,.096),(.047,.098,.044),boots,foo);ell('Layered sole',(s*.100,-.052,.066),(.047,.097,.020),leather,foo)
# Face integrated around eyelids and nose; silhouette profile 
torso('Continuous raised turnback collar',[(1.435,0,.004,.085,.067),(1.464,0,.005,.073,.062),(1.490,0,.005,.067,.055),(1.530,0,.004,.055,.048),(1.542,0,.004,.046,.044)],coat2,'Chest')
torso('Scarf ring',[(1.496,0,.006,.058,.054),(1.513,0,.006,.062,.052),(1.542,0,.005,.058,.049),(1.553,0,.005,.044,.043)],red,'Neck')
panel('Scarf tucked end',[(-.052,-.058,1.497),(-.023,-.074,1.489),(.026,-.107,1.365),(-.020,-.105,1.386)],red,'Chest')
# Continuous adult facial surface (MakeHuman CC0 body topology / adult target).
verts=[]; uv=[]; body_faces=[]; group=''
for row in open(D+'/base.obj',encoding='utf8'):
 a=row.split()
 if not a:continue
 if a[0]=='v':verts.append([float(x) for x in a[1:4]])
 elif a[0]=='vt':uv.append(tuple(float(x) for x in a[1:3]))
 elif a[0]=='g':group=a[1]
 elif a[0]=='f' and group=='body':body_faces.append([(int(t.split('/')[0])-1,int(t.split('/')[1])-1) for t in a[1:]])
for row in open(D+'/female.target',encoding='utf8'):
 a=row.split()
 if len(a)==4 and a[0].isdigit():
  for i in range(3):verts[int(a[0])][i]+=float(a[i+1])
sc=.111
def convert(v):
 x,y,z=v
 return (x*sc,-(z-.47)*sc,(y+8.19)*sc)
body_faces=[f for f in body_faces if min(verts[i][1] for i,u in f)>5.56]
vi=sorted({i for f in body_faces for i,u in f})
iv={k:i for i,k in enumerate(vi)}
def tone(o):
 nm=o.data.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
 import random
 pr=random.Random(47)
 for ve in o.data.vertices:
  x,y,z=ve.co
  v=pr.random()*.011
  if y<-.06 and 1.67>z>1.59 and .033<abs(x)<.066:v+=.035
  nm.data[ve.index].color=(.52+v,.268+v*.5,.177+v*.21,1)
head=mesh('Mira | continuous UV head and neck',[convert(verts[k]) for k in vi],[tuple(iv[k] for k,u in f) for f in body_faces],skin,'Head',True)
# Keep separate; local face weights are not damaged by garment joining.
objs.remove(head)
u=head.data.uv_layers.new(name='Skin atlas')
for poly,f in zip(head.data.polygons,body_faces):
 for l,(_i,uvn) in zip(poly.loop_indices,f):u.data[l].uv=uv[uvn]
n=skin.node_tree.nodes;p=n.get('Principled BSDF');skin.node_tree.links.clear()
skin.node_tree.links.new(p.outputs['BSDF'],n.get('Material Output').inputs['Surface'])
p.inputs['Roughness'].default_value=.56
p.inputs['Subsurface Weight'].default_value=.075
if os.path.exists(D+'/skin.png'):
 tex=n.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(D+'/skin.png');tex.image.pack();skin.node_tree.links.new(tex.outputs['Color'],p.inputs['Base Color'])
else:
 tone(head);tex=n.new('ShaderNodeVertexColor');tex.layer_name='Tint';skin.node_tree.links.new(tex.outputs['Color'],p.inputs['Base Color'])
gn=head.vertex_groups.new(name='Neck');gj=head.vertex_groups.new(name='Jaw')
for v in head.data.vertices:
 x,y,z=v.co
 neck=max(0,min(1,(1.58-z)/.105))
 jaw=(1-neck)*max(0,min(.91,(1.601-z)/.046))*max(0,min(1,(-y-.012)/.043))*max(0,1-(abs(x)/.085)**2)
 for g,w in [(head.vertex_groups['Head'],1-neck-jaw),(gn,neck),(gj,jaw)]:g.add([v.index],w,'REPLACE')
head.parent=arm;mod=head.modifiers.new('Continuously skinned face','ARMATURE');mod.object=arm
for sign in [-1,1]:
 # Larger anatomically seated globe is mostly hidden by anatomical eyelid loops.
 x=sign*.032; z=1.663
 ell('Sclera globe',(x,-.0745,z),(.015,.015,.015),white,'Head',22,14)
 ell('Iris', (x+sign*.001,-.0891,z+.0007),(.006,.0009,.006),iris,'Head',18,12)
 ell('Pupil',(x+sign*.001,-.0901,z+.0007),(.00285,.00072,.00285),ink,'Head',14,9)
 ell('Ear brass stud',(sign*.082,.014,1.626),(.0035,.0030,.004),bronze,'Head',10,7)
from mathutils.bvhtree import BVHTree
surf=BVHTree.FromPolygons(list(head.data.vertices[i].co.copy() for i in range(len(head.data.vertices))),[list(f.vertices) for f in head.data.polygons])
for sign in [-1,1]:
 brow='Brow.L' if sign>0 else 'Brow.R'
 for i in range(54):
  u=i/53
  x=sign*(.015+.039*u);z=1.683+.0085*sin(u*pi*.81)+.001*cos(i*2.5)
  a=surf.ray_cast((x,-.25,z),(0,1,0))[0]
  x2=x+sign*(.0028-.0016*u);z2=z+.0047*(1-.72*u)
  b=surf.ray_cast((x2,-.25,z2),(0,1,0))[0]
  if a is not None and b is not None:
   a.y-=.0006;b.y-=.0007
   tube('Individual brow hair',a,b,.00046,.00011,hair if i%8 else hairlight,brow,5)
# Thick swept hair: connected surface cap with vertex-wise ridged folds.
vh=[];fs=[];N=96;R=22
for i in range(R+1):
 for j in range(N):
  phi=j*2*pi/N
  front=max(0,-sin(phi)); back=max(0,sin(phi)); side=abs(cos(phi))
  lim=1.37-.195*front+.59*back+.23*side+.052*sin(2*phi+.6)+.019*sin(9*phi)
  a=.021+(lim-.021)*i/R
  noise=(.0021*sin(22*phi+7*a)+.0012*cos(42*phi-4*a))*sin(a)
  vh.append(((.107+noise)*sin(a)*cos(phi),(.126+noise)*sin(a)*sin(phi)+.009,1.678+(.118+noise)*cos(a)))
for i in range(R):
 for j in range(N):
  a=i*N+j;b=i*N+(j+1)%N
  fs.append((a,a+N,b+N,b))
fs.append(tuple(reversed(range(N))))
hh=mesh('Continuous chestnut scalp',vh,fs,hair,'Head',True)
# Swept fine strokes; no disconnected separate puffs.
def strand(name, points, radii, mat):
 for i in range(len(points)-1):tube(name,points[i],points[i+1],radii[i],radii[i+1],mat,'Head',5)
for q in range(29):
 phi=-2.55+q*.075
 pts=[]
 for k in range(12):
  a=.26+k*.057;t=phi-.42*a
  pts.append((.108*sin(a)*cos(t),.127*sin(a)*sin(t)+.009,1.678+.119*cos(a)))
 strand('Hair engraved ribbon',pts,[.0009]*11+[.00045],hairlight if q%4==0 else hair)
for k in range(15):
 v=k/14
 y=.096+.026*sin(v*pi)
 z=1.649-.198*v
 for j in range(3):
  a=v*14+j*2*pi/3
  ell('Braided length',(.016*cos(a)-.017,y+.011*sin(a),z),(.013,.014,.015),hair if j else hairlight,'Head',10,7)
ell('Braid binding',(-.014,.083,1.455),(.020,.017,.008),red,'Head',13,8)

# Join and deform
bpy.ops.object.select_all(action='DESELECT')
for o in objs:o.select_set(True)
bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);bpy.ops.object.join()
body=bpy.context.object;body.name='Mira | wearable character';body.parent=arm;mod=body.modifiers.new('Skeletal skin','ARMATURE');mod.object=arm
scene=bpy.context.scene;scene.render.fps=30;arm.show_in_front=True
def pose(fr,rots,offset=(0,0,0)):
 for b in arm.pose.bones:
  b.rotation_mode='XYZ';b.rotation_euler=tuple(math.radians(v) for v in rots.get(b.name,(0,0,0)));b.location=offset if b.name=='Hips' else rots.get('loc:'+b.name,(0,0,0))
  b.keyframe_insert(data_path='rotation_euler',frame=fr,group=b.name)
  if b.name=='Hips' or b.name.startswith(('Lid.','Brow.')):b.keyframe_insert(data_path='location',frame=fr,group=b.name)
def action(name, frames):
 a=bpy.data.actions.new(name);arm.animation_data_create();arm.animation_data.action=a
 for fr,rots,off in frames:pose(fr,rots,off)
 arm.animation_data.action=None;tr=arm.animation_data.nla_tracks.new();tr.name=name;st=tr.strips.new(name,1,a);st.name=name;tr.mute=True
idle={'UpperArm.L':(3,0,-3),'UpperArm.R':(-3,0,5),'Forearm.L':(8,0,1),'Forearm.R':(7,0,-1),'Head':(2,0,-3)}
action('Idle',[(1,idle,(0,0,0)),(35,idle|{'Chest':(2,0,1),'Head':(-1,0,-2)},(0,.006,0)),(73,idle,(0,0,0))])
def gait(s,spd=1):
 return {'Thigh.L':(21*s*spd,0,0),'Thigh.R':(-21*s*spd,0,0),'Shin.L':(-27*max(0,-s)*spd,0,0),'Shin.R':(-27*max(0,s)*spd,0,0),'Foot.L':(-10*s,0,0),'Foot.R':(10*s,0,0),'UpperArm.L':(-16*s*spd,0,-4),'UpperArm.R':(16*s*spd,0,4),'Forearm.L':(9,0,0),'Forearm.R':(11,0,0),'Chest':(0,0,4*s),'CoatTail':(-7*s,0,3*s)}
action('Walk',[(fr,gait(s), (0,.018 if s==0 else 0,0)) for fr,s in [(1,1),(9,0),(17,-1),(25,0),(33,1)]])
action('Talk',[(fr,idle|{'Head':(hx,0,hz),'Jaw':(j,0,0),'Chest':(.8,0,hz/2),'Forearm.R':(f,0,-4)},(0,0,0)) for fr,hx,hz,j,f in [(1,0,-4,0,7),(7,-2,-6,11,9),(14,2,3,4,26),(20,3,2,14,35),(27,0,-4,1,22),(34,-1,1,12,10),(45,0,-4,0,7)]])
action('Gesture',[(fr,idle|{'UpperArm.R':(up,0,20),'Forearm.R':(low,0,-6),'Head':(-3,0,7)},(0,0,0)) for fr,up,low in [(1,-3,7),(10,35,40),(22,56,63),(29,51,59),(46,-3,7)]])
action('Guard',[(fr,idle|{'Chest':(ch,0,7),'UpperArm.L':(p,0,-14),'Forearm.L':(q,0,8),'Thigh.L':(k,0,-7),'Shin.L':(-k,0,0)},(0,-.023*sin((fr-1)/40*pi),0)) for fr,p,q,ch,k in [(1,3,8,0,0),(8,48,87,5,12),(24,48,88,5,12),(41,3,8,0,0)]])
def expr(blink=0, left=0, right=0):
 return {'loc:Lid.L':(0,0,.012*blink),'loc:Lid.R':(0,0,.012*blink),'loc:Brow.L':(0,0,-.006*left),'loc:Brow.R':(0,0,-.006*right)}
action('Listen',[(fr,idle|expr(b,l,r)|{'Head':(x,0,z),'Neck':(0,0,z*.35),'Chest':(1.3,0,z*.14)},(0,.003,0)) for fr,x,z,b,l,r in [(1,0,2,0,0,.3),(10,-3,6,0,.8,.3),(17,-2,4,1,.4,.4),(21,-1,5,0,.25,0),(41,1,2,0,.25,.2),(67,0,2,0,0,.3)]])
action('Blink',[(f,idle|expr(b),(0,0,0)) for f,b in [(1,0),(4,1),(7,0),(20,0)]])
action('Concern',[(fr,idle|expr(b,l,r)|{'Head':(x,0,z),'Neck':(0,0,z*.22),'Jaw':(j,0,0),'Chest':(2,0,3)},(0,.005,0)) for fr,x,z,b,l,r,j in [(1,0,-3,0,0,0,0),(8,3,-6,0,1,.65,3),(18,5,-11,0,.6,1,5),(26,2,-5,1,.55,.5,0),(30,2,-5,0,.4,.3,0),(59,0,-3,0,0,0,0)]])
scene.frame_start=1;scene.frame_end=73
for tr in arm.animation_data.nla_tracks:tr.mute=False
bpy.ops.object.select_all(action='DESELECT');arm.select_set(True);body.select_set(True);head.select_set(True);bpy.context.view_layer.objects.active=arm
# Export first; keep editable NLA tracks muted in the authoring scene to avoid simultaneous blends.
bpy.ops.export_scene.gltf(filepath=D+'/mira.glb',export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS')
bpy.ops.export_scene.fbx(filepath=D+'/mira.fbx',use_selection=True,add_leaf_bones=False,bake_anim_use_all_actions=False,bake_anim_use_nla_strips=True,axis_forward='-Z',axis_up='Y')
for tr in arm.animation_data.nla_tracks:tr.mute=True
for bone in arm.pose.bones:bone.rotation_euler=(0,0,0);bone.location=(0,0,0)
scene.frame_set(1);bpy.ops.wm.save_as_mainfile(filepath=D+'/mira.blend')

