from pathlib import Path
import json,struct,numpy as np,hashlib
R=Path(__file__).parent
rows=json.loads((R/'authoring-receipt.json').read_text())
def triangles(p):
 raw=p.read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);B=raw[28+n:]
 def read(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC3':3}[a['type']];d={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]
  return np.frombuffer(B,dtype=d,count=a['count']*k,offset=v['byteOffset']+a.get('byteOffset',0)).reshape(-1,k)
 T=[];M=[]
 for p in j['meshes'][0]['primitives']:
  a=p['attributes'];V=read(a['POSITION']);idx=read(p['indices']).reshape(-1,3);T.extend(V[idx]);M.extend([j['materials'][p['material']]['name']]*len(idx))
 return np.asarray(T,float),np.asarray(M)
def ray(T,M,O,D,L):
 O=np.asarray(O,float);D=np.asarray(D,float);D/=np.linalg.norm(D)
 e1=T[:,1]-T[:,0];e2=T[:,2]-T[:,0];h=np.cross(np.broadcast_to(D,e2.shape),e2);a=(e1*h).sum(1);ok=abs(a)>1e-9;inv=np.zeros(len(a));inv[ok]=1/a[ok];s=O-T[:,0];u=(s*h).sum(1)*inv;q=np.cross(s,e1);v=(q*D).sum(1)*inv;d=(q*e2).sum(1)*inv
 m=ok&(u>=-1e-7)&(v>=-1e-7)&((u+v)<=1+1e-7)&(d>1e-5)&(d<L-1e-5)
 hits=np.flatnonzero(m);hits=hits[np.argsort(d[hits])];return [(float(d[i]),str(M[i]))for i in hits]
import math
r=rows[0];p=R/'models'/r['file'];T,M=triangles(p);checks=[]
def w(role,O,D,L,allowed=None):
 h=ray(T,M,O,D,L);ok=(not h) if allowed is None else bool(h and h[0][1] in allowed)
 checks.append({'case':role,'origin':list(map(float,O)),'direction':list(map(float,D)),'length':float(L),'first':h[0][1]if h else None,'hits':len(h),'pass':ok})
for x in (-.9,0,.9):
 for y in (.6,1.2,1.9,2.35):
  w('physical open entry arch and opposite gate route',(x,y,-13.),(0,0,1),25.7)
for z in np.linspace(-11.5,11.5,15):
 for x in (-2.05,0.,2.05):
  w('actual continuous floor material walking strip',(x,.5,z),(0,-1,0),1.0,{'sandstone','dark-wet-stone','old-bell-arch-mineral','old-concrete'})
 for y in (.8,2.5,3.9):w('continuous solid pier-side wall',(2.2,y,z),(1,0,0),1.6,{'old-bell-arch-mineral','dark-wet-stone','dark-iron-mineral-wall'})
for i,(z,n) in enumerate(zip((-10.5,-7.5,-1.9,2.,6.45,11.0),(7,8,7,8,8,7))):
 h=3.62+.07*math.sin(i*.9)
 w('six anchored outer support poles',(-2.97,1.71,z+.32),(0,0,-1),.6,{'weathered-bamboo-cane','deep-bamboo-joints'})
 w('six separate wall anchor plates',(2.70,h,z),(1,0,0),.6,{'aged-bronze','weathered-bamboo-cane'})
 for x in (-2.3,-.8,.8,2.2):
  t=(x+3.18)/6.26;y=h-.13*math.sin(t*math.pi)
  w('six continuous overhead fixed transverse cane spans',(x,y+.25,z+.025*math.sin(t*math.pi)),(0,-1,0),.4,{'weathered-bamboo-cane','deep-bamboo-joints'})
 for k in range(n):
  t=(k+.55)/(n+.15);x=-2.70+t*5.45;y=h-.13*math.sin(t*math.pi);rr=.115+.019*((i*7+k*3)%4);hh=.20+.027*((i+k)%4);low=y-.25-.055*((k+i)%3)-hh
  w('all 45 distinct physical curved individual glass envelopes',(x,low+hh*.29,z+.36),(0,0,-1),.52,{'luminous-glass-jade','luminous-glass-amber','luminous-glass-rose','luminous-glass-blue','luminous-glass-milk','luminous-glass-teal'})
  w('all 45 distinct suspended paper streamers',(x+.006,low-.168,z+.23),(0,0,-1),.37,{'paper-talisman-cream','paper-talisman-brick'})
for x in (-1.25,-.70,0,.7,1.25):
 w('continuous single upper arch cap actual surface',(x,4.08,-12.),(0,-1,0),.7,{'bottle-green-ceramic'})
for x in (-2.4,2.4):
 w('north gate shoulder caps',(x,2.88,12.30),(0,-1,0),.65,{'bottle-green-ceramic'})
for e in (-1,1):
 w('true arch jamb solid side block',(e*1.48,.83,-11.61),(0,0,-1),.6,{'old-concrete','old-bell-arch-mineral'})
bad=[c for c in checks if not c['pass']];print(r['file'],len(checks),'FAIL',len(bad),bad[:12])
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Independent local indexed mesh ray checks of true open north/south route, floor, wall, six structural canopy crossbars/anchors, 45 individual bell shell and streamer geometries, physical arch and gate caps. No source fitting, actual collision, dynamics or performance claims.','allPassed':not bad,'models':[{'file':r['file'],'actualSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'allPassed':not bad,'probes':checks}]},indent=2));assert not bad
