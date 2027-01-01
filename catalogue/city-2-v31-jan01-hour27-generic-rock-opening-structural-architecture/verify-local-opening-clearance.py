"""Actual binary standalone original generic GLB opening/fixture/approach guard.
No current source records/coordinates/geometry. Strong conservative original
triangle AABB local guard intersection and actual vertical face ray clearance;
integration must separately prove exact original source openings and fixtures.
"""
from pathlib import Path
import json,struct,hashlib,numpy as np
D=Path(__file__).resolve().parent;M=json.loads((D/'generic-model-manifest.json').read_text());out=[];sha=lambda b:hashlib.sha256(b).hexdigest()
for r in M['models']:
 p=D/'models'/r['model'];raw=p.read_bytes();assert sha(raw)==r['sha256'];n,t=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);ln,typ=struct.unpack_from('<II',raw,20+n);b=raw[28+n:28+n+ln];assert len(b)==ln
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];S={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']];T={5126:'<f4',5125:'<u4'}[a['componentType']];return np.frombuffer(b,T,count=a['count']*S,offset=a.get('byteOffset',0)+v.get('byteOffset',0)).reshape(-1,S)
 tris=[];ids=[]
 for o in j['nodes']:
  a=j['meshes'][o['mesh']]['primitives'][0];P=acc(a['attributes']['POSITION']);I=acc(a['indices']).reshape(-1,3);W=np.asarray(o['matrix']).reshape(4,4).T;Q=(P@W[:3,:3].T+W[:3,3])[I];tris.append(Q);ids.extend([o['name']]*len(Q))
 T=np.concatenate(tris);assert len(T)==r['actualInstanceTriangleCount'];lo=T.min(1);hi=T.max(1)
 G=[];X=T[:,:,0];Y=T[:,:,1];Z=T[:,:,2];den=(Y[:,1]-Y[:,2])*(X[:,0]-X[:,2])+(X[:,2]-X[:,1])*(Y[:,0]-Y[:,2]);good=abs(den)>1e-9
 for q in r['independentGenericLocalClearanceBoxes']:
  mn=np.asarray(q['min']);mx=np.asarray(q['max']);eps=1e-5;inside=np.all((hi>mn+eps)&(lo<mx-eps),axis=1);hits=0
  # Independent exact XY projected triangle ray versus protected depths.
  for x in np.linspace(mn[0]+.025,mx[0]-.025,13):
   for y in np.linspace(mn[1]+.025,mx[1]-.025,13):
    u=good&(lo[:,0]<=x)&(hi[:,0]>=x)&(lo[:,1]<=y)&(hi[:,1]>=y)
    A=X[u];B=Y[u];C=Z[u];d=den[u]
    w1=((B[:,1]-B[:,2])*(x-A[:,2])+(A[:,2]-A[:,1])*(y-B[:,2]))/d;w2=((B[:,2]-B[:,0])*(x-A[:,2])+(A[:,0]-A[:,2])*(y-B[:,2]))/d;w3=1-w1-w2;z=w1*C[:,0]+w2*C[:,1]+w3*C[:,2]
    hit=(w1>=-1e-8)&(w2>=-1e-8)&(w3>=-1e-8)&(z>mn[2]+eps)&(z<mx[2]-eps)
    hits+=int(np.any(hit))
  bad=sorted(set(np.asarray(ids)[inside].tolist()))
  # Component geometry AABB triangle-overlap check is conservative: even
  # potential intersecting enclosed projected triangle bounds are held.
  G.append({"role":q['role'],"genericLocalOpeningOrFixtureGuardMin":q['min'],"genericLocalOpeningOrFixtureGuardMax":q['max'],"actualConservativeTriangleAABBOverlap":int(inside.sum()),"actualIndependentRayHitCount":hits,"actualIndependentRayCount":169,"actualTrianglesTested":len(T),"overlapNodeNames":bad})
  print(r['model'],q['role'],int(inside.sum()),hits,bad[:5],flush=True)
 out.append({"model":r['model'],"sha256":r['sha256'],"guards":G,"allActualLocalGuardVolumesEmpty":all(x['actualConservativeTriangleAABBOverlap']==0 and x['actualIndependentRayHitCount']==0 for x in G)})
Q={"scope":"Actual original generic stand-alone GLB binary, every world-baked indexed triangle checked against independently declared generic empty physical opening, fixture and route volumes; exact independent 13x13 actual local XY ray grid through guarded Z extents. Conservative triangle bounds must have zero overlap. No original source placements, real capsule/nav, game geometry/collision or source-fit proof. Source authority integration required.","models":out,"allGenericLocalGuardVolumesEmpty":all(x['allActualLocalGuardVolumesEmpty']for x in out)}
(D/'independent-actual-generic-local-opening-clearance-QA.json').write_text(json.dumps(Q,indent=2)+'\n');assert Q['allGenericLocalGuardVolumesEmpty']
