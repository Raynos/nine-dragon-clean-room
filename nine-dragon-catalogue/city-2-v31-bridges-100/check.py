"""Independent continuous native opening/fixture masks and GLB mesh audit."""
import json,gzip,math,hashlib,struct,pathlib,sys,collections
import numpy as np
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2])
read=lambda f:json.load(gzip.open(f))
worker=read(P/'worker-guards.json.gz');faces=read(P/'native-faces.json.gz')['targets'];proof=read(P/'faces-proof.json.gz')
rows=read(P/'placements.json.gz');models=read(W/'model-scene.json.gz');modules=read(P/'module-fits.json.gz')
reps=json.load(open(P/'module-representatives.json'))
wmap={str(x['piece']):x['fronts'] for x in worker['targets']};fmap={(str(x['piece']),x['face']):x for x in faces};pmap={(str(x['piece']),x['face']):x for x in proof}
counts=collections.Counter();minClearance=1000.0
def overlaps(a,b):
 return min(a[2],b[2])-max(a[0],b[0])>1e-6 and min(a[3],b[3])-max(a[1],b[1])>1e-6
for fit in modules:
 piece=str(fit['source']['piece']);face=fit['face'];ref=fmap[piece,face];m=pmap[piece,face]
 C=np.asarray(m['corners']);L=m['width'];H=m['height'];n=np.asarray(m['normal']);a,b,c,d=fit['rect']
 coords=m['corners'];u=(C[1]-C[0])/L
 # Our rectangle is stored upper-left to lower-right in normalized native face axes.
 # Convert explicitly into worker lower-left tangent axes by transforming 4 corners.
 world=np.array([C[0]+(C[1]-C[0])*x+(C[3]-C[0])*y for x,y in [(a,b),(c,b),(c,d),(a,d)]])
 candidates=[]
 for f in wmap[piece]:
  yaw=math.radians(f['turn']);at=np.asarray(f['at']);wn=np.array([math.sin(yaw),0,math.cos(yaw)]);wa=np.array([math.cos(yaw),0,-math.sin(yaw)])
  if n@wn<.995 or abs((at-C[0])@n)>.045:continue
  x=(world-at)@wa;y=world[:,1]-at[1]
  rect=[x.min(),y.min(),x.max(),y.max()]
  candidates.append(f)
  for bay in f['bays']:
   if bay.get('walk') or bay.get('hung') or bay.get('fill',{}).get('is') in ('door','shop','shutter'):
    o=[bay['x'],bay['y'],bay['x']+bay['wide'],bay['y']+bay['high']]
    counts['fullBayChecks']+=1
    assert not overlaps(rect,o),(piece,face,rect,o,bay)
   if 'hole' in bay:
    h=bay['hole'];o=[bay['x']+h['x'],bay['y']+h['y'],bay['x']+h['x']+h['wide'],bay['y']+h['y']+h['high']]
    counts['holeChecks']+=1;assert not overlaps(rect,o),(piece,face,rect,o,bay)
  for band in f['bands']:
   o=[band['left'],band['low'],band['right'],band['high']];counts['bandChecks']+=1;assert not overlaps(rect,o)
 assert len(candidates)==1
 x0,x1=ref['coords'];nominal=[x0+(x1-x0)*a,C[0,1]-H*d,x0+(x1-x0)*c,C[0,1]-H*b]
 for t in ref['bays']:
  if t['kind']=='none':continue
  base=t['j']*3.2
  def chk(x0,y0,x1,y1):
   o=[t['i']+x0,base+y0,t['i']+x1,base+y1];counts['nominalChecks']+=1
   assert not overlaps(nominal,o),(piece,face,nominal,o,t)
  chk(t['x0'],t['y0'],t['x1'],t['y1'])
  if t['kind']=='balcony':chk(.025,0,.975,2.81)
  if t['kind']=='shutters':chk(t['x0']-.21,t['y0']-.08,t['x1']+.21,t['y1']+.08)
  if t.get('cooler'):chk(.46,.18,.86,.87)
  if t.get('hood'):chk(t['x0']-.11,t['y1']-.04,t['x1']+.11,t['y1']+.34)
  if t.get('pipe'):chk(-.02,0,.065,3.2)
counts['verifiedFits']=len(modules)
meshes=[];familyHashes={}
for e in rows+reps:
 f=P/e['glb'];raw=f.read_bytes(); assert hashlib.sha256(raw).hexdigest()==e['glbSha256'];magic,ver,length=struct.unpack_from('<4sII',raw);assert magic==b'glTF' and ver==2 and length==len(raw)
 jl,typ=struct.unpack_from('<I4s',raw,12);d=json.loads(raw[20:20+jl]); bl,typ=struct.unpack_from('<I4s',raw,20+jl);blob=raw[28+jl:];assert bl==len(blob)
 def acc(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];dt=np.dtype({5125:'<u4',5126:'<f4'}[a['componentType']]);n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dt.itemsize*n)
  return np.ndarray((a['count'],n),dt,buffer=blob,offset=off,strides=(stride,dt.itemsize))
 minNormalDot=1.;triangles=[];source=e['source'];q=source['rot'];yaw=2*math.atan2(q['y'],q['w']);s,c=math.sin(yaw),math.cos(yaw);half=np.array(source['half']);maxover=-100
 for me in d['meshes']:
  for pr in me['primitives']:
   p=acc(pr['attributes']['POSITION']).astype(float);norm=acc(pr['attributes']['NORMAL']).astype(float);ix=acc(pr['indices']).astype(np.int64).reshape(-1,3)
   assert (ix>=0).all() and ix.max()<len(p) and np.isfinite(p).all() and np.isfinite(norm).all()
   assert np.allclose(np.linalg.norm(norm,axis=1),1,atol=1e-5)
   assert not ((ix[:,0]==ix[:,1])|(ix[:,0]==ix[:,2])|(ix[:,1]==ix[:,2])).any()
   tri=p[ix];a=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);assert (np.linalg.norm(a,axis=1)>1e-8).all()
   # Smooth shared normals on relief may deviate but every face average must agree with winding.
   dot=np.sum(a[:,None]*norm[ix],axis=2)
   assert (dot>0).all(),(f.name,dot.min())
   minNormalDot=min(minNormalDot,float((dot/np.linalg.norm(a,axis=1)[:,None]).min()))
   x,y,z=p.T;loc=np.stack([x*c-z*s,y,x*s+z*c],axis=1)
   maxover=max(maxover,float(np.max(abs(loc)-half)));assert maxover<.004
   triangles.extend(tri)
 assert len(triangles)==e['triangles']
 ar=np.array(triangles);allv=ar.reshape(-1,3);q=(ar-allv.min(0))/np.maximum(1e-12,allv.ptp(0) if hasattr(allv,'ptp') and np.__version__.startswith('1.') else np.ptp(allv,axis=0))
 canonical=repr(sorted(tuple(sorted(tuple(x) for x in np.round(t,5))) for t in q)).encode();sha=hashlib.sha256(canonical).hexdigest()
 if e in reps or str(e['source']['piece'])=='378':familyHashes[e['design']]=sha
 meshes.append(dict(file=f.name,triangles=len(triangles),maxEnvelopeErrorM=maxover,normalizedGeometrySHA256=sha,minimumIndexedCornerNormalCosine=minNormalDot,representative=e in reps))
assert len(familyHashes)==5 and len(set(familyHashes.values()))==5
report={'scope':'Independent continuous worker cut/fixture/holes and nominal source rectangle tests on exact fits; all GLBs indexed normals, finite triangles, bounds, winding, unique design normalized geometry. No runtime installation.', 'checks':counts,'allFamilyHashes':familyHashes,'meshes':meshes}
(P/'independent-validation.json').write_text(json.dumps(report,indent=2)+'\n'); print(report['checks'],familyHashes)
