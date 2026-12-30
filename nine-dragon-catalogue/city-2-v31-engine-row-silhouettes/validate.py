"""Proof that all five exported GLBs are readable, non-degenerate, and match source mesh data."""
import gzip,json,hashlib,struct
from pathlib import Path
import numpy as np
r=Path(__file__).parent
D=json.loads(gzip.decompress((r/'source-native.scene.json.gz').read_bytes()));C=json.loads((r/'catalogue.json').read_text())
results=[]
for a in C:
 p=r/'models'/a['file'];raw=p.read_bytes();magic,version,length=struct.unpack_from('<III',raw,0);assert (magic,version,length)==(0x46546c67,2,len(raw))
 jn,tag=struct.unpack_from('<II',raw,12);assert tag==0x4e4f534a;g=json.loads(raw[20:20+jn]);bn,tag=struct.unpack_from('<II',raw,20+jn);assert tag==0x004e4942 and 28+jn+bn==len(raw)
 def acc(n):
  q=g['accessors'][n];v=g['bufferViews'][q['bufferView']];dt={5126:'<f4',5125:'<u4'}[q['componentType']];size={'VEC3':3,'VEC4':4,'SCALAR':1}[q['type']]
  return np.frombuffer(raw,dtype=dt,count=q['count']*size,offset=28+jn+v.get('byteOffset',0)+q.get('byteOffset',0)).reshape(-1,size)
 prim=g['meshes'][0]['primitives'];pos=acc(prim[0]['attributes']['POSITION']);norm=acc(prim[0]['attributes']['NORMAL']);col=acc(prim[0]['attributes']['COLOR_0']);ix=np.concatenate([acc(x['indices']).ravel() for x in prim]).reshape(-1,3)
 source=D['scene']['head-tail-1' if a['id']=='head-tail' else a['id']];assert np.array_equal(pos,np.asarray(source['pos'],dtype='<f4').reshape(-1,3))
 assert len(ix)==a['triangles'] and ix.max()<len(pos) and np.all(np.isfinite(pos)) and np.all(np.isfinite(norm)) and np.all(np.isfinite(col))
 assert np.max(np.abs(np.linalg.norm(norm,axis=1)-1))<.001
 assert np.all((col>=0)&(col<=1))
 areas=np.linalg.norm(np.cross(pos[ix[:,1]]-pos[ix[:,0]],pos[ix[:,2]]-pos[ix[:,0]]),axis=1)/2
 assert areas.min()>1e-10
 srcix=np.asarray(source['index'],dtype='<u4').reshape(-1,3);assert sorted(map(tuple,srcix))==sorted(map(tuple,ix))
 results.append(dict(file=a['file'],bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest(),triangles=len(ix),vertices=len(pos),zeroAreaTriangles=int((areas<1e-10).sum()),minimumArea=float(areas.min()),maxNormalLengthError=float(np.max(np.abs(np.linalg.norm(norm,axis=1)-1)))))
print(json.dumps(results,indent=2))
