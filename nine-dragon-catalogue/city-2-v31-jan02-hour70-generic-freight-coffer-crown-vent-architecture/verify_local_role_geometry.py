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
  for x in [-2.55,-1.99,-1.45,-.9,-.4,.4,.9,1.45,1.99,2.55]:
   for y in [2.2,4.00,6.8]:probe('genuine closed scenic door leaf',(x,y,1),(0,0,-1),1.5,{'red-lacquer-steel','warm-sheet-copper','blackened-steel','dark-bronze'})
  for x in [-3.3,3.3]:
   for y in [1.8,5.5,8.4]:probe('deep side jamb real material',(x,y,1),(0,0,-1),1.5,{'blackened-steel','warm-brass','old-forest-enamel','dark-bronze'})
  for z in [1,2,3]:probe('physical suspended/load member caps',(0,11,z),(0,-1,0),1.8,{'blackened-steel','red-lacquer-steel'})
 if k==1:
  for x in [-2.35,-1.84,-.31,.5,1.7,2.4]:
   for z in [-8.12,-4.6,-.86,2.7,7.3]:probe('continuous full ceiling shell from above',(x,4,z),(0,-1,0),1.5,{'blackened-steel'})
  for x in [-1.2,1.2]:probe('visible fixed real pendant trim',(x,1.7,0),(0,1,0),.8,{'warm-glazed-lens','warm-sheet-copper'})
  for x in [-2.0,0,2.0]:
   for z in [-7,1,7]:probe('clear service aisle beneath fixed shell',(x,.5,z),(0,1,0),1.2)
 if k==2:
  for rr in [.4,2.25,4.7,7.1,9.4,10.2]:
   for a in np.linspace(0,2*np.pi,16,endpoint=False)+.037:
    x,z=rr*np.cos(a),rr*np.sin(a);probe('continuous layered weather roof and protected fascia',(x,10,z),(0,-1,0),10,{'dark-zinc','dark-weathered-roof','sage-zinc-sheet','edge-protected-copper','warm-sheet-copper','dark-bronze'},allsets={'dark-zinc'} if rr==.4 else None)
 if k==3:
  # Look through annular fan face toward blades/vent void; front outer metal not allowed as first at these selected clear gaps.
  for a in np.linspace(.2,2*np.pi+.2,12,endpoint=False):
   x=.79*np.cos(a);y=1.54+.79*np.sin(a)
   probe('genuine recessed open fan throat through outer ring',(x,y,1.85),(0,0,-1),.21,{'blackened-steel'} if abs((y-1.54)/.253333-round((y-1.54)/.253333))<.13 else None)
  for e in [-1,1]:
   for i in [1,3,5,7]:
    y=.64+i*.179+.10
    probe('actual open void between separate side louvers',(e*2.3,y,0),(-e,0,0),.45)
  for x in [-1.6,1.6]:
   probe('physical front opaque side casing',(x,1.9,2),(0,0,-1),.8,{'cool-steel-sheet'})
 print(r['file'],len(checks),'failed',[(q['case'],q['origin'],q['first'])for q in checks if not q['pass']],flush=True)
 results.append({'file':p.name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'checks':checks,'passed':all(q['pass']for q in checks)})
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Independent rays against actual exported GLB: local static closed portal and actual route/ceiling/fan vent openings. No source placement or game collision certification.','allPassed':all(q['passed']for q in results),'models':results},indent=2));assert all(q['passed']for q in results)
