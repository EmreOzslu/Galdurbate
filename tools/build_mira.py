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
 ell('Shoulder round',(s*.168,.009,1.405),(.070,.071,.090),coat,u)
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
ell('Neck',(0,.013,1.50),(.043,.043,.072),skin,'Neck',18,11)
torso('Scarf ring',[(1.48,0,.008,.063,.060),(1.50,0,.009,.066,.058),(1.522,0,.01,.053,.048)],red,'Neck')
panel('Scarf tucked end',[(-.052,-.058,1.497),(-.023,-.074,1.489),(.026,-.107,1.365),(-.020,-.105,1.386)],red,'Chest')
ell('Head cranium',(0,.006,1.657),(.087,.073,.110),skin,'Head',24,16)
ell('Lower sculpted face',(0,-.032,1.615),(.064,.043,.068),skin,'Head',24,14)
ell('Chin',(0,-.054,1.57),(.029,.019,.025),skin,'Jaw',14,9)
for s in [-1,1]:
 ell('Cheek',(s*.043,-.044,1.628),(.031,.027,.030),skin,'Head',14,10)
 ell('Ear',(s*.084,.004,1.646),(.017,.020,.029),skin,'Head',14,9)
 ell('Ear inner',(s*.092,-.009,1.649),(.007,.011,.016),skin2,'Head',10,7)
 ell('Ear stud',(s*.092,-.009,1.625),(.006,.005,.005),bronze,'Head',10,7)
 lid='Lid.L' if s>0 else 'Lid.R'; brow='Brow.L' if s>0 else 'Brow.R'
 ell('Moving eyelid',(s*.032,-.078,1.662),(.020,.004,.0038),skin,lid,14,8)
 ell('Eye edge',(s*.032,-.067,1.654),(.023,.009,.009),skin2,'Head',16,9)
 ell('Eye sclera',(s*.032,-.071,1.653),(.018,.007,.006),white,'Head',16,9)
 ell('Grey iris',(s*.032,-.077,1.653),(.008,.003,.007),iris,'Head',14,9);ell('Pupil',(s*.032,-.079,1.653),(.003,.0014,.004),ink,'Head',10,7)
 tube('Brow',(s*.015,-.071,1.668),(s*.050,-.060,1.674),.004,.002,ink,brow,8)
ell('Nasal bridge',(0,-.068,1.639),(.014,.018,.026),skin,'Head',16,10);ell('Nose tip',(0,-.083,1.626),(.017,.013,.011),skin,'Head',18,11)
ell('Lip crease',(0,-.075,1.599),(.025,.004,.003),ink,'Head',18,10)
ell('Upper lip',(0,-.076,1.603),(.025,.008,.0045),lip,'Head',18,10);ell('Lower lip',(0,-.076,1.597),(.023,.007,.004),lip,'Jaw',18,10)
ell('Hair crown',(0,.021,1.717),(.093,.080,.066),hair,'Head',20,12);ell('Hair back',(0,.046,1.663),(.088,.058,.100),hair,'Head',20,12)
for s in [-1,1]:
 for i in range(5):
  a=(s*(.012+i*.01),-.038+i*.004,1.761-i*.003);mid=(s*(.045+i*.008),-.058+i*.004,1.72-i*.004);end=(s*(.069+i*.004),-.024+i*.006,1.659-i*.003)
  tube('Swept hair',a,mid,.014,.012,hairlight if i in (1,4) else hair,'Head',8);tube('Fine lock',mid,end,.012,.002,hair,'Head',8)
for i in range(7):ell('Braided coil',((-.011 if i%2 else .011),.069+i*.003,1.601-i*.018),(.026-i*.002,.024-i*.001,.022),hair if i%2 else hairlight,'Head',10,8)
ell('Braid tie',(0,.087,1.48),(.017,.017,.009),red,'Head')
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
bpy.ops.object.select_all(action='DESELECT');arm.select_set(True);body.select_set(True);bpy.context.view_layer.objects.active=arm
# Export first; keep editable NLA tracks muted in the authoring scene to avoid simultaneous blends.
bpy.ops.export_scene.gltf(filepath=D+'/mira.glb',export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS')
bpy.ops.export_scene.fbx(filepath=D+'/mira.fbx',use_selection=True,add_leaf_bones=False,bake_anim_use_all_actions=False,bake_anim_use_nla_strips=True,axis_forward='-Z',axis_up='Y')
for tr in arm.animation_data.nla_tracks:tr.mute=True
for bone in arm.pose.bones:bone.rotation_euler=(0,0,0);bone.location=(0,0,0)
scene.frame_set(1);bpy.ops.wm.save_as_mainfile(filepath=D+'/mira.blend')

