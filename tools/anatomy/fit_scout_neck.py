"""Surgically refine the rear V31 Scout neck and hair. Repro: blender -b -P ... -- input.glb output.glb."""
import sys,struct,json,math
from pathlib import Path
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
src,out=map(Path,sys.argv[-2:]);raw=src.read_bytes();n=struct.unpack_from('<I',raw,12)[0];data=json.loads(raw[20:20+n]);buf=bytearray(raw[28+n:])
p={data['materials'][k['material']]['name']:k for m in data['meshes'] for k in m['primitives']}
def view(i):
 a=data['accessors'][i];v=data['bufferViews'][a['bufferView']]
 assert 'byteStride' not in v
 return a,v['byteOffset']+a.get('byteOffset',0)
def rows(i,fmt):
 a,off=view(i);st=struct.Struct('<'+fmt);return [st.unpack_from(buf,off+j*st.size) for j in range(a['count'])]
def put(i,j,x):
 _,o=view(i);struct.pack_into('<3f',buf,o+j*12,*x)
def bound(i,coords):
 a,_=view(i)
 for k,fun in (('min',min),('max',max)):a[k]=[fun(x[j] for x in coords) for j in range(3)]
def smooth(t):
 t=max(0,min(1,t));return t*t*(3-2*t)
def bell(v,c,w):return smooth(1-abs(v-c)/w)
def neck(v):
 x,y,f=v;a=abs(x);poster=smooth((.048-f)/.075)
 # The original sawtooth lower skin edge lies outside the collar. Seat it
 # progressively inside its existing footprint, without lowering the head.
 tuck=smooth((1.542-y)/.058)*poster
 lowRear=smooth((-.004-f)/.060)
 curve=poster*(.0053*bell(y,1.593,.049)+.0019*bell(y,1.548,.030))*smooth((-.002-f)/.045)
 flank=(.0041*bell(y,1.541,.027)-.0039*bell(y,1.575,.033))*poster*bell(a,.047,.042)
 return Vector((x*(1-.32*tuck)+(1 if x>=0 else -1)*flank,y-.0075*tuck,f+.021*tuck*lowRear+curve))
S=p['Skin — warm rose'];H=p['Hair — chestnut']
sp,sn=[S['attributes'][i] for i in ('POSITION','NORMAL')]
hp,hn=[H['attributes'][i] for i in ('POSITION','NORMAL')]
P=list(map(Vector,rows(sp,'3f')));Q=P.copy();moves=[]
for i,v in enumerate(P):
 if v.y>=1.638 or v.z>=.048 or abs(v.x)>=.086:continue
 q=neck(v);d=(q-v).length
 if d<1e-8:continue
 Q[i]=q;moves.append((i,d));put(sp,i,q)
 e=.0001
 _,o=view(sn);nrm=Vector(struct.unpack_from('<3f',buf,o+i*12))
 basis=[(neck(v+e*Vector(k))-neck(v-e*Vector(k)))/(2*e) for k in ((1,0,0),(0,1,0),(0,0,1))]
 tr=Matrix(basis).transposed().inverted().transposed()
 put(sn,i,(tr@nrm).normalized())
bound(sp,Q)
def tris(prim):
 xs=rows(prim['indices'],'H');return [tuple(xs[k][0] for k in range(i,i+3)) for i in range(0,len(xs),3)]
faces=[f for f in tris(S) if min(P[i].y for i in f)>1.620]
trees=[BVHTree.FromPolygons(v,faces,all_triangles=True) for v in (P,Q)]
def scalp(tree,d,y):
 o=Vector((0,y,-.006));a,_,_,_=tree.ray_cast(o+.2*d,-d,.19)
 return a
h0=list(map(Vector,rows(hp,'3f')));hair=h0.copy();hMoves=[]
for i,h in enumerate(h0):
 x,y,f=h
 if f>=-.017 or y>1.735:continue
 d=Vector((x,0,f+.006)).normalized();az=math.atan2(d.x,-d.z)
 back=smooth((-.017-f)/.054)
 skirt=smooth((1.723-y)/.066)
 # Rear hairline converges and tapers in unequal locks toward actual nape, never over the ears.
 fringe=(.0074+.0028*math.cos(5*az+.41)+.0019*math.cos(11*az-.6))*back*skirt
 yy=y-fringe
 before=scalp(trees[0],d,y);after=scalp(trees[1],d,yy)
 if before is None or after is None:continue
 clearance=(h-before).dot(d)
 newClearance=clearance if clearance<0 else clearance*(1-.36*back*skirt)
 # Respect and preserve the deliberately tucked first rim; don't lift its silhouette.
 q=after+d*newClearance
 if (q-h).length<1e-7:continue
 hair[i]=q;hMoves.append((i,(q-h).length));put(hp,i,q)
bound(hp,hair)
changed={i for i,d in hMoves};normals={}
for f in tris(H):
 if changed.isdisjoint(f):continue
 a,b,c=(hair[i] for i in f)
 z=(b-a).cross(c-a)
 for i in f:
  if i in changed:normals[i]=normals.get(i,Vector())+z
for i,v in normals.items():
 if v.length_squared>1e-12:put(hn,i,v.normalized())
assert moves and hMoves and max(d for i,d in moves)<.034 and max(d for i,d in hMoves)<.021
j=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
out.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(j)+len(buf))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\x00')+buf)
print('neck',len(moves),max(d for i,d in moves),'hair',len(hMoves),max(d for i,d in hMoves))
