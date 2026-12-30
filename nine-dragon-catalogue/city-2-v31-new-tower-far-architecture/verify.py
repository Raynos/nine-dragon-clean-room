"""Independent validation of restored native geometry, exact source row fit and open-index mesh."""
import gzip,json,sys,math,hashlib,struct
from pathlib import Path
import numpy as np
p=Path(sys.argv[1]); data=json.load(gzip.open(p/'extraction.json.gz')); mounts=json.load(gzip.open(p/'restoration-mounts.json.gz'));mesh=json.load(gzip.open(p/'far-native-shape.json.gz'));rows={r['row']:r for r in data['rows'] if r['row'] is not None and r['explicitNear']}
V=np.array(mesh['attrs']['position']['array'],dtype=np.float64).reshape(-1,3);N=np.array(mesh['attrs']['normal']['array'],dtype=np.float64).reshape(-1,4)[:,:3];I=np.array(mesh['index'],dtype=np.int64).reshape(-1,3)
assert np.isfinite(V).all() and np.all(I>=0) and np.all(I<len(V));assert (I[:,0]!=I[:,1]).all() and (I[:,1]!=I[:,2]).all() and (I[:,0]!=I[:,2]).all()
cross=np.cross(V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]]);area=np.linalg.norm(cross,axis=1);assert (area>1e-8).all()
orientation=np.sum(cross*N[I[:,0]],axis=1);assert (orientation>=-1e-6).all(),int((orientation< -1e-6).sum())
i=0;mx=0;strict=0;counts={}
for m in mounts['selected']:
 r=rows[m['row']];assert r['explicitNear'] and not r['far'] and r['cell']==m['cell'] and r['center']==m['originalCenter'] and r['half']==m['originalHalf'];assert m['actualOpeningOverlap']==0
 assert m['rot']==r['rot'] and m['paint']==r['paint'];n=m['farVertexCount'];q=V[i:i+n]-np.array(r['center']);a=math.radians(m['turn']);c,s=math.cos(a),math.sin(a);local=np.column_stack((q[:,0]*c-q[:,2]*s,q[:,1],q[:,0]*s+q[:,2]*c));err=np.max(np.abs(local)-r['half']);mx=max(mx,float(err));assert err<.0001,(m['row'],err);i+=n
 strict+=m['strictNominalPaintClear'];counts[m['id']]=counts.get(m['id'],0)+1
assert i==len(V);assert sum(x['farTriangleCount'] for x in mounts['selected'])==len(I)
# Interchange models: parsed header, binary version and SHA uniqueness; full loader receipt separate.
glbs=[]
for f in sorted((p/'models').glob('*.glb')):
 data0=f.read_bytes();magic,ver,size=struct.unpack_from('<4sII',data0,0);assert magic==b'glTF' and ver==2 and size==len(data0);ln,typ=struct.unpack_from('<I4s',data0,12);assert typ==b'JSON';g=json.loads(data0[20:20+ln]);assert all(q['mode']==4 for m in g['meshes'] for q in m['primitives']);glbs.append((f.name,hashlib.sha256(data0).hexdigest()))
assert len(glbs)==10 and len(set(v for k,v in glbs))==10
receipt=dict(valid=True,source=data['receipt']['source'],checkedWorldNativeVertices=len(V),checkedNativeTriangles=len(I),invalidIndices=0,degenerateTriangles=0,invertedNormals=int((orientation< -1e-6).sum()),originalWorldOBBMaximumOverrunM=mx,sourceRows=len(set(m['row'] for m in mounts['selected'])),candidateSegments=len(mounts['selected']),strictNominalPaintClearSegments=strict,conditionalNominalPaintSegments=len(mounts['selected'])-strict,perFamily=counts,glbs=glbs)
(p/'verification.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2))
