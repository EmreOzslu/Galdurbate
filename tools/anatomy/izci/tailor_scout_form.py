"""Blender background tool: alter isolated Scout facial surface positions and normals only.
Usage: blender -b -P tailor_face.py -- input.glb candidate.glb
The existing serialized skeleton, animation, UV, texture and weights are not re-exported.
"""
import sys,struct,json,math
from pathlib import Path
from mathutils import Matrix, Vector
src,out=map(Path,sys.argv[-2:])
raw=src.read_bytes()
n,kind=struct.unpack_from('<I4s',raw,12); assert kind==b'JSON'
j=json.loads(raw[20:20+n])
n2,kind=struct.unpack_from('<I4s',raw,20+n); assert kind==b'BIN\x00'
buf=bytearray(raw[28+n:28+n+n2])
def smooth(v):
 v=max(0,min(1,v)); return v*v*(3-2*v)
def bell(v,c,w):
 return smooth(1-abs(v-c)/w)
def face(p):
 x,z,f=p; a=abs(x)
 # Positive f points toward the camera. Keep eyeballs, lips and scalp fixed.
 nose=bell(a,0,.024)*bell(z,1.65,.039)*smooth((f-.094)/.028)
 brow=bell(a,.040,.026)*bell(z,1.698,.020)*smooth((f-.073)/.025)
 cheek=bell(a,.051,.028)*bell(z,1.638,.029)*smooth((f-.055)/.036)
 chin=bell(a,0,.046)*bell(z,1.576,.022)*smooth((f-.049)/.036)
 temple=bell(a,.067,.02)*bell(z,1.687,.027)*bell(f,.017,.056)
 neck=bell(z,1.535,.034)*bell(a,.035,.035)
 # Keep the neck insertion and clothing boundary fixed; shape is isolated above the collar.
 rear=neck*smooth((-.008-f)/.039); side=neck*bell(f,.002,.047)
 return Vector((x+(1 if x>=0 else -1)*(.0022*cheek-.0037*temple-.0028*side),z+.0014*brow-.0018*chin,f+.0058*nose+.0038*brow+.0035*cheek+.0025*chin+.0023*rear))
def hair(p):
 x,z,f=p
 # Only lift the interior crown, away from the tapered hairline and ears.
 # An offset crest and shallower opposite sweep break the spherical cap silhouette.
 w=smooth((z-1.720)/.047)
 swept=bell(x,-.024,.080)*w
 back=bell(f,-.015,.095)*w
 return Vector((x+.0060*swept,z+.0062*back*bell(x,-.024,.074)-.0018*w*bell(x,.039,.042),f+.0020*swept*back))
def layout(i):
 a=j['accessors'][i]; b=j['bufferViews'][a['bufferView']]
 assert a['componentType']==5126 and a['type']=='VEC3'
 return b.get('byteOffset',0)+a.get('byteOffset',0),b.get('byteStride',12),a
for mat,edit in [('Skin — warm rose',face),('Hair — chestnut',hair)]:
 prim=next(p for m in j['meshes'] for p in m['primitives'] if j['materials'][p['material']]['name']==mat)
 pa,na=[prim['attributes'][k] for k in ('POSITION','NORMAL')]; po,ps,a=layout(pa); no,ns,b=layout(na)
 assert a['count']==b['count']
 changed=0; far=0; e=.0001; vs=[]
 for i in range(a['count']):
  p=Vector(struct.unpack_from('<3f',buf,po+i*ps)); q=edit(p); d=(p-q).length; vs.append(q if d>1e-8 else p)
  if d<=1e-8:continue
  far=max(far,d); changed+=1
  normal=Vector(struct.unpack_from('<3f',buf,no+i*ns))
  basis=[(edit(p+e*Vector(k))-edit(p-e*Vector(k)))/(2*e) for k in ((1,0,0),(0,1,0),(0,0,1))]
  trans=Matrix(basis).transposed().inverted().transposed()
  struct.pack_into('<3f',buf,po+i*ps,*q)
  struct.pack_into('<3f',buf,no+i*ns,*(trans@normal).normalized())
 a['min']=[min(v[i] for v in vs) for i in range(3)]; a['max']=[max(v[i] for v in vs) for i in range(3)]
 assert 0<far<.011 and changed>40
 print(f'FORM_REPORT {mat=} {changed=} {far=:.6f} {pa=} {na=}')
chunks=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode(); chunks+=b' '*((-len(chunks))%4)
out.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(chunks)+len(buf))+struct.pack('<I4s',len(chunks),b'JSON')+chunks+struct.pack('<I4s',len(buf),b'BIN\x00')+buf)
