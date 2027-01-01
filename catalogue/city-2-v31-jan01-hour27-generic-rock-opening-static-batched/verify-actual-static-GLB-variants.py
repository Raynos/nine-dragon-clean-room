"""Independent actual canonical vs batched output binary audit."""
from pathlib import Path
import json,struct,hashlib,numpy as np
D=Path(__file__).parent;G=D.parent/'generic-architecture';M=json.loads((D/'generic-static-variant-manifest.json').read_text());C={r['model']:r for r in json.loads((G/'generic-model-manifest.json').read_text())['models']};sha=lambda b:hashlib.sha256(b).hexdigest()
def read(p,digest):
 raw=p.read_bytes();assert sha(raw)==digest;magic,v,l,n,t=struct.unpack_from('<4sIII4s',raw);assert (magic,v,l,t)==(b'glTF',2,len(raw),b'JSON');j=json.loads(raw[20:20+n]);ln,t=struct.unpack_from('<I4s',raw,20+n);assert t==b'BIN\0';b=raw[28+n:28+n+ln]
 def view(i):v=j['bufferViews'][i];return b[v['byteOffset']:v['byteOffset']+v['byteLength']]
 def arr(i):a=j['accessors'][i];return np.frombuffer(view(a['bufferView']),dtype={5126:'<f4',5125:'<u4'}[a['componentType']],count=a['count']*{'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']],offset=a.get('byteOffset',0)).reshape(a['count'],-1)
 groups={}
 for node in j['nodes']:
  A=np.array(node['matrix']).reshape(4,4).T;g=j['meshes'][node['mesh']]['primitives'][0];attrs=g['attributes'];p=arr(attrs['POSITION']).astype('f8');P=p@A[:3,:3].T+A[:3,3];N=arr(attrs['NORMAL']).astype('f8')@np.linalg.inv(A[:3,:3]);N/=np.linalg.norm(N,axis=1)[:,None];U=arr(attrs['TEXCOORD_0']);I=arr(g['indices']).reshape(-1,3);assert I.max()<len(p);q=np.concatenate([P,N,U],1)[I];groups.setdefault(g['material'],[]).append(q)
 return j,{k:np.concatenate(v)for k,v in groups.items()},[sha(view(x['bufferView']))for x in j['images']]
rows=[]
for v in M['variants']:
 r=C[v['sameCanonicalArtModel']];S,s,sp=read(G/'models'/r['model'],r['sha256']);B,b,bp=read(D/'models'/v['variant'],v['variantSHA256']);assert set(s)==set(b) and sp==bp and all(S[k]==B[k]for k in ['materials','samplers','textures']);assert all(m.get('alphaMode','OPAQUE')=='OPAQUE'for m in S['materials']);assert len(B['nodes'])==len(b)
 ep=en=0.;uv=tp=0
 for k in s:
  x,y=s[k],b[k];assert x.shape==y.shape
  # Baking writes float32, so compare physical world position and normals
  # against original finite transform in f64 and correctly rounded storage.
  assert np.array_equal(np.float32(x[:,:,:3]),np.float32(y[:,:,:3]))
  ep=max(ep,float(np.max(abs(x[:,:,:3]-y[:,:,:3]))));en=max(en,float(np.max(abs(x[:,:,3:6]-y[:,:,3:6]))));uv+=int(np.count_nonzero(x[:,:,6:]!=y[:,:,6:]));tp+=len(x)
 assert uv==0 and ep<2e-6 and en<1e-7 and tp==r['actualInstanceTriangleCount']
 T=np.concatenate([b[k][:,:,:3]for k in sorted(b)]);lo=T.min(1);hi=T.max(1);guard=[]
 for g in r['independentGenericLocalClearanceBoxes']:
  mn=np.asarray(g['min']);mx=np.asarray(g['max']);bad=int(np.count_nonzero(np.all((hi>mn+1e-5)&(lo<mx-1e-5),axis=1)));assert bad==0
  X,Y,Z=[T[:,:,i]for i in range(3)];den=(Y[:,1]-Y[:,2])*(X[:,0]-X[:,2])+(X[:,2]-X[:,1])*(Y[:,0]-Y[:,2]);n=0
  for xx in np.linspace(mn[0]+.025,mx[0]-.025,13):
   for yy in np.linspace(mn[1]+.025,mx[1]-.025,13):
    sel=(abs(den)>1e-9)&(lo[:,0]<=xx)&(hi[:,0]>=xx)&(lo[:,1]<=yy)&(hi[:,1]>=yy);A=X[sel];B0=Y[sel];Z0=Z[sel];de=den[sel];u=((B0[:,1]-B0[:,2])*(xx-A[:,2])+(A[:,2]-A[:,1])*(yy-B0[:,2]))/de;vt=((B0[:,2]-B0[:,0])*(xx-A[:,2])+(A[:,0]-A[:,2])*(yy-B0[:,2]))/de;w=1-u-vt;z=u*Z0[:,0]+vt*Z0[:,1]+w*Z0[:,2];n+=int(np.any((u>=-1e-8)&(vt>=-1e-8)&(w>=-1e-8)&(z>mn[2]+1e-5)&(z<mx[2]-1e-5)))
  assert n==0;guard.append({'genericRole':g['role'],'actualTriangleBoundOverlaps':bad,'actualLocalRayCount':169,'actualLocalRayHits':n})
 rows.append({'sameCanonicalModel':r['model'],'canonicalSHA256':r['sha256'],'staticVariantSHA256':v['variantSHA256'],'actualTriangleCount':tp,'actualMaterialGroups':len(b),'actualCanonicalNodes':len(S['nodes']),'actualStaticNodes':len(B['nodes']),'actualEmbeddedImagesByteIdentical':True,'actualMaterialAndTextureDefinitionsExact':True,'positionsCanonicalF32CorrectlyRoundedExact':True,'actualMaxPositionF64DifferenceM':ep,'actualMaxUnitNormalDifference':en,'actualDifferentUVComponents':uv,'localGuardChecks':guard});print(r['model'],len(S['nodes']),len(B['nodes']),tp,ep,en,uv,'PASS',flush=True)
(D/'independent-actual-static-GLB-equivalence-QA.json').write_text(json.dumps({'scope':'Actual exact generic binary canonical and optimized static counterpart geometry/UV/material proof. Canonical world transformed f64 positions correctly rounded to exact f32, tiny rounding only; generic local guard ray tests repeated. No source/game or native performance claims.','variants':rows,'allPASS':True,'canonicalComponentNodes':sum(x['actualCanonicalNodes']for x in rows),'staticMaterialGroups':sum(x['actualStaticNodes']for x in rows),'triangles':sum(x['actualTriangleCount']for x in rows)},indent=2)+'\n')
