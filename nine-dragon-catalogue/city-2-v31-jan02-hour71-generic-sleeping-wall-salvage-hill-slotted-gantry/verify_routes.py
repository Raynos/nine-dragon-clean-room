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
# Bunk bank: real clear front approach, each of 63 independent enclosure openings, no silhouette-only panel.
r=raymesh(tris(M['models'][0]));floors=[];heads=[];openings=[]
for x in np.linspace(-6.3,6.3,27):
 for z in np.linspace(1.57,2.96,7):
  t=r([x,3,z],[0,-1,0]);floors.append(t is not None and abs(3-t)<.003)
  heads.append(r([x,.02,z],[0,1,0],2.4) is None)
for l in range(9):
 for k in range(7):
  x=-7*1.85/2+(k+.5)*1.85;y=l*1.19+.70
  t=r([x,y,2.9],[0,0,-1],5)
  openings.append(t is not None and 2.9-t<.11 and 2.9-t>=-.51)
print('sleep',sum(floors),len(floors),sum(heads),len(heads),sum(openings),len(openings))
out.append({'file':M['models'][0]['file'],'clearStandingApproachFloor':sum(floors),'clearStandingApproachHeadroom':sum(heads),'realBerthOpeningRays':sum(openings),'total':[len(floors),len(heads),len(openings)],'pass':all(floors+heads+openings)})
# Salvage hill: actual full exported model step caps and summit, clear vertical free space at intended standing centers.
r=raymesh(tris(M['models'][1]));floors=[];heads=[];bad=[]
a=-1.65
for k in range(10):
 rad=6.18-k*.405;h=.58+k*.605;x=rad*math.cos(a);z=rad*math.sin(a)
 for ox,oz in [(0,0),(.18,0),(-.18,0),(0,.18),(0,-.18)]:
  t=r([x+ox,12,z+oz],[0,-1,0]);good=t is not None and abs(12-t-h)<.025;floors.append(good)
  heads.append(r([x+ox,h+.08,z+oz],[0,1,0],1.8) is None)
  if not good:bad.append([k,ox,oz,None if t is None else 12-t,h])
 a+=1.97/max(rad-.20,1.9)
for x,z in [(0,0),(-.45,0),(.45,0),(0,-.5),(-.45,-.5),(.45,-.5)]:
 t=r([x,12,z],[0,-1,0]);floors.append(t is not None and abs(12-t-6.55)<.025);heads.append(r([x,6.60,z],[0,1,0],1.8) is None)
print('hill',sum(floors),len(floors),sum(heads),len(heads),bad)
out.append({'file':M['models'][1]['file'],'clearStandingCapFloors':sum(floors),'clearStandingCapHeadroom':sum(heads),'total':[len(floors),len(heads)],'failDetails':bad,'pass':all(floors+heads)})
# Slotted metal runway: physical opaque plates between slots, physical grating bars and real open slots, roof/headroom independent.
r=raymesh(tris(M['models'][2]));floors=[];heads=[];bars=[];gaps=[];upper=[];upperGaps=[]
for z in np.linspace(-14.2,14.2,71):
 if any(abs(z-c)<.70 for c in [-8,0,8]):continue
 for x in [-1.45,-.83,.83,1.45]:
  t=r([x,3,float(z)],[0,-1,0]);floors.append(t is not None and abs(3-t)<.025)
  heads.append(r([x,.04,float(z)],[0,1,0],2.4) is None)
for c in [-8,0,8]:
 for x in [-1.665,-.865,.095,.895,1.535]:
  # Generated bar centers from -2.35+.045 + k*.16. Avoid main girder footprint.
  xx=-2.305+round((x+2.305)/.16)*.16
  t=r([xx,2,c],[0,-1,0],2.25);bars.append(t is not None and abs(2-t)<.014)
  t=r([xx+.08,2,c],[0,-1,0],2.12);gaps.append(t is None)
for z in np.arange(-14.3,14.1,.19)[::5]:
 for x in [-10.2,-9.5,-8.8]:
  t=r([x,15,float(z)+.023],[0,-1,0],2.1);upper.append(t is not None and abs(15-t-13.2)<.014)
  t=r([x,15,float(z)+.11],[0,-1,0],1.87);upperGaps.append(t is None)
print('slots',[(sum(x),len(x))for x in [floors,heads,bars,gaps,upper,upperGaps]])
out.append({'file':M['models'][2]['file'],'solidPanelFloorRays':sum(floors),'lowerPanelHeadroomRays':sum(heads),'lowerPhysicalGrateBarRays':sum(bars),'lowerRealBarGapRays':sum(gaps),'upperPhysicalGrateBarRays':sum(upper),'upperRealBarGapRays':sum(upperGaps),'total':[len(floors),len(heads),len(bars),len(gaps),len(upper),len(upperGaps)],'pass':all(floors+heads+bars+gaps+upper+upperGaps)})
(D/'actual-local-route-and-opening-clearance-proof.json').write_text(json.dumps({'scope':'Actual independent exported GLB local geometric ray probes only, no gameplay, no collision, no structural engineering, no original source fit.', 'models':out,'allPass':all(o['pass']for o in out)},indent=2)+'\n')
assert all(o['pass'] for o in out)
