"""Fit of new brace centre-lines to unchanged packed steel-leg source axes."""
import gzip,json,math
from pathlib import Path
import numpy as np
r=Path(__file__).parent;s=json.loads(gzip.decompress((r/'stock-context.json.gz').read_bytes()));D=json.loads(gzip.decompress((r/'source-native.scene.json.gz').read_bytes()))
legFit=[]
for i,e in enumerate(s['anchors']):
 ps=[x for x in s['ownerPieces'] if str(x['g'])==str(2556+i) and x['shape']=='bar'];a=math.radians(e['turn']);C,S=math.cos(a),math.sin(a)
 assert len(ps)==4
 def local(v):
  dx,dy,dz=v[0]-e['x'],v[1]-s['ROAD'],v[2]-e['z'];return C*dx-S*dz,dy,S*dx+C*dz
 errors=[]
 for p in ps:
  a,b=map(local,p['ends'])
  for y in [4.6,9.2,13.5,17.4,20.8,23.4]:
   t=(y-a[1])/(b[1]-a[1]);actual=np.array([a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t]);half=3.2+(0.8-3.2)*min(1,max(0,y/(s['HUB']-s['ROAD']-1)));native=np.array([math.copysign(half,a[0]),math.copysign(half,a[2])]);errors.append(float(np.linalg.norm(actual-native)))
 assert max(errors)<0.08
 legFit.append(dict(owner=str(2556+i),engine=e['id'],joints=len(errors),jointCentreMaxDeltaMetres=max(errors),stockLegWidth=.8))
areas=[]
for n,d in D['scene'].items():
 p=np.array(d['pos']).reshape(-1,3);f=np.array(d['index']).reshape(-1,3)
 ar=np.linalg.norm(np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]),axis=1)/2
 assert ar.min()>1e-10
 areas.append(dict(mesh=n,triangles=len(ar),degenerate=int((ar<1e-10).sum()),minArea=float(ar.min())))
print(json.dumps(dict(legFit=legFit,meshAreasIncludingNumberVariants=areas),indent=2))
