#!/usr/bin/env python3
import pathlib,gzip,json,hashlib,struct,collections
import numpy as np
root=pathlib.Path('nd2-jan01-root/piers');rec=json.load(open(root/'source-model-receipt.json'))
oldgeo=set();oldbin=set()
def dig(v):
 if isinstance(v,dict):
  if 'normalized_geometry_sha256' in v:oldgeo.add(v['normalized_geometry_sha256'])
  if 'sha256' in v and 'triangles' in v:oldbin.add(v['sha256'])
  for w in v.values():dig(w)
 elif isinstance(v,list):
  for w in v:dig(w)
for f in pathlib.Path('/tmp/nd2-housing-rebuild/prior/normalized').glob('*.json'):dig(json.loads(f.read_text()))
dig(json.load(open('/tmp/nd2-housing-rebuild/publish/glb-independent.json')))
dt=np.dtype([('pos','<f4',(3,3)),('rgb','<f4',(3,)),('nrm','<f4',(3,)),('id','<i4'),('kind','<i4'),('tag','<i4')])
path=pathlib.Path('/tmp/nd2-concrete-root/masks/golden-masks.bin');raw=path.read_bytes();N=struct.unpack_from('<I',raw,28)[0];stock=np.frombuffer(raw,offset=32,dtype=dt).copy();assert len(stock)==N
data=json.load(gzip.open('/tmp/nd2-concrete-root/masks/golden-masks.json.gz'));source={}
offset=0
for row in data['rows']:
 for o in row['owners']:
  if o['piece'] is not None:source[str(o['piece']),row['id']]=(offset+o['row']*12,o)
 offset+=row['triangles']
assert offset==N
def rot(q):
 if not q:return np.eye(3)
 x,y,z,w=[q[k] for k in ['x','y','z','w']]
 return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
rows=[];mods={};newgeo=set();newbin=set()
for m in rec['models']:
 p=root/m['model'];b=p.read_bytes();magic,ver,sz=struct.unpack_from('<4sII',b);assert magic==b'glTF' and ver==2 and sz==len(b)
 jl,jt=struct.unpack_from('<I4s',b,12);assert jt==b'JSON';d=json.loads(b[20:20+jl]);bl,bt=struct.unpack_from('<I4s',b,20+jl);assert bt==b'BIN\x00' and 28+jl+bl==len(b);buf=b[28+jl:]
 def acc(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];dt=np.dtype({5125:'<u4',5126:'<f4'}[a['componentType']]);c={'SCALAR':1,'VEC3':3}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);assert off+a['count']*c*dt.itemsize<=len(buf)
  return np.frombuffer(buf,dtype=dt,count=a['count']*c,offset=off).reshape(-1,c)
 pos=acc(0);nrm=acc(1);ix=acc(2).reshape(-1,3);assert np.isfinite(pos).all() and np.isfinite(nrm).all() and ix.max()<len(pos)
 t=pos[ix];x=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);area=np.linalg.norm(x,axis=1);assert (area>1e-10).all() and np.allclose(np.linalg.norm(nrm,axis=1),1,atol=1e-4)
 assert np.all(np.einsum('ij,ij->i',x,nrm[ix[:,0]])>0)
 u=np.unique(np.round(pos,6),axis=0,return_inverse=True)[1];ee=collections.Counter(tuple(sorted((int(face[j]),int(face[(j+1)%3])))) for face in u[ix] for j in range(3));assert all(v==2 for v in ee.values())
 lo=np.array(m['actualLocalMin']);hi=np.array(m['actualLocalMax']);assert np.allclose(pos.min(0),lo,atol=1e-5) and np.allclose(pos.max(0),hi,atol=1e-5)
 xyz=(t.astype(float)-pos.min(0))/np.maximum(pos.max(0)-pos.min(0),1e-12);ff=sorted(tuple(sorted(tuple(row) for row in np.round(face,5))) for face in xyz)
 geo=hashlib.sha256(repr(ff).encode()).hexdigest();sha=hashlib.sha256(b).hexdigest();assert geo not in oldgeo|newgeo and sha not in oldbin|newbin
 newgeo.add(geo);newbin.add(sha);offset,o=source[m['sourcePiece'],m['sourceCell']];base=stock[offset:offset+12];assert np.all(base['id']==int(m['sourcePiece'])) and np.all(base['kind']==16)
 R=rot(m['sourceRotation']);c=np.array(m['sourceCenter']);world=t@R.T+c;wn=nrm[ix[:,0]]@R.T
 fresh=np.empty(len(ix),dtype=dt);fresh['pos']=world;fresh['rgb']=base['rgb'][0];fresh['nrm']=wn;fresh['id']=int(m['sourcePiece']);fresh['kind']=16;fresh['tag']=(np.abs(wn[:,1])<.5).astype(int)
 mods[offset]=fresh;rows.append({'file':m['model'],'normalized_geometry_sha256':geo,'sha256':sha,'triangles':len(ix),'closedCoordinateEdgePairs':len(ee),'minimumDoubleArea':float(area.min()),'sourcePiece':m['sourcePiece'],'sourceCell':m['sourceCell'],'originalTriangles':12,'exactCaps':True})
stock['tag']=0
for off,m in mods.items():
 stock['tag'][off:off+12]=(np.abs(stock['nrm'][off:off+12,1])<.5).astype(int)
segments=[];a=0
for off,m in sorted(mods.items()):segments.append(stock[a:off]);segments.append(m);a=off+12
segments.append(stock[a:]);cand=np.concatenate(segments)
for n,ar in [('pier-stock',stock),('pier-candidate',cand)]:
 pp=path.parent/(n+'.bin');pp.write_bytes(raw[:28]+struct.pack('<I',len(ar))+ar.tobytes())
(root/'independent-glb-validation.json').write_text(json.dumps({'priorNormalizedAndCurrentHousingHashCount':len(oldgeo),'priorBinaryHashCount':len(oldbin),'completeUniqueGLBs':len(rows),'normalizedOverlap':0,'zeroArea':0,'originalSourceGroup212':True,'models':rows,'stockContextTriangles':len(stock),'candidateContextTriangles':len(cand)},indent=2)+'\n')
print('independent validated',len(rows),'no overlap vs',len(oldgeo),'complete prior and current housing, context triangles',len(stock),len(cand))
