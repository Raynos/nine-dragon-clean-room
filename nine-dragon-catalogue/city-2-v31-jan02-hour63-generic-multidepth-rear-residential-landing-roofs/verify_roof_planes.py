"""Exact indexed GLB roof/cap role audit including slopes, bearing and positive volume footprints."""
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
   if x>=-1e-9:out.append(a)
   if (x<-1e-9)!=(y<-1e-9):out.append(a+(b-a)*x/(x-y))
  poly=out
 return abs(sum(cross(a,b)for a,b in zip(poly,poly[1:]+poly[:1])))/2 if len(poly)>2 else 0.
def hits(T,p):
 A=T[:,0][:,[0,2]];U=T[:,1][:,[0,2]]-A;V=T[:,2][:,[0,2]]-A;W=p-A
 det=U[:,0]*V[:,1]-U[:,1]*V[:,0];valid=abs(det)>1e-10
 u=np.divide(W[:,0]*V[:,1]-W[:,1]*V[:,0],det,out=np.zeros(len(T)),where=valid)
 v=np.divide(U[:,0]*W[:,1]-U[:,1]*W[:,0],det,out=np.zeros(len(T)),where=valid)
 y=T[:,0,1]+u*(T[:,1,1]-T[:,0,1])+v*(T[:,2,1]-T[:,0,1])
 return y[valid&(u>=-1e-7)&(v>=-1e-7)&(u+v<=1+1e-7)]
reports=[]
for r in json.load(open(R/'component-and-aperture-datums.json')):
 raw=(R/'models'/r['file']).read_bytes();sha=hashlib.sha256(raw).hexdigest();assert sha==r['sha256']
 n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);B=raw[28+n:]
 def ac(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];ct=a['componentType'];cols=3 if a['type']=='VEC3' else 1
  return np.frombuffer(B[v['byteOffset']:v['byteOffset']+v['byteLength']],{5126:'<f4',5123:'<u2',5125:'<u4'}[ct]).reshape(-1,cols)
 parts={g['materials'][q['material']]['name']:(ac(q['attributes']['POSITION']),ac(q['indices']).reshape(-1,3))for q in g['meshes'][0]['primitives']}
 C=[];T=[];ci=[]
 for i,c in enumerate(r['componentDatums']):
  P,I=parts[c['material']];a=c['vertexStart'];b=a+sum(c['faceSizes']);Q=P[I[(I[:,0]>=a)&(I[:,0]<b)]].astype('f8')
  C.append((Q,c['role'],Q.min((0,1)),Q.max((0,1))));T.append(Q);ci.extend([i]*len(Q))
 T=np.concatenate(T);ci=np.array(ci);N=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);mag=np.linalg.norm(N,axis=1);N/=mag[:,None];d=(N*T[:,0]).sum(1)
 tags={'roof-bearing-cornice','gable-roof','eave-band','roof-cover','parapet','parapet-cap','parapet-return','roof-room','roof-room-cap','roof-vent-tower','roof-vent-cap','monitor-structural-body','monitor-hood','roof-flue','flue-cap'}
 roofids={i for i,c in enumerate(C)if c[1]in tags};groups=collections.defaultdict(list)
 for i in range(len(T)):groups[tuple(np.round(N[i],4))+(round(float(d[i]),5),)].append(i)
 bad=[];pairs=0
 for i in np.flatnonzero(np.isin(ci,list(roofids))):
  key=tuple(np.round(N[i],4));cand=[]
  for e in [-1e-5,0,1e-5]:cand+=groups.get(key+(round(float(d[i]+e),5),),[])
  axis=int(abs(N[i]).argmax());axes=[a for a in range(3)if a!=axis];a=T[i][:,axes];lo=a.min(0);hi=a.max(0)
  for j in cand:
   if ci[j]==ci[i] or (ci[j]in roofids and j<i):continue
   if abs(d[j]-d[i])>5e-6 or N[i]@N[j]<1-1e-7:continue
   q=T[j][:,axes];z=np.minimum(hi,q.max(0))-np.maximum(lo,q.min(0))
   if min(z)<=1e-8:continue
   pairs+=1;area=intersection(a,q)/abs(N[i,axis])
   if area>1e-6:bad.append(dict(componentA=C[ci[i]][1],componentB=C[ci[j]][1],area=area,triA=int(i),triB=int(j)))
 roof=[];errs=[]
 for idx in sorted(roofids):
  Q,tag,lo,hi=C[idx];NN=np.cross(Q[:,1]-Q[:,0],Q[:,2]-Q[:,0]);area=(hi[0]-lo[0])*(hi[2]-lo[2]);top=float(NN[:,1][NN[:,1]>0].sum()/2);bot=float(-NN[:,1][NN[:,1]<0].sum()/2)
  # All intended roof members are convex solid prisms; projected top and underside must each cover the entire exact bounding footprint.
  if abs(top-area)>max(1e-5,area*1e-6) or abs(bot-area)>max(1e-5,area*1e-6):errs.append((idx,tag,'incomplete footprint',top,bot,area))
  candidates=[(j,c)for j,c in enumerate(C)if j!=idx and c[2][1]<lo[1]-1e-5 and c[3][1]>=lo[1]-1e-5 and all(min(c[3][a],hi[a])-max(c[2][a],lo[a])>1e-7 for a in (0,2))]
  supported=0;samples=0;proof=[]
  # Actual ray in shared horizontal footprint against triangles of convex, closed components, not AABB as final witness.
  for j,c in candidates:
   low=np.maximum(lo,c[2]);high=np.minimum(hi,c[3]);ok=False
   for fx in (.12,.35,.5,.65,.88):
    for fz in (.12,.35,.5,.65,.88):
     p=np.array([low[0]+(high[0]-low[0])*fx,low[2]+(high[2]-low[2])*fz]);y=hits(Q,p);z=hits(c[0],p);samples+=1
     if len(y)>=2 and len(z)>=2 and z.max()>=y.min()-1e-5 and z.min()<y.min()-1e-5:
      supported+=1;ok=True
      if len(proof)<3:proof.append(dict(bearingRole=c[1],positionXZ=p.tolist(),roofUnderside=float(y.min()),supportTop=float(z.max())))
   if ok and supported>=25:break
  if not supported:errs.append((idx,tag,'no downward bearing sample'))
  roof.append(dict(component=idx,role=tag,projectedTopM2=top,projectedUndersideM2=bot,footprintM2=area,actualSupportSamples=supported,attemptedSamples=samples,proof=proof))
 report=dict(file=r['file'],sha256=sha,explicitRoofComponents=len(roof),orientedPlaneTrianglePairChecks=pairs,sameFacingRoofTrianglePositiveAreaOverlapCount=len(bad),overlaps=bad,unsupportedOrFootprintFailures=errs,roof=roof)
 reports.append(report);print(r['file'],len(roof),len(bad),errs[:8],flush=True)
(R/'actual-indexed-roof-plane-and-bearing-proof.json').write_text(json.dumps(reports,indent=2)+'\n')
assert all(not r['overlaps']and not r['unsupportedOrFootprintFailures']for r in reports)
