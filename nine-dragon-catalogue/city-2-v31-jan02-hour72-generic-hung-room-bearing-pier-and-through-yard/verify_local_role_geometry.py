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
R=Path(__file__).parent; results=[]
for k,r in enumerate(rows):
 p=R/'models'/r['file'];T,M=triangles(p);checks=[]
 def witness(role,O,D,L,allowed=None):
  h=ray(T,M,O,D,L);ok=(not h) if allowed is None else bool(h and h[0][1] in allowed)
  checks.append({'case':role,'origin':list(map(float,O)),'direction':list(map(float,D)),'length':L,'first':h[0][1]if h else None,'hits':len(h),'pass':ok})
 if k==0:
  import math
  roles=[(-9.35,.10,.065,8.65,5.15,1),(0,-.02,-.045,8.8,4.85,2),(9.4,-.09,.052,8.65,5.10,1)]
  for i,(cx,cz,a,w,d,storeys) in enumerate(roles):
   for face in (0,1):
    af=a+face*math.pi;c,s=math.cos(af),math.sin(af)
    for n in range(storeys):
     y=1.36+(n+.5)*3
     for j in range(3):
      if (j+face+i+n)%5==4:continue
      x=-w*.30+j*w*.29+.21;z=d/2+.8
      witness('true closed recessed occupied pane',(cx+x*c-z*s,y,cz+x*s+z*c),(s,0,-c),1.7,{'smoked-blue-glazing','cool-reflected-glazing','luminous-opaque-amber-pane','deep-worn-bronze'})
   for dx in (-1.35,1.35):
    witness('continuous individual room roof closure',(cx+dx,1.36+storeys*3+1.0,cz+.54),(0,-1,0),1.2,{'dark-weathered-roof','weathered-zinc','deep-ferric-roof-sheet','aged-charcoal-tin-roof'})
  for x in (-12,-6,0,6,12):
   for z in (-1.43,1.43):witness('continuous shared twin bearing girders',(x,-.7,z),(0,1,0),1.1,{'deep-steel'})
  for x in (-12,-6,0,6,12):witness('unobstructed local underside central clearance',(x,-.5,0),(0,1,0),1.1)
 if k==1:
  for x in (-6.4,-3.8,-1.5,1.5,3.8,6.4):
   for y in (3.,7.,11.,15.0):witness('true opaque lower pier substrate',(x,y,3.5),(0,0,-1),1.5,{'damp-mineral-bearing','warm-chalk-cast','deep-cement','deep-worn-bronze'})
  for i,(cx,w) in enumerate([(-4.67,4.43),(0,4.63),(4.67,4.43)]):
   base=17.76;top=26.55-i*.12
   for f in range(3):
    y=base+(top-base)*(f+.5)/3
    xs=(-.95,.95) if (f+i)%3!=1 else (.2,)
    for x in xs:
     witness('upper attached residence physically inset closed pane',(cx+x+.16,y,6.7),(0,0,-1),2.,{'cool-reflected-glazing','charcoal-glazing','smoked-blue-glazing','deep-worn-bronze'})
  for x in (-5,0,5):witness('upper bridge bearing cap continuous',(x,28.1,-.65),(0,-1,0),1.3,{'old-concrete'})
  for x in (-5.45,-1.8,1.8,5.45):witness('real diagonal structural support with visible bracket volume',(x,15.1,4.0),(0,0,-1),1.7,{'deep-worn-bronze','deep-steel','damp-mineral-bearing','deep-cement','warm-chalk-cast'})
 if k==2:
  for x in (-2.0,0,2.):
   for y in (.9,2.2,4.0,5.4):
    witness('real entire through-bay front to rear clearance',(x,y,6.7),(0,0,-1),13.7)
  for x in (-7.8,-6.7,-5.7,5.7,6.7,7.8):
   for y in (1.1,3.0,4.9):
    witness('side deep dead-end bay clear front depth',(x,y,6.7),(0,0,-1),8.)
    witness('side deep dead-end actual rear shop closure',(x,y,6.7),(0,0,-1),13.5,{'aged-solid-blind','warm-weathered-brick-enclosure','smoked-blue-glazing','old-mahogany','tea-cream-ceramic'})
  for x in (-6.55,0,6.55):
   for f in (0,1):
    for dx in (-1.30,1.08):
     for side in (-1,1):
      witness('physical upper room recessed closed pane',(x+dx,7.04+(f+.5)*2.85,side*6.7),(0,0,-side),2.,{'cool-reflected-glazing','deep-worn-bronze'})
  for x in(-8,0,8):witness('continuous actual roof slab over through and dead ends',(x,14.2,0),(0,-1,0),2.,{'aged-charcoal-tin-roof'})
 bad=[c for c in checks if not c['pass']]
 print(r['file'],len(checks),'FAIL',len(bad),bad[:12]);results.append({'file':r['file'],'actualSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'allPassed':not bad,'probes':checks})
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Independent exact decoded indexed triangle local ray probes of true generic openings/recesses, separate broad occupied house shells, actual opaque lower bearing substrate, shared girders, roofs and entire through route. No physical source fit, game collision, load engineering or integration.','allPassed':all(x['allPassed']for x in results),'models':results},indent=2));assert all(x['allPassed']for x in results)
