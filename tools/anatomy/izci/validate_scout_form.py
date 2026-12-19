"""Prove anatomical surgery leaves indices, textures, eye locations and rig data byte-identical."""
import struct,json,sys,math
from pathlib import Path
def read(p):
 raw=Path(p).read_bytes(); n=struct.unpack_from('<I',raw,12)[0]
 return json.loads(raw[20:n+20]),raw[n+28:]
a,r=read(sys.argv[-2]);b,s=read(sys.argv[-1])
view=lambda j,i:j['bufferViews'][j['accessors'][i]['bufferView']]
ids=(56,57,110,111)
for k in a.keys()-{'accessors'}:assert a[k]==b[k],k
assert all(x==y for i,(x,y) in enumerate(zip(a['accessors'],b['accessors'])) if i not in (56,110))
ranges=[(view(a,i)['byteOffset'],view(a,i)['byteOffset']+view(a,i)['byteLength']) for i in ids]
prev=0
for lo,hi in ranges:
 assert r[prev:lo]==s[prev:lo]
 prev=hi
assert len(r)==len(s) and r[prev:]==s[prev:]
for i,(lo,hi) in zip(ids,ranges):
 if i%2 and i==57 or i==111:continue
 verts=struct.Struct('<3f')
 moves=[(p,math.dist(p,q)) for p,q in zip(verts.iter_unpack(r[lo:hi]),verts.iter_unpack(s[lo:hi])) if p!=q]
 assert len(moves)>40
 assert max(d for p,d in moves)<.011
 assert all(abs(p[0])<.11 and p[1]>1.50 for p,d in moves)
 print(i,len(moves),round(1000*max(d for p,d in moves),3),'mm max')
print('PASS: only two surface vertex/normal buffers altered')
