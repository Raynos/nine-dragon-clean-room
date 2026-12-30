"""Read-only independent candidate-scene verification from emitted float32 buffers."""
import sys,pathlib,gzip,json,collections,math,hashlib
import numpy as np
P=pathlib.Path(sys.argv[1]);raw=json.load(gzip.open(P/'source-native-group283.json.gz'));s={ (r['cell'],r['row'],r['piece']):r for r in raw['rows']}
receipt={}
for variant in ['full','lean']:
 D=P if variant=='full' else P/'lean';fit=json.load(gzip.open(D/'placements.json.gz'));q=json.load(gzip.open(D/'candidate-scene.json.gz'))
 pos=np.asarray(q['positions'],dtype=np.float32).reshape(-1,3);idx=np.asarray(q['indices'],dtype=np.int64).reshape(-1,3);col=np.asarray(q['linearColors'],dtype=np.float32).reshape(-1,4)
 v=0;t=0;up=0;deg=0;maxOver=0.;weldPass=0;weldApprox=0;cornerPass=0;minArea=1e9
 for f in fit:
  S=s[(f['cell'],f['row'],f['piece'])];n=f['candidateVertices'];m=f['candidateTriangles']; V=pos[v:v+n];T=idx[t:t+m]-v
  assert T.min()>=0 and T.max()<n and np.isfinite(V).all()
  A=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);areas=np.linalg.norm(A,axis=1)*.5;minArea=min(minArea,float(areas.min()));assert areas.min()>1e-8
  st=np.asarray(S['nativeMesh']['pos'],np.float32).reshape(24,3);si=np.asarray(S['nativeMesh']['idx']).reshape(-1,3)
  # Independently compute current source rotation inverse, all output points remain in source OBB.
  x,y,z,w=[f['rot'][k] for k in 'xyzw'];rot=np.array([[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],[2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],[2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]])
  over=float(np.max(np.abs((V-np.array(f['center']))@rot)-np.array(f['half'])));maxOver=max(maxOver,over);assert over<.00008
  def K(tri):return tuple(sorted(tuple(map(float,v)) for v in tri))
  outTris={K(V[q]) for q in T};F={tuple(map(float,v)) for v in V};assert all(tuple(map(float,p)) in F for p in st);cornerPass+=1
  for sttri in si:
   a,b,c=st[sttri]; normal=np.cross(b-a,c-a);normal=normal/np.linalg.norm(normal)
   if normal[1]>.4:assert K(st[sttri]) in outTris;up+=1
  # Check exact welded triangle edges first; then tolerant local vertex
  # bins only if float32 world conversion differs at native corners.
  def manifold(p):
   ids={};vv=[ids.setdefault(tuple(map(float,w)),len(ids)) for w in p]
   edges=collections.Counter(tuple(sorted((vv[a],vv[b]))) for q in T for a,b in zip(q,np.roll(q,-1)))
   return all(count==2 for count in edges.values())
  if manifold(V):weldPass+=1
  else:
   assert manifold(np.round(V.astype(float),4)),(variant,f['piece'],f['row'])
   weldApprox+=1
  v+=n;t+=m
 assert v==len(pos)==len(col) and t==len(idx);assert len(fit)==427
 assert up==2*sum(f['upwardFacesExact'] for f in fit)
 receipt[variant]={'candidateSceneSHA256':hashlib.sha256((D/'candidate-scene.json.gz').read_bytes()).hexdigest(),'verifiedRows':len(fit),'allNativeCornersPresent':cornerPass,'originalUpwardFaceTrianglesExact':up,'maxOBBOverrunM':maxOver,'minimumTriangleAreaM2':minArea,'exactFloat32WeldManifoldRows':weldPass,'tolerance0p1mmWeldManifoldRows':weldApprox,'triangles':len(idx),'vertices':len(pos)}
(P/'geometry-independent.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(receipt,indent=2))
