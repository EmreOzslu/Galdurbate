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
 x,y,f=p
 # Correct the lower posterior neck shell, not the collar/coat itself.
 # In the original model neck's jagged boundary sits outside the collar rear lip.
 low=smooth((1.571-y)/.036)
 back=smooth((.025-f)/.058)
 rear=smooth((.004-f)/.058)
 tuck=low*back
 return Vector((x*(1-.165*tuck),y-.0075*tuck,f+.024*low*rear))
def layout(i):
 a=j['accessors'][i]; b=j['bufferViews'][a['bufferView']]
 assert a['componentType']==5126 and a['type']=='VEC3'
 return b.get('byteOffset',0)+a.get('byteOffset',0),b.get('byteStride',12),a
for mat,edit in [('Skin — warm rose',face)]:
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
 assert 0<far<.032 and changed>50
 print(f'FORM_REPORT {mat=} {changed=} {far=:.6f} {pa=} {na=}')
chunks=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode(); chunks+=b' '*((-len(chunks))%4)
out.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(chunks)+len(buf))+struct.pack('<I4s',len(chunks),b'JSON')+chunks+struct.pack('<I4s',len(buf),b'BIN\x00')+buf)
