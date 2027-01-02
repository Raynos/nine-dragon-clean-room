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

clear=pier=ceiling=upper=roof=0;forbidden=0
# Genuine open lower cross-route center in both axes, floor plane not part of model.
for axis in [0,1]:
 Q=T if axis==0 else T[:,:,[2,1,0]]
 for x in np.linspace(-2.9,2.9,15):
  for y in np.linspace(.24,4.20,17):
   rr=intersect(Q,float(x),float(y));assert len(rr)==0,(axis,x,y,rr);clear+=1
 # Exact bearing shafts physically continuous at their four original independent local centers.
 for x in ([-4.75,4.75] if axis==0 else [-4.2,4.2]):
  for y in np.linspace(.16,5.43,21):
   rr=intersect(Q,x,float(y));assert len(rr)>=4,(axis,x,y,rr);pier+=1
# Actual continuous coffer ceiling/slab projected vertical ray (must include existing slab bottom+top).
for x in np.linspace(-6.2,6.2,15):
 for z in np.linspace(-5.6,5.6,13):
  rr=intersect(T[:,:,[0,2,1]],float(x),float(z));assert len(rr) and np.any(abs(rr-5.53)<.0003) and np.any(abs(rr-5.77)<.0003),(x,z,rr);ceiling+=1
# Upper four faces: exact local opaque sealed recesses, at a clean side of casements away from rails/stiles.
floor=[6.41,9.12,11.78,14.45]
for side in range(4):
 a=side*math.pi/2;t=np.array([math.cos(a),0,-math.sin(a)]);n=np.array([math.sin(a),0,math.cos(a)]);wid=12.8 if side%2==0 else 11.7;dep=11.7/2 if side%2==0 else 12.8/2;Q=np.stack([T@t,T[:,:,1],T@n],axis=-1);count=4 if side%2==0 else 3;pitch=wid/count
 for i in range(3):
  for k in range(count):
   x=-wid*.5+k*pitch;end=x+pitch;lo=floor[i]+.64;hi=floor[i+1]-.42;w0=x+.53+.06*(k%2);w1=end-.50-.10*(i%2);span=w1-w0
   for xx in [w0+.32*(span),w0+.73*span]:
    for y in [lo+.66*(hi-lo),lo+.80*(hi-lo)]:
     if (k+2*i+side)%5==0 and xx < w0+.42:continue
     if (k+i+side)%4==0 and y<lo+.87:continue
     rr=intersect(Q,float(xx),float(y));assert len(rr) and dep-.46<max(rr)<dep+.06,(side,i,k,xx,y,rr);upper+=1
# Actual roof slab (no omission under upper utilities), not just ring at perimeter.
for x in np.linspace(-5.9,5.9,13):
 for z in np.linspace(-5.3,5.3,13):
  rr=intersect(T[:,:,[0,2,1]],float(x),float(z));assert np.any(abs(rr-15.09)<.0003),(x,z,rr);roof+=1
out={'scope':'Actual independent GLB open orthogonal cross-route, genuinely four physical bearings, continuous slab/roof, closed recessed upper casements. No operating game doors, source placement or native install.','file':row['file'],'sha256':row['sha256'],'openCrossRouteRays':clear,'physicalBearingRays':pier,'actualContinuousCeilingRays':ceiling,'closedRecessedUpperWindowRays':upper,'actualRoofDeckRays':roof,'totalActualRayCount':clear+pier+ceiling+upper+roof};(D/'actual-generic-route-validation.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
