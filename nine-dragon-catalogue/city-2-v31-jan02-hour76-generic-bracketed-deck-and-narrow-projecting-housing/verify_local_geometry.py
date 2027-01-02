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
  for x in [-3,-1.7,1.3,3.7]:
   for z in [-3.3,-1.0,.85,3.4]:
    probe('complete solid platform top',(x,2.4,z),(0,-1,0),{'sandy-spalled-concrete'})
  for x in [-3.2,-1.0,1.3,3.6]:
   probe('genuinely open volume between structural bracket planes',(x,-1.8,-1.2),(0,0,1),{None},2.4)
   probe('left girder lower flange underside',(x,-.68,-2.15),(0,1,0),{'brown-rusted-flanges'},.30)
   probe('right girder lower flange underside',(x,-.68,2.15),(0,1,0),{'brown-rusted-flanges'},.30)
  for z in [-2.15,2.15]:
   for x in [-2.8,-.9,1.2,2.6]:
    y=-6.2+(x+3.98)*5.75/7.30
    probe('continuous raking I-beam web viewed laterally',(x,y,z-1),(0,0,1),{'weathered-teal-girder','brown-rusted-flanges','dark-cast-gusset'},1.1)
 elif i==1:
  W=6.7;D0=10.7;Y=2.2;F=3.5
  closed={'olive-black-glazing','deep-sea-glazing','faded-terracotta-blind','faded-green-blind','deeply-oxidized-copper'}
  shell={'cream-sun-worn-plaster','warm-grey-plaster','burnt-red-stone'}
  for idx,(length,z,angle,bays) in enumerate([(W,D0/2,0,3),(D0-.6,W/2,math.pi/2,4),(W,D0/2,math.pi,3),(D0-.6,W/2,-math.pi/2,4)]):
   ca,sa=math.cos(angle),math.sin(angle);direction=(sa,0,-ca);bw=length/bays
   pos=lambda x,y:(x*ca-(z+1.3)*sa,y,x*sa+(z+1.3)*ca)
   for k in range(5):
    y=Y+k*F
    for j in range(bays):
     mid=-length/2+(j+.5)*bw
     for dx in [-.21,.23]:
      for dy in [1.15,1.95,2.53]:probe('deep closed glazed aperture, actual four elevations',pos(mid+dx,y+dy),direction,closed)
    for x in [-length/2+.21,length/2-.19]:probe('closed masonry bearing wall between window rows',pos(x,y+1.57),direction,shell|{'deeply-oxidized-copper','dark-cast-gusset'})
   for j in range(1,5):
    for xx in [-length*.25,0,length*.25]:probe('floor course junction closed behind exterior reveal',pos(xx,Y+j*F),direction,shell)
  for x in [-2.6,-.8,1.15,2.53]:
   for z in [-4.4,-1.7,1.9,4.1]:probe('opaque closed roof',(x,21,z),(0,-1,0),{'damp-deck-underside'})
 bad=[q for q in probes if not q['pass']]
 print(row['file'],len(probes),'failed',len(bad),bad[:4])
 results.append(dict(file=row['file'],modelSHA=H,probeCount=len(probes),failed=bad,checks=probes))
(D/'local-geometry-proof.json').write_text(json.dumps(dict(scope='Independent ray probes on actual exported model triangles. Local generic geometry only; no original source placement, collisions or runtime.',allPassed=all(not r['failed']for r in results),models=results),indent=2)+'\n')
assert all(not r['failed']for r in results)
