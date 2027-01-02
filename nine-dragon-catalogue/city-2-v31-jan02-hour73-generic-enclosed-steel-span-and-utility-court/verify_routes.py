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

r=raymesh(tris(M['models'][0]));side=[];roof=[];base=[];ends=[]
for x in np.linspace(-23.5,23.5,53):
 for y in [-1.2,-.35,.35,1.2]:
  for sign in [-1,1]:
   q=r([float(x),y,sign*3.0],[0,0,-sign],1.2);side.append(q is not None and .28<q<.57)
 for z in [-1.22,.3,1.21]:
  q=r([float(x),2.5,z],[0,-1,0],1.0);roof.append(q is not None and .30<q<.47)
for x in [-22.275,22.275]:
 for z in [-1.0,0,1.0]:
  q=r([x,-2.65,z],[0,1,0],1.0);base.append(q is not None and .18<q<.34)
for sign in [-1,1]:
 for z in [-1.55,-.85,0,.85,1.55]:
  for y in [-1.15,-.25,1.15]:
   q=r([sign*24.15,y,z],[-sign,0,0],.6);ends.append(q is not None and .10<q<.35)
add(M['models'][0],[('closedMetalPrimaryVerticalFaces',side),('upperFoldContinuous',roof),('endBearingShoes',base),('closedEndCaps',ends)])
r=raymesh(tris(M['models'][1]));access=[];floor=[];stairs=[];clear=[];pipe=[];board=[];floorPipe=[];platformSeams=[];boardSeams=[]
A=6.7;B=11.7
# Both actual local net gaps, avoid border pole. Direction into room.
for x,sgn,gap in [(-A,1,(15.9,18.3)),(A,-1,(10.75,12.7))]:
 for z in np.linspace(-B+gap[0]+.23,-B+gap[1]-.23,9):
  for y in [.18,.8,1.55,2.25]:
   access.append(r([x-sgn*.38,y,float(z)],[sgn,0,0],.75) is None)
# Deck physical floors: shoot from just above the local floor, avoid any pipe surfaces.
for x in np.linspace(-A+.22,A-.22,15):
 for z in np.linspace(-B+.23,B-.23,21):
  q=r([float(x),.11,float(z)],[0,-1,0],.35);
  if q is not None and .08<q<.34: floor.append(True)
  else:
   # This grid point lies beneath the diagonal pipe; do not misrepresent it as an unobstructed walk point. Verify the physical floor below.
   q2=r([float(x),.004,float(z)],[0,-1,0],.24);floorPipe.append(q is not None and q<.08 and q2 is not None and q2<.23)
# Crossing treads and headroom. Compass from local generic pipe crossing.
C=np.array([-2.43,2.12]);along=np.array([.643,.766]);across=np.array([-.766,.643])
def p(a,b,y):q=C+along*a+across*b;return [q[0],y,q[1]]
for b in np.linspace(-.80,.80,9):
 for a in [-.35,0,.35]:
  q=r(p(a,float(b),2.16),[0,-1,0],.35);
  if abs(float(b))<.001:
   # Intentional 13mm plank seam at b=0; actual supported blocks each side, not falsely claim solid seam.
   q1=r(p(a,-.035,2.16),[0,-1,0],.35);q2=r(p(a,.035,2.16),[0,-1,0],.35);platformSeams.append((q is None or q>.28) and q1 is not None and q2 is not None and .17<q1<.28 and .17<q2<.28)
  else:stairs.append(q is not None and .17<q<.28)
  clear.append(r(p(a,float(b),2.06),[0,1,0],1.9) is None)
for s in [-1,1]:
 for i in range(6):
  b=s*(.95+i*.30+.12);h=1.96-1.96*(i+1)/7
  for a in [-.35,0,.35]:
   q=r(p(a,b,h+.11),[0,-1,0],.30);stairs.append(q is not None and .08<q<.30);

   clear.append(r(p(a,b,h+.08),[0,1,0],2.1) is None)
# Pipe actual top across full court. Avoid overlap of platform and collars by shooting horizontally across pipe.
for a in [-6,-4,-2,2,4,6,8,10,12]:
 q=r(p(float(a),1.25,1+.085*a),[-across[0],0,-across[1]],1.5);pipe.append(q is not None and .32<q<.60)
for z in np.r_[np.linspace(-.8,3.9,7),np.linspace(6.9,11.4,7)]:
 for y in [.14,.65,1.08]:
  q=r([-A-.5,y,float(z)],[1,0,0],.7);
  if abs(float(z)-11.4)<.001 and y<1.06:
   q1=r([-A-.5,y,float(z)-.035],[1,0,0],.7);q2=r([-A-.5,y,float(z)+.035],[1,0,0],.7);boardSeams.append(q is None and q1 is not None and q2 is not None and .31<q1<.57 and .31<q2<.57)
  else:board.append(q is not None and .31<q<.57)
assert len(floorPipe)==1 and len(platformSeams)==3 and len(boardSeams)==2
add(M['models'][1],[('twoPerimeterNetClearEntrances',access),('physicalLocalCourtDeck',floor),('physicalDeckBelowKnownPipeObstruction',floorPipe),('actualPipeCrossoverTreadSupport',stairs),('actualPlankSeamWithSupportBothSides',platformSeams),('crossoverLocalHeadClearance',clear),('continuousDiagonalPipeShell',pipe),('tricolorWestBoardContinuity',board),('intentionalBoardSeamWithPhysicalSlatsBothSides',boardSeams)])
(D/'actual-local-route-and-opening-clearance-proof.json').write_text(json.dumps({'scope':'Actual GLB ray support, aperture and clearance checks in authored generic local coordinates; no source/gameplay placement.','results':out},indent=2)+'\n');assert all(q['pass']for q in out)
