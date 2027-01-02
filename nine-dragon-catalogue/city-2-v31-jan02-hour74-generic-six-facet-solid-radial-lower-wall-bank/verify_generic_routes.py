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

R=35.2;step=math.radians(16.5);tan=math.tan(step*.5);W=2*R*tan;floor=[.32,4.70,9.62,14.30,19.45];results=[]
for k in range(6):
 a=(k-2.5)*step;u=np.array([math.cos(a),0,-math.sin(a)]);v=np.array([0,1,0]);n=np.array([math.sin(a),0,math.cos(a)]);A=T@np.stack([u,v,n]).T;cx=R;count=3+(1 if k in [1,4] else 0);bay=(W-.70)/count;rays=0;closed=0
 for i in range(4):
  low,top=floor[i:i+2]
  for j in range(count):
   x=-W/2+.35+j*bay;end=x+bay;lo=low+1.16+.13*((i+j+k)%3);hi=top-.88;w0=x+.53+.13*((i+2*j)%2);w1=end-.54-.10*((j+k)%3)
   if j in [0,count-1] and (k+i)%3==0:lo+=.42;hi-=.22
   if i==3:hi-=.30
   if (i+j+k)%3!=0:
    for f in [.23,.72]:
     for y in [lo+(hi-lo)*.27,lo+(hi-lo)*.73]:
      ans=intersect(A,w0+(w1-w0)*f,y);assert len(ans);z=max(ans)-R;assert -.52<z<-.14,(k,i,j,f,y,z);rays+=1
 for x in np.linspace(-2.6,2.6,9):
  for y in [1.42,3.22,7.15,11.6,15.89,18.42]:
   ans=intersect(A,float(x),y);assert len(ans);z=min(ans)-(R-5.30);assert -1.0<z<-.015,(k,x,y,z);closed+=1
 results.append({'facet':k,'actualOuterRecessRays':rays,'actualInwardClosedOpaqueWallRays':closed})
assert all(q['actualOuterRecessRays']>=20 and q['actualInwardClosedOpaqueWallRays']==54 for q in results)
out={'scope':'Actual independent GLB triangle local rays: outer physically inset closed panes behind broad facade, and literal solid inward surface across all six facets. No source fit, route or structural certification.','file':row['file'],'sha256':row['sha256'],'results':results,'totalActualRayCount':sum(q['actualOuterRecessRays']+q['actualInwardClosedOpaqueWallRays']for q in results)};(D/'actual-generic-route-validation.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
