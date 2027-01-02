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

center=entry=roof=walls=tables=0
# Central floor kept clear all directions in actual complete interior, not including fixed perimeter furnishings.
for axis in [0,1]:
 Q=T if axis==0 else T[:,:,[2,1,0]]
 for x in np.linspace(-3.2,3.2,15):
  for y in np.linspace(.20,3.20,16):
   rr=intersect(Q,float(x),float(y));assert not np.any((rr>-3.35)&(rr<3.35)),(axis,x,y,rr);center+=1
for x in np.linspace(-1.05,1.05,9):
 for y in np.linspace(.23,2.45,13):
  rr=intersect(T,float(x),float(y));assert np.any((rr>7.70)&(rr<8.15)),(x,y,rr);entry+=1
for x in np.linspace(-9.85,9.85,13):
 for z in np.linspace(-7.55,7.55,13):
  rr=intersect(T[:,:,[0,2,1]],float(x),float(z));assert np.any(abs(rr-4.85)<.0003)and np.any(abs(rr-5.09)<.0003);roof+=1
# Real side and rear physical closure with no invented windows. 
for axis in [0,1]:
 Q=T if axis==0 else T[:,:,[2,1,0]];D0=7.9 if axis==0 else 10.2
 for x in [-5.6,-4.3,-2.8,2.8,4.3,5.6]:
  for y in [.35,1.44,2.13,3.35,4.27]:
   rr=intersect(Q,x,y);assert len(rr) and max(rr)>=D0 and min(rr)<=-D0;walls+=1
# actual local gaps between the three independent side tables, along z. No physical crossing table rails or surfaces. 
for x in [-7.65,7.65]:
 for z in [-1.825,1.825]:
  for dx in [-.64,-.3,0,.3,.64]:
   rr=intersect(T[:,:,[0,2,1]],x+dx,z);assert not np.any((rr>.60)&(rr<1.16)),(x,z,dx,rr)
centers=[(x,z,np.pi/2)for x in [-7.65,7.65]for z in [-3.65,0,3.65]]+[(x,z,0.)for x in [-4.2,4.2]for z in [-6.12,6.12]]
for x,z,a in centers:
 t=np.array([np.cos(a),0,-np.sin(a)]);n=np.array([np.sin(a),0,np.cos(a)])
 for u in [-1.,-.7,.7,1.]:
  for v in [-.38,.38]:
   p=np.array([x,0,z])+u*t+v*n;rr=intersect(T[:,:,[0,2,1]],p[0],p[2]);assert np.any(abs(rr-1.005)<.0003),(x,z,u,v,rr);tables+=1
 for u in [-1.39,1.39]:
  for v in [-.62,.62]:
   p=np.array([x,0,z])+u*t+v*n;rr=intersect(T[:,:,[0,2,1]],p[0],p[2]);assert np.any(abs(rr-.75)<.0003),(x,z,u,v,rr);tables+=1
for x in [-4.9,4.9]:
 for u in [-.45,0,.45]:
  for z in [-.45,0,.45]:
   rr=intersect(T[:,:,[0,2,1]],x+u,z);assert np.any(abs(rr-.98)<.0003);tables+=1
out={'scope':'Actual static independent scenic recreational hall. Clear central floor, closed scenic entrance, opaque windowless exterior roof and four walls, actual 10 perimeter and 2 side-table surface and bearing checks; no gameplay/operation/source installation.','file':row['file'],'sha256':row['sha256'],'centralClearRays':center,'closedScenicEntranceRays':entry,'fullRoofRays':roof,'closedExteriorWallRays':walls,'actualTableSurfaceAndLegRays':tables,'intertableOpenGapRays':20,'totalActualRayCount':center+entry+roof+walls+tables+20};(D/'actual-generic-route-validation.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
