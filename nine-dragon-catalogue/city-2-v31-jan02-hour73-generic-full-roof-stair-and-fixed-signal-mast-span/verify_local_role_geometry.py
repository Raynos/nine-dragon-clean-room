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
a=-12.5;b=12.5;N=59;rise=10.;f=.45;step=(b-a)/N;dh=rise/N;z=-3.4;top=f+rise
for i in range(N):
 x=a+(i+.5)*step;y=f+(i+1)*dh
 w('all 59 individual physical treads',(x,y+.31,z),(0,-1,0),.65,{'old-roof-mineral-flags','oxide-iron-nosing','bright-worn-nosing'})
 w('all 59 actual central step headroom',(x,y+.83,z),(0,1,0),1.6)
 if i%5==0:
  for zz in (-4.35,-2.45):
   w('true full width each sampled tread',(x,y+.35,zz),(0,-1,0),.75,{'old-roof-mineral-flags','oxide-iron-nosing','bright-worn-nosing'})
for x in (-11.74,-7.8,-2.2,4.1,10.2):
 y=f+rise*(x-a)/(b-a)
 for side in (-1,1):w('continuous grade-following fixed guard rail',(x,y+1.09,z),(0,0,side),2.15,{'weathered-jade-mast','roof-iron-stringer'})
 for zz in (-4.78,-2.02):
  w('major lower load-bearing sloped stringer',(x,y-1.12,zz),(0,1,0),1.05,{'roof-iron-stringer','iron-oxide-crown','oxide-iron-nosing'})
for x in (-15,-11,-7.4,.1,6.4,11.8,15):
 w('continuous roof service walk actual structural floor',(x,top+.6,2.65),(0,-1,0),1.0,{'old-roof-mineral-flags','weathered-roof-plinth'})
for x in (-7,0,7):
 for y in (top+.75,top+1.5,top+2.15):
  w('true clear long roof circulation width',(x-2,y,2.8),(1,0,0),4)
for zz in (-3.4,-2.55,-1.31,-.75,.30,1.5):
 w('clear upper arrival cross connection physical deck walk',(14.0,top+.6,zz),(0,-1,0),1.1,{'old-roof-mineral-flags','weathered-roof-plinth'})
for zz in (-3.4,-2.6):
 w('actual lower arrival landing floor',(-14.1,f+.6,zz),(0,-1,0),1.,{'old-roof-mineral-flags'})
for x in (-13,13):
 w('fixed paired mast plinth solid',(x+.32,top+.75,1.0),(0,-1,0),1.1,{'painted-tin-roof-coping','weathered-jade-mast'})
 w('fixed each mast actual elevated bearing cap',(x,top+4.10,1.0),(0,-1,0),.8,{'roof-iron-stringer'})
for x in (-10.4,-4.8,.2,5.6,10.1):
 t=(x+13)/26;y=top+3.62-.34*4*t*(1-t)
 w('actual upper static visual line across full span',(x,y+.22,1.0),(0,-1,0),.40,{'roof-iron-stringer'})
 w('actual lower static visual line across full span',(x,y-.42+.22,1.0),(0,-1,0),.40,{'old-copper-static-line'})
bad=[c for c in checks if not c['pass']];print(r['file'],len(checks),'FAIL',len(bad),bad[:15])
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Independent exported indexed mesh exact local rays: 59 tread centers and headroom, sampled width, full graded guards, lower structural stringers, upper and lower landing, physical roof pathway and fixed decorative mast/cable geometry only. No exact original fit, operational equipment, collision or engineering approval.','allPassed':not bad,'models':[{'file':r['file'],'actualSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'allPassed':not bad,'probes':checks}]},indent=2));assert not bad
