"""Independent actual exported GLB geometric ray checks in freely authored local metres, not original collision/placement or navigation."""
from pathlib import Path
import json, math,struct
import numpy as np
D=Path(__file__).resolve().parent;M=json.loads((D/'manifest.json').read_text())
def tris(row):
 raw=(D/'models'/row['file']).read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);b=raw[n+28:]
 def arr(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];start=v.get('byteOffset',0);r=np.frombuffer(b[start:start+v['byteLength']],dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);return r.reshape(a['count'],-1)
 return np.concatenate([arr(p['attributes']['POSITION'])[arr(p['indices']).ravel()].reshape(-1,3,3) for p in j['meshes'][0]['primitives']]).astype(float)
def raymesh(T):
 a=T[:,0];e=T[:,1]-a;f=T[:,2]-a
 def ray(o,d,maxT=500):
  o=np.asarray(o,float);d=np.asarray(d,float);p=np.cross(d,f);det=(e*p).sum(1);mask=abs(det)>1e-9
  q=o-a;i=np.divide(1,det,out=np.zeros_like(det),where=mask);u=(q*p).sum(1)*i;v=(np.cross(q,e)*d).sum(1)*i;t=(f*np.cross(q,e)).sum(1)*i
  h=mask&(u>=-1e-7)&(v>=-1e-7)&(u+v<=1+1e-7)&(t>1e-6)&(t<maxT)
  return float(t[h].min()) if h.any() else None
 return ray

out=[]
def add(row,groups):
 print(row['file'],[(name,sum(q),len(q)) for name,q in groups],flush=True)
 out.append({'file':row['file'],'groups':{name:{'pass':sum(q),'total':len(q)} for name,q in groups},'pass':all(all(q)for _,q in groups)})
r=raymesh(tris(M['models'][0]));face=[];roof=[];gable=[];window=[];foot=[];roofbacks=[]
for a,b,Y in [(-17,-7.9,4.2),(-7.6,2.1,7.15),(2.35,13,4.95),(13.25,23.2,6.65)]:
 for x in np.linspace(a+.25,b-.25,12):
  for y in [.55,Y*.43,Y-.15]:
   q=r([float(x),float(y),6.0],[0,0,-1],3.0);face.append(q is not None and 1.55<q<1.90)
  for z in [-4.73,4.02]:
   q=r([float(x),Y+.250,z],[0,-1,0],.4);roof.append(q is not None and .10<q<.23)
for a,b,Y in [(-16.75,-9,4.32),(3.0,10.25,5.07)]:
 for z in [-2.3,-.8,.7,2.0]:
  for sign in [-1,1]:
   x=a-.5 if sign==1 else b+.5;q=r([x,Y+1.1,z],[sign,0,0],1.2);gable.append(q is not None and .43<q<.68)
for cx,cz,W,L,Y,H in [(-4.4,-.55,5.3,4.4,7.25,2.75),(.02,-.45,3.4,4,10.66,2.4),(13.85,-1.10,2.9,4.7,6.77,2.8),(18.28,-.85,4.8,5,6.77,2.95),(20.1,-.65,3.8,3.8,10.4,2.35)]:
 z=cz+L/2
 for i in [0,2]:
  x=cx-W/2+W*(i+.5)/3
  # avoid frame center mullion and inspect recessed opaque surface behind wall depth.
  for dx in [-.22,.22]:
   q=r([x+dx,Y+1.38,z+.7],[0,0,-1],1.2);window.append(q is not None and .72<q<.87)
 for x in [cx-W/2+.20,cx+W/2-.20]:
  q=r([x,Y+.25,cz],[0,-1,0],.5);foot.append(q is not None and abs(q-.25)<.025)
 for z0 in [cz-L/2-.2,cz+L/2+.2]:
  q=r([cx,H+Y+1.0,z0],[0,-1,0],1.8);roofbacks.append(q is not None and q<1.25)
add(M['models'][0],[('opaqueBearingMass',face),('roofCapSupport',roof),('closedGableEnds',gable),('recessedOpaqueHutWindows',window),('hutSolidFloorSupport',foot),('actualRoofOverhangCoverage',roofbacks)])
r=raymesh(tris(M['models'][1]));floor=[];head=[];hallRoof=[];posts=[];shore=[]
for a,b,z0,z1 in [(-12,-4,-.7,5.5),(-4,3.6,-.7,6.1),(3.6,12,-.7,7.)]:
 for x in np.linspace(a+.23,b-.23,13):
  for z in [.04,1.5,2.8,4.1,5.0]:
   q=r([float(x),.25,z],[0,-1,0],.5);floor.append(q is not None and .23<q<.41)
   head.append(r([float(x),.035,z],[0,1,0],2.42) is None)
 for x in np.linspace(a+.43,b-.43,4):
  for z in [z0+.25,z1-.32]:
   q=r([float(x),-6.9,z],[0,1,0],8.5);posts.append(q is not None and q<3.0) # submerged within pile; collar hit first
for x in np.linspace(4.3,11.3,15):
 for z in [1.3,2.3,3.3,4.3,5.3]:
  q=r([float(x),7,z],[0,-1,0],5);hallRoof.append(q is not None and .9<q<3.5)
for x in np.linspace(-11.9,11.9,21):
 q=r([float(x),-3,-.615],[0,0,-1],.4);shore.append(q is not None and .012<q<.093)
add(M['models'][1],[('deckFloorSupport',floor),('clearDeckHallHeadroom',head),('deepBearingPostSupport',posts),('actualGabledHallRoofCoverage',hallRoof),('continuousShoreAnchor',shore)])
(D/'actual-local-route-and-opening-clearance-proof.json').write_text(json.dumps({'scope':'Exported binary geometry support, aperture and clearance probes in generic local coordinates, no source or gameplay placement.','results':out},indent=2)+'\n');assert all(q['pass']for q in out)
