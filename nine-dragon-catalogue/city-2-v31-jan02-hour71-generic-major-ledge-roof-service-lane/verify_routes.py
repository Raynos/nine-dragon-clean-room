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
# Complete cantilever landing: independent visual floor, clear vertical headroom and actual closed visual portal.
r=raymesh(tris(M['models'][0]));fl=[];head=[];closed=[];approach=[]
for i in range(9):
 x=-4.35+8.7*(i+.44)/10
 for k in range(8):
  z=.11+(5.7-.11)*(k+.48)/8
  t=r([x,3,z],[0,-1,0]);fl.append(t is not None and abs(3-t)<.025);head.append(r([x,.045,z],[0,1,0],2.40) is None)
for x in [-1.13,-.65,-.24,.24,.65,1.13]:
 for y in [.79,1.55,2.38]:
  t=r([x,y,4.9],[0,0,-1],6);closed.append(t is not None and .02<4.9-t<.52)
for z in [1.10,1.65,2.05]:approach.append(r([-4.7,1.55,z],[1,0,0],2.05) is None)
print('ledge',[(sum(a),len(a))for a in [fl,head,closed,approach]])
out.append({'file':M['models'][0]['file'],'landingFloorRays':sum(fl),'landingClearHeadroomRays':sum(head),'fixedClosedPortalRays':sum(closed),'openLateralApproachRays':sum(approach),'total':[len(fl),len(head),len(closed),len(approach)],'pass':all(fl+head+closed+approach)})
# Long side-grade stair and both actual open service door thresholds.
r=raymesh(tris(M['models'][1]));fl=[];head=[];land=[];landhead=[];doors=[];room=[];gable=[]
for i in range(44):
 x=-13.8+23*(i+.55)/44;y=8.8*(i+1)/44
 for z in [-1.10,-.66,0,.66,1.10]:
  t=r([x,16,z],[0,-1,0]);fl.append(t is not None and abs(16-t-y)<.025);head.append(r([x,y+.04,z],[0,1,0],2.4) is None)
for i in range(11):
 x=9.2+8.5*(i+.45)/11
 for z in [-.92,-.42,.22]:
  t=r([x,16,z],[0,-1,0]);land.append(t is not None and abs(16-t-8.8)<.025);landhead.append(r([x,8.84,z],[0,1,0],2.4) is None)
for z in [2.38,2.63,2.87,3.11,3.35]:
 for y in [9.5,10.2,10.8]:
  doors.append(r([9.45,y,z],[1,0,0],6.15) is None)
 for x in [10.12,11.42,12.62,14.2]:
  t=r([x,10.8,z],[0,-1,0]);room.append(t is not None and abs(10.8-t-8.915)<.035)
# Actual roof openings above both door lintels are closed by the triangular gable infills.
for z in [2.41,2.86,3.31]:
 for e,expected in [(-1,12.5-(9.82+.09)),(1,(15.38-.09)-12.5)]:
  t=r([12.5,11.98,z],[e,0,0],4)
  gable.append(t is not None and abs(t-expected)<.15)
print('roof',[(sum(a),len(a))for a in [fl,head,land,landhead,doors,room,gable]])
out.append({'file':M['models'][1]['file'],'exposedStairFloorRays':sum(fl),'exposedStairClearHeightRays':sum(head),'upperLandingFloorRays':sum(land),'upperLandingClearanceRays':sum(landhead),'bothRealDoorThroughRays':sum(doors),'actualInteriorFloorRays':sum(room),'closedActualGableRays':sum(gable),'total':[len(fl),len(head),len(land),len(landhead),len(doors),len(room),len(gable)],'pass':all(fl+head+land+landhead+doors+room+gable)})
# Real covered lane, recessed green threshold, fixed shut frontage, clear outer opening and real end opening.
r=raymesh(tris(M['models'][2]));fl=[];head=[];recess=[];closed=[];gap=[];end=[]
for i in range(30):
 x=i+.45
 for z in [-2.42,-1.4,-.7,.7,1.4,2.24]:
  t=r([x,2.5,z],[0,-1,0]);fl.append(t is not None and abs(2.5-t)<.025);head.append(r([x,.035,z],[0,1,0],2.4) is None)
for x in [16.77,17.1,17.43]:
 for y in [.9,1.6,2.12]:
  t=r([x,y,0],[0,0,-1],7);recess.append(t is not None and 4.98<t<5.22)
for c in [3.1,8.1,12.7,21.9,26.5]:
 for x in [c-.31,c+.10,c+.31]:
  t=r([x,1.25,0],[0,0,-1],5);closed.append(t is not None and 2.62<t<2.88)
for x in [11.7,12.25,12.85,13.32]:
 for y in [.9,1.65,2.30]:gap.append(r([x,y,0],[0,0,1],3.1) is None)
for z in [-.58,-.25,.25,.58]:
 for y in [.7,1.35,2.16]:end.append(r([28.8,y,z],[1,0,0],2.0) is None)
print('lane',[(sum(a),len(a))for a in [fl,head,recess,closed,gap,end]])
out.append({'file':M['models'][2]['file'],'actualClearLaneFloorRays':sum(fl),'actualClearLaneHeadroomRays':sum(head),'deepRealRecessRays':sum(recess),'fixedShutFrontRays':sum(closed),'realOuterOpeningRays':sum(gap),'realEndOpeningRays':sum(end),'total':[len(fl),len(head),len(recess),len(closed),len(gap),len(end)],'pass':all(fl+head+recess+closed+gap+end)})
(D/'actual-local-route-and-opening-clearance-proof.json').write_text(json.dumps({'scope':'Actual independent exported GLB local geometric ray probes only, no gameplay, no collision, no structural engineering, no original source fit.', 'models':out,'allPass':all(o['pass']for o in out)},indent=2)+'\n')
assert all(o['pass'] for o in out)
