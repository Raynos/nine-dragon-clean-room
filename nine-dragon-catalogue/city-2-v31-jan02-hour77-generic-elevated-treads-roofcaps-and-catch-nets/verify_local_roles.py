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
  for j in range(88):
   q=(j%22)/21 if (j//22)%2==0 else 1-(j%22)/21;ang=np.pi*.49*q
   X=17.5*(1-np.cos(ang));Z=-15.5*np.sin(ang);Y=.915*j
   yaw=np.arctan2(17.5*np.sin(ang)+.1,-15.5*np.cos(ang));cc=np.cos(yaw);ss=np.sin(yaw)
   def at(x,y,z):return [X+cc*x+ss*z,Y+y,Z-ss*x+cc*z]
   for x,z in [(0.,0.),(.51,.67),(-.54,-.89)]:
    surface('full closed ceramic tread cap',at(x,.36,z),at(x,.20,z),Y+.291,Y+.296)
   for zz in [-.82,.82]:
    blocked('actual paired undertread iron bearer',at(-.50,-.38,zz-.15),at(-.50,-.38,zz+.15))
   # Existing air gaps, no modeled roof/cage across isolated local height above tread.
   clear('no new obstruction above tread',at(-.45,.315,-.45),at(.45,.435,.45))
 elif i==1:
  caps=[(-16.0,-8.0,3.65,9.75,9.1),(-7.75,-1.8,3.65,9.75,6.0),(-1.55,3.75,3.65,9.75,0.0),(4.0,10.2,3.65,9.75,6.0),(10.45,16.0,3.65,9.75,6.1),(-16.0,-8.1,-9.75,-3.65,6.0),(2.1,8.15,-9.75,-3.65,0.0),(8.4,16.0,-9.75,-3.65,.0)]
  for x,X,z,Z,Y in caps:
   for u in [.19,.50,.82]:
    for v in [.17,.52,.81]:
     xx=x+(X-x)*u;zz=z+(Z-z)*v
     surface('flat closed roof cap top', [xx,Y+.24,zz],[xx,Y-.19,zz],Y+.006,Y+.021)
   clear('clear walking roof top', [x+.25,Y+.22,z+.25],[X-.25,Y+.22,Z-.25])
  for x in [-7.3,-4.5,-1.5,1.1]:
   for z in [-9.4,-6.7,-3.9]:
    clear('preserved missing north courtyard',[x,-.2,z],[x,10,z])
  a=np.array([.0,.10,3.72]);v=np.array([3.2,0,-7]);yaw=np.arctan2(v[0],v[2]);cc=np.cos(yaw);ss=np.sin(yaw)
  def at(x,y,z):return (a+np.array([cc*x+ss*z,y,-ss*x+cc*z])).tolist()
  for i in range(36):
   z=-.38+i*(7.7+.76)/36+.1
   surface('individual gapped plank top',at(0,.18,z),at(0,-.13,z),.097,.103)
  clear('clear central plank-link walk route',at(0,.18,0),at(0,.18,7.7))
 elif i==2:
  lens=[8.1,7.4,7.7,5.3,6.5,6.1,5.2];cent=[0,.30,.61,1.13,2.1,3.7,6.0];z=0.
  openings={(0,-1):.30,(3,-1):.50,(5,-1):.61,(2,1):.50,(5,1):.41,(6,-1):.23}
  for i,L in enumerate(lens):
   a=z;b=z+L;c=cent[i];z=b
   for side in (-1,1):
    x0=c+(4.9 if side>0 else -8.9);x1=c+(8.9 if side>0 else -4.9)
    gap=openings.get((i,side));cut=None if gap is None else (a+L*gap-.61,a+L*gap+.61)
    if cut:
     for x in np.linspace(x0+.4,x1-.4,4):
      for zz in [a+L*gap-.3,a+L*gap,a+L*gap+.3]:
       clear('clear original-role gangway interruption',[x,.25,zz],[x,-.4,zz])
    intervals=[(a+.015,b-.015)]if cut is None else[(a+.015,cut[0]),(cut[1],b-.015)]
    for u,v in intervals:
     if v-u<.1:continue
     nz=max(2,round((v-u)/.61));nx=max(2,round((x1-x0)/.61))
     if nz>=2:
      zz=u+(v-u)/nz;xx=(x0+x1)/2
      blocked('real transverse lattice rope',[xx,.10,zz],[xx,-.40,zz])
      gx=x0+(x1-x0)*.5/nx;gz=u+(v-u)*.50/nz
      clear('actual open lattice interstice',[gx,.20,gz],[gx,-.25,gz])
    for zz in [a+.47,b-.49]:
     for t in [.33,.66]:
      host=c+side*4.90;end=c+side*8.64
      xx=host+(end-host)*t;y=-2.66+2.59*t
      blocked('continuous bearing arm below net',[xx,y,zz-.3],[xx,y,zz+.3])
  # northern return across full span, with an actual open hole and material rope.
  xx=cent[-1]-8.9+(17.8/max(2,round(17.8/.61)));zz=z+.035+(3.2-.035)*.54/max(2,round((3.2-.035)/.61))
  blocked('north return longitudinal weave',[xx,.2,zz],[xx,-.3,zz])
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
