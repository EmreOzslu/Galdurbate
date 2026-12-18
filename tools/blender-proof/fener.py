"""Offline Cycles lighting reference: exact game Mira/stone; not a browser game."""
import bpy, math, sys
from mathutils import Vector
from pathlib import Path

home=Path(__file__).resolve().parents[2]
asset=home/'web3d/assets'
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
out=Path(args[0]).resolve() if args else home/'fener-proof.png'
if out.exists():
 raise FileExistsError(out)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=36
scene.cycles.use_denoising=False
scene.render.resolution_x=960
scene.render.resolution_y=640
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.film_transparent=False
scene.render.filepath=str(out)
scene.view_settings.view_transform='AgX'
scene.view_settings.exposure=.10

def mat(name,color,rough=.66,metal=0.):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 return m,p

def objmat(obj,m):
 obj.data.materials.append(m);return obj

def box(name,loc,size,m,bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.scale=size
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  v=o.modifiers.new('soft worn edges','BEVEL');v.width=bevel;v.segments=2
  z=o.modifiers.new('facet normals','WEIGHTED_NORMAL')
 return objmat(o,m)

def aim(o,t):
 o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()

def area(name,pos,target,color,power,radius):
 d=bpy.data.lights.new(name,'AREA');d.color=color;d.energy=power;d.shape='DISK';d.size=radius
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;aim(o,target)

copper,_=mat('Blackened brass',(.075,.042,.026),.36,.72)
wood,_=mat('Salt soaked timber',(.091,.056,.036),.83)
rope,_=mat('Hemp',(.13,.091,.065),.91)
wall,_=mat('Harbor wall',(.085,.108,.105),.85)
ground,p=mat('Dry/wet quay — CC0 real stone',(.12,.10,.085),.74)
nt=ground.node_tree;n=nt.nodes;L=nt.links
tex=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(11/1.5,9/1.5,1)
L.new(tex.outputs['UV'],mp.inputs['Vector'])
def img(nm,linear=False):
 t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(asset/'atlas'/nm))
 if linear:t.image.colorspace_settings.name='Non-Color'
 L.new(mp.outputs['Vector'],t.inputs['Vector']);return t
al=img('quay-diffuse.webp')
rg=img('quay-rough.webp',True)
nr=img('quay-normal.webp',True)
noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=.78;noise.inputs['Detail'].default_value=2.1
L.new(tex.outputs['Object'],noise.inputs['Vector'])
wet=n.new('ShaderNodeValToRGB');wet.color_ramp.elements[0].position=.36;wet.color_ramp.elements[1].position=.62
L.new(noise.outputs['Fac'],wet.inputs['Fac'])
mix=n.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[2].default_value=(.42,.46,.45,1)
L.new(wet.outputs['Color'],mix.inputs[0]);L.new(al.outputs['Color'],mix.inputs[1]);L.new(mix.outputs['Color'],p.inputs['Base Color'])
r=n.new('ShaderNodeMixRGB');r.inputs[2].default_value=(.24,.24,.24,1)
L.new(wet.outputs['Color'],r.inputs[0]);L.new(rg.outputs['Color'],r.inputs[1]);L.new(r.outputs['Color'],p.inputs['Roughness'])
norm=n.new('ShaderNodeNormalMap');norm.inputs['Strength'].default_value=.79;L.new(nr.outputs['Color'],norm.inputs['Color']);L.new(norm.outputs['Normal'],p.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=2,location=(0,0,-.01));f=bpy.context.object;f.name='Quay';f.scale=(5.5,4.5,1);objmat(f,ground)

for i in range(3):
 box('Tidal wall',(0,1.90,1.13+i*.28),(11,.25,.25),wall,.018)
for i in range(9):
 box('Stone wall',(-4+i*.99,2.35,.47),(.975,.72,1.0),wall,.022)
for xx,yy,z in [(-1.52,.45,.26),(-1.67,.47,.69),(-.94,.98,.22)]:
 box('Quay crate',(xx,yy,z),(.56,.59,.47),wood,.028)
 for h in [-.1,.14]:box('Crate strap',(xx,yy-.302,z+h),(.55,.025,.045),copper,.005)
for x,y in [(-.87,-.15),(1.35,.8),(-2.7,-.65)]:
 box('Lantern stem',(x,y,1.06),(.09,.09,2.12),copper,.012)
 box('Lantern footing',(x,y,.085),(.32,.32,.17),copper,.019)
 box('Lantern cornice',(x,y,2.24),(.27,.25,.068),copper,.011)
 box('Lantern lower rim',(x,y,2.03),(.26,.25,.06),copper,.011)
 for dx in [-.116,.116]:
  for dy in [-.111,.111]:box('Lantern cage',(x+dx,y+dy,2.13),(.023,.024,.23),copper)
 glass,g=mat('amber lamp filament',(.91,.47,.17),.32)
 g.inputs['Emission Color'].default_value=(1,.44,.12,1);g.inputs['Emission Strength'].default_value=3.2
 box('Latched amber lamp',(x,y,2.13),(.173,.17,.146),glass,.012)

bpy.ops.import_scene.gltf(filepath=str(asset/'mira-atlas.glb'))
scene.frame_set(8)
world=bpy.data.worlds.new('Dusk');world.use_nodes=True;scene.world=world
bg=world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.16,.23,.29,1);bg.inputs['Strength'].default_value=.27
area('Cold open sky',(2.2,-2.1,5.3),(0,0,1.1),(.55,.77,1),500,4.4)
area('Cooled edge',(2.1,2.7,3.6),(0,0,1.2),(.45,.69,1),410,2.8)
area('Practical lantern',(-.83,-.25,2.15),(0,0,1.12),(1,.59,.29),113,.26)
area('Warm paving streak',(-1.52,.63,2.04),(-.9,-.5,0),(1,.43,.18),77,.5)
area('Wet shore spill',(1.1,1.16,2.15),(1.,-.5,0),(1,.56,.32),89,.47)
bpy.ops.object.camera_add(location=(2.22,-4.8,1.74));cam=bpy.context.object
scene.camera=cam
cam.data.lens=49;aim(cam,(-.18,.05,1.12))
bpy.ops.render.render(write_still=True)
