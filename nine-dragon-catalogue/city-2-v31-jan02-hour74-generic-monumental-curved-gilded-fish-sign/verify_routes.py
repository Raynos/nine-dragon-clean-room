"""Independent actual exported GLB geometric ray checks in freely authored local metres, not original collision/placement or navigation."""
from pathlib import Path
import json, math,struct
import numpy as np
D=Path(__file__).resolve().parent;M=json.loads((D/'manifest.json').read_text())
def tris(row,only=None):
 raw=(D/'models'/row['file']).read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);b=raw[n+28:]
 def arr(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];start=v.get('byteOffset',0);r=np.frombuffer(b[start:start+v['byteLength']],dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);return r.reshape(a['count'],-1)
 return np.concatenate([arr(p['attributes']['POSITION'])[arr(p['indices']).ravel()].reshape(-1,3,3) for p in j['meshes'][0]['primitives'] if only is None or j['materials'][p['material']]['name']==only]).astype(float)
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

def inside_pair(rayA,rayB,p,limitA,limitB):
 for ray,t in [(rayA,limitA),(rayB,limitB)]:
  for d in [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]]:
   q=ray(p,d,t)
   if q is None or q<.002:return False
 return True
row=M['models'][0];a=raymesh(tris(row,'sign_weathered_patina'));b=raymesh(tris(row,'sign_blackened_steel'));c=raymesh(tris(row,'sign_min_sandstone'));g=raymesh(tris(row,'golden_sign_glow'));s=raymesh(tris(row,'sign_bronze_socket'));allr=raymesh(tris(row));mount=[];foot=[];rear=[];join=[];tube=[];openbelow=[];crossbar=[];detail=[];detail2=[]
for x in [-5.45,5.45]:
 for dx in [-.062,0,.062]:
  for dz in [-.06,0,.06]:
   mount.append(inside_pair(a,b,[x+dx,.30,dz],6,.9))
   foot.append(inside_pair(b,c,[x+dx,.17,dz],2,3))
  rear.append(inside_pair(b,c,[x+dx,.20,-1.08],2,3))
 for y in [2.25,5.56]:
  for dz in [-.045,0,.045]:
   crossbar.append(inside_pair(a,b,[x+.017,y+.03,dz],6,12))
for x,y in [(-4.34,.42),(-3.55,1.02),(-2.45,1.40),(-1.37,-1.23),(-.03,1.15),(1.24,-.74),(2.43,-.18),(3.44,.83),(4.62,-1.34)]:
 y+=3.81
 for dx in [-.014,0,.014]:
  join.append(inside_pair(b,s,[x+dx,y+.013,.272],.5,.35))
  tube.append(inside_pair(g,s,[x+dx,y+.013,.291],.5,.35))
detailMounts=[]
for j,y in enumerate([-.62,0,.61]):
 for i in range(5 if j==1 else 4):
  x=-1.97+i*.69+(j%2)*.28
  if x>1.05 and j!=1:continue
  detailMounts.append((x+.13,y))
for x in [-1.46,-.84,-.19]:detailMounts.append((x,1.59))
detailMounts.extend([(-3.69,.62),(-2.47,.07),(-4.16,-.15),(-4.69,-.60),(-4.79,.13),(-.83,1.86),(-1.28,-1.58),(-1.04,-1.42),(1.14,-1.35),(3.17,.28),(3.15,-.32)])
for x,y in detailMounts:
 y+=3.81
 for dx in [-.008,0,.008]:
  detail.append(inside_pair(b,s,[x+dx,y+.006,.284],.35,.2))
  detail2.append(any(inside_pair(g,s,[x+dx,y+.006,z],.35,.2)for z in [.305,.317,.329]))
for x in np.linspace(-4.78,4.78,29):
 for y in [.32,.7,1.2,1.75,2.0]:
  openbelow.append(allr([float(x),y,-.8],[0,0,1],1.7) is None)
add(row,[('bothTwinUprightBaseplatesActualPositiveOverlap',mount),('bothTwinMountFeetActualPositiveOverlap',foot),('bothRearBraceGroundFootings',rear),('mainCrossrailAndBothUprightPositiveOverlap',crossbar),('allNineMetalSupportBracketSockets',join),('allNineGlowingTubetoSocketPositiveOverlap',tube),('openBelowSignNotSolidBackWall',openbelow),('everySmallScaleFinEyeAndGillRearMountSocketOverlap',detail),('everySmallScaleFinEyeAndGillGlowingTubeSocketOverlap',detail2)])
(D/'actual-local-structural-support-proof.json').write_text(json.dumps({'scope':'Actual local binary geometry checks; no engineering, electrical or original source placement claim.','results':out},indent=2)+'\n');assert all(x['pass']for x in out)
