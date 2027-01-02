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
W=17.8;D0=13.4;floor=[0,3.65,6.72,9.83,12.95,16.08];results=[]
for side in range(4):
 a=side*math.pi/2;u=np.array([math.cos(a),0,-math.sin(a)]);v=np.array([0,1,0]);n=np.array([math.sin(a),0,math.cos(a)]);wid=W if side%2==0 else D0;dep=D0/2 if side%2==0 else W/2;A=T@np.stack([u,v,n]).T;cnt=0;wall=0;count=5 if side%2==0 else 4;px=wid/count
 for i in range(1,5):
  y,top=floor[i:i+2]
  for k in range(count):
   x=-wid/2+px*k;end=x+px;w0=x+.58+.14*((i+k+side)%3);w1=end-.53-.12*((2*k+i+side)%3);lo=y+.82+.08*((i+k)%2);hi=top-.45;bal=(k+2*i+side)%4==0;boxy=(k+i+3*side)%7==0
   if bal:lo=y+.35;hi=top-.37
   if i==4 and k==count-1 and side in [1,3]:w0=x+.9;w1=end-.93;lo=y+1.05
   if not (bal or boxy or (i+k+side)%3==0):
    for fx in [.23,.48,.78]:
     for fy in [.25,.70]:
      ans=intersect(A,w0+(w1-w0)*fx,lo+(hi-lo)*fy);assert len(ans), (side,i,k);z=max(ans)-dep;assert -.52<z<-.15,(side,i,k,fx,fy,z);cnt+=1
   # Adjacent opaque panel point at y away from band (actual full wall coverage, no false no-face claims).
   ans=intersect(A,x+.28,y+1.10);assert len(ans);assert max(ans)-dep>-.06,(side,i,k,max(ans)-dep);wall+=1
 results.append({'side':side,'verifiedActualRecessRays':cnt,'verifiedAdjacentClosedWallRays':wall})
assert all(q['verifiedActualRecessRays']>=12 for q in results);r={'scope':'Actual independent local housing GLB: frontmost ray proves physical inset window face behind broad wall surface on all four elevations; adjacent opaque coverage independently tested; no source fit, game admission or gameplay claim.','file':row['file'],'sha256':row['sha256'],'results':results,'totalActualRayCount':sum(v['verifiedActualRecessRays']+v['verifiedAdjacentClosedWallRays']for v in results)}
(D/'actual-generic-route-validation.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
