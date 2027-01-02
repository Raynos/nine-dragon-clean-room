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
results=[]
for k,r in enumerate(rows):
 p=R/'models'/r['file'];T,M=triangles(p);checks=[]
 def probe(role,O,D,L,allowed=None,allsets=None):
  h=ray(T,M,O,D,L);materials=set(x[1]for x in h);ok=(not h if allowed is None else bool(h and h[0][1] in allowed)) if allsets is None else allsets<=materials
  checks.append({'case':role,'origin':list(map(float,O)),'direction':list(map(float,D)),'length':float(L),'first':h[0][1]if h else None,'hits':len(h),'materials':sorted(materials),'pass':ok})
 if k==0:
  for x in (-6.9,6.9):
   for y in (5.2,9.4,17.3,28.5,37.5):
    probe('actual occupied exterior on broad shaft front',(x,y,9),(0,0,-1),2.0,{'pale-cut-stone','brushed-dark-bronze','deep-green-polished-stone','deep-steel','dull-blue-opaque-glass','charcoal-glazing','cool-reflected-glazing','amber-window-glass','ivory-blind'})
   probe('continuous closed roof over each shaft',(x,60,0),(0,-1,0),21,{'pale-cut-stone','brushed-dark-bronze','deep-green-polished-stone'})
  for y in (13.4,26,38.1):
   for x in (-2.5,0,2.5):probe('enclosed actual crossing room glazing and frame',(x,y,7.3),(0,0,-1),1.5,{'dull-blue-opaque-glass','amber-window-glass','brushed-dark-bronze'})
  for y in (7,18.8,31.5,41.5):
   for x in (-2.3,2.3):probe('clear sky gap between individual crossing rooms and towers',(x,y,7.1),(0,0,-1),5)
  for y in (7,17,32,41):probe('independent continuous spine',(0,y,2.6),(0,0,-1),1.1,{'brushed-dark-bronze','cool-olive-cast'})
 if k==1:
  holes={(0,1),(1,1),(1,2),(2,4),(3,0),(3,4),(4,3)}
  for row in range(7):
   for j in range(6):
    x=-7.5+3*j+.4;z=-10.714+3.5714*row
    probe('deliberately absent roof pane' if (row,j) in holes else 'real closed roof sheet',(x,17,z),(0,-1,0),1.25,None if (row,j) in holes else {'rain-blue-corrugation','weathered-zinc','ochre-brown-aged-plate','riveted-slate','deep-steel'})
  for e in (-1,1):
   for z in (-8.2,-1.5,5.7,9.1):
    probe('open clear side clerestory interval',(e*10,12.25,z),(-e,0,0),2.0)
    probe('retained lower wall skin',(e*10,10.1,z),(-e,0,0),2.0,{'rain-blue-corrugation','weathered-zinc'})
   for z in (-10.8,-3.6,3.6,10.8):probe('grounded post foundation',(e*8.6,1,z),(0,-1,0),1.2,{'deep-steel','cool-olive-cast','ochre-brown-aged-plate'})
  for x in (-5,-2,0,2,5):
   for y in (1.0,3.0,5.2):probe('clear open central industrial aisle',(x,y,-13),(0,0,1),26)
 failures=[q for q in checks if not q['pass']]
 print(r['file'],len(checks),'checks',len(failures),'failures',failures[:6],flush=True)
 results.append({'file':r['file'],'actualSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'allPassed':not failures,'probes':checks})
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Independent exact exported GLB triangle ray probes: true occupied room enclosure, separations, shaft spine, deliberately missing roof sheets, wall skins, original generic designated open aisle. No source fit/collision/installation assertions.','allPassed':all(q['allPassed'] for q in results),'models':results},indent=2))
assert all(q['allPassed'] for q in results)
