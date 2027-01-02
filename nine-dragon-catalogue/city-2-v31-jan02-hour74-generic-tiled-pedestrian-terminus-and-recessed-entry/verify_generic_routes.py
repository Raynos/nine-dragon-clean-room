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
# The center approach is not an operating game door. Its actual opaque back is behind authentic stepped open space.
clear=blocked=stairs=0
for x in np.linspace(-2.4,2.4,17):
 for y in np.linspace(2.0,3.80,11):
  rr=intersect(T,float(x),float(y));assert len(rr);z=max(rr);assert -4.3<z<-.9,(x,y,z);clear+=1
for xx in [-6.78,-5.2,-4.0,4.0,5.2,6.78]:
 for y in np.linspace(.52,4.32,13):
  rr=intersect(T,xx,float(y));assert len(rr);assert max(rr)>-.3,(xx,y,max(rr));blocked+=1
# Probe the real static floor steps (orthogonal x/z projection, y depth). A roof hit does not pass the floor test.
A=T[:,:,[0,2,1]]
for x in np.linspace(-2.2,2.2,11):
 for i in range(10):
  z=1.22-i*.49-.245;rr=intersect(A,float(x),z);expected=.035+i*.19;assert len(rr) and np.any(abs(rr-expected)<.0003),(x,i,rr);stairs+=1
out={'scope':'Actual independent local GLB triangle rays: clear scenic recessed approach and genuinely blocked back, opaque side walls, actual continuous ascending step surfaces. No playable passage, source fit or operational entrance.','file':row['file'],'sha256':row['sha256'],'closedScenicRearApproachRays':clear,'opaqueSideWallRayCount':blocked,'actualStairTreadSurfaceRayCount':stairs,'totalActualRayCount':clear+blocked+stairs};(D/'actual-generic-route-validation.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
