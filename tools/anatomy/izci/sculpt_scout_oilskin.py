"""Blender background form work: shape and shade the existing Scout oilskin primitive only."""
import sys,json,struct,math
from pathlib import Path
from mathutils import Vector,Matrix
src,out=map(Path,sys.argv[-2:])
raw=src.read_bytes(); n=struct.unpack_from('<I',raw,12)[0]; j=json.loads(raw[20:20+n]); buf=bytearray(raw[28+n:])
prim=next(p for m in j['meshes'] for p in m['primitives'] if j['materials'][p['material']]['name']=='Coat — navy waxed sailcloth')
attrs=prim['attributes']
def spec(i):
 a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']];assert a['componentType']==5126 and a['type']=='VEC3' and not v.get('byteStride')
 return a,v['byteOffset']+a.get('byteOffset',0)
pa,po=spec(attrs['POSITION']);na,no=spec(attrs['NORMAL']);ca,co=spec(attrs['COLOR_0'])
assert pa['count']==na['count']==ca['count']
def smooth(w):
 w=max(0,min(1,w));return w*w*(3-2*w)
def lobe(v,c,w):return smooth(1-abs(v-c)/w)
def detail(p):
 x,y,z=p;a=abs(x);sign=1 if x>=0 else -1
 envelope=smooth((a-.164)/.05)
 cuff=smooth((y-.910)/.044)*smooth((1.29-y)/.10)*envelope
 elbow=lobe(y,1.118,.073)*envelope
 # Larger arcing folds pinch in behind the elbow, taper to the cuff.
 sleeve=.0045*elbow*math.cos((y-1.119)*119 + 10.5*z +sign*.2)+.0022*cuff*math.sin((y-.986)*74+3.2*z+sign*.6)
 # Low radial fabric surface, no overlap or gaps at the separately modeled lapel.
 torso=lobe(a,.112,.049)*smooth((y-.874)/.045)*smooth((1.21-y)/.06)
 skirt=.0044*torso*math.sin(58*x+7.8*y+2.5*z)
 # Preserve closed seams and zero change beside gloves (below y=.910).
 sx=.57*sleeve*sign
 sz=sleeve*math.tanh(z*47)+skirt*math.tanh(z*44)
 synergy=(.82*sleeve+.88*skirt)
 return Vector((x+sx,y,z+sz)),synergy
allp=[]; count=0; peak=0.; e=.0001
for k in range(pa['count']):
 p=Vector(struct.unpack_from('<3f',buf,po+12*k));q,shade=detail(p);d=(q-p).length
 allp.append(q if d>1e-8 else p)
 if d<1e-8:continue
 count+=1;peak=max(peak,d)
 N=Vector(struct.unpack_from('<3f',buf,no+12*k))
 jac=Matrix([(detail(p+e*Vector(v))[0]-detail(p-e*Vector(v))[0])/(2*e) for v in ((1,0,0),(0,1,0),(0,0,1))]).transposed()
 N=(jac.inverted().transposed()@N).normalized()
 x,y,z=p;grain=.012*math.sin(149*x+47*y+95*z)*math.sin(191*y-81*z)
 amount=.13*lobe(shade,.0034,.0034)-.15*lobe(shade,-.0034,.0034)+grain
 color=struct.unpack_from('<3f',buf,co+12*k)
 struct.pack_into('<3f',buf,po+12*k,*q);struct.pack_into('<3f',buf,no+12*k,*N)
 struct.pack_into('<3f',buf,co+12*k,*(min(1,max(0,c*(1+amount))) for c in color))
assert 0<peak<.009 and count>100
for k in ('min','max'):pa[k]=[({'min':min,'max':max}[k])(v[i] for v in allp) for i in range(3)]
data=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode();data+=b' '*((-len(data))%4)
out.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(data)+len(buf))+struct.pack('<I4s',len(data),b'JSON')+data+struct.pack('<I4s',len(buf),b'BIN\x00')+buf)
print(f'GARMENT {count=} {peak=:.6f} unchanged topology and draw calls.')
