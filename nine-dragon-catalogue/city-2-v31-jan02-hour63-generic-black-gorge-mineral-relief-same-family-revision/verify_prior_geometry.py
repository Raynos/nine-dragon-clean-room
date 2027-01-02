from pathlib import Path
from collections import Counter
import struct,json,hashlib,numpy as np,sys
D=Path(__file__).resolve().parent;assert len(sys.argv)==2, 'Provide the original generic GLB as the sole argument';prior=Path(sys.argv[1]);f='deep-multilevel-river-gorge-arch-bearing-bank.glb'
def parse(path):
 r=path.read_bytes();n=struct.unpack_from('<I',r,12)[0];j=json.loads(r[20:20+n]);b=r[28+n:];
 def a(i):p=j['accessors'][i];v=j['bufferViews'][p['bufferView']];t={5123:'<u2',5125:'<u4',5126:'<f4'}[p['componentType']];return np.frombuffer(b,t,p['count']*{'SCALAR':1,'VEC2':2,'VEC3':3}[p['type']],v.get('byteOffset',0)+p.get('byteOffset',0)).reshape(-1,{'SCALAR':1,'VEC2':2,'VEC3':3}[p['type']])
 out={}
 for p in j['meshes'][0]['primitives']:
  m=j['materials'][p['material']]['name'];att=p['attributes'];ix=a(p['indices']).reshape(-1,3);q=np.concatenate([a(att[k])[ix]for k in ['POSITION','NORMAL','TEXCOORD_0','COLOR_0']],axis=-1).astype('<f4');out[m]=Counter(x.tobytes()for x in q)
 return out,hashlib.sha256(r).hexdigest()
a,ah=parse(prior);b,bh=parse(D/'models'/f);assert ah=='a9af745aec521255b5e03b8d44eed7cfc5d6333459b62f9215a402694ffd4b9e';changed=[]
for m,v in a.items():
 if v!=b.get(m,{}):changed.append(m)
assert not changed
X={'scope':'Exact original generic mesh triangle POSITION/NORMAL/TEXCOORD_0/COLOR_0 oriented float bytes and material identity, all old primitives. New materials only add independent structural face relief; some original named PBR textures refined. No original project source or source geometry.','oldGenericSHA256':ah,'newGenericSHA256':bh,'oldExactGeometricTriangles':sum(sum(v.values())for v in a.values()),'unchangedOldMaterialNames':len(a),'newReliefTriangles':sum(sum(v.values())for m,v in b.items()if m not in a),'oldGeometricTriangleMultisetExact':not changed,'oldMaterialsChangedGeometry':changed};(D/'generic-prior-geometry-preservation-validation.json').write_text(json.dumps(X,indent=2)+'\n');print(X)
