import bpy, math, random, os
from mathutils import Vector
from math import sin,cos,pi
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(633)
groups={}
def mat(name,col,rough=.65,metal=0,emit=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emit:p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=emit
 return m
boards=[mat('Pitched wet oak',(.095,.057,.032),.47),mat('Salt oak',(.126,.089,.053),.55),mat('Smoked teak',(.064,.049,.034),.48),mat('Edge repaired timber',(.153,.095,.059),.53)]
dark=mat('Tarred dark wood',(.039,.029,.024),.59); iron=mat('Blackened salt iron',(.055,.068,.067),.42,.78)
brass=mat('Seaworn amber brass',(.41,.205,.071),.36,.73); brasslight=mat('Amber highlights',(.56,.31,.091),.42,.51)
canvas=mat('Stained sailcloth',(.40,.304,.174),.83); paper=mat('Tallow map parchment',(.64,.494,.252),.81)
ink=mat('Copperplate ink',(.043,.040,.028),.74); teal=mat('Oxidized petrol enamel',(.04,.138,.129),.63,.31)
red=mat('Vermilion route',(.31,.060,.023),.75);glass=mat('Rain slate glass',(.052,.119,.162),.23,.12,.28)
e=mat('Vapor lamp diffuser',(.99,.43,.082),.29,.0,4.8); water=mat('Water rim #15252f',(.023,.081,.098),.39,.15)
def countobj(o,m,tag):
 o.data.materials.append(m);key=tag
 groups.setdefault(key,[]).append(o);o.name=tag;return o
def box(pos,dim,m,tag='shell',r=0,rot=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.scale=dim;o.rotation_euler.z=rot
 if r:
  bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
  mod=o.modifiers.new('worn edge','BEVEL');mod.width=r;mod.segments=1
  mod=o.modifiers.new('panel normals','WEIGHTED_NORMAL');mod.keep_sharp=True
  for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
 return countobj(o,m,tag)
def rod(a,b,r,m,tag='fittings',vn=10):
 A,B=Vector(a),Vector(b);d=B-A
 if d.length<.0001:return
 bpy.ops.mesh.primitive_cylinder_add(vertices=vn,radius=r,depth=d.length,location=(A+B)/2)
 o=bpy.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
 for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
 return countobj(o,m,tag)
def tor(pos,r,d,m,tag='fittings',plane='xy',s=24):
 bpy.ops.mesh.primitive_torus_add(major_segments=s,minor_segments=6,location=pos,major_radius=r,minor_radius=d)
 o=bpy.context.object
 if plane=='xz':o.rotation_euler.x=pi/2
 if plane=='yz':o.rotation_euler.y=pi/2
 for p in o.data.polygons:p.use_smooth=True
 return countobj(o,m,tag)
def panelgrid(verts,faces,m,tag):
 d=bpy.data.meshes.new(tag);d.from_pydata(verts,[],faces);d.update()
 o=bpy.data.objects.new(tag,d);bpy.context.collection.objects.link(o);return countobj(o,m,tag)
# Floor, threshold and replaceable deck plugs.
box((0,0,-.09),(3.68,4.0,.14),dark,'deck',.025)
for i in range(18):
 x=-1.66+i*.195
 seam=rng.uniform(-1.1,1.1)
 for lo,hi in [(-1.88,seam-.009),(seam+.009,1.89)]:
  z=rng.uniform(-.004,.003);box((x,(hi+lo)/2,z),(.186,hi-lo,.04),rng.choice(boards),'deck',.005)
 for y in [-1.73,seam-.04,seam+.055,1.73]:
  if -1.9<y<1.9:rod((x,y,.02),(x,y,.026),.011,iron,'deck',7)
box((0,-1.89,.04),(1.24,.16,.07),teal,'portal',.014)
# Back & side planks: window aperture on starboard and a large wall opening at the door.
def side(s):
 for i in range(15):
  z=.105+i*.161
  spans=[(-1.89,1.9)]
  if s>0 and 1.17<z<1.90:spans=[(-1.89,-.48),(.46,1.90)]
  elif s<0 and 1.17<z<1.90:spans=[(-1.89,.34),(.96,1.90)]
  for lo,hi in spans:
   box((s*1.77,(lo+hi)/2,z),(.118,hi-lo-.009,.154),boards[(i+(s>0))%len(boards)],'walls',.004)
def wall(y,gate):
 for i in range(15):
  z=.105+i*.161
  spans=[(-1.76,1.76)]
  if gate and z<2.18:spans=[(-1.76,-.58),(.58,1.76)]
  for lo,hi in spans:
   box(((lo+hi)/2,y,z),(hi-lo-.009,.114,.155),boards[(i+1)%len(boards)],'walls',.004)
side(-1);side(1);wall(1.94,False);wall(-1.94,True)
for y in [-1.9,1.90]:
 for side in (-1,1):
  box((side*1.694,y,1.24),(.115,.115,2.51),dark,'ribs',.014)
for x in [-.60,.60]:
 box((x,-1.858,1.11),(.13,.13,2.18),dark,'portal',.018)
 for z in [.18,.67,1.55,2.05]:
  rod((x,-1.942,z),(x,-1.934,z),.018,brass,'portal')
box((0,-1.863,2.26),(1.34,.17,.19),dark,'portal',.018)
for s in [-1,1]:
 box((s*1.682,0,.15),(.11,3.79,.14),teal,'ribs',.008)
 box((s*1.695,0,2.37),(.13,3.8,.14),dark,'ribs',.01)
 for y in [-1.44,1.18]:
  box((s*1.677,y,1.23),(.146,.18,2.49),dark,'ribs',.013)
  for z in [.4,1.17,2.21]:rod((s*1.595,y,z),(s*1.589,y,z),.019,iron,'ribs',8)
# Above each rib pair: segment of wood, not a solid ceiling.
for y in [-1.46,1.18]:
 vv=[]; ff=[]
 for i in range(17):
  x=-1.74+i*(3.48/16);z=2.25+.48*math.sqrt(max(0,1-(x/1.84)**2))
  vv +=[(x,y-.067,z),(x,y+.067,z),(x,y-.067,z-.115),(x,y+.067,z-.115)]
 for i in range(16):
  k=i*4;n=k+4
  ff += [(k,n,n+2,k+2),(k+1,k+3,n+3,n+1),(k,k+1,n+1,n),(k+2,n+2,n+3,k+3)]
 ff +=[(0,2,3,1),(64,65,67,66)]
 panelgrid(vv,ff,dark,'ribs')
# Cold-sweat windows (true holes in cabin envelope; tinted glazing has full geometry restraints).
for side,yy,ww in [(1,-.01,.99),(-1,.65,.66)]:
 x=side*1.68
 for z in [1.16,1.926]:
  box((x,yy,z),(.17,ww+.09,.095),teal,'windows',.014)
 for y in [yy-ww/2,yy,yy+ww/2]:
  box((x,y,1.54),(.16,.065,.76),iron,'windows',.008)
 box((side*1.756,yy,1.54),(.013,ww-.052,.69),glass,'windows',.002)
 for k in range(32):
  y=yy+rng.uniform(-ww*.44,ww*.44);z=rng.uniform(1.225,1.87);h=rng.uniform(.012,.079)
  rod((side*1.744,y,z),(side*1.744,y+rng.uniform(-.016,.016),z-h),rng.uniform(.0005,.0015),water,'windows',5)
 # Drainage ledge / hand-polished hardware.
 box((side*1.607,yy,1.157),(.292,ww+.071,.042),boards[1],'windows',.008)
 for z in [1.32,1.77]:
  for y in [yy-ww*.39,yy+ww*.39]:rod((side*1.594,y,z),(side*1.588,y,z),.012,brass,'windows',8)
# Navigator's desk keeps a solid readable silhouette at player view height.
for x in [-1.23,.23]:
 for y in [1.05,1.70]:
  box((x,y,.435),(.115,.12,.86),dark,'desk',.013)
for x in [-1.25,.245]:box((x,1.38,.733),(.12,.72,.17),boards[2],'desk',.009)
for y in [1.00,1.77]:
 box((-.50,y,.752),(1.55,.10,.146),boards[2],'desk',.011)
for i in range(6):box((-.505,1.015+i*.153,.887),(1.68,.151,.09),boards[i%3],'desk',.009)
box((-.49,.965,.742),(1.17,.073,.125),teal,'desk',.012)
for x in [-.90,-.49,-.08]:box((x,.923,.745),(.36,.035,.094),boards[1],'desk',.008);tor((x,.897,.745),.033,.007,brass,'desk','xz',16)
for i in range(6):
 x=-1.24+i*.29;rod((x,.94,.855),(x,.933,.855),.012,brass,'desk',7)
# Hand-charted tidal map with terrain contours, rhumb lines and braided route.
x0,x1,y0,y1,z=-1.19,-.26,1.116,1.685,.939
poly=[(x0,y0,z),(x1-.017,y0+.013,z+.002),(x1,y1,z),(x0+.016,y1+.012,z+.006)]
panelgrid(poly,[(0,1,2,3)],paper,'chart')
for i in range(7):
 y=y0+.061+i*.076;rod((x0+.034,y,z+.002),(x1-.035,y,z+.002),.0007,teal,'chart',5)
for i in range(9):
 x=x0+.069+i*.10;rod((x,y0+.035,z+.003),(x,y1-.032,z+.003),.0007,teal,'chart',5)
for lx,ly,R,phase in [(-.902,1.505,.126,0),(-.566,1.357,.116,2.8),(-.436,1.538,.063,3.9)]:
 for ring in [.032,.065,.096,R]:
  if ring>R:continue
  pts=[(lx+ring*cos(i*pi/12)*(1+.19*sin(i*pi/4+phase)),ly+ring*.75*sin(i*pi/12)*(1+.15*cos(i*pi/6+phase)),z+.005) for i in range(25)]
  for j in range(24):rod(pts[j],pts[j+1],.0016,ink,'chart',5)
path=[(-1.13,1.211),(-1.015,1.269),(-.91,1.285),(-.75,1.409),(-.632,1.493),(-.53,1.621),(-.327,1.64)]
for k in range(len(path)-1):
 a,b=path[k:k+2];rod((*a,z+.006),(*b,z+.006),.0038,red,'chart',6)
 tor((*a,z+.006),.013,.0028,red,'chart','xy',12)
for x in [x0+.029,x1-.031]:
 for y in [y0+.032,y1-.031]:rod((x,y,z),(x,y,z+.015),.022,brass,'chart',10)
# Divider, metal loupe and folded canvas on desk.
for a,b in [((-.16,1.27,.945),(.03,1.52,.955)),((-.09,1.29,.945),(.03,1.52,.955))]:rod(a,b,.008,iron,'chart',8)
tor((.035,1.521,.951),.025,.005,brass,'chart','xy',16)
box((.104,1.67,.951),(.24,.17,.036),canvas,'chart',.008,rot=-.19)
box((.101,1.673,.972),(.22,.124,.017),paper,'chart',.005,rot=.085)
# Anchor object for live interaction: amber valve + scale, left/back.
rx,ry,rz=-.95,1.20,1.18
box((rx,ry+.552,1.182),(.37,.245,.677),teal,'regulator',.018)
box((rx,ry+.422,1.30),(.326,.022,.35),iron,'regulator',.012)
for x in [rx-.139,rx+.139]:
 for z in [1.15,1.44]:rod((x,ry+.398,z),(x,ry+.415,z),.013,brass,'regulator',8)
cy=ry+.389;tor((rx,cy,1.323),.111,.015,brass,'regulator','xz')
rod((rx,cy-.003,1.323),(rx,cy+.028,1.323),.105,ink,'regulator',32)
for i in range(9):
 a=(-.85+i*.212)*pi
 rod((rx+.080*cos(a),cy-.019,1.323+.080*sin(a)),(rx+.096*cos(a),cy-.019,1.323+.096*sin(a)),.003,brasslight,'regulator',6)
rod((rx,cy-.023,1.322),(rx+.055,cy-.023,1.371),.005,e,'regulator',8)
rod((rx,ry+.32,rz-.08),(rx,ry+.458,rz-.08),.035,brass,'regulator')
tor((rx,ry+.29,rz-.08),.116,.014,brass,'regulator','xz',28)
for i in range(5):
 a=i*2*pi/5
 rod((rx,ry+.29,rz-.08),(rx+.111*cos(a),ry+.29,rz-.08+.111*sin(a)),.008,brass,'regulator')
for a,b in [((rx-.172,1.75,1.12),(-1.48,1.77,1.12)),((-1.48,1.77,1.12),(-1.48,1.77,.43)),((rx+.17,1.75,1.10),(-.31,1.75,1.10)),((-.31,1.75,1.10),(-.31,1.75,.38))]:rod(a,b,.025,iron,'regulator',14)
# Bench, wall rack and one carved mooring coil.
for x in [.93,1.48]:
 for y in [-1.40,-.58]:
  box((x,y,.22),(.086,.10,.435),dark,'bench',.012)
for k in range(4):box((.88+k*.20,-.99,.47),(.194,1.02,.092),boards[k%4],'bench',.014)
for y in [-1.52,-.56]:box((1.25,y,.345),(.66,.085,.088),teal,'bench',.01)
for z in [1.08,1.31,1.54]:box((1.551,-1.32,z),(.23,.69,.048),dark,'bench',.006)
for i in range(10):
 x=1.22+.18*cos(i*.61);y=-1.37+.19*sin(i*.61)
 tor((x,y,.546+i*.004),.136,.009,canvas,'bench','xy',18)
# Lanterns and floor rim lighting fixtures; emissive nodes included, runtime supplies illuminants.
for x,y,z in [(-1.55,1.37,1.87),(.55,1.82,1.79),(1.51,.99,1.86)]:
 rod((x,y,z+.14),(x,y,z+.25),.011,iron,'lamps',8)
 for zz in [z-.068,z+.088]:tor((x,y,zz),.059,.009,brass,'lamps','xy',16)
 rod((x,y,z-.063),(x,y,z+.083),.049,e,'lamps',14)
 for k in range(6):
  a=2*pi*k/6;rod((x+.059*cos(a),y+.059*sin(a),z-.068),(x+.060*cos(a),y+.060*sin(a),z+.089),.0043,iron,'lamps',6)
# Batch by semantic module, while preserving each module transform and material assignments.
for tag,objs in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 bpy.ops.object.join()
 o=bpy.context.object;o.name='Cabin_'+tag;o.data.name='Cabin_'+tag
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
 if o.type=='MESH':o.select_set(True)
bpy.ops.export_scene.gltf(filepath=D+'/veyr-cabin.glb',export_format='GLB',use_selection=True,export_animations=False)
bpy.ops.wm.save_as_mainfile(filepath=D+'/veyr-cabin.blend')
print('MODULES',[(o.name,len(o.data.polygons)) for o in bpy.context.scene.objects if o.type=='MESH'])

