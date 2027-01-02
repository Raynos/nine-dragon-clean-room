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
out=[]
for n,r in enumerate(rows):
 p=R/'models'/r['file'];T,M=triangles(p);checks=[]
 def w(role,O,D,L,allowed=None):
  h=ray(T,M,O,D,L);ok=(not h) if allowed is None else bool(h and h[0][1] in allowed)
  checks.append({'case':role,'origin':list(map(float,O)),'direction':list(map(float,D)),'length':float(L),'first':h[0][1]if h else None,'hits':len(h),'pass':ok})
 if n==0:
  for x in (-8.06,-5.94):
   for z in (-1.06,1.06):
    w('four actual solid anchored principal mast legs',(x,12,z+.45),(0,0,-1),.74,{'weathered-ochre-truss','blackened-steel'})
    w('individual anchored foot plate', (x,1.34,z),(0,-1,0),.8,{'weathered-ochre-truss','blackened-steel','rough-rust-cast-iron'})
  for y in (2.,5.8,9.8,14.6,19.4,22.4):
   w('unoccluded center of tall four-legged lattice',(-7,y,0),(0,0,1),.65)
  for x in (-11.4,-8.6,-5.,-.9,3.5,8.8):
   for z in (-.65,.65):
    w('continuous fixed lower triangular jib chord',(x,24.88,z),(0,-1,0),.65,{'weathered-ochre-truss'})
  for x in (-11,-10.0):
   w('fixed rear counterweight bank physically present',(x,23.91,1.12),(0,0,-1),.75,{'old-concrete'})
  w('fixed cab opaque lateral glazed opening',(-5.70,23.42,1.37),(0,0,-1),.7,{'cool-reflected-glazing'})
  w('kingpost cap supported at elevated height',(-7,29.9,0),(0,-1,0),.8,{'weathered-ochre-truss'})
  h=ray(T,M,(7.,8.8,-.9),(0,-1,0),8.5);checks.append({'case':'central open caldera is recessed below upper rim, physical surface exists','first':h[0][1]if h else None,'pass':bool(h and h[0][1]=='dark-slag-shell' and 2.5<h[0][0]<4.6),'hits':len(h)})
  for a in np.linspace(0,2*math.pi,12,endpoint=False):
   x,z=7+4.25*math.cos(a)*1.08,-.9+4.25*math.sin(a)*.92
   w('major broad physical sloping stratified slag shell',(x,9,z),(0,-1,0),7.8,{'dark-slag-shell','black-cinder','rust-slag-layer','luminous-ember'})
 elif n==1:
  c=(0.,-31.);a0=math.radians(38);a1=math.radians(142)
  def P(r,a,y):return (r*math.cos(a),y,c[1]+r*math.sin(a))
  for a in np.linspace(a0+.037,a1-.037,15):
   for radius,allowed in [(31.1,{'dark-wet-stone','old-concrete'}),(35.3,{'dark-wet-stone','old-concrete'}),(40.3,{'black-cinder','old-concrete'}),(42.95,{'sandstone','old-concrete'})]:
    w('wide physically traveled different radial ground bands',P(radius,a,.55),(0,-1,0),.95,allowed)
   w('clear continuous track side circulation',P(40.3,a,.6),(0,1,0),2.0)
   for r2 in (38.18,38.98): w('actual continuous two dark fixed rail heads',P(r2,a,.48),(0,-1,0),.51,{'black-iron','rough-rust-cast-iron'})
   w('full tall original-role opaque radial wall',P(30.8,a,4.1),(-math.cos(a),0,-math.sin(a)),2.0,{'damp-industrial-cast-wall','dark-iron-mineral-wall','old-oil-dark-spall','sandstone'})
  for j in range(5):
   a=a0+.18+j*.306
   for a2 in (a+.07,a+.14,a+.21):
    for y,mat in [(2.1,'warm-sheet-copper'),(1.47,'oxide-russet')]:
     w('each physical fixed paired warming-pipe segment',P(31.1,a2,y),(-math.cos(a2),0,-math.sin(a2)),.96,{mat,'rough-rust-cast-iron'})
  a=a0+.055
  for i in range(3):w('three physical broad side route treads',P(44.66+i*.46,a,.93),(0,-1,0),1.1,{'sandstone'})
 else:
  for x in (-4.55,-2.23,0,2.23,4.55):
   for z in (-.65,.05):
    w('anchored front rear scaffold uprights',(x,2.31,z-.40),(0,0,1),.6,{'blackened-steel'})
    w('mineral plinth directly below each scaffold leg',(x+.24,.68,z),(0,-1,0),.8,{'rough-rust-cast-iron','old-concrete','blackened-steel'})
  for x in (-4.3,-2.0,.3,2.1,4.2):
   for y in (1.8,3.25,4.7):w('continuous rear cross-frame tie',(x,y,-.98),(0,0,1),.65,{'blackened-steel','aged-bronze','old-mahogany'})
  for e in (-1,1):
   for i in range(7):
    q=i/6;endpoint=(e*(4.27-.92*q),4.98-2.55*q)
    w('both physical colored feather tips on every sweeping arc',(endpoint[0],endpoint[1],1.05),(0,0,-1),.83,{'luminous-crimson','luminous-amber','luminous-rose'})
  for i in range(5):
   q=i-2;t=.95;root=np.array([q*.13,2.47-abs(q)*.04]);p1=np.array([q*.45,1.81]);p2=np.array([q*1.33+.24,1.02]);end=np.array([q*1.13,.3+.14*abs(q)]);x,y=(1-t)**3*root+3*(1-t)**2*t*p1+3*(1-t)*t*t*p2+t**3*end
   w('each visible full tail arc endpoint',(x,y,.93),(0,0,-1),.62,{'luminous-amber','luminous-turquoise','luminous-crimson','luminous-rose'})
  w('physical luminous eye tube',(-.245,4.69,1.04),(0,0,-1),.62,{'luminous-ivory'})
 bad=[c for c in checks if not c['pass']];print(r['file'],len(checks),'FAIL',len(bad),bad[:12])
 out.append({'file':r['file'],'actualSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'allPassed':not bad,'probes':checks})
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Independent exact local indexed mesh rays of static solid architecture, anchors, open lattice, full fixed jib, occupied cab and recessed mound, physically curved terraces and rail/pipe continuity, full scaffold structure and luminous art geometry. No source fitting, live visibility, gameplay, engineering or hardware operation approval.','allPassed':all(r['allPassed']for r in out),'models':out},indent=2));assert all(r['allPassed']for r in out)
