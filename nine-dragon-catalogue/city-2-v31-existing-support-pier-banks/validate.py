"""Independent checks from serialized binary glTF plus native source triangles and register shards."""
import json,gzip,hashlib,struct,pathlib,sys,collections
import numpy as np
P=pathlib.Path(sys.argv[1]);REG=pathlib.Path(sys.argv[2]);Q=pathlib.Path(sys.argv[3])
reps=json.load(open(P/'representatives.json'));fit=json.load(gzip.open(P/'placements.json.gz'));C={x['piece']:x for x in json.load(gzip.open(P/'candidate-scene.json.gz'))};stock={x['piece']:x for x in json.load(gzip.open(P/'current-native-10-198.json.gz'))['rows']}
def get(g,b,a):
 r=g['accessors'][a];v=g['bufferViews'][r['bufferView']];dtype={5126:'<f4',5125:'<u4'}[r['componentType']];n={'SCALAR':1,'VEC3':3}[r['type']];return np.frombuffer(b,dtype,r['count']*n,v.get('byteOffset',0)+r.get('byteOffset',0)).reshape(-1,n)
def tris(path):
 raw=path.read_bytes();magic,version,length=struct.unpack('<4sII',raw[:12]);assert magic==b'glTF' and version==2 and length==len(raw)
 j,k=struct.unpack('<II',raw[12:20]);assert k==0x4e4f534a;g=json.loads(raw[20:20+j]);bl,k=struct.unpack('<II',raw[20+j:28+j]);assert k==0x004e4942;b=raw[28+j:];assert len(b)==bl
 t=[]; minarea=1e8;mindot=1
 for p in g['meshes'][0]['primitives']:
  v=get(g,b,p['attributes']['POSITION']);n=get(g,b,p['attributes']['NORMAL']);ix=get(g,b,p['indices']).ravel().reshape(-1,3);assert np.max(ix)<len(v);q=v[ix].astype(float);n=n[ix]
  a=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);area=np.linalg.norm(a,axis=1);assert np.min(area)>1e-8
  norm=a/area[:,None];dot=(norm[:,None,:]*n).sum(axis=-1);assert np.all(dot>.999) and np.all(np.abs(np.linalg.norm(n,axis=-1)-1)<1e-4)
  minarea=min(minarea,float(area.min()/2));mindot=min(mindot,float(dot.min()));t.extend(q)
 return np.asarray(t),minarea,mindot
def trikey(t):
 q=[tuple(a) for a in np.round(t,5)];return min(tuple(q[i:]+q[:i]) for i in range(3))
def raster(t,axes,vmin,vmax,n=360):
 m=np.zeros((n,n),bool)
 for tr in t:
  x=(tr[:,axes]-vmin[axes])/(vmax[axes]-vmin[axes])*n;a,b,c=x;u=b-a;v=c-a;det=u[0]*v[1]-u[1]*v[0]
  if abs(det)<1e-9:continue
  lo=np.maximum(np.floor(x.min(axis=0)).astype(int),0);hi=np.minimum(np.ceil(x.max(axis=0)).astype(int),n)
  if (hi<=lo).any():continue
  yy,xx=np.mgrid[lo[1]:hi[1],lo[0]:hi[0]];xx=xx+.5-a[0];yy=yy+.5-a[1];p=(xx*v[1]-yy*v[0])/det;q=(u[0]*yy-u[1]*xx)/det
  m[lo[1]:hi[1],lo[0]:hi[0]]|=(p>=-1e-6)&(q>=-1e-6)&(p+q<=1+1e-6)
 return m
out=[]
for r in reps:
 path=P/r['GLB'];assert hashlib.sha256(path.read_bytes()).hexdigest()==r['SHA256'];T,ma,md=tris(path);assert len(T)==r['triangles']
 scene=C[r['representativePiece']];actual=(np.array(scene['V'])[np.array(scene['T'])]-np.array(scene['center'])).astype('<f4').astype(float);assert set(map(trikey,actual))==set(map(trikey,T))
 assert len(set(map(trikey,T)))==len(T)
 s=stock[r['representativePiece']];V=np.array(s['nativeMesh']['pos']).reshape(-1,3)-np.array(s['center']);lo=V.min(axis=0);hi=V.max(axis=0)
 over=float(max((T-hi).max(),(lo-T).max()));assert over<.0001
 coverage=[]
 for ax in ([0,1],[2,1],[0,2]):
  m=raster(T,ax,lo,hi);assert m.all(),(r['id'],ax,m.mean());coverage.append(float(m.mean()))
 # actual stock horizontal triangles retain vertices exactly to float32 serialization.
 original=V[np.array(s['nativeMesh']['idx']).reshape(-1,3)].astype('<f4').astype(float);H0=[q for q in original if np.ptp(q[:,1])<1e-6]
 keys=set(map(trikey,T));assert all(trikey(q) in keys for q in H0)
 out.append(dict(file=path.name,triangles=len(T),minTriangleAreaM2=ma,minNormalDot=md,maxEnvelopeOverrunM=over,projectedOpacityXY=coverage[0],projectedOpacityZY=coverage[1],projectedOpacityXZ=coverage[2],preservedNativeHorizontalTriangles=len(H0),sameFacingDuplicateTriangles=0,trianglesExactlyMatchCandidateLedger=True))
# Every current actual worker shard checked; owner identities stable pieces not transient row index.
ids={x['piece'] for x in fit}; allrows=sorted(REG.glob('view-addresses-*.json.gz'));assert len(allrows)==22
hits=[]
for f in allrows:
 for cell in json.load(gzip.open(f)):
  for row in cell['rows']:
   own=[x for x in row['o'] if str(x[1]) in ids]
   if own:hits.append((cell['cell'],own,len(row['v'])))
assert not hits
qrows={x['piece']:x for x in json.load(gzip.open(Q)) if x['group'] in ('10','198')}
for r in fit:
 n=stock[r['piece']];q=qrows[r['piece']];assert n['nativeHash']==q['nativeMeshHash']==r['nativeMeshHash']
 assert r['row']==n['row'] and r['priorRow']==q['row'];assert n['row']!=q['row'];assert n['center']==r['center']==q['center'] 
 assert all(not x['protected'] or not x.get('pockets') for x in r['faces'])
assert len(ids)==len(fit)==13
assert json.load(open(P/'boundary-receipt.json'))['cellCornerChecks']==26
w=dict(validGLBs=len(out),validatedNativeRows=len(ids),candidateStaysOpaqueInAllThreeOrthographicProjections=True,allActualStockHorizontalTrianglesRetained=True,nondupQueueExactStablePhysicalHash=True,currentSourceRowReconciliations=13,workerOwners=0,workerShardsChecked=22,desktopPhoneActualNativeCornerChecks=26,models=out)
(P/'geometry-independent.json').write_text(json.dumps(w,indent=2)+'\n')
print(json.dumps(w,indent=2))
