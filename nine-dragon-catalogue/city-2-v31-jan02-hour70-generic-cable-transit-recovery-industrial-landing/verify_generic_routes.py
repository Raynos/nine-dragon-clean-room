"""Actual emitted generic model triangle ray floor, body clearance, and net-locus checks. No source fit or physical certification."""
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
 t=load(row);name=row['file'];n=0
 if name.startswith('ornamental'):
  for x in np.linspace(-1.0,1.0,13):
   for z in -3.07+np.arange(19)*.34:check(t,x,z,.02,.035,3.1);n+=1
  counts[name]={'centralPassengerDeckAndEntranceRays':n,'selectedClearBodySpaceM':3.065}
 elif name.startswith('large-cantilevered'):
  for x in np.linspace(-7.6,7.6,21):
   for z in [-3.0,-2.8,-2.5,-2.2,-1.9]:check(t,x,z,.12,.14,2.25);n+=1
  netChecks=0
  for u in np.linspace(0,1,29)[1:-1:2]:
   for v in np.linspace(0,1,15)[1:-1:2]:
    x=-7.1+14.2*u;z=1.55+6.75*v;y=1.20+.60*v*v-.90*math.sin(math.pi*v)*(.78+.22*math.cos(4*math.pi*u));yy=ray(t,x,z);assert np.any(abs(yy-y)<.10),(x,z,y,yy);netChecks+=1
  counts[name]={'clearOriginalGenericDeckRays':n,'actualSagLocusRopeIntersectionRays':netChecks,'selectedClearBodySpaceM':2.11,'netStaticNoCollisionClaim':True}
 else:
  for x in np.linspace(-.85,.85,11):
   for z in np.linspace(-7.5,-4.5,13):check(t,x,z,.46,.48,2.5);n+=1
  for x in np.linspace(-.85,.85,11):
   for z in np.linspace(4.95,6.65,11):check(t,x,z,10.15,10.17,12.75);n+=1;assert np.any(abs(ray(t,x,z)-9.9)<3e-4)
  upper=0
  for x in [-2.8,-2.45,2.45,2.8]:
   for z in [3.15,3.45,3.9,4.3,4.6,6.9,7.2,7.6,8.0,8.35]:check(t,x,z,9.9,9.92,11.9);upper+=1
  counts[name]={'lowLandingAndActualParkedCageBodyRays':n,'upperSideRouteRays':upper,'cageFloorContactsActualLocalDeck':True,'selectedUpperSideClearM':1.98}
(D/'actual-generic-route-validation.json').write_text(json.dumps({'scope':'Actual generic GLB triangle ray local floor-contact and clearance/source-free net locus. Model-only visual QA, not source fit, engineering, physical collision, installation or native/gameplay.','models':counts},indent=2)+'\n');print(counts)
