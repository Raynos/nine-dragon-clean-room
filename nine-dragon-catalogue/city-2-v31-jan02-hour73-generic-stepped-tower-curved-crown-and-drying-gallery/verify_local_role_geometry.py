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
results=[]
for k,r in enumerate(rows):
 p=R/'models'/r['file']; T,M=triangles(p); checks=[]
 def witness(role,O,D,L,allowed=None):
  h=ray(T,M,O,D,L);ok=(not h) if allowed is None else bool(h and h[0][1] in allowed)
  checks.append({'case':role,'origin':list(map(float,O)),'direction':list(map(float,D)),'length':float(L),'first':h[0][1]if h else None,'hits':len(h),'pass':ok})
 if k==0:
  y=0
  for stage,(W,D,rows_,rad) in enumerate(((23.,18.6,4,1.8),(20.,16.5,8,1.7),(17.1,14.4,6,1.6))):
   for j in (0,rows_-1):
    low=y+.39+j*3.26
    for a,span,d in ((0,W-2*rad,D/2),(math.pi,W-2*rad,D/2),(math.pi/2,D-2*rad,W/2),(-math.pi/2,D-2*rad,W/2)):
     n=max(3,round(span/2.85));bay=span/n;X=-span/2+(.5+min(1,n-1))*bay
     O=lambda x,h,z:(x*math.cos(a)-z*math.sin(a),h,x*math.sin(a)+z*math.cos(a))
     inward=(math.sin(a),0,-math.cos(a))
     witness('each tier all four sides actual inset window material at bay center',O(X+.33,low+1.54,d+.45),inward,1.35,{'muted-warm-window','grey-recessed-window'})
     witness('each tier all four sides actual stone below sill',O(X,low+.43,d+.40),inward,1.15,{'rose-aged-plaster'})
   for a,span,d in ((0,W-2*rad,D/2),(math.pi/2,D-2*rad,W/2)):
    selected=[j for j in range(rows_) if (a==0 and ((stage==0 and j in (1,2)) or (stage==1 and j in (0,1,2,4,5,6)) or (stage==2 and j in (1,2,3,4)))) or (a==math.pi/2 and ((stage==0 and j in (1,3)) or (stage==1 and j in (2,3,4,6,7)) or (stage==2 and j in (0,1,3,4))))]
    X=(span*.225 if (stage+(a!=0))%2 else -span*.225);deep=.94+(stage%2)*.11
    O=lambda x,h,z:(x*math.cos(a)-z*math.sin(a),h,x*math.sin(a)+z*math.cos(a))
    for j in selected:
     low=y+.39+j*3.26;yb=low+.23
     witness('actual weathered solid projecting balcony slab',O(X+.38,yb+.6,d+deep*.48),(0,-1,0),.9,{'limestone-belt'})
     witness('actual physically continuous projected guard top rail',O(X+.31,yb+1.23,d+deep+.3),(math.sin(a),0,-math.cos(a)),.55,{'weathered-malachite-iron'})
   top=y+.39+rows_*3.26
   # Upper edge not coincident with next tier; roof has literal exposed setback apron.
   witness('exposed roof apron solid', (W/2-.51,top+.43,0),(0,-1,0),.7,{'limestone-belt','terracotta-aged-plaster'})
   witness('rounded corner mineral solid on physical diagonal',(W/2+.4,y+2.0,D/2+.4),(-1,0,-1),3.0,{'rose-aged-plaster'})
   y=top+.33
  for x,z in ((2.8,0),(-3.3,2.1),(0,-3.4)):
   witness('final roof complete opaque cap',(x,y+4.,z),(0,-1,0),5.,{'limestone-belt'})
 if k==1:
  for a in (0,2*math.pi/3,4*math.pi/3):
   u=np.array([math.cos(a),0,math.sin(a)]);v=np.array([-math.sin(a),0,math.cos(a)])
   for side in (-1,1):
    O=u*30.5+v*side*1.34+np.array([0,1.,0]);witness('each fixed foot seat actual geometry',O,(0,-1,0),1.2,{'iron-oxide-crown','charcoal-crown-chord'})
    J=u*1.38+v*side*.37+np.array([0,14.28,0])
    witness('terminal chord seats beneath actual central ferrule annulus',J,(0,1,0),.82,{'iron-oxide-crown','charcoal-crown-chord','bronzed-connection-plate'})
    for j in (1,3,6,9,11):
     t=j/12;r0=30.5-29.12*t;h=1+13.9*t+2.2*math.sin(math.pi*t);w=1.34-.97*t
     P=u*r0+v*side*w+np.array([0,h+1.,0])
     witness('curved solid upper chord across each of three limbs',P,(0,-1,0),1.45,{'charcoal-crown-chord','bronzed-connection-plate'})
  for a in np.linspace(0,2*math.pi,12,endpoint=False):
   witness('physical center ferrule wall', (1.35*math.cos(a),16.1,1.35*math.sin(a)),(0,-1,0),2.4,{'iron-oxide-crown','bronzed-connection-plate','charcoal-crown-chord'})
  for x,z in ((0,0),(.35,.35),(-.40,.3),(.2,-.6)):
   witness('central ferrule remains open for separate original hardware',(x,16.3,z),(0,-1,0),3.9)
 if k==2:
  for j,x in enumerate((-6.1,-1.9,4.4)):
   for k2 in (1,4,8,11):
    mid=-18.2+k2*3.3+(j%2)*.43
    witness('actual dye textile panel is opaque at working height',(x-1.3,9.8,mid),(1,0,0),2.5,{'cloth-dye-rust','cloth-dye-indigo','cloth-dye-gold','cloth-dye-plum','cloth-dye-teal'})
   for z in (-14.,-5.,5.,16.):
    witness('long overhead bamboo bearing crosses each row',(x,12.7,z),(0,-1,0),1.2,{'dried-bamboo','warm-hemp-cord'})
  for x in (-4.,1.):
   for y in (1.,2.1,3.1):
    witness('clear full lower working aisle between hung cloth rows',(x,y,-19),(0,0,1),38)
  for i,(cx,top) in enumerate(((8.4,2.45),(5.,4.85),(1.7,7.25))):
   for dx in (-.85,.08,.85):
    witness('actual stepped scaffold deck boards',(cx+dx,top+.8,-22.0),(0,-1,0),1.1,{'aged-board-catwalk','dried-bamboo'})
  for i in range(24):
   x=-9.9+(i+.5)*10.4/24
   witness('actual continuous elevated catwalk floor plank at every bay',(x,10.05,-22.0),(0,-1,0),1.1,{'aged-board-catwalk','dried-bamboo'})
  for q in (-.28,0,.28):
   witness('clear full center catwalk passage',(-9.85,10.,-22.0+q),(1,0,0),10.3)
 bad=[c for c in checks if not c['pass']]
 print(r['file'],len(checks),'FAIL',len(bad),bad[:14]); results.append({'file':r['file'],'actualSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'allPassed':not bad,'probes':checks})
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Independent decoded indexed triangle ray probes of original generic tier openings and roof, structural crown open central ferrule, textile opacity, clear lower aisles and stepped upper catwalk. No original fit, game collision or engineering approval.','allPassed':all(x['allPassed']for x in results),'models':results},indent=2)); assert all(x['allPassed'] for x in results)
