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
lev=(30.,39.5,49.5,60.,71.,81.75,91.25,100.5,109.5)
steel={'gallery-patina-steel','gallery-ferric-brown'}
for i,y in enumerate(lev):
 z=7.5 if i%2==0 else 11.0
 for x in (-10.5,-4,0,5,10.5):
  w('all nine actual transverse bar plate walkable surfaces',(x,y+.8,z),(0,-1,0),1.2,steel)
  w('all nine clear horizontal gallery route at standing head height',(x,y+2.15,z-1.1),(0,0,1),2.2,None)
  for zz in (z-1.26,z+1.26):
   w('actual lower reinforcing box web',(x,y-1.3,zz),(0,1,0),.65,{'deep-steel','gallery-ferric-brown','gallery-weathered-copper'})
 for x in (-12.81,12.81):
  for zz in (-6.1,-1,5.4,7.8):
   w('both independent side ring floors',(x,y+.5,zz),(0,-1,0),.8,{'old-concrete'})
 for x in (-9.5,-2.,3.,9.5):
  w('continuous rear wing occupied slab',(x,y+.5,-9.4),(0,-1,0),.8,{'old-concrete'})
 for x in (-8.,0.,8.):
  for zz in (-4.,0.,3.):
   w('true void central court without any floor infill',(x,y+.5,zz),(0,-1,0),1.2,None)
 for x in (-11.4,11.4):
  w('actual forward bearing post at alternating floors',(x,y+2.5,-13.),(0,0,1),1.8,{'gallery-ferric-brown','deep-steel','gallery-patina-steel','gallery-oil-blue','gallery-russet-rainskin','gallery-ochre-stone','dark-bronze','charcoal-glazing','cool-reflected-glazing','warm-glazed-lens'})
for x in (-6.,0.,6.):
 for z in (-3.,0.,3.):
  w('open vertically continuous full-height central light court',(x,119.7,z),(0,-1,0),110.,None)
for x,z in [(-13.7,-9.5),(-13.7,-3.6),(-13.7,3.7),(-13.7,10.2),(13.7,-9.5),(13.7,-3.6),(13.7,3.7),(13.7,10.2),(-6.8,-10.1),(0.,-10.1),(6.8,-10.1)]:
 w('eleven independent deep structural mineral piers',(x,15.,z+1.7),(0,0,-1),.9,{'gallery-ochre-stone','old-concrete'})
for x in (-12,-5,0,5,12):
 w('complete occupied rear roof weather surface',(x,119.8,-9.5),(0,-1,0),1.6,{'gallery-patina-steel'})
bad=[c for c in checks if not c['pass']];print(r['file'],len(checks),'FAIL',len(bad),bad[:12])
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Independent indexed triangle rays for nine actual fixed transverse bars, nine standing-height clear corridors and webs, side/rear slab supports, actual central vertical open court, eleven deep bearings, rear roof. Source-neutral model only, no actual source fit, route/collision/gameplay or performance certification.','allPassed':not bad,'models':[{'file':r['file'],'actualSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'allPassed':not bad,'probes':checks}]},indent=2));assert not bad
