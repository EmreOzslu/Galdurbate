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
 # Distinguish brow and cheek planes without changing eye geometry or lips.
 nose=bell(a,0,.023)*bell(z,1.644,.032)*smooth((f-.098)/.026)
 cheek=bell(a,.055,.027)*bell(z,1.634,.027)*smooth((f-.062)/.032)
 jaw=bell(a,.053,.023)*bell(z,1.579,.025)*smooth((f-.017)/.050)
 lidPlane=bell(a,.031,.020)*bell(z,1.696,.013)*smooth((f-.078)/.025)
 temple=bell(a,.069,.016)*bell(z,1.678,.026)*bell(f,.025,.046)
 neck=bell(a,.041,.024)*bell(z,1.541,.036)*bell(f,.027,.064)
 return Vector((x+(1 if x>=0 else -1)*(.0040*jaw+.0027*cheek-.0015*temple-.0017*neck),z-.0018*jaw+.0015*lidPlane,f+.0046*nose+.0031*cheek+.0032*lidPlane))
def shoulder(p):
 x,y,z=p;a=abs(x); side=1 if x>=0 else -1
 # Continuous y/z envelope shared exactly across overlapping cloth, leather and brass.
 w=smooth((a-.137)/.050)*smooth((y-1.327)/.078)*smooth((-.032-z)/.042)
 rim=w*bell(y,1.466,.067)
 outside=w*smooth((a-.171)/.084)
 # Break the spherical top with a slope from trapezius to upper sleeve.
 return Vector((x-side*.0060*outside,y-(.015*outside+.006*rim),z*(1-.092*outside)))
def layout(i):
 a=j['accessors'][i]; b=j['bufferViews'][a['bufferView']]
 assert a['componentType']==5126 and a['type']=='VEC3'
 return b.get('byteOffset',0)+a.get('byteOffset',0),b.get('byteStride',12),a
for mat,edit in [('Skin — warm rose',face),('Coat — navy waxed sailcloth',shoulder),('Belt — cordovan',shoulder)]:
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
 assert 0<far<.023 and changed>4
 print(f'FORM_REPORT {mat=} {changed=} {far=:.6f} {pa=} {na=}')
chunks=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode(); chunks+=b' '*((-len(chunks))%4)
out.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(chunks)+len(buf))+struct.pack('<I4s',len(chunks),b'JSON')+chunks+struct.pack('<I4s',len(buf),b'BIN\x00')+buf)
