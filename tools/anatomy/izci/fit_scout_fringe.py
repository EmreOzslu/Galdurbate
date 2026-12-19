"""Replace just the old Scout hair islands by a fitted single cap, with all other GLB bytes preserved."""
import struct,json,sys,math
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
src,out=map(Path,sys.argv[-2:]); raw=src.read_bytes()
n=struct.unpack_from('<I',raw,12)[0]; j=json.loads(raw[20:20+n]); buf=bytearray(raw[28+n:])
def view(i):return j['bufferViews'][j['accessors'][i]['bufferView']]
def rows(i,fmt):
 a=j['accessors'][i];v=view(i); off=v.get('byteOffset',0)+a.get('byteOffset',0)
 st=struct.Struct('<'+fmt); stride=v.get('byteStride',st.size)
 return [st.unpack_from(buf,off+r*stride) for r in range(a['count'])]
prims={j['materials'][p['material']]['name']:p for m in j['meshes'] for p in m['primitives']}
body=prims['Skin — warm rose']; hair=prims['Hair — chestnut']
bv=rows(body['attributes']['POSITION'],'3f'); bi=rows(body['indices'],'H')
tri=[tuple(bi[i+k][0] for k in range(3)) for i in range(0,len(bi),3)]
tri=[t for t in tri if min(bv[i][1] for i in t)>1.645]
tree=BVHTree.FromPolygons(bv,tri,all_triangles=True)
cx,cz=0,-.006
N,R=72,15
TAU=2*math.pi
P=[]; C=[]; U=[]; clearances=[]
def lerp(a,b,u):return a+(b-a)*u
def scalp(a,hh):
 d=Vector((math.sin(a),0,math.cos(a)))
 loc,nor,_,_=tree.ray_cast(Vector((cx,hh,cz))+d*.2,-d,.2)
 assert loc is not None,(a,hh)
 return loc,d,nor
for r in range(R):
 t=r/R
 for k in range(N):
  a=k*TAU/N; front=math.cos(a)
  ang=math.atan2(math.sin(a),math.cos(a))
  fall=lambda pos,width:math.exp(-((ang-pos)/width)**2)
  # Combed asymmetric fringe with distinct strand tips; exposed temple on the part side.
  frontH=1.711-.015*fall(-.18,.13)-.020*fall(.10,.15)-.010*fall(.42,.11)+.010*fall(-.48,.16)
  fblend=max(0,front)**3
  sideH=1.688-.008*(fall(1.39,.16)+fall(-1.39,.16))-.012*max(0,-front)
  base=lerp(sideH,frontH,fblend)
  # sweep starting off-centre. Irregular spacing reads as coarse strands.
  a1=a+.58*t+.10*t*math.sin(a*2-.8)
  ht=lerp(base,1.779,t**1.04)
  loc,d,nor=scalp(a1,ht)
  strand=(.50+.50*math.cos(15*a1-8.1*t+.55*math.sin(3*a1)))**3
  group=(.5+.5*math.cos(4*a1+5*t))**3
  taper=math.sin(math.pi*t)**.70
  gap=.0014+taper*(.0015+.0034*strand+.0012*group)
  if r==0:gap=-.0016 # skirt enters skin uniformly, hiding the lower mesh border
  pos=loc+d*gap+Vector((-.0015*t*t,.0014*t*t+.0018*taper*group,0))
  P.append(pos);U.append((k/N,t));C.append((.57+.34*strand,.58+.27*strand,.60+.21*strand))
  if r>0:clearances.append(gap)
apex=Vector((-.0028,1.7891,-.007))
for k in range(N):
 v=P[(R-1)*N+k].lerp(apex,.64)
 v.y=1.7860+.00050*math.sin(k*TAU/N-.4)
 P.append(v);U.append((k/N,.985));C.append((.79,.74,.70))
R+=1
P.append(apex)
C.append((.83,.81,.80));U.append((.5,1))
faces=[]
for r in range(R-1):
 for k in range(N):
  a,b=r*N+k,r*N+(k+1)%N;c,d=a+N,b+N
  faces.extend(((a,b,c),(b,d,c)))
for k in range(N):faces.append(((R-1)*N+k,(R-1)*N+(k+1)%N,R*N))
for i,(a,b,c) in enumerate(faces):
 normal=(P[b]-P[a]).cross(P[c]-P[a]);center=(P[a]+P[b]+P[c])/3-Vector((0,1.703,cz))
 if normal.dot(center)<0:faces[i]=(a,c,b)
norm=[Vector((0,0,0)) for p in P]
for a,b,c in faces:
 nrm=(P[b]-P[a]).cross(P[c]-P[a])
 for k in (a,b,c):norm[k]+=nrm
NORM=[x.normalized() for x in norm]
def store(i,fmt,data):
 a=j['accessors'][i]; v=view(i); st=struct.Struct('<'+fmt); off=v['byteOffset']; end=off+v['byteLength']
 patch=b''.join(st.pack(*x) for x in data); assert len(patch)<=v['byteLength'],(i,len(patch),v['byteLength'])
 a['count']=len(data)
 buf[off:end]=patch+b'\0'*(end-off-len(patch))
 if 'min' in a:a['min']=[min(x[k] for x in data) for k in range(3)];a['max']=[max(x[k] for x in data) for k in range(3)]
A=hair['attributes']; values=[('POSITION','3f',P),('NORMAL','3f',NORM),('TEXCOORD_0','2f',U),('TEXCOORD_1','2f',U),('COLOR_0','3f',C),('JOINTS_0','4B',[(4,0,0,0)]*len(P)),('WEIGHTS_0','4f',[(1,0,0,0)]*len(P))]
for name,fmt,data in values:store(A[name],fmt,data)
store(hair['indices'],'H',[(x,) for t in faces for x in t])
assert len(faces)<=2736 and len(P)<=1553
data=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode(); data+=b' '*((-len(data))%4)
out.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(data)+len(buf))+struct.pack('<I4s',len(data),b'JSON')+data+struct.pack('<I4s',len(buf),b'BIN\x00')+buf)
print(len(P),'hair vertices',len(faces),'hair faces; no extra draw calls')
