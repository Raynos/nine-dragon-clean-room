"""Independent actual GLB old/new comparison. Local generic art only; no source world data."""
import numpy as np,struct,json,hashlib,collections,sys
from pathlib import Path
R=Path(__file__).resolve().parent
D=json.loads((R/'same-family-side-return-design-receipt.json').read_text())
def read(p):
 raw=p.read_bytes();magic,ver,sz=struct.unpack_from('<4sII',raw);assert(magic,ver,sz)==(b'glTF',2,len(raw))
 n,ty=struct.unpack_from('<I4s',raw,12);g=json.loads(raw[20:20+n]);B=raw[28+n:]
 def view(i):v=g['bufferViews'][i];return B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
 def ac(i):
  a=g['accessors'][i];n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
  return np.frombuffer(view(a['bufferView']),{5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']],count=a['count']*n,offset=a.get('byteOffset',0)).reshape(-1,n)
 mats={m['name']:(m['pbrMetallicRoughness']['baseColorFactor'],m['pbrMetallicRoughness']['metallicFactor'],m['pbrMetallicRoughness']['roughnessFactor'],m['normalTexture']['scale'],hashlib.sha256(view(g['images'][g['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView'])).hexdigest(),hashlib.sha256(view(g['images'][g['textures'][m['normalTexture']['index']]['source']]['bufferView'])).hexdigest())for m in g['materials']}
 T=[];keys=[];attributes=[];names=[]
 for q in g['meshes'][0]['primitives']:
  p=q['attributes'];P=ac(p['POSITION']);N=ac(p['NORMAL']);U=ac(p['TEXCOORD_0']);ix=ac(q['indices']).reshape(-1,3)
  ma=g['materials'][q['material']]['name'];X=P[ix];nor=N[ix];uv=U[ix]
  cross=np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0]);mag=np.linalg.norm(cross,axis=1)
  assert (mag>1e-8).all() and ((cross*nor[:,0]).sum(1)/mag>.999).all() and np.isfinite(uv).all()
  T.extend(X);names.extend([ma]*len(X))
  for t,n,u in zip(X,nor,uv):
   h=hashlib.sha256(t.astype('<f4').tobytes()+ma.encode()).hexdigest()
   keys.append(h);attributes.append(hashlib.sha256(np.where(n==0,np.float32(0),n).astype('<f4').tobytes()+np.where(u==0,np.float32(0),u).astype('<f4').tobytes()).hexdigest())
 return dict(sha=hashlib.sha256(raw).hexdigest(),T=np.asarray(T,'f8'),keys=keys,attrs=attributes,mats=mats,names=names)

def triangle_clip(T,lo,hi):
 p=list(T)
 for a in range(3):
  for bound,sg in [(lo[a],1),(hi[a],-1)]:
   if len(p)<3:return 0
   out=[]
   for u,v in zip(p,p[1:]+p[:1]):
    x=(u[a]-bound)*sg;y=(v[a]-bound)*sg
    if x>=0:out.append(u)
    if (x>=0)!=(y>=0):out.append(u+(v-u)*x/(x-y))
   p=out
 if len(p)<3:return 0
 p=np.array(p);return float(np.linalg.norm(np.cross(p[1:-1]-p[0],p[2:]-p[0]),axis=1).sum()/2)

def intersect2(t,v):
 cross=lambda a,b:a[0]*b[1]-a[1]*b[0]
 poly=list(t);sign=np.sign(cross(v[1]-v[0],v[2]-v[0]))
 if sign==0:return 0
 for a,b in zip(v,np.roll(v,-1,axis=0)):
  if not poly:return 0
  out=[]
  for u,w in zip(poly,poly[1:]+poly[:1]):
   x=sign*cross(b-a,u-a);y=sign*cross(b-a,w-a)
   if x>=-1e-10:out.append(u)
   if (x<-1e-10)!=(y<-1e-10):out.append(u+(w-u)*x/(x-y))
  poly=out
 return abs(sum(cross(u,w)for u,w in zip(poly,poly[1:]+poly[:1])))/2 if len(poly)>2 else 0.
O=read(Path(sys.argv[1]));N=read(R/'models'/D['revised']['file'])
assert O['sha']==D['canonicalOriginalSHA256'] and N['sha']==D['revised']['sha256'] and O['mats']==N['mats']
a=collections.Counter(O['keys']);b=collections.Counter(N['keys']);rm=collections.Counter(D['removedTriangleHashes']);ad=collections.Counter(D['addedTriangleHashes'])
assert not(rm-a);assert a-rm+ad==b
assert np.array_equal(O['T'].min((0,1)),N['T'].min((0,1))) and np.array_equal(O['T'].max((0,1)),N['T'].max((0,1)))
roof=collections.Counter(D['unchangedRoofRelatedTriangleHashes']);assert not (roof-(a-rm)) and not(roof-b)
# Compare actual POSITION/NORMAL/UV/material of all unchanged original triangle instances.
ka=collections.defaultdict(collections.Counter);kb=collections.defaultdict(collections.Counter)
for h,v in zip(O['keys'],O['attrs']):ka[h][v]+=1
for h,v in zip(N['keys'],N['attrs']):kb[h][v]+=1
retain=a-rm
bad=[h for h,c in retain.items()if sum((ka[h]&kb[h]).values())<c];print('actual retained normal/UV differing excluding signed zero',len(bad),flush=True);assert not bad
T=N['T'];dims=T.max(1)-T.min(1);L=T.min(1);H=T.max(1)
normal=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);normal/=np.linalg.norm(normal,axis=1)[:,None];plane=(normal*T[:,0]).sum(1)
bykey=collections.defaultdict(list)
for i,h in enumerate(N['keys']):bykey[h].append(i)
changed=[];components=[]
for rec in D['newComponentTriangleHashes']:
 ids=[bykey[h][0]for h in rec['triangleHashes']];X=T[ids];changed.extend(ids)
 ed=collections.Counter()
 for u,v,w in X:
  q=(tuple(u),tuple(v),tuple(w))
  for e in ((q[0],q[1]),(q[1],q[2]),(q[2],q[0])):ed[e]+=1
 assert all(ed[(v,u)]==n==1 for (u,v),n in ed.items())
 Q=X-X[0,0];vol=np.einsum('ij,ij->i',Q[:,0],np.cross(Q[:,1],Q[:,2])).sum()/6
 assert vol>1e-8;components.append((X,float(vol),rec['role']))
# Existing original geometry unchanged except the explicit side shell volume. Positive-area coplanarity
# check every revised-side triangle against other actual triangles, including untouched material bands.
pairs=0;bad=[]
groups=collections.defaultdict(list)
for i in range(len(T)):groups[tuple(np.round(normal[i],4))+(round(float(plane[i]),5),)].append(i)
changed_set=set(changed)
for i in changed:
 key=tuple(np.round(normal[i],4));cand=[]
 for e in (-1e-5,0,1e-5):cand+=groups.get(key+(round(float(plane[i]+e),5),),[])
 axis=int(abs(normal[i]).argmax());xy=[a for a in range(3)if a!=axis];p=T[i][:,xy]
 for j in cand:
  if i==j or (j in changed_set and j<i):continue
  if abs(plane[i]-plane[j])>5e-6 or normal[i]@normal[j]<1-1e-7:continue
  q=T[j][:,xy];delta=np.minimum(p.max(0),q.max(0))-np.maximum(p.min(0),q.min(0))
  if np.min(delta)<=1e-8:continue
  pairs+=1;area=intersect2(p,q)/abs(normal[i,axis])
  if area>1e-6:bad.append((i,j,area))

if bad:
 debug=[dict(a=i,b=j,area=float(v),roleA=N['names'][i],roleB=N['names'][j],normal=normal[i].tolist(),A=T[i].tolist(),B=T[j].tolist())for i,j,v in bad]
 (R.parent/'private'/'held-side-plane-overlap.json').write_text(json.dumps(debug,indent=2)+'\n')
 print('held overlap',len(bad),collections.Counter(tuple(x['normal'])for x in debug).most_common(8),flush=True)
 print('largest',sorted(debug,key=lambda z:z['area'],reverse=True)[:3],flush=True)
 assert not bad
# Exact old and new guard definitions. Existing original guard proof retained; clip actual candidate triangles.
guards=D['revised']['localClearancePrisms'];assert guards[:len(D['oldGuardDatums'])]==D['oldGuardDatums'];gf=[];checks=0
for i,g in enumerate(guards):
 lo=np.array(g['strictLocalMinXYZ'])+.00001;hi=np.array(g['strictLocalMaxXYZ'])-.00001
 hit=np.where((H>lo).all(1)&(L<hi).all(1))[0];checks+=len(hit)
 cross=[int(j)for j in hit if triangle_clip(T[j],lo,hi)>1e-9]
 # Existing original positive component centre proof holds unchanged; any new components must not contain guard centre.
 center=(lo+hi)/2;contained=[]
 for k,(X,vol,role)in enumerate(components):
  if not((center>X.min((0,1))+1e-6).all()and(center<X.max((0,1))-1e-6).all()):continue
  nn=np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0]);out=(nn*(center-X[:,0])).sum(1)
  if (out<-1e-8).all():contained.append(k)
 if cross or contained:gf.append((i,g['name'],cross,contained))
 assert not cross and not contained,(i,g['name'],cross,contained)
# Actual sparse aperture first-hit ray confirms backing surfaces, not a floating painted dark patch.
rays=[]
for rec in D['targetedSideComponents']:
 if not rec['actualRecessWindow']:continue
 lo=np.array(rec['localMinXYZ']);hi=np.array(rec['localMaxXYZ']);j=rec['genericRowIndex'];k=rec['genericFloorIndex'];sg=-1 if rec['side']=='left' else 1;x=lo[0]if sg<0 else hi[0]
 g=next(z for z in guards[len(D['oldGuardDatums']):] if abs((z['strictLocalMinXYZ'][0]+z['strictLocalMaxXYZ'][0])*.5-(x-(.13+.041)*sg))<1e-5 and lo[1]<z['strictLocalMinXYZ'][1]<hi[1])
 center=(np.array(g['strictLocalMinXYZ'])+np.array(g['strictLocalMaxXYZ']))*.5;origin=np.array([x+(.001-.041)*sg,center[1],center[2]]);direction=np.array([-sg,0,0],float)
 e1=T[:,1]-T[:,0];e2=T[:,2]-T[:,0];hh=np.cross(direction,e2);A=(e1*hh).sum(1);ok=abs(A)>1e-10;f=np.divide(1,A,out=np.zeros(len(T)),where=ok);s=origin-T[:,0];u=f*(s*hh).sum(1);qq=np.cross(s,e1);v=f*(qq@direction);dd=f*(qq*e2).sum(1);sel=ok&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(dd>=0);ii=np.where(sel)[0];assert len(ii)>0;ind=ii[np.argmin(dd[ii])];depth=float(dd[ind]-.001);assert .216<depth<.225,(rec['side'],j,k,depth,N['names'][ind]);rays.append(dict(depth=depth,material=N['names'][ind]))
# Exact decoded triangle vertical bearing witness of every exposed revised side shell.
# The original floor and roof seat triangles remain untouched. A small physical
# interlock at both ends is required, not a floating numerical plane offset.
def y_hits(T,p):
 q=T[:,0][:,[0,2]];u=T[:,1][:,[0,2]]-q;v=T[:,2][:,[0,2]]-q;w=np.array(p)-q;det=u[:,0]*v[:,1]-u[:,1]*v[:,0];ok=abs(det)>1e-10
 a=np.divide(w[:,0]*v[:,1]-w[:,1]*v[:,0],det,out=np.zeros(len(T)),where=ok);b=np.divide(u[:,0]*w[:,1]-u[:,1]*w[:,0],det,out=np.zeros(len(T)),where=ok)
 return T[:,0,1][ok&(a>=-1e-8)&(b>=-1e-8)&(a+b<=1+1e-8)] + (a*(T[:,1,1]-T[:,0,1])+b*(T[:,2,1]-T[:,0,1]))[ok&(a>=-1e-8)&(b>=-1e-8)&(a+b<=1+1e-8)]
skip=collections.Counter(D['removedTriangleHashes']);ret=[]
for i,h in enumerate(O['keys']):
 if skip[h]:skip[h]-=1
 else:ret.append(i)
Ret=O['T'][ret]
supports=[]
for q in D['targetedSideComponents']:
 lo=np.array(q['localMinXYZ']);hi=np.array(q['localMaxXYZ']);sg=-1 if q['side']=='left'else 1;x=(lo[0] if sg<0 else hi[0])-.15*sg
 witnesses=[]
 for z in [lo[2]+.22*(hi[2]-lo[2]),lo[2]+.82*(hi[2]-lo[2])]:
  p=[x,z];oldY=y_hits(Ret,p)
  for X,vol,role in components:
   yy=y_hits(X,p)
   if len(yy)<2:continue
   low,high=yy.min(),yy.max()
   if abs(low-(lo[1]-.04))>2e-5 or abs(high-(hi[1]-.16))>2e-5:continue
   lowtops=oldY[abs(oldY-lo[1])<2e-5]
   highbots=oldY[(oldY>=hi[1]-.225)&(oldY<=hi[1]-.175)]
   assert len(lowtops)>0 and len(highbots)>0
   lower=float(lowtops.max()-low);upper=float(high-highbots.max())
   assert lower>.035 and upper>.015
   witnesses.append(dict(localXZ=p,sideBottom=float(low),oldFloorTop=float(lowtops.max()),sideTop=float(high),oldUpperBearingBottom=float(highbots.max()),lowerInterlockM=lower,upperInterlockM=upper))
 assert witnesses,(q['oldComponentIndex'],q['side'])
 supports.append(dict(oldSideComponent=q['oldComponentIndex'],actualTriangleWitnesses=witnesses))
report=dict(scope='Same independently authored generic family only; revised side shells source-neutral without source fit/runtime. Exact original GLB immutable.',originalSHA256=O['sha'],revisedSHA256=N['sha'],oldTriangles=len(O['T']),newTriangles=len(T),exactRetainedOriginalTriangles=sum(retain.values()),originalRoofRelatedTrianglesExact=sum(roof.values()),removedOldSideTriangles=sum(rm.values()),addedNewSideTriangles=sum(ad.values()),oldMaterialPBRAndTexturesByteExact=True,materialCount=len(O['mats']),originalLocalBoundsExact=True,unchangedOriginalGuardDatums=len(D['oldGuardDatums']),newSideGuardDatums=len(guards)-len(D['oldGuardDatums']),guardCandidateTriangleClips=checks,guardFailures=gf,positiveClosedNewComponents=len(components),minimumNewSignedVolume=min(v for x,v,n in components),newRoofChanged=False,newSideSameFacingTrianglePositiveOverlapCount=len(bad),newSideCandidatePlanePairs=pairs,actualSparseRecessRayChecks=len(rays),actualSparseRecessRays=rays,actualSideFloorAndRoofSeatBearingWitnesses=supports,actualSideFloorAndRoofSeatBearingCount=sum(len(x['actualTriangleWitnesses'])for x in supports))
(R/'actual-same-family-binary-delta-and-guards-proof.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
