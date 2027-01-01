"""Independent actual source-neutral modular role and static binary equivalence. No game/native performance claim."""
from pathlib import Path
import json,struct,hashlib,numpy as np
D=Path(__file__).parent;G=D.parent/'generic-modular-role-variants';C={r['model']:r for r in json.load(open(D.parent/'generic-architecture/generic-model-manifest.json'))['models']};M={r['variant']:r for r in json.load(open(G/'generic-modular-role-variant-manifest.json'))['variants']};F=json.load(open(D/'generic-modular-static-variant-manifest.json'))['variants'];sha=lambda b:hashlib.sha256(b).hexdigest();rows=[]
def read(p,digest):
 raw=p.read_bytes();assert sha(raw)==digest;magic,v,l,n,t=struct.unpack_from('<4sIII4s',raw);assert (magic,v,l,t)==(b'glTF',2,len(raw),b'JSON');j=json.loads(raw[20:20+n]);ln,t=struct.unpack_from('<I4s',raw,20+n);assert t==b'BIN\0';b=raw[28+n:28+n+ln]
 def view(i):v=j['bufferViews'][i];return b[v['byteOffset']:v['byteOffset']+v['byteLength']]
 def arr(i):a=j['accessors'][i];return np.frombuffer(view(a['bufferView']),dtype={5126:'<f4',5125:'<u4'}[a['componentType']],count=a['count']*{'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']],offset=a.get('byteOffset',0)).reshape(a['count'],-1)
 groups={}
 for sn,sc in enumerate(j['scenes'][1:],1):
  assert len(sc['nodes'])==1;g=j['nodes'][sc['nodes'][0]];role={}
  for idx in g['children']:
   node=j['nodes'][idx];A=np.array(node.get('matrix',np.eye(4).T.flatten())).reshape(4,4).T;p=j['meshes'][node['mesh']]['primitives'][0];attrs=p['attributes'];P=arr(attrs['POSITION']).astype('f8')@A[:3,:3].T+A[:3,3];N=arr(attrs['NORMAL']).astype('f8')@np.linalg.inv(A[:3,:3]);N/=np.linalg.norm(N,axis=1)[:,None];U=arr(attrs['TEXCOORD_0']);I=arr(p['indices']).reshape(-1,3);F=np.concatenate([P,N,U],1)[I];role.setdefault(p['material'],[]).append(F)
  groups[sc['name']]={k:np.concatenate(v)for k,v in role.items()}
 return j,groups,[sha(view(x['bufferView']))for x in j['images']]
for r in F:
 orig=M[r['sameRoleVariant']];c=C[r['sameCanonicalArtModel']];S,s,sp=read(G/'models'/orig['variant'],orig['variantSHA256']);B,b,bp=read(D/'models'/r['variant'],r['variantSHA256']);assert sp==bp and all(S[k]==B[k]for k in ['materials','samplers','textures']);assert set(s)==set(b) and all(m.get('alphaMode','OPAQUE')=='OPAQUE'for m in S['materials']);assert set(B['scenes'][0]['nodes'])=={sc['nodes'][0]for sc in B['scenes'][1:]};rr=[]
 for role in s:
  U=s[role];V=b[role];assert set(U)==set(V);T=[];ep=en=0;uv=0;tp=0
  for k in U:
   x,y=U[k],V[k];assert x.shape==y.shape;assert np.array_equal(np.float32(x[:,:,:3]),np.float32(y[:,:,:3]));ep=max(ep,float(abs(x[:,:,:3]-y[:,:,:3]).max()));en=max(en,float(abs(x[:,:,3:6]-y[:,:,3:6]).max()));uv+=int(np.count_nonzero(x[:,:,6:]!=y[:,:,6:]));tp+=len(x);T.append(y[:,:,:3])
  assert uv==0 and ep<2e-6 and en<1e-7;T=np.concatenate(T);guards=[]
  for g in c['independentGenericLocalClearanceBoxes']:
   theta=np.radians(g['genericYawDegrees']);rot=np.array([[np.cos(theta),0,np.sin(theta)],[0,1,0],[-np.sin(theta),0,np.cos(theta)]]);T0=(T-np.asarray(g['genericLocalFrameTranslation']))@rot;lo=T0.min(1);hi=T0.max(1);Mn=np.array(g['localMin']);Mx=np.array(g['localMax']);bad=int(np.count_nonzero(np.all((hi>Mn+1e-5)&(lo<Mx-1e-5),axis=1)));assert bad==0;hits=0;X,Y,Z=[T0[:,:,i]for i in range(3)];den=(Y[:,1]-Y[:,2])*(X[:,0]-X[:,2])+(X[:,2]-X[:,1])*(Y[:,0]-Y[:,2]);
   for x in np.linspace(Mn[0]+.025,Mx[0]-.025,13):
    for y in np.linspace(Mn[1]+.025,Mx[1]-.025,13):
     pick=(abs(den)>1e-9)&(lo[:,0]<=x)&(hi[:,0]>=x)&(lo[:,1]<=y)&(hi[:,1]>=y);A=X[pick];B0=Y[pick];Cz=Z[pick];d=den[pick];u=((B0[:,1]-B0[:,2])*(x-A[:,2])+(A[:,2]-A[:,1])*(y-B0[:,2]))/d;v=((B0[:,2]-B0[:,0])*(x-A[:,2])+(A[:,0]-A[:,2])*(y-B0[:,2]))/d;w=1-u-v;z=u*Cz[:,0]+v*Cz[:,1]+w*Cz[:,2];hits+=int(np.any((u>=-1e-8)&(v>=-1e-8)&(w>=-1e-8)&(z>Mn[2]+1e-5)&(z<Mx[2]-1e-5)))
   assert hits==0;guards.append({'role':g['genericRole'],'actualConservativeTriangleAABBOverlap':bad,'actualIndependentRayCount':169,'actualRayHits':hits})
  rr.append({'genericRole':role,'actualStaticMaterialGroups':len(V),'actualTriangles':tp,'actualPositionF32CorrectlyRoundedExact':True,'actualMaxPositionF64DeltaM':ep,'actualMaxNormalizedNormalDelta':en,'actualUVComponentChanges':uv,'independentActualGenericLocalOrientedClearanceChecks':guards})
 assert sum(x['actualTriangles']for x in rr)==r['actualOriginalTriangles'];rows.append({'sameCanonicalModel':r['sameCanonicalArtModel'],'originalRoleVariantSHA256':orig['variantSHA256'],'actualStaticRoleVariantSHA256':r['variantSHA256'],'allOriginalMaterialsAndPNGsExact':True,'actualOriginalComponentCount':r['actualOriginalComponentCount'],'actualStaticRoleMaterialMeshGroups':sum(x['actualStaticMaterialGroups']for x in rr),'actualTriangles':r['actualOriginalTriangles'],'roles':rr});print(r['sameCanonicalArtModel'],r['actualOriginalComponentCount'],rows[-1]['actualStaticRoleMaterialMeshGroups'],max(x['actualMaxPositionF64DeltaM']for x in rr),max(x['actualMaxNormalizedNormalDelta']for x in rr),flush=True)
q={'scope':'Actual binary original generic modular role vs optional static role material grouping: each same role/mat triangle attribute order verified correctly rounded original source-neutral geometry; exact UV/material/embedded PNGs. All original generic oriented clearance boxes and independent rays repeated per role. No source/game/native draw-performance claim.','variants':rows,'actualOriginalComponentCount':sum(x['actualOriginalComponentCount']for x in rows),'actualStaticRoleMaterialMeshGroups':sum(x['actualStaticRoleMaterialMeshGroups']for x in rows),'actualTriangles':sum(x['actualTriangles']for x in rows),'actualIndependentLocalRayCount':sum(g['actualIndependentRayCount']for x in rows for y in x['roles']for g in y['independentActualGenericLocalOrientedClearanceChecks']),'allPASS':True};(D/'independent-actual-modular-static-role-QA.json').write_text(json.dumps(q,indent=2)+'\n');print({k:v for k,v in q.items()if k not in ['scope','variants']},flush=True)
