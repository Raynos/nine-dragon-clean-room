"""Independent decoded GLB check; exact source top plane, no topology duplicates, no unqualified native row."""
import json,struct,pathlib,sys,hashlib,collections,numpy as np,gzip
P=pathlib.Path(sys.argv[1]);rep=json.load(open(P/'representatives.json'));result=[];hs=set();coords=set()
D=json.load(gzip.open(P/'source-native.json.gz'));fits=json.load(gzip.open(P/'placements.json.gz'))
source={(r['cell'],r['row'],r['piece'],r['nativeHash']):r for r in D['rows']}
for q in fits:
 s=source[q['cell'],q['row'],q['piece'],q['nativeHash']];assert s['priorHashMatch'] and s['far'] and s['phone'] and s['squeezeMax']==0 and s['prior']['workerViewsOwnerOnly']==0
 assert all(not s['prior']['priorCoverage'].get(k,False) for k in ['geometry','materialOnly','physicalLegacyHold','previousPhysicalRankMatch','stableOwnerHold','targetHold'])
 assert q['center']==s['center'] and q['half']==s['half'] and q['paint']==s['paint']
 assert sum(r['piece']==q['piece'] for r in D['rows'])==1 and s['paint']['as'] in (16,18)
 assert q['maxTopCornerErrorM']==0.0 and abs(q['sourceTopAreaM2']-4*q['half'][0]*q['half'][2])<1e-8
for r in rep:
 b=(P/r['file']).read_bytes();assert (b[:4],*struct.unpack_from('<II',b,4))==(b'glTF',2,len(b));n,j=struct.unpack_from('<I4s',b,12);assert j==b'JSON';g=json.loads(b[20:20+n]);l,t=struct.unpack_from('<I4s',b,20+n);assert t==b'BIN\0';raw=b[28+n:];assert len(raw)==l
 def get(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5125:'<u4',5126:'<f4'}[a['componentType']]);c={'VEC3':3,'SCALAR':1}[a['type']];of=v.get('byteOffset',0)+a.get('byteOffset',0)
  assert of+a['count']*dt.itemsize*c<=v.get('byteOffset',0)+v['byteLength']<=len(raw)
  return np.frombuffer(raw,dt,a['count']*c,of).reshape(-1,c)
 tris=[];amin=1e20;normaldot=1.;vertexMap={};triIdx=[]
 for m in g['meshes'][0]['primitives']:
  V=get(m['attributes']['POSITION']);N=get(m['attributes']['NORMAL']);idx=get(m['indices']).reshape(-1,3);assert idx.max()<len(V)
  Q=V[idx].astype(float);C=np.cross(Q[:,1]-Q[:,0],Q[:,2]-Q[:,0]);A=np.linalg.norm(C,axis=1);assert A.min()>1e-9
  dot=(C[:,None,:]/A[:,None,None]*N[idx]).sum(axis=2);assert dot.min()>.999 and np.allclose(np.linalg.norm(N,axis=1),1,atol=1e-5)
  amin=min(amin,float(A.min()/2));normaldot=min(normaldot,float(dot.min()));tris.append(Q)
  for face in Q:triIdx.append([vertexMap.setdefault(tuple(v),len(vertexMap)) for v in face])
 T=np.concatenate(tris);h=np.array(r['half']);assert (abs(T)-h).max()<.0001 and len(T)==r['candidateTriangles']
 edges=collections.Counter();direct=collections.Counter()
 for tri in triIdx:
  assert len(set(tri))==3
  for a,b in zip(tri,tri[1:]+tri[:1]):edges[tuple(sorted((a,b)))]+=1;direct[(a,b)]+=1
 assert all(x==2 for x in edges.values()) and all(k==1 and direct[(b,a)]==1 for (a,b),k in direct.items())
 assert len(vertexMap)-len(edges)+len(T)==2
 top=T[np.all(abs(T[:,:,1]-h[1])<.0001,axis=1)];a=np.cross(top[:,1]-top[:,0],top[:,2]-top[:,0]);assert np.all(a[:,1]>0)
 toparea=np.linalg.norm(a,axis=1).sum()/2;assert abs(toparea-4*h[0]*h[2])<.0001
 volume=np.einsum('ij,ij->i',T[:,0],np.cross(T[:,1],T[:,2])).sum()/6;assert volume>0 and volume<=np.prod(h*2)+.001
 rawHash=hashlib.sha256((P/r['file']).read_bytes()).hexdigest();assert rawHash==r['sha256']
 xyz=(T-T.reshape(-1,3).min(axis=0))/np.maximum(T.reshape(-1,3).max(axis=0)-T.reshape(-1,3).min(axis=0),1e-12)
 geo=hashlib.sha256(repr(sorted(tuple(sorted(tuple(v) for v in np.round(t,5))) for t in xyz)).encode()).hexdigest()
 assert rawHash not in hs and geo not in coords;hs.add(rawHash);coords.add(geo)
 result.append(dict(file=r['file'],sha256=rawHash,normalizedGeometrySHA256=geo,triangles=len(T),weldedVertices=len(vertexMap),weldedEdges=len(edges),closedManifold=True,minTriangleAreaM2=amin,minNormalDot=normaldot,topExactCoverageAreaM2=float(toparea),signedVolumeM3=float(volume)))
(P/'geometry-independent.json').write_text(json.dumps({'validModels':len(result),'selectedNativeRows':len(fits),'independentBinaryChecks':result,'scope':'Independent GLB decode, exact geometric manifold after welding, unit normal orientation, original exposed top area, current native exact provenance.'},indent=2)+'\n')
print(json.dumps(result,indent=2))
