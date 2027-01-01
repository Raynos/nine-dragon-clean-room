import json,struct,pathlib,zipfile,io,hashlib,sys
import numpy as np
from collections import defaultdict
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
prefix='nd2-v31-hour2-'
result={}
for name in ['housing','blackstreets','engine','crossing','riverside','hanging']:
 p=root/(prefix+name)/'publish'; glbs=[]
 for f in sorted(p.rglob('*.glb')): glbs.append((str(f.relative_to(p)),f.read_bytes()))
 for f in sorted(p.glob('*.zip')):
  with zipfile.ZipFile(f) as z:
   for n in sorted(z.namelist()):
    if n.endswith('.glb'): glbs.append((f.name+'!'+n,z.read(n)))
 rows=[]
 for n,b in glbs:
  magic,ver,length=struct.unpack_from('<4sII',b)
  assert magic==b'glTF' and ver==2 and length==len(b),(name,n,'header')
  jlen,jtype=struct.unpack_from('<I4s',b,12); assert jtype==b'JSON'
  d=json.loads(b[20:20+jlen]); blen,btype=struct.unpack_from('<I4s',b,20+jlen); assert btype==b'BIN\x00' and 28+jlen+blen==len(b)
  raw=b[28+jlen:]; tri=0; zero=0; repeated=0; minarea=float('inf')
  def acc(i):
   a=d['accessors'][i]; v=d['bufferViews'][a['bufferView']]
   dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]); c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
   off=v.get('byteOffset',0)+a.get('byteOffset',0); stride=v.get('byteStride',dt.itemsize*c)
   assert off+max(0,a['count']-1)*stride+c*dt.itemsize<=v.get('byteOffset',0)+v['byteLength']<=len(raw)
   return np.ndarray((a['count'],c),dtype=dt,buffer=raw,offset=off,strides=(stride,dt.itemsize))
  for m in d['meshes']:
   for v in m['primitives']:
    assert v.get('mode',4)==4
    pos=acc(v['attributes']['POSITION']); ix=acc(v['indices']).astype(np.int64).reshape(-1,3)
    assert np.isfinite(pos).all() and ix.min()>=0 and ix.max()<len(pos)
    tri+=len(ix); repeated+=int(((ix[:,0]==ix[:,1])|(ix[:,1]==ix[:,2])|(ix[:,2]==ix[:,0])).sum())
    a=np.linalg.norm(np.cross(pos[ix[:,1]].astype(float)-pos[ix[:,0]],pos[ix[:,2]].astype(float)-pos[ix[:,0]]),axis=1)
    zero+=int((a<=1e-12).sum()); minarea=min(minarea,float(a.min()))
  rows.append(dict(file=n,bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),triangles=tri,zero_area_triangles=zero,repeated_index_triangles=repeated,min_double_area=minarea))
 result[name]={'files':rows,'glb_count':len(rows),'triangles_sum_across_exports':sum(x['triangles'] for x in rows),'zero_area_triangles':sum(x['zero_area_triangles'] for x in rows),'unique_binary_hashes':len(set(x['sha256'] for x in rows))}
print(json.dumps(result,indent=2))
