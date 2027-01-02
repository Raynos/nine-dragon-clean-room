"""Independent ray-probe verification of actual exported triangles in local model space."""
from pathlib import Path
import json,math,struct,hashlib
import numpy as np
D=Path(__file__).parent
def load(f):
 b=f.read_bytes();n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);B=b[28+n:]
 def r(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
  return np.frombuffer(B,dtype=t,count=a['count']*k,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],k)
 T=[];M=[]
 for p in g['meshes'][0]['primitives']:
  t=r(p['attributes']['POSITION'])[r(p['indices']).reshape(-1,3)];T.extend(t);M.extend([g['materials'][p['material']]['name']]*len(t))
 return np.array(T,float),np.array(M),hashlib.sha256(b).hexdigest()
def first(T,M,o,d,maxd=100):
 O=np.asarray(o,float);D=np.asarray(d,float)
 v0=T[:,0];e1=T[:,1]-v0;e2=T[:,2]-v0
 h=np.cross(D,e2);det=np.sum(e1*h,axis=1);valid=abs(det)>1e-9
 inv=np.divide(1,det,out=np.zeros_like(det),where=valid)
 s=O-v0;u=np.sum(s*h,axis=1)*inv;q=np.cross(s,e1);v=q@D*inv;t=np.sum(e2*q,axis=1)*inv
 valid &= (u>=-1e-7)&(v>=-1e-7)&(u+v<=1+1e-7)&(t>1e-6)&(t<maxd)
 if not valid.any():return None,None
 i=np.argmin(np.where(valid,t,np.inf));return M[i],float(t[i])
rows=json.loads((D/'authoring-receipt.json').read_text())
results=[]
for i,row in enumerate(rows):
 T,M,H=load(D/'models'/row['file']);assert H==row['sha256'];probes=[]
 def probe(label,origin,direction,allowed,maxd=100):
  hit,depth=first(T,M,origin,direction,maxd);ok=hit in allowed
  probes.append({'role':label,'origin':list(origin),'direction':list(direction),'maximumRayMetres':maxd,'expected':sorted(x or 'clear' for x in allowed),'actual':hit or 'clear','depth':depth,'pass':bool(ok)})
 if i==0:
  for floor in range(3):
   a=floor*3.8
   for x in [-3.12,0,3.12]:
    for dx in [-.42,-.22,.24,.44]:
     for yy in [a+1.25,a+2.18,a+2.79]:
      probe('closed recessed aperture retains solid visible glass/blind',(x+dx,yy,2),(0,0,-1),{'deep-off-glass','blue-black-glass','brown-smoked-glass','stained-brown-blind','stained-ivory-blind','dark-bronze'})
   for x in [-4.2,-1.6,1.6,4.2]:
    probe('solid broad masonry between window apertures',(x,a+1.7,2),(0,0,-1),{'dark-umber-mineral','oxide-brown-cast'})
    probe('continuous projecting sill belt',(x,a+.80,2),(0,0,-1),{'wet-stone-course'})
 elif i==1:
  # Four elevations, 3 front/2 side barred panes; no blocked or fake missing outside rooms.
  for x in [-6.6+(1.0+2.46)/2,-6.6+(7.79+9.23)/2,-6.6+(10.60+12.04)/2]:
   for dx in [-.4,-.15,.17,.39]:
    for yy in [1.91,2.52,2.9]:
     probe('front closed window bar or glazing',(x+dx,yy,5),(0,0,-1),{'warm-glazed-lens','dark-oil-rubbed-steel'})
  # side windows local values correspond to independent geometry's local width.
  for XX,zz,Dx in [(9,3.25-(1.49+2.93)/2,(-1,0,0)),(-9,-3.25+(3.55+4.99)/2,(1,0,0))]:
   for dz in [-.44,-.18,.2,.43]:
    for yy in [1.91,2.52,2.9]:probe('side closed window bar or glazing',(XX,yy,zz+dz),Dx,{'warm-glazed-lens','dark-oil-rubbed-steel'})
  for x in [-3.0,-2.7,-2.4,-2.1]:
   for y in [.79,1.22,1.95]:probe('solid closed service door',(x,y,5),(0,0,-1),{'old-forest-enamel','dark-oil-rubbed-steel','warm-brass'})
  for x in [-5,-3,-1,1,3,5]:
   for z in [-2,0,2]:probe('roof top closed',(x,9,z),(0,-1,0),{'weathered-zinc','dark-zinc'})
 elif i==2:
  for x in [-1.6,-1.0,-.4,0,.4,1.,1.6]:
   for y in [.35,.8,1.35,2.0,2.9,3.3]:probe('central clear double door approach',(x,y,3),(0,0,-1),{None})
  for e in [-1,1]:
   for x in [3.05,3.8,4.7,5.6,6.4]:
    for y in [1,5,10,16,20]:probe('full-height original-style independent pier slot',(e*x,y,3),(0,0,-1),{None})
  for x in [-22,-19,-15,-10,-8,-2.4,0,2.4,8,10,15,19,22]:
   for y in [4.5,11.6,18.4]:
    probe('closed old plank field',(x,y,3),(0,0,-1),{'timber-old-oak','timber-amber-seam','timber-burnt-umber','timber-black-foot'})
 elif i==3:
  # Correct actual opening through slats, above underside ties; test the walking top, not a filled plane.
  xbars=[-1.575+j*3.15/14 for j in range(1,14)]
  zbars=np.linspace(-14.3+.11,14.3-.11,134)
  for k in range(1,12):
   x=xbars[k]
   for j in [11,28,48,67,89,115]:
    z=(zbars[j]+zbars[j+1])/2
    probe('occupied longitudinal grating top',(x,.085,z),(0,-1,0),{'grating-oxide'},.10)
    mid=(xbars[k]+xbars[k+1])/2
    probe('real clear grating cell between closed steel members',(mid,.085,z),(0,-1,0),{None},.15)
    probe('occupied cross grating top',(mid,.085,zbars[j]),(0,-1,0),{'grating-oxide'},.12)
  for x in [-1.1,-.5,0,.5,1.1]:
   for y in [.18,.55,1.02]:
    probe('end route open from negative z',(x,y,-15.2),(0,0,1),{None},1.1)
    probe('end route open from positive z',(x,y,15.2),(0,0,-1),{None},1.1)
 bad=[q for q in probes if not q['pass']]
 print(row['file'],len(probes),'failed',len(bad),bad[:4])
 results.append(dict(file=row['file'],modelSHA=H,probeCount=len(probes),failed=bad,checks=probes))
(D/'local-geometry-proof.json').write_text(json.dumps(dict(scope='Independent ray probes on actual exported model triangles. Local generic geometry only; no original source placement, collisions or runtime.',allPassed=all(not r['failed']for r in results),models=results),indent=2)+'\n')
assert all(not r['failed']for r in results)
