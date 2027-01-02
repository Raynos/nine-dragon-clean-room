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
  for x in [-8.05,-3.22,2.415,8.05]:
   for y in [.72,2.33,5.55,8.77,10.38]:
    witness('physical closed memorial slab first hit',(x+.23,y,1.4),(0,0,-1),2,{'pale-limestone-leaf','warm-earth-leaf','blue-grey-leaf','ash-aged-upper-mid','ash-aged-upper-cool','ash-aged-upper-warm'})
  for x in [-.88,-.39,.40,.88]:
   for y in [1.04,2.5]:
    witness('physical closed central entrance stone panel',(x,y,1.4),(0,0,-1),2,{'pale-limestone-leaf'})
  for x in [-5.8,-5.3,5.3,5.8]:
   for y in [1.,2.5]:
    witness('actual open recessed approach clearance',(x,y,1),(0,0,-1),2.3)
    witness('actual deep rear lining inside recess',(x,y,1),(0,0,-1),3.6,{'dark-recess-grout'})
  for x in [-8,0,8]:
   witness('continuous top coping',(x,13.0,-.6),(0,-1,0),1.,{'grey-ochre-granite'})
 else:
  stages=[(0.,17.6,6.55,5.92),(17.8,34.8,5.95,5.4),(35.,51.6,5.39,4.90)]
  for n,(lo,hi,w,d) in enumerate(stages):
   dy=(hi-lo)/5
   for f in range(5):
    y=lo+(f+.5)*dy
    for face in (0,1):
     fw=w if face==0 else d-.64
     xs=[-fw*.22,fw*.19] if (face+f+n)%4 else [fw*.14]
     for x in xs:
      x+=.19 # deliberately away from center mullion
      O=(x,y,d/2+1) if face==0 else (-w/2-1,y,x+.01)
      D=(0,0,-1) if face==0 else (1,0,0)
      witness('real recessed occupied pane on exposed face',O,D,2.,{'cool-reflected-glazing','charcoal-glazing','deep-worn-bronze'})
    witness('original typo-independent local blank rear mass',(0,y,-d/2-1),(0,0,1),2,{'deep-cement'})
    witness('blank opposite side local bearing mass',(w/2+1,y,0),(-1,0,0),2,{'deep-cement'})
  for x in [-1.9,0.,1.9]:
   witness('continuous top compression seating',(x,52.9,0),(0,-1,0),1.2,{'deep-cement'})
 bad=[c for c in checks if not c['pass']]
 print(r['file'],len(checks),'FAIL',len(bad),bad[:8]);results.append({'file':r['file'],'actualSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'allPassed':not bad,'probes':checks})
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Independent ray sampling of actual decoded GLB exact indexed triangles. Local physical closures, true side recess depth, actual blind bearing mass, occupied window pane and bearing head. No original source fit, runtime integration, engineering load approval or gameplay.','allPassed':all(x['allPassed']for x in results),'models':results},indent=2));assert all(x['allPassed']for x in results)
