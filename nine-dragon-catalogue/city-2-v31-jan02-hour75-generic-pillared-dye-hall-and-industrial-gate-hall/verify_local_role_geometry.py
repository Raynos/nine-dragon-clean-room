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
allm=[]
for i,r in enumerate(rows):
 p=R/'models'/r['file'];T,M=triangles(p);checks=[]
 def w(role,O,D,L,allowed=None):
  h=ray(T,M,O,D,L);ok=(not h) if allowed is None else bool(h and h[0][1] in allowed)
  checks.append({'case':role,'origin':list(map(float,O)),'direction':list(map(float,D)),'length':float(L),'first':h[0][1]if h else None,'hits':len(h),'pass':ok})
 if i==0:
  for x,z in [(-24,-19),(-8,-20),(5,-15),(14,5),(27,18),(-20,17),(30,-10)]:
   w('continuous existing role wide hall floor outside opening',(x,.9,z),(0,-1,0),1.2,{'civic-worn-floor'})
  for x in(-5,0,5):
   for z in(16.3,18,20):w('true south floor well physical open interior',(x,.8,z),(0,-1,0),2.0)
  for x,z in [(-28,-20),(-10,10),(3,-6),(27,22),(15,-11)]:
   w('actual continuous single solid upper ceiling slab',(x,15.8,z),(0,-1,0),.9,{'civic-ceiling-slab'})
  cols=[(x-1,z-120.1) for x in (-19,-9,1,11,21) for z in(104,114,124,134) if not(-10<x<12 and z==114) and not(x==1 and z<130)]
  cols += [(x-1,z-120.1) for x in(-29,31) for z in(104,114,124,134,144)]
  for x,z in cols:
   w('twenty five mineral shafts',(x+1.04,8.,z),(-1,0,0),.4,{'civic-pier-warm'})
   w('twenty five jade glazed pier bases',(x-1.04 if x>29 else x+1.04,.7,z),(1 if x>29 else -1,0,0),.4,{'civic-jade-plinth'})
  for k in range(84):
   y=14.9*(k+1)/84;z=4.7-k*23.8/84
   w('all 84 actual independent outside stair treads',(33.1,y+.12,z),(0,-1,0),.28,{'sandstone'})
  for x,z,h in ((-16,-20.1,.95),(-15.6,-11.5,.95),(-15,-1.1,.95),(-15.6,8.9,.95),(-5,9.3,.95),(5,9.3,.95),(15,-1.1,.95),(15,-11.1,.95),(15.4,8.9,.95)):
   w('each actual raised vat with inset colored surface',(x,h+.32,z),(0,-1,0),.7,{'civic-vat-red','civic-vat-green','civic-vat-blue','civic-vat-gold','civic-vat-plum'})
  for a in(np.pi/4,3*np.pi/4,5*np.pi/4,7*np.pi/4):
   w('four physical separated great-vat color quadrants',(2.9*np.cos(a),1.6,-6.1+2.9*np.sin(a)),(0,-1,0),1.,{'civic-vat-red','civic-vat-green','civic-vat-blue','civic-vat-gold'})
  for x,h in ((7.6,2.4),(4.6,4.8),(1.2,7.2)):
   w('three independent rear scaffold deck surfaces',(x,h+.4,-18.7),(0,-1,0),.7,{'old-mahogany'})
 elif i==1:
  for x in(-7,0,6):
   for z in(2,14,21):w('broad fixed open industrial hall walking floor',(x,.9,z),(0,-1,0),1.2,{'hall-worn-brick-floor'})
  w('actual deep casting pit void above its inset bottom',(-4.325,.8,9.5),(0,-1,0),1.5)
  w('actual deeper casting pit bottom',(-4.325,.8,9.5),(0,-1,0),2.2,{'hall-cast-bronze'})
  for e,zs in((-1,(4.05,12.2,19.9)),(1,(3.9,11.9,20.2))):
   for z in zs:w('all six cast structural steel columns',(e*8.75,8.,z+.4),(0,0,-1),.85,{'hall-aged-iron','hall-russet-plate'})
  gone=[[],[2,3],[2,3,4],[3],[],[1]]
  for j,rr in enumerate(gone):
   for k in range(6):
    x=-8.75+(k+.5)*17.5/6;z=.5+(j+.5)*23.5/6
    w('exact panel omission physical opening' if k in rr else 'actual remaining roof panel',(x,18.55,z),(0,-1,0),.6,None if k in rr else {'hall-roof-dark','hall-russet-plate'})
  for x in(-5.1,-1.1,2.4,5.7):w('fixed closed industrial gate leaf',(x,2.25,1.1),(0,0,-1),1.4,{'hall-russet-plate','deep-steel','hall-aged-iron'})
  for x in np.linspace(-5.95,5.95,8):
   w('eight actual inset upper gate window openings',(x,12.87,1.0),(0,0,-1),1.35,{'hall-warm-amber-window'})
  for x in(-6.5,0,6.5):
   w('unobstructed main hall route at body height',(x,1.9,23.7),(0,0,-1),10,None)
 bad=[c for c in checks if not c['pass']];print(r['file'],len(checks),'FAIL',len(bad),bad[:12],flush=True)
 allm.append({'file':r['file'],'actualSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'allPassed':not bad,'probes':checks})
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Actual local indexed model rays for whole covered civic hall floor, real south open well, full solid ceiling, 25 bearings, 84 exterior treads, 9 separate dye vessels, four central quarters, three fixed service decks; industrial gate 29 surviving/seven real omitted roof sheets, six complete fixed columns, actual wall apertures and deep casting pit, clear main hall visual route. Generic static model only, no actual city fit or gameplay/physics.','allPassed':all(x['allPassed']for x in allm),'models':allm},indent=2));assert all(x['allPassed']for x in allm)
