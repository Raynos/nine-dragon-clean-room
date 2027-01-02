"""Parse the actual GLBs, local route and support probes only; no original placement/physics."""
from pathlib import Path
import json,struct,collections,numpy as np,hashlib
D=Path(__file__).parent; manifest=json.loads((D/'manifest.json').read_text())
def read(row):
 raw=(D/'models'/row['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==row['sha256']
 n=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+n]);b=raw[28+n:];out=[]
 def readacc(i):
  a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];p=v.get('byteOffset',0);q=b[p:p+v['byteLength']];return np.frombuffer(q,dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]).reshape(a['count'],-1)
 for p in doc['meshes'][0]['primitives']:
  x=readacc(p['attributes']['POSITION']);i=readacc(p['indices']).reshape(-1,3);out.append(x[i])
 return np.concatenate(out).astype('f8')
def cast(tri,a,b):
 a=np.array(a,float);b=np.array(b,float);d=b-a;e=tri[:,1]-tri[:,0];f=tri[:,2]-tri[:,0];h=np.cross(d,f);det=(e*h).sum(1);good=np.abs(det)>1e-9;ids=np.flatnonzero(good)
 if not len(ids):return None
 r=a-tri[ids,0];u=(r*h[ids]).sum(1)/det[ids];q=np.cross(r,e[ids]);v=q@d/det[ids];t=(f[ids]*q).sum(1)/det[ids];sel=(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(t>1e-8)&(t<1-1e-8)
 return float(np.min(t[sel])) if sel.any() else None
def duplicate_triangles(T):
 seen=set();dup=0
 for tri in np.rint(T*1e5).astype('i8'):
  key=tuple(sorted(tuple(p)for p in tri))
  if key in seen:dup+=1
  seen.add(key)
 return dup
reports=[]
for i,row in enumerate(manifest['models']):
 T=read(row);checks=collections.defaultdict(lambda:{'clear':0,'blocked':0,'surfaceHit':0});bad=[]
 def clear(label,a,b):
  c=cast(T,a,b)
  if c is not None:bad.append([label,a,b,c])
  checks[label]['clear']+=1
 def blocked(label,a,b):
  c=cast(T,a,b)
  if c is None:bad.append([label,a,b,c])
  checks[label]['blocked']+=1
 def surface(label,a,b,topMin,topMax):
  t=cast(T,a,b)
  y=None if t is None else a[1]+t*(b[1]-a[1])
  if t is None or not topMin<=y<=topMax:bad.append([label,a,b,y,topMin,topMax])
  checks[label]['surfaceHit']+=1
 if i==0:
  for z in [1.4,1.7,2.05,2.3]:
   for y in [.22,.8,1.6]:clear('clear service roof strip',[-11.8,y,z],[11.8,y,z])
  for x in np.linspace(-11.85,11.85,17):
   for z in [-2.2,1.7,2.35]:surface('walk roof skin',[x,2.8,z],[x,-.7,z],.00,.10)
  for x in [-7.9,.05,7.8]:
   for u in [-1.35,-.7,.6,1.3]:
    blocked('backed and sealed equipment facade and hood',[x+u,.45,1.20],[x+u,.45,-.35])
    surface('monitor roof actual support cap',[x+u,1.9,-.60],[x+u,.1,-.60],1.02,1.23)
 elif i==1:
  for r in [1.3,2.9,3.7,4.9,6.7,8.1,9.2,10.5]:
   for a in np.linspace(.13,2*np.pi+.13,12,endpoint=False):
    x,z=r*np.cos(a),r*np.sin(a)
    surface('continuous walk surface',[x,1.5,z],[x,-1.5,z],-.10,.03)
  for a in [.97,1.32,1.75,2.08]:
   q=np.array([np.cos(a),0,np.sin(a)]);clear('unblocked upper radial approaches',(q*12+[0,.55,0]).tolist(),(q*10+[0,.55,0]).tolist())
  for k in range(5):
   z=-8.4+4*k;x1=-np.sqrt(max(0,10.35**2-z*z));x0=11.
   for f in [.25,.50,.75]:
    x=x0+(x1-x0)*f;y=-8.55+7.54*np.sin(f*np.pi/2)**.83;zz=.8*z+.2*z*f
    blocked('continuous underdeck rib section',[x,y,zz-1.1],[x,y,zz+1.1])
 elif i==2:
  for z in [-1.7,-.88,-.13,.42]:
   for y in [.12,.75,1.6]:clear('clear garden side promenade',[-16.3,y,z],[16.3,y,z])
  for x in np.linspace(-15.9,15.9,23):
   for z in [-1.68,-.91,-.15]:surface('paved roof garden aisle',[x,.1,z],[x,-.15,z],-.05,.005)
  for x in np.linspace(-15.9,15.9,21):
   surface('continuous upper tiled crest',[x,4.0,2.90],[x,2.5,2.90],2.90,3.12)
   blocked('opaque backing wall',[x,1.34,2.5],[x,1.34,3.25])
 else:
  W=4.8;levels=[0,5.9,11.8,17.7,29.5]
  for i,Y in enumerate(levels):
   x0=-i*.32;front=x0+W
   for x in np.linspace(x0+1.17,front-.25,5):
    for z in [-1.44,-.63,.12,.90,1.51]:
     surface('top timber board height',[x,Y+.20,z],[x,Y-.25,z],Y-.11,Y+.01)
   for z in [-1.65,1.65]:
    for t in [.23,.48,.75]:
     x=x0+.02+(W-.27)*t;y=Y-2.08+1.79*t
     blocked('diagonal mount brace',[x,y,z-.5],[x,y,z+.5])
   if i in (0,4):
    for z in [-.37,0,.43]:
     for y in [.22,.55,.82]:clear('open lower or upper approach gate',[front+.4,Y+y,z],[front-1.2,Y+y,z])
   else:
    for z in [-.9,.2,1.2]:
     blocked('continuous intermediate railing handrail',[front+.35,Y+.96,z],[front-.45,Y+.96,z])
 dup=duplicate_triangles(T)
 Q=np.rint(T*1e5).astype('i8'); directed=collections.Counter()
 for tri in Q:
  for j in range(3): directed[(tuple(tri[j]),tuple(tri[(j+1)%3]))]+=1
 imbalance=sum(abs(n-directed.get((b,a),0)) for (a,b),n in directed.items())
 if imbalance:bad.append(['unbalanced directed edges 1e-5m',imbalance])
 if dup:bad.append(['duplicate coplanar triangles exact 1e-5m',dup])
 reports.append(dict(file=row['file'],sha256=row['sha256'],checks=checks,failures=bad,duplicateTrianglesAt1e5m=dup,directedEdgeImbalanceAt1e5m=imbalance))
 print(i,row['file'],sum(sum(x.values())for x in checks.values()),'failures',len(bad),bad[:12],flush=True)
out={'scope':'Independent ray checks through actual local binary, independent generic models not registered source placement. Contact between component bodies may overlap intentionally where fixed Joinery applies.','models':reports,'passed':not any(r['failures']for r in reports)}
(D/'actual-generic-local-role-validation.json').write_text(json.dumps(out,indent=2)+'\n')
assert out['passed']
