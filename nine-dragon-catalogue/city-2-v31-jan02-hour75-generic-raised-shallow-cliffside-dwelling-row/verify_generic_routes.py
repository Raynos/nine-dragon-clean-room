"""Actual local independent triangle aperture recess checks, no source/route installation."""
from pathlib import Path
import json,struct,hashlib,numpy as np,math
D=Path(__file__).parent;M=json.load(open(D/'manifest.json'));row=M['models'][0]
raw=(D/'models'/row['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==row['sha256'];n=struct.unpack_from('<I',raw,12)[0];d=json.loads(raw[20:20+n]);b=raw[n+28:]
def acc(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];k=v.get('byteOffset',0);return np.frombuffer(b[k:k+v['byteLength']],dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]).reshape(a['count'],-1)
T=np.concatenate([acc(p['attributes']['POSITION'])[acc(p['indices']).reshape(-1,3)]for p in d['meshes'][0]['primitives']]).astype(float)
def intersect(A,u,y):
 q=A[:,:,:2];v=q[:,1]-q[:,0];w=q[:,2]-q[:,0];x=np.array([u,y])-q[:,0];den=v[:,0]*w[:,1]-v[:,1]*w[:,0];g=abs(den)>1e-10;v=v[g];w=w[g];x=x[g];den=den[g];a=(x[:,0]*w[:,1]-x[:,1]*w[:,0])/den;bb=(v[:,0]*x[:,1]-v[:,1]*x[:,0])/den;ok=(a>=-1e-8)&(bb>=-1e-8)&(a+bb<=1+1e-8);z=A[g][ok,:,2];return z[:,0]*(1-a[ok]-bb[ok])+z[:,1]*a[ok]+z[:,2]*bb[ok]

widths=[4.0,4.75,3.55,5.25,4.25]; heights=[3.8,4.50,3.68,4.25,3.98]; edges=np.cumsum([0]+widths)-sum(widths)/2
doors=wall=backs=roofs=support=0
for k,(w,h) in enumerate(zip(widths,heights)):
 l=float(edges[k])+.07;r=float(edges[k+1])-.07;c=(l+r)/2;zf=.65+.10*(k%3);zb=-.75-.07*(k%2)
 # unobstructed approach within doorway, genuine shallow recessed but permanently closed front panels
 for xx in np.linspace(c-.45,c+.45,7):
  for y in np.linspace(.67,2.05,9):
   rr=intersect(T,float(xx),float(y));assert len(rr) and zf-.46<max(rr)<zf-.11,(xx,y,rr);doors+=1
 for xx in [l+.33,r-.33,c-.87,c+.87]:
  for y in [.53,1.12,1.52,2.40,3.13]:
   if xx<c and k%2 and 1.69<y<2.62:continue
   rr=intersect(T,float(xx),y);assert len(rr) and zf-.01<max(rr)<zf+.21,(xx,y,rr);wall+=1
 for xx in np.linspace(l+.34,r-.34,7):
  for y in [.65,1.40,2.0,2.72,3.16]:
   rr=intersect(T,float(xx),y);assert len(rr) and zb-.22<min(rr)<zb+.006,(xx,y,rr);backs+=1
 for x in np.linspace(l+.32,r-.32,7):
  for z in [zb+.10,(zb+zf)/2,zf-.06]:
   q=intersect(T[:,:,[0,2,1]],float(x),float(z));assert len(q);q0=h+.13-.2*((z-(zb-.32))/(zf+.45-(zb-.32)));assert abs(max(q)-q0)<.055,(x,z,max(q),q0);roofs+=1
 for xx in [l+.19,c,r-.19]:
  for y in [-.99,-.73,-.38]:
   rr=intersect(T,xx,y);assert len(rr) and min(rr)<zb-.07,(xx,y,rr);support+=1
out={'scope':'Actual independent static binary, permanent closed recessed door panels, opaque body, true rear closure, uninterrupted sloping roofs and lower bearing support. No gameplay or source fit.','file':row['file'],'sha256':row['sha256'],'closedRecessedFrontRays':doors,'opaqueBodyRays':wall,'closedRearRays':backs,'actualContinuousRoofRays':roofs,'actualUnderBearingRays':support,'totalActualRayCount':doors+wall+backs+roofs+support};(D/'actual-generic-route-validation.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
