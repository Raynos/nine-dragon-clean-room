"""Actual generic standalone model visual aperture/route clearance, oriented local boxes, no source or actual nav/collision claim."""
from pathlib import Path
import json,struct,hashlib,numpy as np,math
D=Path(__file__).parent;M=json.load(open(D/'generic-model-manifest.json'))['models'];out=[];sha=lambda b:hashlib.sha256(b).hexdigest()
for r in M:
 raw=(D/'models'/r['model']).read_bytes();assert sha(raw)==r['sha256'];n,_=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);ln,_=struct.unpack_from('<II',raw,20+n);b=raw[28+n:28+n+ln]
 def a(i):
  x=j['accessors'][i];v=j['bufferViews'][x['bufferView']];return np.frombuffer(b,dtype={5126:'<f4',5125:'<u4'}[x['componentType']],count=x['count']*{'VEC3':3,'VEC2':2,'SCALAR':1}[x['type']],offset=v['byteOffset']+x.get('byteOffset',0)).reshape(x['count'],-1)
 T=[];nodeids=[]
 for node in j['nodes']:
  p=j['meshes'][node['mesh']]['primitives'][0];A=np.array(node.get('matrix',np.eye(4).T.reshape(-1))).reshape(4,4).T;V=a(p['attributes']['POSITION']).astype('f8')@A[:3,:3].T+A[:3,3];I=a(p['indices']).reshape(-1,3);T.append(V[I]);nodeids.extend([node['name']]*len(I))
 T=np.concatenate(T);assert len(T)==r['actualInstanceTriangleCount'];rr=[];ids=np.array(nodeids)
 for q in r['independentGenericLocalClearanceBoxes']:
  c=np.array(q['genericLocalFrameTranslation']);t=np.radians(q['genericYawDegrees']);A=np.array([[np.cos(t),0,np.sin(t)],[0,1,0],[-np.sin(t),0,np.cos(t)]]);p=(T-c)@A;lo=p.min(1);hi=p.max(1);Mn=np.array(q['localMin']);Mx=np.array(q['localMax']);bad=np.all((hi>Mn+1e-5)&(lo<Mx-1e-5),axis=1);x,y,z=[p[:,:,i]for i in range(3)];den=(y[:,1]-y[:,2])*(x[:,0]-x[:,2])+(x[:,2]-x[:,1])*(y[:,0]-y[:,2]);hits=0
  for u in np.linspace(Mn[0]+.025,Mx[0]-.025,13):
   for v0 in np.linspace(Mn[1]+.025,Mx[1]-.025,13):
    s=(abs(den)>1e-9)&(lo[:,0]<=u)&(hi[:,0]>=u)&(lo[:,1]<=v0)&(hi[:,1]>=v0);X=x[s];Y=y[s];Z=z[s];d=den[s];a0=((Y[:,1]-Y[:,2])*(u-X[:,2])+(X[:,2]-X[:,1])*(v0-Y[:,2]))/d;b0=((Y[:,2]-Y[:,0])*(u-X[:,2])+(X[:,0]-X[:,2])*(v0-Y[:,2]))/d;c0=1-a0-b0;zz=a0*Z[:,0]+b0*Z[:,1]+c0*Z[:,2];hits+=int(np.any((a0>=-1e-8)&(b0>=-1e-8)&(c0>=-1e-8)&(zz>Mn[2]+1e-5)&(zz<Mx[2]-1e-5)))
  rr.append({'genericRole':q['genericRole'],'actualConservativeTriangleAABBOverlap':int(bad.sum()),'actualLocalIndependentRayHits':hits,'actualLocalIndependentRayCount':169,'actualOverlapNodes':sorted(set(ids[bad].tolist()))});print(r['model'],q['genericRole'],int(bad.sum()),hits,sorted(set(ids[bad].tolist()))[:5],flush=True)
 out.append({'model':r['model'],'SHA256':r['sha256'],'guards':rr,'allLocalClearancePASS':all(a['actualConservativeTriangleAABBOverlap']==a['actualLocalIndependentRayHits']==0 for a in rr)})
res={'scope':'Actual independent generic model oriented local opening/route volumes: actual whole decoded world model triangles transformed into each independently authored generic frame, conservative AABB overlap and 13x13 ray probes. Not actual source, route/collision/nav, game placement or installed proof; geometry fit must be independently validated.', 'models':out,'allPASS':all(r['allLocalClearancePASS']for r in out),'totalGenericLocalGuards':sum(len(r['guards'])for r in out),'totalExactLocalRayProbes':sum(g['actualLocalIndependentRayCount']for r in out for g in r['guards'])};(D/'independent-actual-generic-oriented-clearance-QA.json').write_text(json.dumps(res,indent=2)+'\n');print('all',res['allPASS'],res['totalGenericLocalGuards'],res['totalExactLocalRayProbes']);assert res['allPASS']
