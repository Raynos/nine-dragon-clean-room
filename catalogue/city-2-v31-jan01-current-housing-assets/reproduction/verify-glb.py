from pathlib import Path
import json,struct,hashlib,sys,collections,gzip
import numpy as np
P=Path(sys.argv[1]);Q=Path(sys.argv[2]);prior=Path(sys.argv[3]);allold=set();oldbinary=set();oldrows=[]
for f in sorted(prior.glob('*.json')):
 d=json.load(open(f));count=0
 for k,v in d.items():
  if k=='_audit' or not isinstance(v,dict):continue
  for r in v.get('files',[]):
   if 'normalized_geometry_sha256' in r:
    allold.add(r['normalized_geometry_sha256']);oldbinary.add(r['sha256']);count+=1
 oldrows.append({'receipt':f.name,'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'models':count})
reps={r['file']:r for r in json.load(open(P/'representatives.json'))};source={r['piece']:r for r in json.load(gzip.open(Q/'whole-source-owners.json.gz'))};fit={r['id']:r for r in json.load(gzip.open(Q/'placements.json.gz'))}
rows=[]
for f in sorted(P.glob('*.glb')):
 b=f.read_bytes();magic,ver,length=struct.unpack_from('<4sII',b);assert magic==b'glTF' and ver==2 and length==len(b)
 jl,jt=struct.unpack_from('<I4s',b,12);assert jt==b'JSON';d=json.loads(b[20:20+jl]);bl,bt=struct.unpack_from('<I4s',b,20+jl);assert bt==b'BIN\0' and 28+jl+bl==len(b)
 raw=b[28+jl:];rep=reps[f.name];own=source[rep['source']['piece']];center=np.asarray(own['source']['center'])
 def acc(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];dt=np.dtype({5125:'<u4',5126:'<f4'}[a['componentType']]);c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dt.itemsize*c)
  assert off+max(0,a['count']-1)*stride+c*dt.itemsize<=v.get('byteOffset',0)+v['byteLength']<=len(raw)
  return np.ndarray((a['count'],c),dtype=dt,buffer=raw,offset=off,strides=(stride,dt.itemsize))
 geom=[];corners=0;caps=0;vertices=[];tris=[];base=0;areas=[]
 assert len(d['meshes'][0]['primitives'])==6
 for i,v in enumerate(d['meshes'][0]['primitives']):
  pos=acc(v['attributes']['POSITION']);ix=acc(v['indices']).astype(np.int64).reshape(-1,3);n=acc(v['attributes']['NORMAL']);uv=acc(v['attributes']['TEXCOORD_0'])
  assert np.isfinite(pos).all() and ix.min()>=0 and ix.max()<len(pos) and np.allclose(np.linalg.norm(n,axis=1),1,atol=1e-4)
  cross=np.cross(pos[ix[:,1]].astype(float)-pos[ix[:,0]],pos[ix[:,2]].astype(float)-pos[ix[:,0]])
  assert (np.sum(cross[:,None,:]*n[ix],axis=2)>0).all();assert np.linalg.norm(cross,axis=1).min()>1e-10
  areas.extend(np.linalg.norm(cross,axis=1).tolist())
  geom.append(pos[ix].astype(float));vertices.extend(pos.tolist());tris.extend((ix+base).tolist());base+=len(pos)
  sf=own['stockFaces'][i];original=(np.asarray(sf['world'])-center).astype('f')
  assert set(map(tuple,original)).issubset(set(map(tuple,pos)));corners+=4
  if i in (2,3):
   actual=sorted(tuple(sorted(tuple(x) for x in p)) for p in pos[ix]);src=sorted(tuple(sorted(tuple(x) for x in p)) for p in original[np.asarray(sf['indices']).reshape(-1,3)])
   assert actual==src;caps+=2
 weld={};ids=[weld.setdefault(tuple(x),len(weld)) for x in vertices];edges=collections.Counter()
 for a,b,c in tris:
  a,b,c=ids[a],ids[b],ids[c]
  assert len({a,b,c})==3
  for x,y in ((a,b),(b,c),(c,a)):edges[tuple(sorted([x,y]))]+=1
 assert all(v==2 for v in edges.values()) and len(weld)-len(edges)+len(tris)==2
 xyz=np.concatenate(geom).reshape(-1,3);xyz=(xyz-xyz.min(axis=0))/np.maximum(xyz.max(axis=0)-xyz.min(axis=0),1e-12);faces=sorted(tuple(sorted(tuple(x)for x in np.round(face,5)))for face in xyz.reshape(-1,3,3));norm=hashlib.sha256(repr(faces).encode()).hexdigest();sha=hashlib.sha256(f.read_bytes()).hexdigest()
 assert norm not in allold and sha not in oldbinary,('historical duplicate',f.name)
 rows.append({'file':f.name,'sourcePiece':rep['source']['piece'],'bytes':f.stat().st_size,'sha256':sha,'normalized_geometry_sha256':norm,'triangles':len(tris),'min_double_area':min(areas),'exactStockFaceCorners':corners,'stockCapTrianglesExact':caps,'closedManifold':True})
assert len(rows)==len(set(r['normalized_geometry_sha256'] for r in rows))==len(set(r['sha256'] for r in rows))
rec={'worker-new-housing':{'files':rows,'glb_count':len(rows),'triangles_sum_across_exports':sum(r['triangles'] for r in rows),'unique_binary_hashes':len(rows)},'_audit':{'priorDistinctNormalized':len(allold),'priorDistinctBinary':len(oldbinary),'priorReceiptModels':sum(r['models']for r in oldrows),'priorReceipts':oldrows,'novelGeometryModels':len(rows),'novelBinaryModels':len(rows),'zeroArea':0,'sourceStockCornersExact':sum(r['exactStockFaceCorners']for r in rows),'sourceStockCapsExact':sum(r['stockCapTrianglesExact']for r in rows),'scope':'Independent real GLB byte parse, all distinct normalized geometry vs verified prior public H10–23 B receipts, all six original source cap/corner bytes checked in owner-local GLB; no game integration.'}}
(P/'glb-independent.json').write_text(json.dumps(rec,indent=2)+'\n')
print(rec['_audit'])
