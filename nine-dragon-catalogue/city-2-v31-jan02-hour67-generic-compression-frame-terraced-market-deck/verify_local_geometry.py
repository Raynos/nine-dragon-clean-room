"""Independent checks against actual exported GLB triangles. Generic design clearances, not source collision/route approval."""
from pathlib import Path
import json,struct,hashlib,numpy as np
R=Path(__file__).resolve().parent
ROOT=R
C=R;records=json.load(open(C/'authoring-receipt.json'));result=[]
def tris(p):
 raw=p.read_bytes();n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);B=raw[28+n:]
 def a(i):
  A=g['accessors'][i];V=g['bufferViews'][A['bufferView']];d={5126:'<f4',5123:'<u2',5125:'<u4'}[A['componentType']];k={'SCALAR':1,'VEC3':3}[A['type']]
  return np.frombuffer(B,d,count=A['count']*k,offset=V['byteOffset']+A.get('byteOffset',0)).reshape(-1,k)
 T=[];M=[]
 for p in g['meshes'][0]['primitives']:
  I=a(p['indices']).reshape(-1,3);T.extend(a(p['attributes']['POSITION'])[I]);M.extend([g['materials'][p['material']]['name']]*len(I))
 return np.asarray(T,dtype=np.float64),np.array(M)
def intersects_box(T,lo,hi):
 # Tight conservative broad-phase first; triangle-box separating-axis exact narrow phase.
 lo=np.array(lo,float);hi=np.array(hi,float);m=(lo+hi)/2;h=(hi-lo)/2;T=T[(T.max(1)>=lo-1e-8).all(1)&(T.min(1)<=hi+1e-8).all(1)];count=0
 for t in T:
  V=t-m;edge=[V[1]-V[0],V[2]-V[1],V[0]-V[2]];axes=[np.eye(3)[i] for i in range(3)]+[np.cross(edge[0],edge[1])]+[np.cross(e,a)for e in edge for a in np.eye(3)]
  hit=True
  for a in axes:
   n=np.linalg.norm(a)
   if n<1e-10:continue
   a=a/n;P=V@a;r=np.abs(a)@h
   if P.min()>r+1e-8 or P.max()<-r-1e-8:hit=False;break
  count+=hit
 return len(T),count
def projected_ray_hits(T,q):
 a=T[:,0,:2];b=T[:,1,:2];c=T[:,2,:2];d1=b-a;d2=c-a;d=q-a;det=d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0];nz=np.abs(det)>1e-9;det=np.where(nz,det,1.);u=(d[:,0]*d2[:,1]-d[:,1]*d2[:,0])/det;v=(d1[:,0]*d[:,1]-d1[:,1]*d[:,0])/det;m=nz&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6);z=T[:,0,2]+u*(T[:,1,2]-T[:,0,2])+v*(T[:,2,2]-T[:,0,2]);return z[m]
def ray(T,M,origin,direction,length):
 O=np.asarray(origin,float);D=np.asarray(direction,float);D=D/np.linalg.norm(D)
 e1=T[:,1]-T[:,0];e2=T[:,2]-T[:,0];h=np.cross(np.broadcast_to(D,e2.shape),e2);a=(e1*h).sum(1);ok=np.abs(a)>1e-9
 inv=np.zeros(len(a));inv[ok]=1/a[ok];s=O-T[:,0];u=(s*h).sum(1)*inv;q=np.cross(s,e1);v=(q*D).sum(1)*inv;d=(q*e2).sum(1)*inv
 keep=ok&(u>=-1e-7)&(v>=-1e-7)&((u+v)<=1+1e-7)&(d>1e-5)&(d<length-1e-5)
 z=np.flatnonzero(keep);z=z[np.argsort(d[z])];return [(float(d[i]),str(M[i])) for i in z]
for k,record in enumerate(records):
 modelPath=C/'models'/record['file'];T,M=tris(modelPath);tests=[]
 def ray_test(label,O,D,L,allowed=None):
  h=ray(T,M,O,D,L);first=h[0][1]if h else None;passed=not h if allowed is None else bool(first in allowed)
  tests.append({'test':label,'localOrigin':list(map(float,O)),'localDirection':list(map(float,D)),'localLength':float(L),'actualRayIntersections':len(h),'actualFirstHitMaterial':first,'passed':passed})
 def contact_ray(label,O,D,L,required):
  h=ray(T,M,O,D,L);found=set(q[1] for q in h);passed=required<=found
  tests.append({'test':label,'localOrigin':list(map(float,O)),'localDirection':list(map(float,D)),'localLength':float(L),'actualIntersectingMaterials':sorted(found),'requiredMaterials':sorted(required),'actualRayIntersections':len(h),'passed':passed})
 def box_test(label,lo,hi):
  broad,count=intersects_box(T,lo,hi);tests.append({'test':label,'localMin':list(map(float,lo)),'localMax':list(map(float,hi)),'broadCandidates':broad,'actualIntersectingTriangles':count,'passed':count==0})




 witnesses=json.loads((C/'generic-local-design-witnesses.json').read_text())['models'][k];assert witnesses['file']==record['file']
 for label,O,di,L,allowed in witnesses['rays']:ray_test(label,O,di,L,set(allowed))
 for label,O,di,L in witnesses['voidRays']:ray_test(label,O,di,L)
 passed=all(q['passed']for q in tests)
 result.append({'file':record['file'],'actualSHA256':hashlib.sha256(modelPath.read_bytes()).hexdigest(),'tests':tests,'passed':passed})
 print(record['file'],len(tests),'failed',[(q['test'],q['localOrigin'],q['actualFirstHitMaterial'])for q in tests if not q['passed']][:16],flush=True)
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Actual exported GLB triangles, predeclared independent local room aperture closures, physical unobstructed arc and public-route volumes, major bearing surfaces. No source placement.','allPassed':all(q['passed']for q in result),'models':result},indent=2))
assert all(q['passed']for q in result)
