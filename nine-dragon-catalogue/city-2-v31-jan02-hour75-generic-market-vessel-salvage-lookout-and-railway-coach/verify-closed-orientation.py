
from pathlib import Path
import collections,json,numpy as np,struct,hashlib
from generate import boat,scrap,OUT
from coach import coach
r=[]
def K(v):return tuple(tuple(np.float32(x)for x in p)for p in v)
def cyc(t):return min(tuple(t[i:]+t[:i])for i in range(3))
for fn in [boat,scrap,coach]:
 m=fn();auth=collections.Counter();total=0;bad=[]
 for role,v,t,mat,vol in m.parts:
  e=collections.Counter((a,b)for tri in t for a,b in zip(tri,(tri[1],tri[2],tri[0])));wrong=[(a,b)for (a,b),n in e.items()if n!=1 or e.get((b,a),0)!=1]
  if wrong:bad.append({'role':role,'edges':len(wrong)})
  assert np.isfinite(v).all() and vol>0;total+=len(t)
  for tri in t:auth[(mat,cyc(list(K(v[list(tri)]))))]+=1
 f=OUT/(m.name+'.glb');b=f.read_bytes();n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);data=b[28+n:]
 def read(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];d={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];return np.frombuffer(data,d,count=a['count']*{'SCALAR':1,'VEC3':3}[a['type']],offset=v['byteOffset']+a.get('byteOffset',0)).reshape(a['count'],-1)
 actual=collections.Counter()
 for p in g['meshes'][0]['primitives']:
  v=read(p['attributes']['POSITION']);ix=read(p['indices']).reshape(-1,3);mat=g['materials'][p['material']]['name']
  for tri in v[ix]:actual[(mat,cyc(list(K(tri))))]+=1
 assert actual==auth
 r.append({'file':f.name,'sha256':hashlib.sha256(b).hexdigest(),'actualTriangles':total,'independentClosedDirectedEdgeComponents':len(m.parts),'badDirectedEdgeCount':len(bad),'bad':bad,'actualGLBTriangleMaterialAndOrientationMultisetExact':True});print(m.name,len(m.parts),'bad',bad[:5],flush=True)
(Path(__file__).parent/'closed-orientation-proof.json').write_text(json.dumps({'allPassed':not any(x['badDirectedEdgeCount']for x in r),'models':r},indent=2));assert not any(x['badDirectedEdgeCount']for x in r)
