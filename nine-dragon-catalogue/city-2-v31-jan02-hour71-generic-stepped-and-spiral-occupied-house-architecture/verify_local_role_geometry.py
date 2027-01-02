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
  variants=[(0.,0.,4.95,3.25,0.,6.1),(.14,-.08,5.16,3.4,6.21,9.32),(-.05,-.22,4.65,3.0,9.43,12.56)]
  for n,(cx,cz,w,d,y0,y1) in enumerate(variants):
   for y in ([y0+1.32,y0+4.27] if n==0 else [y0+1.32]):
    for x in [-w*.25,w*.25]:
     probe('recessed real solid pane',(cx+x,y,cz+d/2+.8),(0,0,-1),1.9,{'charcoal-glazing','cool-reflected-glazing','smoked-blue-glazing','deep-worn-bronze'})
    probe('masonry pier separating paired windows',(cx,y,cz+d/2+.8),(0,0,-1),1.9,{'ochre-mineral-render','aged-cool-lime','plaster-terracotta','deep-worn-bronze'})
   probe('unperforated rear wall only',(cx,y0+1.9,cz-d/2-.7),(0,0,1),1.5,{'ochre-mineral-render','aged-cool-lime','plaster-terracotta','green-ceramic-oxide'})
  for x in (-1.8,0,1.8):
   for z in (-1,0,.8):probe('continuous upper roof plane',(x,14,z),(0,-1,0),2.1,{'deep-cement','tea-cream-ceramic','green-ceramic-oxide'})
 if k==1:
  for x in (-2.1,-1.4,-.78):
   probe('actual fixed closed shutter',(x,1.45,3),(0,0,-1),1.6,{'green-folding-steel','copper-worn-zinc','deep-worn-bronze'})
  for x in (1.0,1.7):
   probe('actual lower occupied pane',(x,1.63,3),(0,0,-1),1.6,{'charcoal-glazing','deep-worn-bronze'})
  for x in (-2,0,2):
   for z in (.2,1.18):
    probe('exposed roof terrace actual clearance overhead',(x,7.3,z),(0,1,0),4.5)
    probe('actual lower roof terrace surface below',(x,8.1,z),(0,-1,0),1.4,{'deep-cement'})
  for y in (9.,11.8,14.7):
   for e in (-1,1):
    probe('setback upper return occupied aperture',(e*1.35,y,-.8),(0,0,-1),1.2,{'deep-worn-bronze','cool-reflected-glazing'})
  for y in (1.9,4.8,6.2):
   probe('grounded distinct rear return lower mass body',(0,y,-4.8),(0,0,1),1.3,{'deep-cement','green-ceramic-oxide'})
 if k==2:
  import math
  def world(cx,cz,a,x,y,z):c,s=math.cos(a),math.sin(a);return (cx+x*c-z*s,y,cz+x*s+z*c)
  for x in (-1.25,0,1.25):
   for y in (.65,1.8,3.4):
    probe('actual open room clear front access prism',world(3.37,-.28,.14,x,y,2.8),(math.sin(.14),0,-math.cos(.14)),3.0)
  for x in (-1.6,0,1.6):
   probe('deep spanning opening header',world(3.37,-.28,.14,x,4.56,2.8),(math.sin(.14),0,-math.cos(.14)),1.4,{'deep-worn-bronze'})
  for x in (-2.45,2.45):
   probe('substantial open room stone side posts',world(3.37,-.28,.14,x,2.1,2.8),(math.sin(.14),0,-math.cos(.14)),1.4,{'green-ceramic-oxide'})
  for y in (5.55,8.24,10.85):
   for x in (-1.35,1.35):
    probe('upper return enclosed occupied windows',world(3.37,-.28,.14,x,y,2.9),(math.sin(.14),0,-math.cos(.14)),1.5,{'smoked-blue-glazing','deep-worn-bronze'})
  for cx,cz,h in ((-3.35,0,14.65),(3.37,-.28,16.5)):
   for x in (-.7,0,.7):probe('actual separate closed upper roof cap',(cx+x,h+1,cz),(0,-1,0),1.4,{'deep-cement'})
 failures=[q for q in checks if not q['pass']]
 print(r['file'],len(checks),'checks',len(failures),'failures',failures[:10],flush=True)
 results.append({'file':r['file'],'actualSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'allPassed':not failures,'probes':checks})
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Independent exact exported GLB triangle ray probes for local occupied window closures, stone wall, actual roof terrace exposed, real clear lower workroom, fixed header and upper separate roofs. Local generic model only, not source fit or gameplay.','allPassed':all(q['allPassed'] for q in results),'models':results},indent=2))
assert all(q['allPassed'] for q in results)
