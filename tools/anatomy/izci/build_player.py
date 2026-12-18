import bpy, math, os
from mathutils import Vector
from math import pi,sin,cos
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(n,c,metal=0,rough=.7):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 return m
skin=mat('Skin — warm rose',(.34,.17,.10));skin2=mat('Skin — dark tint',(.23,.10,.057));ink=mat('Ink — walnut',(.025,.013,.012));hair=mat('Hair — chestnut',(.019,.015,.013));hairlight=mat('Hair — copper highlight',(.046,.033,.021));white=mat('Eye sclera',(.70,.54,.43),rough=.42);iris=mat('Iris — bluegrey',(.17,.092,.041),rough=.3);lip=mat('Lip — brick',(.34,.12,.10));coat=mat('Coat — navy waxed sailcloth',(.062,.079,.065));coat2=mat('Coat — lapel blue',(.108,.131,.101));bronze=mat('Burnished brass',(.37,.24,.114),.78,.36);linen=mat('Undershirt — salt linen',(.59,.43,.29));leather=mat('Belt — cordovan',(.118,.043,.024));boots=mat('Boots — earthy leather',(.050,.027,.021));pants=mat('Trousers — peat',(.079,.070,.063));red=mat('Scarf — iron oxide',(.163,.067,.049));silver=mat('Dagger — steel',(.43,.48,.52),.8,.32)
ad=bpy.data.armatures.new('Veyr deform bones');arm=bpy.data.objects.new('Veyr Scout | Veyr rig',ad);bpy.context.collection.objects.link(arm);bpy.context.view_layer.objects.active=arm;arm.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
def bn(n,h,t,p=None):
 b=ad.edit_bones.new(n);b.head=h;b.tail=t
 if p:b.parent=ad.edit_bones[p]
 return b
bn('Hips',(0,0,.93),(0,0,1.04));bn('Spine',(0,0,1.04),(0,0,1.20),'Hips');bn('Chest',(0,0,1.20),(0,0,1.46),'Spine');bn('Neck',(0,0,1.46),(0,0,1.55),'Chest');bn('Head',(0,0,1.55),(0,0,1.76),'Neck');bn('Jaw',(0,-.012,1.587),(0,-.08,1.558),'Head');bn('CoatTail',(0,.075,1.06),(0,.15,.65),'Hips')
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
panel('Short split skirt L',[(.14,-.075,1.00),(.04,-.095,.99),(.03,-.095,.86),(.17,-.064,.836)],coat,'CoatTail')
panel('Short split skirt R',[(-.04,-.095,.99),(-.14,-.075,1.00),(-.17,-.064,.836),(-.03,-.095,.86)],coat,'CoatTail')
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
# One continuous authored skin of face, ear and neck from MakeHuman hm08.
from collections import defaultdict
from mathutils.bvhtree import BVHTree
from math import exp
from random import Random
rng=Random(91)
origin=[]
uv=[]
groups=defaultdict(list)
label=''
src=os.path.join(D,'sources')
with open(os.path.join(src,'base.obj'),encoding='utf-8') as f:
 for line in f:
  p=line.split()
  if not p:continue
  if p[0]=='v':origin.append(Vector(map(float,p[1:4])))
  elif p[0]=='vt':uv.append(tuple(map(float,p[1:3])))
  elif p[0]=='g':label=p[1]
  elif p[0]=='f':groups[label].append([(int(q.split('/')[0])-1,int(q.split('/')[1])-1) for q in p[1:]])
positions=[v.copy() for v in origin]
for file,amount in [('caucasian-male-young.target',.70),('african-male-young.target',.30)]:
 with open(os.path.join(src,file),encoding='utf-8') as f:
  for row in f:
   v=row.split()
   if len(v)==4 and v[0].isdigit():positions[int(v[0])]+=Vector(map(float,v[1:4]))*amount
# Adult mesh normalized to the supplied actor rig (Blender -Y forward, glTF +Z forward).
def tx(v):
 x,y,z=v
 return Vector((x*.100,-(z-.40)*.096,(y+8.4488)*.104-.084))
def extracted(label,source_faces,material,picker=None,scale_out=0,smoothed=False):
 raw=sorted({i for face in source_faces for i,_ in face});ids={i:j for j,i in enumerate(raw)}
 vertices=[tx(positions[i]) for i in raw]
 if label.startswith('İzci'):
  for w in vertices:
   a=max(0.,min(1.,(1.548-w.z)/.085))
   w.x*=1.-a*.62
   w.y=w.y*(1-a*.27)-.003*a
   w.z-=a*.039
 if scale_out:
  for j,w in enumerate(vertices):
   off=Vector((w.x, w.y+.004,(w.z-1.67)*.77)).normalized()
   vertices[j]+=off*scale_out+Vector((0,0,.001))
 bone='Head' if label!='Oral lining' else 'Jaw'
 o=mesh(label,vertices,[tuple(ids[k] for k,_ in face) for face in source_faces],material,bone,True)
 channel=o.data.uv_layers.new(name='MakeHuman hm08 UV')
 for poly,source_face in zip(o.data.polygons,source_faces):
  for loop,(_,u) in zip(poly.loop_indices,source_face):channel.data[loop].uv=uv[u]
 if picker:picker(o,raw)
 if smoothed:
  bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
  ss=o.modifiers.new('Continuous facial contours','SUBSURF');ss.levels=1;ss.render_levels=1
  bpy.ops.object.modifier_apply(modifier=ss.name);o.select_set(False)
 return o
def sat(x):return min(1,max(0,x))
def sm(x):x=sat(x);return x*x*(3-2*x)
def patch(x,y,ax,ay,sx,sy):return exp(-((x-ax)/sx)**2-((y-ay)/sy)**2)
skin.diffuse_color=(.51,.302,.204,1)
st=skin.node_tree.nodes.get('Principled BSDF');st.inputs['Base Color'].default_value=(.51,.302,.204,1);st.inputs['Roughness'].default_value=.54
attr=skin.node_tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Pigment';skin.node_tree.links.new(attr.outputs['Color'],st.inputs['Base Color'])
def actual_skin(o,raw):
 c=o.data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
 o.data.color_attributes.active_color=c
 jaw=o.vertex_groups.new(name='Jaw');neck=o.vertex_groups.new(name='Neck');head=o.vertex_groups['Head']
 for j,i in enumerate(raw):
  x,y,z=origin[i]
  jx=abs(x)
  yy=tx(positions[i]).z
  front=sm((z-.63)*1.0)
  nose=patch(x,y,0,7.05,.19,.24)*front
  cheeks=patch(jx,y,.40,7.03,.22,.19)*front
  eyes=patch(jx,y,.32,7.29,.24,.19)*front
  lips=patch(x,y,0,6.75,.25,.070)*sm((z-1.22)*4)
  beard=patch(jx,y,.17,6.52,.46,.31)*front
  scar=patch(x,y,-.491,7.02,.021,.16)*front*.17
  warm=nose*.15+cheeks*.07
  grey=beard*.15+eyes*.13
  n=(rng.random()-.5)*.042+(sin(x*29.5)*sin(y*18.6)*.013+sin(z*40.7-y*15.5)*.011)
  col=(.494+warm+n-grey*.72-lips*.05+scar,.284+warm*.12+n-grey*.83-lips*.12+scar*.46,.187+warm*.045+n-grey*.65-lips*.055+scar*.28,1)
  c.data[j].color=tuple(max(.015,min(1,v)) for v in col)
  # Blend across cut neck and weight the chin/lower lip, never upper cheek.
  jw=.78*sm((6.76-y)*4.0)*sm((z-.57)*1.85)*sm((yy-1.49)*20.)
  nw=sm((1.555-yy)/.084)*(1-jw)
  for g,w in [(jaw,jw),(neck,nw),(head,1-jw-nw)]:g.add([j],w,'REPLACE')
head_faces=[f for f in groups['body'] if all(origin[i].y>5.70 and abs(origin[i].x)<1.40 for i,_ in f)]
face=extracted('İzci • continuous hm08 face, ears and neck',head_faces,skin,actual_skin,smoothed=True)
# Use validated helper eye positions and keep iris at true eye scale behind the eyelid aperture.
sclera=mat('Eye — warm sclera',(.50,.405,.342),0,.28)
irisOuter=mat('Eye — umber limbus',(.069,.046,.026),0,.34)
irisMid=mat('Eye — hazel amber',(.174,.096,.035),0,.41)
irisInner=mat('Eye — green brown ring',(.089,.082,.034),0,.33)
pupil=mat('Eye — pupil black',(.006,.006,.005),0,.18)
for g in ['helper-l-eye','helper-r-eye']:
 o=extracted(g,groups[g],sclera,smoothed=True)
 used=sorted({i for f in groups[g] for i,_ in f})
 vs=[tx(positions[i]) for i in used]
 eye=sum(vs,Vector((0,0,0)))/len(vs);radY=max(eye.y-w.y for w in vs)
 ep=(eye.x,eye.y-radY-.00165,eye.z)
 # Contiguous curved iris discs over anatomical sclera, not a protruding sphere of white.
 rings=[(.001,.0004),(.00305,.00018),(.0047,-.00034),(.0056,-.00076),(.0065,-.00130)]
 vert=[(ep[0],ep[1]-.00062,ep[2])]
 for r,y in rings:
  for k in range(32):
   a=k*2*pi/32;vert.append((ep[0]+cos(a)*r,ep[1]+y,ep[2]+sin(a)*r))
 fs=[(0,1+k,1+(k+1)%32) for k in range(32)]
 for j in range(len(rings)-1):
  k0=1+j*32
  fs+= [(k0+k,k0+32+k,k0+32+(k+1)%32,k0+(k+1)%32) for k in range(32)]
 fs=fs
 disc=mesh('Iris • painted concentric radial rings',vert,fs,pupil,'Head',True)
 for m in [irisInner,irisMid,irisOuter]:disc.data.materials.append(m)
 for polygon in disc.data.polygons:
  ring=polygon.index//32;polygon.material_index=0 if ring<2 else (1 if ring==2 else (2 if ring==3 else 3))
lining=mat('Mouth interior',(.051,.018,.012),0,.54)
extracted('Oral lining',groups['helper-tongue'],lining)
# Integrated tapered crew cut. Geometry follows the adult cranial surface; short sculpted ridges lie on top.
cap_faces=[f for f in head_faces if all(origin[i].y > 7.19+max(origin[i].z-.69,0)*.86+max(0,abs(origin[i].x)-.52)*.67 for i,_ in f)]
hair.diffuse_color=(.040,.026,.019,1)
hair.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.032,.021,.014,1)
extracted('Crew cut • continuous scalp cap',cap_faces,hair,scale_out=.007,smoothed=True)
# Surface ray guides place eyebrows and short stubble texture as actual contact hairs.
verts=[tx(v) for v in positions]
ft=BVHTree.FromPolygons(verts,[tuple(i for i,_ in f) for f in head_faces])
def front(x,z):
 p,n,index,dist=ft.ray_cast(Vector((x,-.22,z)),Vector((0,1,0)),.32)
 return p
for sgn in (-1,1):
 for j in range(23):
  u=j/22;x=sgn*(.016+.037*u);z=1.682+.004+.004*sin(u*pi)-.004*u
  p=front(x,z)
  if p is None:continue
  p.y-=.0012
  q=front(x+sgn*.0043,z+.0026-.0040*u)
  if q is None:continue
  q.y-=.0014
  tube('Eyebrow strand',p,q,.00071,.00027,hair,'Head',5)
# Collar and scarf are cut outside the skin surface, not a ring obscuring the jaw.
torso('Asymmetric collar guard',[(1.461,0,-.005,.063,.073),(1.48,0,-.005,.074,.065),(1.512,0,.010,.064,.052)],coat2,'Chest')
panel('Low scarf tucked end',[(-.051,-.058,1.495),(-.019,-.074,1.478),(.025,-.110,1.364),(-.026,-.107,1.391)],red,'Chest')

ell('Battered outer pauldron',(-.169,.021,1.429),(.099,.092,.065),leather,'UpperArm.R',16,9)
for z in [1.419,1.436,1.451]:
 tube('Pauldron riveted rib',(-.246,-.017,z),(-.123,-.061,z+.008),.008,.006,bronze,'UpperArm.R',8)
# Wide travelling mantle and slanted webbing, absent on the harbour officer.
panel('Mantle frontfall',[(-.170,-.067,1.461),(-.081,-.082,1.493),(-.032,-.113,1.351),(-.076,-.128,1.272),(-.194,-.085,1.376)],red,'Chest')
tube('Crossbody strap',(-.111,-.103,1.40),(.026,-.122,1.156),.015,.016,leather,'Chest',8)
tube('Crossbody strap lower',(.024,-.118,1.157),(.129,-.092,.976),.017,.020,leather,'Hips',8)
ell('Pack shell',(0,.106,1.23),(.117,.078,.171),leather,'Chest',16,10)
ell('Pack flap',(0,.152,1.326),(.116,.041,.066),coat2,'Chest',16,10)
for x in [-.055,.055]:
 tube('Pack cinch',(x,.189,1.321),(x,.184,1.159),.008,.010,bronze,'Chest',8)
# Join and deform
bpy.ops.object.select_all(action='DESELECT')
for o in objs:o.select_set(True)
bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);bpy.ops.object.join()
body=bpy.context.object;body.name='Veyr Scout | wearable character';body.parent=arm;mod=body.modifiers.new('Skeletal skin','ARMATURE');mod.object=arm
scene=bpy.context.scene;scene.render.fps=30;arm.show_in_front=True
def pose(fr,rots,offset=(0,0,0)):
 for b in arm.pose.bones:
  b.rotation_mode='XYZ';b.rotation_euler=tuple(math.radians(v) for v in rots.get(b.name,(0,0,0)));b.location=offset if b.name=='Hips' else (0,0,0)
  b.keyframe_insert(data_path='rotation_euler',frame=fr,group=b.name)
  if b.name=='Hips':b.keyframe_insert(data_path='location',frame=fr,group=b.name)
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
scene.frame_start=1;scene.frame_end=73
for tr in arm.animation_data.nla_tracks:tr.mute=False
bpy.ops.object.select_all(action='DESELECT');arm.select_set(True);body.select_set(True);bpy.context.view_layer.objects.active=arm
# Export first; keep editable NLA tracks muted in the authoring scene to avoid simultaneous blends.
bpy.ops.export_scene.gltf(export_vertex_color='ACTIVE',filepath=D+'/player.glb',export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS')
bpy.ops.export_scene.fbx(filepath=D+'/player.fbx',use_selection=True,add_leaf_bones=False,bake_anim_use_all_actions=False,bake_anim_use_nla_strips=True,axis_forward='-Z',axis_up='Y')
for tr in arm.animation_data.nla_tracks:tr.mute=True
for bone in arm.pose.bones:bone.rotation_euler=(0,0,0);bone.location=(0,0,0)
scene.frame_set(1);bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=D+'/player.blend')

