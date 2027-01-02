"""Read-only exact published GLB float data. Positive projected area coplanar upper faces, with independent top-down occlusion probes."""
import numpy as np, pathlib, struct,json,math,hashlib,itertools, collections,time,sys
def decode(path):
 b=path.read_bytes()
 magic,version,total=struct.unpack_from('<4sII',b)
 if (magic,version,total)!=(b'glTF',2,len(b)):raise ValueError('Expected GLB 2 correct byte length')
 n,tag=struct.unpack_from('<I4s',b,12)
 if tag!=b'JSON':raise ValueError('Expected first JSON chunk')
 g=json.loads(b[20:20+n]);nb,tag=struct.unpack_from('<I4s',b,20+n);raw=b[28+n:]
 if tag!=b'BIN\0' or len(raw)!=nb:raise ValueError('Expected one BIN chunk')
 if len(g['buffers'])!=1 or 'uri' in g['buffers'][0]:raise ValueError('Expected one local GLB buffer')
 assert g.get('scene',0)==0 and len(g['scenes'][0]['nodes'])==1
 node=g['nodes'][g['scenes'][0]['nodes'][0]]
 assert all(k not in node for k in ('matrix','translation','rotation','scale','children'))
 def acc(i):
  v=g['accessors'][i];w=g['bufferViews'][v['bufferView']]
  if v.get('sparse') or v.get('normalized') or w.get('byteStride') or w.get('buffer',0)!=0:raise ValueError('Unsupported sparse/normalized/interleaved or external accessor')
  dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[v['componentType']]);count=v['count']*({'SCALAR':1,'VEC3':3}[v['type']])
  off=v.get('byteOffset',0);start=w.get('byteOffset',0)+off
  if off+count*dt.itemsize>w['byteLength'] or start+count*dt.itemsize>len(raw):raise ValueError('Accessor exceeds local buffer view')
  return np.frombuffer(raw,dtype=dt,count=count,offset=start)
 T=[];M=[]
 for p in g['meshes'][node['mesh']]['primitives']:
  if p.get('mode',4)!=4 or 'indices' not in p or 'material' not in p:raise ValueError('Expected indexed TRIANGLES with a named material')
  po=g['accessors'][p['attributes']['POSITION']];ix=g['accessors'][p['indices']]
  if (po['componentType'],po['type'])!=(5126,'VEC3') or ix['type']!='SCALAR' or ix['componentType'] not in (5121,5123,5125):raise ValueError('Expected float32 positions and unsigned integer indices')
  verts=acc(p['attributes']['POSITION']).reshape(-1,3);ids=acc(p['indices']).reshape(-1,3)
  if not len(ids) or ids.max()>=len(verts) or not np.isfinite(verts).all():raise ValueError('Invalid triangle index or coordinate')
  t=verts[ids];T.append(t);M.extend([g['materials'][p['material']]['name']]*len(t))
 return np.concatenate(T).astype(np.float64),np.asarray(M),hashlib.sha256(b).hexdigest()
def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def cliptri(A,B):
 p=[a.copy() for a in A]
 if cross(B[1]-B[0],B[2]-B[0])<0:B=B[::-1]
 for a,b in zip(B,np.roll(B,-1,axis=0)):
  q=[]
  if not p:return None,0
  for x,y in zip(p,p[1:]+p[:1]):
   u=cross(b-a,x-a);v=cross(b-a,y-a)
   if u>=-1e-12:q.append(x)
   if (u>=-1e-12)!=(v>=-1e-12):
    if abs(u-v)>1e-20:q.append(x+(y-x)*u/(u-v))
  p=q
 if len(p)<3:return None,0
 p=np.array(p);a=abs(sum(cross(x,y)for x,y in zip(p,np.roll(p,-1,axis=0))))/2
 return p,float(a)
def audit(path,roof_ranges=None):
 ts=time.time();T,material,sha=decode(path)
 role_mask=np.ones(len(T),bool)
 if roof_ranges is not None:
  role_mask[:]=False
  for a,b in roof_ranges:
   if not (isinstance(a,int) and isinstance(b,int) and 0<=a<b<=len(T)):raise ValueError('Invalid half-open triangle range')
   role_mask[a:b]=True
  if not role_mask.any():raise ValueError('Empty explicit roof role set')
 no=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);norm=np.linalg.norm(no,axis=1)
 if not np.all(norm>1e-15):raise ValueError('Degenerate triangle; fix/explicitly prefilter before roof QA')
 ny=no[:,1]/norm
 # Only roof-like top-facing faces (within 60 degrees of horizontal). Occlusion includes all nonvertical surfaces.
 up=np.flatnonzero(ny>=.5)
 vis=np.flatnonzero(abs(ny)>1e-5)
 proj=T[:,:,[0,2]]
 lo=proj.min(1);hi=proj.max(1)
 coeff=np.zeros((len(T),3));coeff[vis,:2]=-no[vis][:,[0,2]]/no[vis,1,None];coeff[vis,2]=T[vis,0,1]-(coeff[vis,:2]*proj[vis,0]).sum(1)
 # Spatial cells1.8m; broad plane grouping by slope 1e-5 and intercept 1e-4. Query adjacent quantization keys.
 SZ=2.0;bits=np.array([1e-5,1e-5,1e-4]);keys=np.rint(coeff[up]/bits).astype(np.int64)
 cells=collections.defaultdict(list)
 for i in vis:
  a=np.floor(lo[i]/SZ).astype(int);b=np.floor(hi[i]/SZ).astype(int)
  for x in range(a[0],b[0]+1):
   for z in range(a[1],b[1]+1):cells[(x,z)].append(int(i))
 # actual upper raster at given xz; same plane can never self-occlude if eps tolerance.
 cellnp={k:np.array(v,dtype=np.int32)for k,v in cells.items()}
 def visible(pt,y):
  a=tuple(np.floor(pt/SZ).astype(int));ids=cellnp.get(a,np.empty(0,dtype=np.int32))
  ids=ids[((lo[ids]<=pt+1e-8)&(hi[ids]>=pt-1e-8)).all(1)]
  if not len(ids):return True
  hh=coeff[ids,:2]@pt+coeff[ids,2];ids=ids[hh>y+5e-5]
  if not len(ids):return True
  Q=proj[ids];d=np.roll(Q,-1,axis=1)-Q;e=pt-Q;v=d[:,:,0]*e[:,:,1]-d[:,:,1]*e[:,:,0]
  inside=(v>=-1e-9).all(1)|(v<=1e-9).all(1)
  return not bool(inside.any())
 # Plane groups + 27 adjacent quant keys to avoid exact rounded bucket edges. Narrow actual coefficient and geometric threshold.
 G=collections.defaultdict(list)
 for i,k in zip(up,keys):G[tuple(k)].append(int(i))
 Ga={k:np.array(v,dtype=np.int32)for k,v in G.items()}
 counts=collections.Counter();area=collections.Counter();by=collections.Counter();examples=[];topExamples=[];V=set();U=set()
 for k,I in Ga.items():
  K=[tuple(k[q]+r[q]for q in range(3))for r in itertools.product([-1,0,1],repeat=3)]
  J=np.concatenate([Ga[l]for l in K if l in Ga])
  # If high N at plane, sort and x-sweep bound. Pair uniqueness i<j, exact original index in actual stream.
  order=np.argsort(lo[J,0]);J=J[order];jlo=lo[J,0]
  for i in I:
   j=J[:np.searchsorted(jlo,hi[i,0]-1e-7,'left')]
   jj=j[(j>i)&(hi[j,0]>lo[i,0]+1e-7)&(hi[j,1]>lo[i,1]+1e-7)&(lo[j,1]<hi[i,1]-1e-7)]
   if not len(jj):continue
   # True geometric planes must both agree at all six actual vertices to 50 micrometers.
   diff=coeff[jj]-coeff[i];ok=(np.max(abs(diff[:,:2]@proj[i].T+diff[:,2,None]),axis=1)<5e-5)&(np.max(abs(np.einsum('ij,ikj->ik',diff[:,:2],proj[jj])+diff[:,2,None]),axis=1)<5e-5)
   for j in jj[ok]:
    if not(role_mask[i] or role_mask[j]):continue
    p,a=cliptri(proj[i],proj[j])
    if a<1e-7:continue
    same=material[i]==material[j];key='sameMaterial' if same else 'differentMaterial'
    counts['allPairs']+=1;area['allPairs']+=a;counts[key]+=1;area[key]+=a;U.update([i,int(j)])
    cen=p.mean(0)
    samples=[cen]+[.67*cen+.33*q for q in p]
    e=sum(visible(q,float(coeff[i,:2]@q+coeff[i,2]))for q in samples)
    rec={'triangles':[int(i),int(j)],'materials':[str(material[i]),str(material[j])],'XZOverlapAreaM2':a,'overlapCentroidLocalXYZ':[float(cen[0]),float(coeff[i,:2]@cen+coeff[i,2]),float(cen[1])],'visibleTopDownSamples':e,'samples':len(samples),'normalY':float(ny[i])}
    if e:
     counts['exposedPairs']+=1;area['exposedPairs']+=a;counts['exposed'+key.title()]+=1;area['exposed'+key.title()]+=a;V.update([i,int(j)])
     by[tuple(sorted([str(material[i]),str(material[j])]))]+=1
     topExamples.append(rec)
    elif len(examples)<10:examples.append(rec)
 topExamples.sort(key=lambda r:-r['XZOverlapAreaM2'])
 return {'file':path.name,'sha256':sha,'actualTriangles':len(T),'explicitRoofRoleSelectedActualTriangles':int(role_mask.sum()),'explicitRoofRoleSelectedUpwardTriangles':int(role_mask[up].sum()),'roofLikeUpwardTriangles':len(up),'allNonverticalOcclusionTriangles':len(vis),'planeGroups':len(G),'pairCounts':counts,'projectedPairAreaSumM2NotUniqueUnion':dict(area),'uniqueParticipatingTrianglesAll':len(U),'uniqueExposedParticipatingTriangles':len(V),'topExposedPairs':topExamples[:35],'exposedMaterialPairCounts':[{'materials':k,'pairs':v}for k,v in by.most_common(20)],'sampleHidden':examples,'elapsedSec':round(time.time()-ts,2)}

if __name__=='__main__':
 import argparse
 a=argparse.ArgumentParser(description='Read-only upward coplanar positive triangle overlap and sampled vertical exposure, one identity GLB mesh/node only.')
 a.add_argument('glb',type=pathlib.Path)
 a.add_argument('--roles',type=pathlib.Path,help='JSON {glbSHA256,roofTriangleRanges:[[first,lastExclusive],...]}, exact stored triangle order across GLB primitives; at least one pair member must be in scope')
 a.add_argument('--out',type=pathlib.Path,required=True)
 opt=a.parse_args();rr=None
 if opt.roles:
  r=json.loads(opt.roles.read_text());actual=hashlib.sha256(opt.glb.read_bytes()).hexdigest()
  if r.get('glbSHA256')!=actual:raise ValueError('Role index binary SHA mismatch')
  rr=r['roofTriangleRanges']
 result=audit(opt.glb,rr)
 opt.out.write_text(json.dumps(result,indent=2)+'\n')
