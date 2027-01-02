"""Actual emitted generic model triangle ray floor, body clearance checks. No source fit or physical certification."""
from pathlib import Path
import json,struct,hashlib,numpy as np,math
D=Path(__file__).parent;M=json.load(open(D/'manifest.json'))
def load(row):
 raw=(D/'models'/row['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==row['sha256'];n=struct.unpack_from('<I',raw,12)[0];d=json.loads(raw[20:20+n]);b=raw[n+28:]
 def acc(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];k=v.get('byteOffset',0);return np.frombuffer(b[k:k+v['byteLength']],dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]).reshape(a['count'],-1)
 return np.concatenate([acc(p['attributes']['POSITION'])[acc(p['indices']).reshape(-1,3)]for p in d['meshes'][0]['primitives']]).astype(float)
def ray(t,x,z):
 q=t[:,:, [0,2]];u=q[:,1]-q[:,0];v=q[:,2]-q[:,0];a=np.array([x,z])-q[:,0];den=u[:,0]*v[:,1]-u[:,1]*v[:,0];good=np.abs(den)>1e-9;u=u[good];v=v[good];a=a[good];den=den[good];l=(a[:,0]*v[:,1]-a[:,1]*v[:,0])/den;r=(u[:,0]*a[:,1]-u[:,1]*a[:,0])/den;hit=(l>=-1e-8)&(r>=-1e-8)&(l+r<=1+1e-8);Y=t[good][hit,:,1];l=l[hit];r=r[hit];return Y[:,0]*(1-l-r)+Y[:,1]*l+Y[:,2]*r
def check(t,x,z,floor,low,high):
 y=ray(t,x,z);assert np.any(abs(y-floor)<3e-4),(x,z,floor,y);assert not np.any((y>low)&(y<high)),(x,z,floor,low,high,y)


counts={}
for row in M['models']:
 t=load(row);name=row['file']
 floor=under=0
 pts=np.array([[-23.8,0],[-3.4,0],[10.2,4.85],[20.0,9.6]])
 for i,(a,b) in enumerate(zip(pts,pts[1:])):
  delta=b-a;n=np.array([-delta[1],delta[0]])/np.linalg.norm(delta)
  for q in np.linspace(.07,.93,23):
   p=a+q*delta
   for u in np.linspace(-2.8,2.8,15):
    x,z=p+u*n;yy=ray(t,float(x),float(z));assert (abs(yy)<3e-4).any(),(x,z,yy);assert not ((yy>.15)&(yy<2.6)).any(),(x,z,yy);floor+=1
  for q in np.linspace(.12,.87,15):
   p=a+q*delta
   for u in [-2.4,0,2.4]:
    x,z=p+u*n;yy=ray(t,float(x),float(z));assert (abs(yy+.85)<3e-4).any(),(x,z,yy);under+=1
 counts[name]={'actualContinuousAngledOpenDeckFloorAndHeadroomRays':floor,'actualDeckUndersidePresenceRays':under}
(D/'actual-generic-route-validation.json').write_text(json.dumps({'scope':'Actual emitted generic GLB triangle rays for local selected scenic floor, clear route and physical opening; no source fit, collision or engineering certification.','models':counts},indent=2)+'\n');print(counts)
