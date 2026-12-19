"""Compare actual open eye surfaces vs blink via orthographic ray visibility on posed geometry."""
from pathlib import Path
import json,sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def mesh(o):
 vv=o['vertices']; ix=o['indices']; faces=[tuple(ix[k:k+3]) for k in range(0,len(ix),3)]
 return BVHTree.FromPolygons(vv,faces,all_triangles=True)
def read(f):return {o['material']:o for o in json.loads(Path(f).read_text())['meshes']}
src=read(sys.argv[sys.argv.index('--')+1])
eye_mesh='Iris — bluegrey'; pupil_mesh='Ink — walnut'; visible_names={eye_mesh,pupil_mesh,'Eye sclera'}
spots=[]
for side in [-1,1]:
 points=[v for v in src[eye_mesh]['vertices'] if side*v[0]>0]
 xmin,xmax=min(v[0] for v in points)-.018,max(v[0] for v in points)+.018
 ymin,ymax=min(v[1] for v in points)-.020,max(v[1] for v in points)+.020
 spots.append([(xmin+(xmax-xmin)*i/95,ymin+(ymax-ymin)*j/87) for i in range(96) for j in range(88)])
direction=Vector((0,0,-1))
for f in sys.argv[sys.argv.index('--')+1:]:
 p=read(f);trees={k:mesh(p[k]) for k in (*visible_names,'Skin — warm rose')}
 result=[]
 for region in spots:
  allEye=pupils=0
  for x,y in region:
   origin=Vector((x,y,1.0));hit=[]
   for name,tree in trees.items():
    _,_,_,d=tree.ray_cast(origin,direction,1.1)
    if d is not None:hit.append((d,name))
   if hit:
    label=min(hit)[1];allEye+=label in visible_names;pupils+=label==pupil_mesh
  result.append({'visibleEyeRays':allEye,'visiblePupilRays':pupils})
 print(Path(f).parent.name,Path(f).name,result)
