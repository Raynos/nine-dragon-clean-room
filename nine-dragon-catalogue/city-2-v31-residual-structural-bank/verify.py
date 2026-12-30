import json,sys,gzip,hashlib,pathlib,struct
import numpy as np
P=pathlib.Path(sys.argv[1]);REG=pathlib.Path(sys.argv[2]);H=pathlib.Path(sys.argv[3]); R=json.load(open(P/'representatives.json'))
fits=json.load(gzip.open(P/'placements.json.gz')); ids=set(r['piece'] for r in fits);matched=[];register={}
for fn in sorted(REG.glob('view-addresses-*.json.gz')):
 raw=gzip.decompress(fn.read_bytes()); register[fn.name]=hashlib.sha256(raw).hexdigest()
 for c in json.loads(raw):
  for x in c['rows']:
   owners=set(str(o[1]) for o in x['o'])
   if owners&ids and (x['v'] or x['c']):matched.append({'cell':c['cell'],'owners':list(owners&ids),'v':len(x['v']),'c':len(x['c'])})
assert len(register)==22 and not matched,matched
history=set()
for f in H.glob('*/representatives.json'):
 if not ('v31' in f.parent.name):continue
 try:
  d=json.load(open(f))
  if isinstance(d,dict):continue
  for x in d:
   if isinstance(x,dict) and x.get('normalizedGeometrySHA256'):history.add(x['normalizedGeometrySHA256'])
 except Exception: pass
checks=[];new=set()
for r in R:
 raw=(P/r['file']).read_bytes();assert len(raw)%4==0 and raw[:4]==b'glTF' and int.from_bytes(raw[4:8],'little')==2 and int.from_bytes(raw[8:12],'little')==len(raw)
 jl=struct.unpack('<I',raw[12:16])[0]; g=json.loads(raw[20:20+jl]); blob=raw[28+jl:]
 assert r['sha256']==hashlib.sha256(raw).hexdigest()
 def get(i):
  a=g['accessors'][i]; b=g['bufferViews'][a['bufferView']];n={'VEC3':3,'SCALAR':1}[a['type']];return np.frombuffer(blob,{5125:'<u4',5126:'<f4'}[a['componentType']],a['count']*n,b.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
 tris=[];poss=[]; maxnorm=0.
 for prim in g['meshes'][0]['primitives']:
  v=get(prim['attributes']['POSITION']);n=get(prim['attributes']['NORMAL']);ix=get(prim['indices']).reshape(-1,3);assert ix.max()<len(v)
  a=v[ix];cross=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);l=np.linalg.norm(cross,axis=1);assert (l>0).all()
  err=np.linalg.norm(cross/l[:,None]-n[ix[:,0]],axis=1).max();maxnorm=max(maxnorm,float(err));assert err<.001
  tris.extend(a.tolist());poss.extend(v.tolist())
 V=np.array(poss);T=np.array(tris);half=np.array(r['half'])
 assert np.all(np.isfinite(V)) and np.max(np.abs(V)-half)<1e-5
 assert len(T)==r['candidateTriangles']
 # independent canonical signature: normalised positions sorted within
 # triangles and lexicographically across tris, invariant to material order.
 norm=np.rint(T/half*1e5).astype(np.int32)
 rows=[]
 for t in norm:
  rows.append(tuple(v for p in sorted(map(tuple,t)) for v in p))
 sha=hashlib.sha256(np.asarray(sorted(rows),dtype='<i4').tobytes()).hexdigest()
 assert sha not in new and r['normalizedGeometrySHA256'] not in history;new.add(sha)
 assert np.max(np.abs(V),axis=0).tolist()==[float(np.float32(q)) for q in half],(r['file'],np.max(np.abs(V),axis=0),half)
 top=T[np.all(np.abs(T[:,:,1]-half[1])<2e-5,axis=1)]
 area=float(np.linalg.norm(np.cross(top[:,1]-top[:,0],top[:,2]-top[:,0]),axis=1).sum()/2)
 assert abs(area-4*half[0]*half[2])<.005
 checks.append(dict(file=r['file'],sha256=r['sha256'],canonicalTriangleHash=sha,triangleCount=len(T),topAreaM2=area,maxNormalError=maxnorm,bounds=[V.min(0).tolist(),V.max(0).tolist()]))
assert sum(r['candidateTriangles'] for r in fits)==len(json.load(gzip.open(P/'candidate-scene.json.gz'))['indices'])//3
out=dict(currentRegisterShards=len(register),decodedRegisterHashes=register,matchedWorkerOwnerViewsOrControls=matched,historyNormalizedHashes=len(history),independentBinaryChecks=checks,sourceFitRows=len(fits),note='current 22 register shards independently scanned stable owner IDs; no closed apertures or named controls associated with target owners.')
(P/'independent-validation.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({k:v for k,v in out.items() if k!='decodedRegisterHashes'},indent=2))
