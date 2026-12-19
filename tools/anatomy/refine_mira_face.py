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
 # Allow lids to stay anatomically seated on the original sclera curves.
 # Keep the eyes, eye bind poses, pupils, lashes and brows as authored.
 upper=bell(a,.032,.020)*bell(z,1.682,.009)*smooth((z-1.674)/.004)*smooth((f-.071)/.022)
 lower=bell(a,.030,.020)*bell(z,1.642,.010)*smooth((1.650-z)/.005)*smooth((f-.073)/.020)
 # A broad orbital transition to the cheek removes 'inflated sphere' appearance.
 orbital=bell(a,.051,.027)*bell(z,1.646,.019)*smooth((1.658-z)/.010)*smooth((f-.060)/.033)
 cheek=bell(a,.053,.029)*bell(z,1.631,.032)*smooth((f-.055)/.043)
 # Not an adult/age change: a smoothly distributed mandibular plane and soft chin break.
 jaw=bell(a,.047,.034)*bell(z,1.574,.022)*smooth((f-.032)/.041)
 chin=bell(a,0,.029)*bell(z,1.576,.016)*smooth((f-.068)/.031)
 nose=bell(a,0,.017)*bell(z,1.644,.025)*smooth((f-.100)/.021)
 # Spherical shapes stay rounded; no new topology or facial skeleton transforms.
 side=1 if x>=0 else -1
 return Vector((x+side*(.0038*cheek+.0034*jaw-.0020*orbital),z-.0019*upper+.0010*lower+.0014*cheek-.0015*chin,f+.0011*upper+.0010*lower-.0020*orbital+.0045*cheek+.0023*chin+.0022*nose))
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
 assert 0<far<.012 and changed>100
 print(f'FORM_REPORT {mat=} {changed=} {far=:.6f} {pa=} {na=}')
chunks=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode(); chunks+=b' '*((-len(chunks))%4)
out.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(chunks)+len(buf))+struct.pack('<I4s',len(chunks),b'JSON')+chunks+struct.pack('<I4s',len(buf),b'BIN\x00')+buf)
