"""Actual exact original generic standalone binary part-group scene reassembly and each generic local opening guard. No source/game claim."""
from pathlib import Path
import json,struct,hashlib,numpy as np
D=Path(__file__).parent;G=D.parent/'generic-architecture';M=json.load(open(D/'generic-modular-role-variant-manifest.json'))['variants'];C={r['model']:r for r in json.load(open(G/'generic-model-manifest.json'))['models']};sha=lambda b:hashlib.sha256(b).hexdigest();rows=[]
def read(p,expected):
 raw=p.read_bytes();assert sha(raw)==expected;magic,v,l,n,t=struct.unpack_from('<4sIII4s',raw);assert (magic,v,l,t)==(b'glTF',2,len(raw),b'JSON');j=json.loads(raw[20:20+n]);ln,t=struct.unpack_from('<I4s',raw,20+n);assert t==b'BIN\0';b=raw[28+n:28+n+ln];return j,b
for r in M:
 c=C[r['sameCanonicalArtModel']];orig,ob=read(G/'models'/c['model'],c['sha256']);v,b=read(D/'models'/r['variant'],r['variantSHA256']);assert b==ob and sha(b)==r['actualSameOriginalBINByteSHA256'];assert all(orig[k]==v[k]for k in ['meshes','materials','textures','samplers','images','accessors','bufferViews','buffers']);N=len(orig['nodes']);assert v['nodes'][:N]==orig['nodes'] and v['scene']==0
 def acc(i):
  a=v['accessors'][i];z=v['bufferViews'][a['bufferView']];return np.frombuffer(b,dtype={5126:'<f4',5125:'<u4'}[a['componentType']],count=a['count']*{'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']],offset=z['byteOffset']+a.get('byteOffset',0)).reshape(a['count'],-1)
 assert len(v['scenes'])==len(r['modules'])+1;ids=[];qall=[]
 for m in r['modules']:
  k=m['groupNodeIndex'];assert v['scenes'][m['sceneIndex']]['nodes']==[k]and v['scenes'][m['sceneIndex']]['name']==m['genericRole'];assert k in v['scenes'][0]['nodes'];group=v['nodes'][k];assert set(group)=={'name','children'};ii=group['children'];assert len(ii)==m['childOriginalComponentCount'];ids.extend(ii);T=[]
  for i in ii:
   node=v['nodes'][i];p=v['meshes'][node['mesh']]['primitives'][0];P=acc(p['attributes']['POSITION']).astype('f8');I=acc(p['indices']).reshape(-1,3);A=np.array(node['matrix']).reshape(4,4).T;Q=(P@A[:3,:3].T+A[:3,3])[I];T.append(Q)
  T=np.concatenate(T);assert len(T)==m['actualOriginalTriangles'];lo=T.min(1);hi=T.max(1);bounds=np.stack([lo.min(0),hi.max(0)]);assert np.max(abs(bounds-np.array(m['genericLocalBounds'])))<1e-8;guards=[]
  X,Y,Z=[T[:,:,i]for i in range(3)];den=(Y[:,1]-Y[:,2])*(X[:,0]-X[:,2])+(X[:,2]-X[:,1])*(Y[:,0]-Y[:,2]);
  for g in c['independentGenericLocalClearanceBoxes']:
   Mn=np.array(g['min']);Mx=np.array(g['max']);bad=int(np.count_nonzero(np.all((hi>Mn+1e-5)&(lo<Mx-1e-5),axis=1)));assert bad==0;hits=0
   for x in np.linspace(Mn[0]+.025,Mx[0]-.025,13):
    for y in np.linspace(Mn[1]+.025,Mx[1]-.025,13):
     pick=(abs(den)>1e-9)&(lo[:,0]<=x)&(hi[:,0]>=x)&(lo[:,1]<=y)&(hi[:,1]>=y);A=X[pick];B=Y[pick];Cz=Z[pick];d=den[pick];u=((B[:,1]-B[:,2])*(x-A[:,2])+(A[:,2]-A[:,1])*(y-B[:,2]))/d;v0=((B[:,2]-B[:,0])*(x-A[:,2])+(A[:,0]-A[:,2])*(y-B[:,2]))/d;w=1-u-v0;z=u*Cz[:,0]+v0*Cz[:,1]+w*Cz[:,2];hits+=int(np.any((u>=-1e-8)&(v0>=-1e-8)&(w>=-1e-8)&(z>Mn[2]+1e-5)&(z<Mx[2]-1e-5)))
   assert hits==0;guards.append({'genericLocalRole':g['role'],'actualConservativeTriangleAABBOverlap':bad,'actualIndependentLocalRayCount':169,'actualLocalRayHits':hits})
  qall.append({'module':m['genericRole'],'actualOriginalCompleteComponents':len(ii),'actualOriginalTriangles':len(T),'actualIsolatedSceneLocalBoundsExact':True,'localOpeningFixtureGuards':guards})
 assert sorted(ids)==list(range(N)) and len(set(ids))==N and sum(z['actualOriginalTriangles']for z in qall)==r['actualWholeOriginalTriangleCount'];assert set(v['scenes'][0]['nodes'])=={m['groupNodeIndex']for m in r['modules']};rows.append({'sameCanonicalArtModel':c['model'],'canonicalSHA256':c['sha256'],'variantSHA256':r['variantSHA256'],'actualOriginalBINAllBytesEqual':True,'actualOriginalMeshMaterialUVTransformDefinitionsEqual':True,'actualOriginalComponentsExhaustiveDisjointGroupPartition':True,'actualWholeDefaultSceneExactReassembly':True,'actualIsolatedModuleScenes':len(qall),'actualOriginalComponents':N,'actualOriginalTriangles':r['actualWholeOriginalTriangleCount'],'modules':qall});print(c['model'],N,len(qall),'PASS',flush=True)
y={'scope':'Actual exact original generic binary BIN/accessors/materials/UV/transforms unchanged in modular role scene variants. Default scene reassembly exact exhaustive disjoint complete original nodes; each independent actual module role scene verified against original generic local guard volumes/rays. No source fit, nav/collision/game or native runtime claim. No new canonical model count.','variants':rows,'actualSameArtModels':len(rows),'actualOriginalCompleteModules':sum(r['actualIsolatedModuleScenes']for r in rows),'actualOriginalComponents':sum(r['actualOriginalComponents']for r in rows),'actualOriginalTriangles':sum(r['actualOriginalTriangles']for r in rows),'actualIndependentLocalRayTests':sum(g['actualIndependentLocalRayCount']for r in rows for q in r['modules']for g in q['localOpeningFixtureGuards']),'allPASS':True};(D/'independent-actual-generic-modular-role-QA.json').write_text(json.dumps(y,indent=2)+'\n');print({k:v for k,v in y.items()if k not in ['variants','scope']})
