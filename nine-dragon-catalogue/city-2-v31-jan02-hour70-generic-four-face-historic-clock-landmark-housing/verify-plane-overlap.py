"""Decoded exact GLB triangle plane overlap auditor independent of generator.
No source room or fit data. Same-facing positive-area coplanarity is rejected;
shared opposite-facing internal joints are not counted as exposed-face z-fight.
"""
import numpy as np,json,struct,collections,hashlib
from pathlib import Path
R=Path(__file__).resolve().parent
def intersection(u,v):
 poly=list(u);cross=lambda a,b:a[0]*b[1]-a[1]*b[0]
 sign=np.sign(cross(v[1]-v[0],v[2]-v[0]))
 if sign==0:return 0.
 for l,r in zip(v,np.roll(v,-1,axis=0)):
  if not poly:return 0.
  out=[]
  for a,b in zip(poly,poly[1:]+poly[:1]):
   x=sign*cross(r-l,a-l);y=sign*cross(r-l,b-l)
   if x>=-1e-10:out.append(a)
   if (x<-1e-10)!=(y<-1e-10):out.append(a+(b-a)*x/(x-y))
  poly=out
 return abs(sum(cross(a,b)for a,b in zip(poly,poly[1:]+poly[:1])))/2 if len(poly)>2 else 0.
reports=[]
for r in json.load(open(R/'generic-model-manifest.json'))['models']:
 raw=(R/'models'/r['file']).read_bytes();sha=hashlib.sha256(raw).hexdigest();assert sha==r['sha256'];n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);B=raw[28+n:]
 def ac(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];ct=a['componentType'];cols={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
  return np.frombuffer(B[v['byteOffset']+a.get('byteOffset',0):v['byteOffset']+v['byteLength']],{5126:'<f4',5123:'<u2',5125:'<u4'}[ct]).reshape(-1,cols)
 T=[];materials=[]
 for p in g['meshes'][0]['primitives']:
  P=ac(p['attributes']['POSITION']);I=ac(p['indices']).reshape(-1,3);Q=P[I].astype('f8');T.append(Q);materials.extend([g['materials'][p['material']]['name']]*len(Q))
 T=np.concatenate(T);N=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);N/=np.linalg.norm(N,axis=1)[:,None];d=(N*T[:,0]).sum(1)
 groups=collections.defaultdict(list)
 for i in range(len(T)):groups[tuple(np.round(N[i],5))+(round(float(d[i]),5),)].append(i)
 bad=[];pairs=0
 for i in range(len(T)):
  key=tuple(np.round(N[i],5));cand=[]
  for e in [-1e-5,0,1e-5]:cand+=groups.get(key+(round(float(d[i]+e),5),),[])
  axis=int(abs(N[i]).argmax());axes=[a for a in range(3)if a!=axis];a=T[i][:,axes];lo=a.min(0);hi=a.max(0)
  for j in cand:
   if j<=i:continue
   if abs(d[j]-d[i])>3e-6 or N[i]@N[j]<1-1e-7:continue
   q=T[j][:,axes];z=np.minimum(hi,q.max(0))-np.maximum(lo,q.min(0))
   if min(z)<=1e-8:continue
   pairs+=1;area=intersection(a,q)/abs(N[i,axis])
   if area>1e-6:bad.append(dict(materialA=materials[i],materialB=materials[j],areaM2=area,triangleA=i,triangleB=j,normal=N[i].tolist(),plane=float(d[i])))
 reports.append(dict(file=r['file'],sha256=sha,sameFacingPlaneCandidatePairs=pairs,positiveAreaCoplanarTriangleOverlapCount=len(bad),overlaps=bad))
 print(r['file'],pairs,len(bad),[(q['materialA'],q['materialB'],q['areaM2'])for q in bad[:7]],flush=True)
(R/'actual-oriented-face-overlap-proof.json').write_text(json.dumps(reports,indent=2)+'\n')
assert all(not r['overlaps']for r in reports)
