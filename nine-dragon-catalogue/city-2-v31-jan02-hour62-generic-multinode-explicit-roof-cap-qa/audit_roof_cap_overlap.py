"""Actual local static glTF mesh roof-cap overlap diagnostic for explicit SHA-bound roof nodes.
No original source placement, no runtime performance, no automatic mesh editing.
Supported: embedded GLB2, static flat scene nodes with matrix or identity, indexed triangles, noninterleaved.
"""
from pathlib import Path
import argparse,struct,json,hashlib,numpy as np
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):
 b=Path(p).read_bytes();assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
 n,k=struct.unpack_from('<II',b,12);assert k==0x4e4f534a;j=json.loads(b[20:20+n]);ln,t=struct.unpack_from('<II',b,20+n);assert t==0x004e4942;data=b[28+n:28+n+ln];assert len(data)==ln and len(b)==28+n+ln
 assert len(j['buffers'])==1 and not j.get('skins') and not j.get('animations') and not j.get('extensionsRequired')
 scene=j['scenes'][j.get('scene',0)];ids=scene['nodes'];assert len(ids)==len(j['nodes'])and sorted(ids)==list(range(len(j['nodes'])))
 assert all(not (x.get('children') or 'skin'in x or 'rotation'in x or 'translation'in x or 'scale'in x)for x in j['nodes'])
 def acc(i,comp,typ):
  q=j['accessors'][i];v=j['bufferViews'][q['bufferView']];assert q['componentType']in comp and q['type']==typ and 'sparse'not in q and not q.get('normalized')and not v.get('byteStride')and v['buffer']==0
  dt={5126:'<f4',5123:'<u2',5125:'<u4'}[q['componentType']];c={'VEC3':3,'SCALAR':1}[typ]
  st=v.get('byteOffset',0)+q.get('byteOffset',0);n=q['count']*c*np.dtype(dt).itemsize;assert st>=v.get('byteOffset',0)and st+n<=v.get('byteOffset',0)+v['byteLength']<=len(data)
  return np.frombuffer(data,dtype=dt,count=q['count']*c,offset=st).reshape(q['count'],c)
 nodes=[]
 for nd in j['nodes']:
  M=np.array(nd.get('matrix',np.eye(4).T.flatten()),dtype='f8').reshape(4,4).T
  assert np.allclose(M[3],[0,0,0,1],rtol=0,atol=1e-9)and np.linalg.det(M[:3,:3])>0
  T=[];mat=[]
  for pr in j['meshes'][nd['mesh']]['primitives']:
   assert pr.get('mode',4)==4 and not pr.get('targets')and not pr.get('extensions')
   m=pr.get('material',-1);assert m<0 or j['materials'][m].get('alphaMode','OPAQUE')=='OPAQUE','nonopaque material unsupported'
   P=acc(pr['attributes']['POSITION'],(5126,),'VEC3').astype('f8')@M[:3,:3].T+M[:3,3];I=acc(pr['indices'],(5123,5125),'SCALAR').reshape(-1,3);assert I.max()<len(P)and np.isfinite(P).all()
   x=P[I];N=np.cross(x[:,1]-x[:,0],x[:,2]-x[:,0]);assert (np.linalg.norm(N,axis=1)>1e-10).all()
   T.append(x);mat.extend([m]*len(x))
  T=np.concatenate(T);N=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);nodes.append(dict(name=nd.get('name',''),T=T,N=N,mat=np.array(mat),lo=T.min((0,1)),hi=T.max((0,1))))
 return sha(b),nodes
def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def intersect(u,v):
 poly=list(u);sign=np.sign(cross(v[1]-v[0],v[2]-v[0]));assert sign!=0
 for l,r in zip(v,np.roll(v,-1,axis=0)):
  if not poly:break
  out=[]
  for a,b in zip(poly,poly[1:]+poly[:1]):
   x=sign*cross(r-l,a-l);y=sign*cross(r-l,b-l)
   if x>=-1e-8:out.append(a)
   if (x<-1e-8 and y>=-1e-8)or(x>=-1e-8 and y<-1e-8):out.append(a+(b-a)*x/(x-y))
  poly=out
 area=abs(sum(cross(a,b)for a,b in zip(poly,poly[1:]+poly[:1])))/2 if len(poly)>2 else 0.
 return area,np.array(poly)
def up(n,y):
 sel=(np.max(abs(n['T'][:,:,1]-y),axis=1)<=1e-6)&(n['N'][:,1]>1e-8)
 return n['T'][sel][:,:,[0,2]],n['mat'][sel]
def sampled_exposure(poly,y,upper):
 # Exact orthogonal ray/plane intersection against all actual scene triangles above this roof.
 center=poly.mean(0);pts=[center]+[center+.70*(z-center)for z in poly]
 out=[]
 for p in pts:
  x,z=p;visible=True
  for T,N in upper:
   # XZ bounding box and nonvertical projection; plane gives actual hit Y.
   q=T[:,0,[0,2]];v=T[:,1,[0,2]];w=T[:,2,[0,2]];U=v-q;V=w-q;A=p-q
   det=U[:,0]*V[:,1]-U[:,1]*V[:,0];ti=np.abs(det)>1e-10
   u=np.divide(A[:,0]*V[:,1]-A[:,1]*V[:,0],det,out=np.zeros(len(T)),where=ti);v0=np.divide(U[:,0]*A[:,1]-U[:,1]*A[:,0],det,out=np.zeros(len(T)),where=ti)
   hit=ti&(u>=-1e-8)&(v0>=-1e-8)&(u+v0<=1+1e-8)
   h=T[:,0,1]+u*(T[:,1,1]-T[:,0,1])+v0*(T[:,2,1]-T[:,0,1])
   if np.any(hit&(h>y+1e-5)):visible=False;break
  out.append(visible)
 return sum(out),len(pts)
def audit(path,role):
 h,nodes=read(path);assert h==role['glbSHA256'];roles=role['roofNodeIndices'];assert roles and len(roles)==len(set(roles))and all(0<=i<len(nodes)for i in roles)
 results=[]
 for rid in roles:
  n=nodes[rid];y=n['hi'][1];tt,mt=up(n,y);assert len(tt),'no exact horizontal cap top triangles for explicit role'
  candidates=[]
  for k,o in enumerate(nodes):
   if k==rid or abs(o['hi'][1]-y)>1e-6 or any(min(o['hi'][l],n['hi'][l])-max(o['lo'][l],n['lo'][l])<=1e-7 for l in (0,2)):continue
   ss,ms=up(o,y)
   if len(ss):candidates.append((k,ss,ms))
  upper=[]
  for o in nodes:
   if o['hi'][1]<=y+1e-5 or any(min(o['hi'][l],n['hi'][l])-max(o['lo'][l],n['lo'][l])<=1e-7 for l in (0,2)):continue
   T=o['T'];S=(np.max(T[:,:,1],axis=1)>y+1e-5)&(np.abs(o['N'][:,1])>1e-8);upper.append((T[S],o['N'][S]))
  pairs=[]
  for k,ss,ms in candidates:
   a=0.;exp=0.;same=0.;different=0.;samples=0;vis=0
   for i,t in enumerate(tt):
    for ii,s in enumerate(ss):
     ar,p=intersect(t,s)
     if ar<=1e-6:continue
     a+=ar;vs,ns=sampled_exposure(p,y,upper);samples+=ns;vis+=vs
     if vs:
      exp+=ar
      if mt[i]==ms[ii]:same+=ar
      else:different+=ar
   if a>1e-6:pairs.append(dict(otherNode=k,otherName=nodes[k]['name'],potentialPairAreaM2=a,sampledExposedPairAreaM2=exp,sameMaterialExposedAreaM2=same,differentMaterialExposedAreaM2=different,samples=samples,visibleSamples=vis))
  results.append(dict(roofNode=rid,roofName=n['name'],topY=float(y),actualUpwardTopTriangles=len(tt),pairs=pairs))
 return dict(scope='Explicit local static source-neutral roof cap QA, horizontal upward coplanar projection, sampled vertical exposure. Pair-summed, not unique union or gameplay-visible pixels.',glbSHA256=h,roofNodes=len(roles),potentialNodePairs=sum(len(r['pairs'])for r in results),sampledExposedNodePairs=sum(q['sampledExposedPairAreaM2']>0 for r in results for q in r['pairs']),potentialPairAreaM2=sum(q['potentialPairAreaM2']for r in results for q in r['pairs']),sampledExposedPairAreaM2=sum(q['sampledExposedPairAreaM2']for r in results for q in r['pairs']),differentMaterialExposedAreaM2=sum(q['differentMaterialExposedAreaM2']for r in results for q in r['pairs']),roofResults=results)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('glb');p.add_argument('--roles',required=True);p.add_argument('--out',required=True);a=p.parse_args();r=audit(a.glb,json.loads(Path(a.roles).read_text()));Path(a.out).write_text(json.dumps(r,indent=2,default=lambda x:x.item())+'\n');print({k:v for k,v in r.items()if k!='roofResults'})
