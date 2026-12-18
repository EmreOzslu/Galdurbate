import bpy,bmesh,math,os,sys
from mathutils import Vector
from math import pi,cos,sin
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(D,'prior.glb'))
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
orig=next(o for o in bpy.context.scene.objects if (o.type=='MESH' and any(m and 'Coat — navy' in m.name for m in o.data.materials)))
for o in list(bpy.context.scene.objects):
 if o.name.startswith('Icosphere'):bpy.data.objects.remove(o,do_unlink=True)
for ac in bpy.data.actions:ac.name=ac.name.split('_')[0]
for tr in rig.animation_data.nla_tracks:
 tr.name=tr.strips[0].action.name
 for st in tr.strips:st.name=st.action.name
# Preserve the anatomy, boot, belt, warm accents, hair and facial identifiers; carve only the old coat.
bm=bmesh.new();bm.from_mesh(orig.data)
def distance_segment(p,coords):
 a,b=(Vector(c) for c in coords)
 d=b-a
 return (p-(a+d*max(0,min(1,(p-a).dot(d)/d.length_squared)))).length
old_strap=(((-.111,-.103,1.40),(.026,-.122,1.156)),((.024,-.118,1.157),(.129,-.092,.976)))
remove=[]
for f in bm.faces:
 m=orig.data.materials[f.material_index].name;p=f.calc_center_median()
 if (m.startswith('Skin') and 1.32<p.z<1.492) or m.startswith(('Coat —','Undershirt','Scarf')) or (m.startswith('Belt —') and 1.01<p.z<1.44 and min(distance_segment(p,seg) for seg in old_strap)<.052) or (m.startswith(('Burnished brass','Belt —')) and (p.z>1.066 and (p.z<1.56 or abs(p.x)<.017))):
  remove.append(f)
bmesh.ops.delete(bm,geom=remove,context='FACES');bm.to_mesh(orig.data);bm.free()
def mat(n,c,rough,metal=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 return m
cloth=mat('Ochre oilskin with woven grid',(.107,.065,.027),.63)
fold=mat('Tarred dark sea-green lapels',(.033,.053,.036),.74)
welt=mat('Deep waxed sailcloth seam',(.027,.017,.009),.79)
hem=mat('Dull antique-brass thread',(.29,.164,.050),.56,.22)
red=mat('Sea-blue scarf lining',(.029,.112,.094),.85)
btn=mat('Oxidized cast toggles',(.22,.113,.038),.45,.65)
vs=[];fac=[];weights=[];mi=[]
def vert(xyz,w):
 vs.append(tuple(xyz));weights.append(w);return len(vs)-1
def face(f,m=0):fac.append(tuple(f));mi.append(m)
def skin(z):
 h=max(0,min(1,(1.17-z)/.15));c=max(0,min(1,(z-1.045)/.14));m=max(0,1-h-c)
 u=h+c+m
 return {'Hips':h/u,'Chest':c/u,'Spine':m/u}
def solid(points,mat,bind,depth=.004):
 a=[vert(p,bind) for p in points]; b=[vert((x,y+depth,z),bind) for x,y,z in points];face(a,mat);face(b[::-1],mat)
 for k in range(len(a)):j=(k+1)%len(a);face((a[k],b[k],b[j],a[j]),mat)
def tube(A,B,r,m,w,n=7):
 A,B=Vector(A),Vector(B);direction=(B-A).normalized()
 if direction.length<.001:return
 t=direction.cross(Vector((0,1,0)))
 if t.length<.001:t=direction.cross(Vector((1,0,0)))
 t.normalize();f=direction.cross(t)
 rows=[]
 for P in (A,B):
  rows.append([vert(P+(cos(2*pi*i/n)*t+sin(2*pi*i/n)*f)*r,w) for i in range(n)])
 for i in range(n):j=(i+1)%n;face((rows[0][i],rows[0][j],rows[1][j],rows[1][i]),m)
# Collar-down coat panels; sleeve openings share vertices with the torso, no separate shoulder spheres.
angles=48
rows_data=[(.802,.185,.122,.016),(.833,.184,.118,.016),(.889,.174,.113,.015),(.947,.174,.112,.011),(1.025,.137,.091,.008),(1.115,.136,.092,.008),(1.188,.150,.096,.006),(1.225,.158,.097,.006),(1.267,.168,.098,.005),(1.311,.172,.097,.007),(1.354,.172,.094,.010),(1.391,.168,.086,.011),(1.424,.149,.072,.012),(1.452,.093,.060,.010),(1.468,.057,.049,.006)]
r=[]
for j,(z,rx,ry,cy) in enumerate(rows_data):
 row=[]
 for i in range(angles):
  a=2*pi*i/angles;shake=.0022*sin(7*a+j*.51)+.001*sin(11*a+j)
  x=(rx+shake)*cos(a);y=cy+(ry+shake)*sin(a);w=skin(z)
  # Subtle skirt slit and flexible tails; mid-torso remains shared.
  if j<4 and sin(a)<-.92:
   y+=.026*(1-j/4);x+=.011*(1 if x>=0 else -1)*(1-j/4)
  if j<4:w={'CoatTail':max(0,1-j/4),'Hips':min(1,j/4)}
  row.append(vert((x,y,z),w))
 r.append(row)
low,high,half=7,12,4
def ringnear(i,c):return ((i-c+angles//2)%angles)-angles//2
for j in range(len(r)-1):
 for i in range(angles):
  n=(i+1)%angles
  if low<=j<high and any(-half<=ringnear(i,c)<half for c in [0,24]):continue
  if j<2 and i in [35,36]:continue
  face((r[j][i],r[j][n],r[j+1][n],r[j+1][i]),0)
def loop_at(c):
 ids=[]
 k=lambda i: (c+i)%angles
 ids +=[r[low][k(i)] for i in range(-half,half)]
 ids +=[r[j][k(half)] for j in range(low,high)]
 ids +=[r[high][k(i)] for i in range(half,-half,-1)]
 ids +=[r[j][k(-half)] for j in range(high,low,-1)]
 return ids
for c,side,sgn in [(0,'L',1),(24,'R',-1)]:
 old=loop_at(c);n=len(old);C=sum((Vector(vs[i]) for i in old),Vector())/n
 U=Vector((sgn*.965,0,-.261));V=Vector((0,1,0))
 # Derive sleeve seam vertex order from existing opening, then regularize the angular spacing.
 raw=[math.atan2((vs[i][2]-C.z)*.65,(Vector(vs[i])-C).dot(V)) for i in old]
 def diff(a,b):return (b-a+pi)%(2*pi)-pi
 step=2*pi/n*(1 if sum(diff(raw[i],raw[(i+1)%n]) for i in range(n))>0 else -1)
 for i in old:weights[i]={'Chest':.78,'Collar.'+side:.15,'UpperArm.'+side:.07}
 for k,(x,y,z,ru,rv,A,F) in enumerate([(0.180,.008,1.382,.062,.064,.48,.0),(.197,.008,1.327,.051,.057,.83,.0),(.213,.007,1.260,.046,.050,1.,.0),(.229,.005,1.193,.046,.043,.68,.32),(.235,.002,1.160,.042,.043,.43,.57),(.240,-.001,1.125,.040,.040,.12,.88),(.246,-.008,1.084,.038,.036,0,1),(.25,-.016,1.031,.032,.033,0,1),(.254,-.021,.989,.030,.032,0,1),(.254,-.025,.967,.033,.034,0,1)]):
  rr=[]
  for i,a in enumerate(raw):
   a=a+diff(a,raw[0]+i*step)*min(1,(k+1)/4)
   crease=(.0018*sin(a*3+k*.9)+.001*sin(a*5-k*.73))*(1 if k in (3,4,5,7,8) else .7)
   p=Vector((sgn*x,y,z))+(ru+crease)*sin(a)*U+(rv+crease)*cos(a)*V
   if k==0:p=p.lerp(Vector(vs[old[i]]),.36)
   rr.append(vert(p,{'UpperArm.'+side:A,'Forearm.'+side:F,'Chest':max(0,1-A-F)}))
  for i in range(n):q=(i+1)%n;face((old[i],old[q],rr[q],rr[i]),1 if k==9 else 0)
  if k in (1,8,9):
   for i in range(n):tube(vs[rr[i]],vs[rr[(i+1)%n]],.0016,2,weights[rr[i]],5)
  old=rr
 face(old,1)
# Contiguous inner collar, overlapping lapel closure (seam and stitch cutting separate highlights).
def collar(z,rx,ry):
 return [vert((rx*cos(2*pi*i/angles),.006+ry*sin(2*pi*i/angles),z-.014*max(0,-sin(2*pi*i/angles))),{'Chest':.13,'Neck':.87}) for i in range(angles)]
pr=r[-1]
for z,rx,ry,m in [(1.489,.087,.074,1),(1.509,.086,.075,0),(1.525,.084,.076,1),(1.534,.083,.075,2),(1.534,.079,.071,3),(1.515,.078,.071,3)]:
 rr=collar(z,rx,ry)
 for i in range(angles):j=(i+1)%angles;face((pr[i],pr[j],rr[j],rr[i]),m)
 pr=rr
for s in [-1,1]:
 poly=[(s*.046,-.045,1.508),(s*.103,-.062,1.434),(s*.078,-.089,1.356),(s*.035,-.108,1.277),(s*.019,-.108,1.280),(s*.039,-.101,1.386)]
 solid(poly,1,{'Chest':1})
 for a,b in zip(poly,poly[1:]+poly[:1]):
  tube(a,b,.0018,2,{'Chest':1})
  aa,bb=Vector(a),Vector(b);count=max(1,round((aa-bb).length/.009))
  for i in range(count):
   p=aa.lerp(bb,i/count);q=aa.lerp(bb,min(1,(i+.35)/count));p.y-=.002;q.y-=.002;tube(p,q,.00055,3,{'Chest':1},4)
 poly=[(s*.065,-.093,1.128),(s*.120,-.067,1.117),(s*.115,-.077,1.092),(s*.062,-.099,1.103)]
 solid(poly,1,{'Chest':.25,'Spine':.75})
 for a,b in zip(poly,poly[1:]+poly[:1]):tube(a,b,.0015,2,{'Chest':.25,'Spine':.75})
for j in range(6):
 z=1.052+j*.037;y=-.091-.004*j
 tube((-.012,y,z),(.014,y,z),.0038,5,skin(z),12)
 tube((-.031,y+.002,z),(-.013,y-.001,z),.0014,2,skin(z))
 tube((.015,y-.001,z),(.033,y+.004,z),.0014,2,skin(z))
# The yoke is a sewn-in seam on the existing mesh, not a floating panel.
# This preserves uninterrupted back silhouette when the shoulder rolls in Talk.
for arc in ((2,23),(25,46)):
 for i in range(*arc):
  v1,v2=r[10][i],r[10][i+1]
  aa,bb=Vector(vs[v1]),Vector(vs[v2]);aa.y+=.001;bb.y+=.001
  if aa.y>.032 and bb.y>.032:tube(aa,bb,.00085,2,weights[v1],5)
# Visible continuous hand-tailored gores, no hard solder-like marking.
for sign in [-1,1]:
 for j in range(2,len(r)-2):
  ia=31 if sign<0 else 41
  v1,v2=r[j][ia],r[j+1][ia]
  a,b=Vector(vs[v1]),Vector(vs[v2]);a.y-=.001;b.y-=.001
  tube(a,b,.0014,2,weights[v1],5)
me=bpy.data.meshes.new('Continuous armhole and coat weave');me.from_pydata(vs,[],fac);me.update()
for m in [cloth,fold,welt,hem,red,btn]:me.materials.append(m)
o=bpy.data.objects.new('Izci tailored oilskin | moving shared armholes',me);bpy.context.collection.objects.link(o)
for f,i in zip(me.polygons,mi):f.material_index=i;f.use_smooth=(i!=3 and i!=5)
bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
for n in {n for w in weights for n in w}:
 g=o.vertex_groups.new(name=n)
 for i,w in enumerate(weights):
  if w.get(n,0)>0:g.add([i],w[n],'REPLACE')
o.parent=rig;arm=o.modifiers.new('Shared deformation through shoulder and elbow','ARMATURE');arm.object=rig
# Original procedural rain-waxed fabric: a packed seamless tile, no third party inputs.
from array import array
n=96; image=bpy.data.images.new('Rainwax textile',width=n,height=n,alpha=True)
pixels=array('f')
for y in range(n):
 for x in range(n):
  u,v=x/n,y/n
  weave=.012*sin(2*pi*u*12)+.008*cos(2*pi*v*12)+.008*cos(2*pi*(u+v)*24)
  patina=.009*sin(2*pi*(u+v))+.004*cos(2*pi*u*3)*sin(2*pi*v*3)
  col=(.345+weave+patina,.248+weave+patina,.126+weave*.64+patina)
  pixels.extend([*col,1])
image.pixels.foreach_set(pixels);image.pack()
nd=cloth.node_tree.nodes;tex=nd.new('ShaderNodeTexImage');tex.image=image
cloth.node_tree.links.new(tex.outputs['Color'],nd.get('Principled BSDF').inputs['Base Color'])
uv=me.uv_layers.new(name='Tailor weave atlas')
for poly in me.polygons:
 nx,ny,nz=map(abs,poly.normal)
 for li in poly.loop_indices:
  a,b,c=me.vertices[me.loops[li].vertex_index].co
  u,v=((a,b) if nz>.75 else (a,c) if ny>nx else (b,c))
  uv.data[li].uv=(u*2.4,v*2.4)
bpy.ops.object.select_all(action='DESELECT')
for x in bpy.context.scene.objects:
 if x.type in ('ARMATURE','MESH'):x.select_set(True)
bpy.context.view_layer.objects.active=rig
for tr in rig.animation_data.nla_tracks:tr.mute=False
bpy.ops.export_scene.gltf(filepath=D+'/izci-waxed-coat.glb',export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_image_format='AUTO')
for tr in rig.animation_data.nla_tracks:tr.mute=True
for b in rig.pose.bones:b.matrix_basis.identity()
bpy.context.scene.frame_set(1)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=D+'/izci-waxed-coat.blend')
print('COAT BUILT',len(vs),len(fac),len(rig.data.bones),[(tr.name) for tr in rig.animation_data.nla_tracks])

