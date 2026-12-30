"""Independent decoded complete GLB/source-fit/actual worker hole and normalized model proof."""
import sys,pathlib,json,gzip,hashlib,struct,io,collections,math
import numpy as np
from PIL import Image
P,F,W,ROOT=map(pathlib.Path,sys.argv[1:5])
rows=json.load(open(P/'representatives.json'));source={x['piece']:x for x in json.load(gzip.open(F/'current-housing-source.json.gz'))}
fit={(x['owner'],x['source']['face']):x for x in json.load(gzip.open(F/'placements.json.gz'))}
native={(x['piece'],x['face']):x for x in json.load(gzip.open(F/'native-faces.json.gz'))['targets']}
worker={(x['owner'],x['f']['id']):x for x in json.load(gzip.open(F/'worker-guards.json.gz'))['rows']}
addresses=json.load(gzip.open(F/'group0-exact-closed-address-guards.json.gz'))
byAddress=collections.defaultdict(list)
for k,v in addresses:byAddress[v['originalOwner']].append((k,v))
faceNames={'x+':0,'x-':1,'z+':4,'z-':5}
def parse(path):
 b=path.read_bytes();assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b));n,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON';J=json.loads(b[20:20+n]);q,m=struct.unpack_from('<I4s',b,20+n);assert m==b'BIN\x00' and len(b)==28+n+q;B=b[28+n:]
 def acc(i):
  a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];dt=np.dtype({5125:'<u4',5126:'<f4'}[a['componentType']]);c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dt.itemsize*c);assert off+max(0,a['count']-1)*stride+c*dt.itemsize<=v.get('byteOffset',0)+v['byteLength']<=len(B)
  return np.ndarray((a['count'],c),dtype=dt,buffer=B,offset=off,strides=(stride,dt.itemsize))
 def mat(f):
  pr=J['meshes'][0]['primitives'][f];m=J['materials'][pr['material']]['pbrMetallicRoughness']
  if 'baseColorTexture'in m:
   t=J['textures'][m['baseColorTexture']['index']];a=J['images'][t['source']];v=J['bufferViews'][a['bufferView']];png=B[v['byteOffset']:v['byteOffset']+v['byteLength']];i=Image.open(io.BytesIO(png));i.load();assert i.width>=16 and i.height>=16
   return [m,hashlib.sha256(png).hexdigest(),i.size]
  return [m]
 return b,J,B,acc,mat

def normalized_hash(x):
 xyz=x.reshape(-1,3).astype(float);xyz=(xyz-xyz.min(axis=0))/np.maximum(xyz.max(axis=0)-xyz.min(axis=0),1e-12)
 faces=sorted(tuple(sorted(tuple(row)for row in np.round(face,5)))for face in xyz.reshape(-1,3,3))
 return hashlib.sha256(repr(faces).encode()).hexdigest()

def edges(V,T):
 weld={};ids=[weld.setdefault(tuple(x),len(weld))for x in V];ec=collections.Counter();dc=collections.Counter()
 for t in T:
  a,b,c=[ids[i]for i in t];assert len({a,b,c})==3
  for x,y in ((a,b),(b,c),(c,a)):ec[tuple(sorted((x,y)))]+=1;dc[(x,y)]+=1
 assert all(n<=2 for n in ec.values())
 assert all(dc[(a,b)]==dc[(b,a)]for (a,b),n in ec.items()if n==2)
 inv={x:y for y,x in weld.items()};boundary={tuple(sorted((inv[x],inv[y])))for (x,y),k in ec.items()if k==1}
 return weld,ec,boundary

def actualHoleUV(a,r,w,b):
 # Independently map original current source worker aperture rectangle into original radial face.
 C=np.array(r['corners'],float);N=np.array(r['normal'],float);L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0]);axis=(C[1]-C[0])/L
 f=w['f'];ang=math.radians(f['turn']);fn=np.array([math.sin(ang),0,math.cos(ang)]);along=np.array([math.cos(ang),0,-math.sin(ang)]);origin=np.array(f['at'],float)+fn*f['before']
 assert N@fn>.995 and abs((origin-C[0])@N)<.18
 h=b['hole'];x0=b['x']+h['x'];x1=x0+h['wide'];y0=origin[1]+b['y']+h['y'];y1=y0+h['high']
 u0=(origin+along*x0-C[0])@axis/L;u1=(origin+along*x1-C[0])@axis/L
 return [min(u0,u1),(C[0,1]-y1)/H,max(u0,u1),(C[0,1]-y0)/H]

out=[];rawGeometry=[];guardTotal=0;closedTotal=0
for row in rows:
 path=P/row['file'];b,J,B,acc,mat=parse(path);sb,SJ,SB,sacc,smat=parse(W/('stock-'+row['file']));assert hashlib.sha256(b).hexdigest()==row['sha256'] and hashlib.sha256(sb).hexdigest()==row['stockPreviewSHA256']
 s=source[row['sourceOwner']];origin=np.array(s['at'],dtype='<f4');center=np.array(s['center']);owner=s['piece']
 assert J['nodes'][0]['translation']==(origin.astype(float)-center).tolist()
 assert J['nodes'][0]['extras']['nativeMeshHash']==s['nativeHash'] and J['nodes'][0]['extras']['sourcePlacementCellOrigin']==s['at']
 assert len(J['meshes'][0]['primitives'])==len(SJ['meshes'][0]['primitives'])==6
 sv=np.array(s['stock']['pos'],dtype='<f4').reshape(6,4,3);si=np.array(s['stock']['idx'],dtype='<u4').reshape(6,2,3)
 sn=np.array(s['stock']['nrm'],dtype='i1').reshape(6,4,4)
 allV=[];allT=[];triParts=[];cursor=0;frec=[];actualAddr=collections.defaultdict(list)
 for k,vv in byAddress[owner]:
  cell,front,rowid,col,seed,salt=k;w=worker[(owner,front)];assert w['cell']==cell
  hits=[x for x in w['clipped']if (x['row'],x['col'],x['seed'])==(rowid,col,seed) and x['hole']]
  assert len(hits)==1
  q=hits[0];assert q['kind']in('window','balcony')
  assert np.max(np.abs(np.array([q['hole'][x]for x in ('x','y','wide','high')])-vv['aperture']))<=.000055
  actualAddr[faceNames[vv['side']]].append((k,q,w))
 for f,(pr,spr) in enumerate(zip(J['meshes'][0]['primitives'],SJ['meshes'][0]['primitives'])):
  V=acc(pr['attributes']['POSITION']);N=acc(pr['attributes']['NORMAL']);U=acc(pr['attributes']['TEXCOORD_0']);IX=acc(pr['indices']).reshape(-1,3).astype(int)
  S=sacc(spr['attributes']['POSITION']);SI=sacc(spr['indices']).reshape(-1,3).astype(int)
  assert np.array_equal(S[SI.ravel()],sv[f][(si[f]-f*4).ravel()])
  assert np.max(IX)<len(V) and np.all(np.isfinite(V)) and np.all(np.isfinite(N))
  assert np.allclose(np.linalg.norm(N,axis=1),1,atol=1e-5)
  C=np.cross(V[IX[:,1]].astype(float)-V[IX[:,0]],V[IX[:,2]].astype(float)-V[IX[:,0]]);area=np.linalg.norm(C,axis=1)
  assert area.min()>1e-10 and np.min(C@sn[f,0,:3].astype(float))>0
  assert np.all(np.sum(C[:,None,:]/area[:,None,None]*N[IX],axis=2)>.999)
  assert mat(f)==smat(f),'Candidate proxy materials must be exact stock QA'
  weld,ec,bound=edges(V,IX)
  expectedEdges={tuple(sorted((tuple(sv[f][a]),tuple(sv[f][b])))) for a,b in ((0,1),(1,2),(2,3),(3,0))}
  # Source native corner order on some faces differs; derive exact boundary from source stock triangles.
  ew,ee,expectedEdges=edges(sv[f],si[f]-4*f);assert len(expectedEdges)==4
  assert bound==expectedEdges,(owner,f,bound,expectedEdges)
  r=fit.get((owner,f));changed=f in (4,5) and r is not None and r['pockets'] and not r.get('screenGeometryHeld')
  guardChecks=0;actualHoleChecks=0;maxInward=0;profileDepths=[];stockWorldExact=0
  if changed:
   X=np.asarray(r['verticesLocal'],dtype='<f4');T=np.asarray(r['triangles'],dtype='<u4');UV=np.asarray(r['uv'],dtype='<f4')
   assert np.array_equal(V[IX.ravel()],X[T.ravel()]);assert np.array_equal(U[IX.ravel()],UV[T.ravel()])
   assert np.array_equal(V[IX.ravel()]+origin,X[T.ravel()]+origin)
   normal=np.array(r['normal'],float);dep=-(V.astype(float)-X[0])@normal
   assert dep.min()>=-.0002 and dep.max()<=r['depth']+.0002;maxInward=float(dep.max())
   cut=dep[IX].max(axis=1)>0.00015
   assert cut.any()
   profileDepths=sorted(set(np.round(dep[dep>.00015]/r['depth'],3).tolist()))
   UV0=U[IX];mn=UV0.min(1);mx=UV0.max(1)
   # Every actual cut triangle wholly contained by one selected exact source safe pocket.
   for i in np.flatnonzero(cut):
    a=mn[i];b0=mx[i]
    assert any(x-1e-7<=a[0]and y-1e-7<=a[1]and z+1e-7>=b0[0]and w+1e-7>=b0[1]for x,y,z,w in r['pockets'])
    for _,x,y,z,w in r['guardRects']:
     assert min(b0[0],z)-max(a[0],x)<=1e-7 or min(b0[1],w)-max(a[1],y)<=1e-7
     guardChecks+=1
   # Independently check every actual current source closed hole, not merely prior rectangle union.
   for key,q,w in actualAddr[f]:
    x,y,z,v=actualHoleUV(native[(owner,f)],r,w,q)
    sel=np.flatnonzero(cut)
    overlap=(np.minimum(mx[sel,0],z)-np.maximum(mn[sel,0],x)>1e-7)&(np.minimum(mx[sel,1],v)-np.maximum(mn[sel,1],y)>1e-7)
    assert not overlap.any(),(owner,f,key)
    actualHoleChecks+=len(sel)
  else:
   assert np.array_equal(V[IX.ravel()],sv[f][(si[f]-f*4).ravel()])
   assert np.array_equal(V[IX.ravel()],S[SI.ravel()])
   assert np.array_equal(V[IX.ravel()]+origin,sv[f][(si[f]-f*4).ravel()]+origin)
   assert len(IX)==2;stockWorldExact=6
  # Exact original oriented source volume bounds; candidate never protrudes.
  q=s['rot'];yaw=2*math.atan2(q['y'],q['w']);co,ss=math.cos(yaw),math.sin(yaw);world=(V+origin).astype(float);dd=world-center
  local=np.stack([dd[:,0]*co-dd[:,2]*ss,dd[:,1],dd[:,0]*ss+dd[:,2]*co],axis=1)
  assert np.max(np.abs(local)-s['half'])<.003
  allV.extend(V.tolist());allT.extend((IX+cursor).tolist());triParts.append(V[IX].astype(float));cursor+=len(V)
  frec.append({'face':f,'triangles':len(IX),'effectiveRelief':bool(changed),'actualOriginalOuterEdgeIncidenceExact':True,'sourcePositionVertexComparisons':len(IX)*3,'stockWorldVertexComparisons':stockWorldExact,'originalClosedAddressesPreserved':len(actualAddr[f]),'actualHoleTriangleTests':actualHoleChecks,'allGuardTriangleChecks':guardChecks,'maxInwardDepthM':maxInward,'normalizedSectionDepthLevels':profileDepths,'sameExactStockProxy':True})
 weld,ec,bound=edges(allV,allT);assert not bound and set(ec.values())=={2}
 euler=len(weld)-len(ec)+len(allT);assert euler==2
 geom=np.concatenate(triParts)
 # Local yaw removed and normalized source box dimensions: stronger internal distinction than world-oriented AABB hash.
 yaw=2*math.atan2(s['rot']['y'],s['rot']['w']);c,ss=math.cos(yaw),math.sin(yaw);xyz=geom.reshape(-1,3)+origin.astype(float)-center
 local=np.stack([xyz[:,0]*c-xyz[:,2]*ss,xyz[:,1],xyz[:,0]*ss+xyz[:,2]*c],axis=1).reshape(-1,3,3)
 geo=normalized_hash(geom);localHash=normalized_hash(local);guardTotal+=sum(x['allGuardTriangleChecks']for x in frec);closedTotal+=sum(x['originalClosedAddressesPreserved']for x in frec)
 assert sum(x['stockWorldVertexComparisons'] for x in frec)==24
 out.append({'file':row['file'],'design':row['design'],'sourceOwner':owner,'sourceCell':s['cell'],'sourceNativeMeshSHA256':s['nativeHash'],'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b),'normalized_geometry_sha256':geo,'sourceYawRemovedDimensionNormalizedGeometrySHA256':localHash,'triangles':len(allT),'vertices':len(allV),'weldedVertices':len(weld),'weldedEdges':len(ec),'closedManifold':True,'Euler':euler,'actualSourceGuardedClosedAddresses':sum(x['originalClosedAddressesPreserved']for x in frec),'actualSourceHoleTriangleChecks':sum(x['actualHoleTriangleTests']for x in frec),'sourceGuardTriangleChecks':sum(x['allGuardTriangleChecks']for x in frec),'stockExactTangentialAndHorizontalFaces':4,'faces':frec})
 print(row['file'],len(allT),geo[:12],localHash[:12],flush=True)
assert len(out)==6
assert len({x['sha256']for x in out})==len({x['normalized_geometry_sha256']for x in out})==len({x['sourceYawRemovedDimensionNormalizedGeometrySHA256']for x in out})==6
# Compare the exact same normalized hash algorithm used by all previous root independent GLB audits.
prior=[];receipts=[]
for hour in range(10,22):
 p=ROOT/f'nd2-v31-hour{hour}-root'/'publish'/'glb-independent.json'
 assert p.exists(),p
 d=json.load(open(p));a=[x for k,v in d.items()if isinstance(v,dict)and not k.startswith('_')and isinstance(v.get('files'),list)for x in v['files']if 'normalized_geometry_sha256'in x]
 prior.extend(a);receipts.append({'hour':hour,'count':len(a),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
G={x['normalized_geometry_sha256']for x in prior};B={x['sha256']for x in prior};assert len(G)==len(prior)==546,(len(G),len(prior))
assert not G&{x['normalized_geometry_sha256']for x in out};assert not B&{x['sha256']for x in out}
# Actual normalized section depth profile signatures, independent of original owner dimensions and yaw.
sig=[tuple(tuple(x['normalizedSectionDepthLevels'])for x in z['faces']if x['effectiveRelief'])for z in out]
assert len(set(sig))==6,sig
summary={'sourcePin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','scope':'Actual independently decoded closed source owner GLB complete visual models. Exact native cell-local float32 triangle vertices, full stock tangent/roof/bottom geometry, exact source guarded holes. Identical stock material proxies (not gameplay shader). All models distinct irrespective yaw/dimension normalization; root normalized prior ledger compared. No duplicate stock counterpart count.','models':out,'completeDistinctModels':6,'trianglesTotal':sum(x['triangles']for x in out),'sourceClosedAddressesGuarded':closedTotal,'actualHoleTriangleChecks':sum(x['actualSourceHoleTriangleChecks']for x in out),'fullGuardTriangleChecks':guardTotal,'priorModelFiles':len(prior),'priorDistinctRootNormalizedGeometry':len(G),'normalizedGeometryOverlap':[],'binaryOverlap':[],'priorSourceReceipts':receipts,'distinctPairedDimensionlessSectionProfiles':len(set(sig))}
(P/'independent-model-proof.json').write_text(json.dumps(summary,indent=2)+'\n')
(P/'glb-independent.json').write_text(json.dumps({'ring-models':{'files':out,'glb_count':6,'triangles_sum_across_exports':summary['trianglesTotal'],'zero_area_triangles':0,'unique_binary_hashes':6},'_audit':{'glb_count':6,'distinct_binary_sha256':6,'repeated_binary':{},'repeated_normalized_geometry':{},'triangles_across_exports':summary['trianglesTotal'],'zero_area_triangles':0,'repeated_index_triangles':0}},indent=2)+'\n')
print({k:v for k,v in summary.items()if k not in ('models','priorSourceReceipts')})
