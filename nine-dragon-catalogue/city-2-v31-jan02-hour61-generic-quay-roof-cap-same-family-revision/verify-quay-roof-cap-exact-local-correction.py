"""Independent original generic GLB before/after comparison of only 40 local roof-member tops.
No source placement, no runtime claims, no original world geometry."""
from pathlib import Path
import sys,json,hashlib,struct,numpy as np
def sha(x):return hashlib.sha256(x).hexdigest()
def load(p):
 b=Path(p).read_bytes();assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b));n,k=struct.unpack_from('<II',b,12);assert k==0x4e4f534a;j=json.loads(b[20:20+n]);ln,t=struct.unpack_from('<II',b,20+n);assert t==0x004e4942;data=b[28+n:28+n+ln]
 def v(i):
  q=j['bufferViews'][i];return data[q.get('byteOffset',0):q.get('byteOffset',0)+q['byteLength']]
 def a(i):
  q=j['accessors'][i];return np.frombuffer(v(q['bufferView']),dtype={5126:'<f4',5125:'<u4'}[q['componentType']],count=q['count']*{'VEC3':3,'VEC2':2,'SCALAR':1}[q['type']],offset=q.get('byteOffset',0)).reshape(q['count'],-1)
 nodes=[]
 for nd in j['nodes']:
  pr=j['meshes'][nd['mesh']]['primitives'][0];A=np.array(nd['matrix']).reshape(4,4).T;at=pr['attributes'];P=a(at['POSITION']).astype('f8');I=a(pr['indices']).reshape(-1,3);wv=P@A[:3,:3].T+A[:3,3];T=wv[I]
  nodes.append(dict(name=nd['name'],A=A,p=P,normal=a(at['NORMAL']),uv=a(at['TEXCOORD_0']),idx=I,material=pr['material'],T=T,lo=wv.min(0),hi=wv.max(0)))
 return dict(sha=sha(b),nodes=nodes,materials=j['materials'],textures=j['textures'],samplers=j['samplers'],images=[v(x['bufferView']) for x in j['images']])
def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def area(poly):
 return abs(sum(cross(u,v) for u,v in zip(poly,poly[1:]+poly[:1])))/2 if len(poly)>2 else 0.
def clip(poly,tri):
 sign=np.sign(cross(tri[1]-tri[0],tri[2]-tri[0]));assert sign!=0
 for l,r in zip(tri,np.roll(tri,-1,axis=0)):
  if not poly:break
  p=[]
  for v,w in zip(poly,poly[1:]+poly[:1]):
   a=sign*cross(r-l,v-l);b=sign*cross(r-l,w-l)
   if a>=-1e-8:p.append(v)
   if (a<-1e-8 and b>=-1e-8)or(a>=-1e-8 and b<-1e-8):p.append(v+(w-v)*a/(a-b))
  poly=p
 return area(poly)
def up(nd,y):
 T=nd['T'];n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0])
 sel=(np.max(abs(T[:,:,1]-y),axis=1)<=1e-6)&(n[:,1]>1e-8)
 return T[sel][:,:,[0,2]]
def roofcheck(x):
 out=[];nodes=x['nodes']
 for i in range(10):
  rid=356+56*i;roof=nodes[rid];y=roof['hi'][1];tt=up(roof,y);assert len(tt)>0
  overlaps=[]
  for j,n in enumerate(nodes):
   if j==rid:continue
   if any(min(n['hi'][k],roof['hi'][k])-max(n['lo'][k],roof['lo'][k])<=1e-7 for k in (0,2)):continue
   if abs(n['hi'][1]-y)>1e-6:continue
   ss=up(n,y)
   if not len(ss):continue
   overlap=sum(clip(list(u),v)for u in tt for v in ss)
   if overlap>1e-6:overlaps.append(dict(nodeIndex=j,name=n['name'],area=overlap))
  # Independently sample the inset roof top footprint avoiding bevel corners.
  rays=0
  roofTriangles=roof["T"];roofNormal=np.cross(roofTriangles[:,1]-roofTriangles[:,0],roofTriangles[:,2]-roofTriangles[:,0]);surface=roofTriangles[roofNormal[:,1]>1e-8][:,:,[0,2]]
  for u in np.linspace(roof['lo'][0]+.12,roof['hi'][0]-.12,13):
   for v in np.linspace(roof['lo'][2]+.12,roof['hi'][2]-.12,13):
    pt=np.array([u,v]);hit=False
    for tri in surface:
     sg=np.sign(cross(tri[1]-tri[0],tri[2]-tri[0]))
     if all(sg*cross(b-a,pt-a)>=-1e-7 for a,b in zip(tri,np.roll(tri,-1,axis=0))):hit=True;break
    rays+=hit
  assert rays==169,(i,rays)
  members=[308+56*i,312+56*i,321+56*i,322+56*i]
  contacts=[]
  for m in members:
   nd=nodes[m];contacts.append(min(nd['hi'][1],roof['hi'][1])-max(nd['lo'][1],roof['lo'][1]));assert all(min(nd['hi'][k],roof['hi'][k])>max(nd['lo'][k],roof['lo'][k])for k in (0,2))
  assert min(contacts)>=.20-1e-6
  out.append(dict(roofNode=rid,y=float(y),coplanarOverlaps=overlaps,overlapArea=sum(q['area']for q in overlaps),topRaysPassed=rays,verticalInterlockMetres=contacts))
 return out
if __name__=='__main__':
 before,after=load(sys.argv[1]),load(sys.argv[2]);target={s+56*i for i in range(10)for s in (308,312,321,322)}
 assert len(before['nodes'])==len(after['nodes'])==947;assert all(before[k]==after[k]for k in ('materials','textures','samplers','images'))
 changed=[]
 for i,(a,b)in enumerate(zip(before['nodes'],after['nodes'])):
  assert a['name']==b['name'] and a['material']==b['material'] and all(np.array_equal(a[k],b[k])for k in ('p','normal','idx'))
  eq=all(np.array_equal(a[k],b[k])for k in ('A','uv'))
  if not eq:changed.append(i)
  if i not in target:assert eq,(i,a['name'])
  else:
   assert np.max(abs(a['lo']-b['lo']))<1e-6 and np.max(abs((a['hi']-b['hi'])-np.array([0,.06,0])))<1e-6
 assert set(changed)==target
 for fn in ('lo','hi'):
  stack=lambda x:np.stack([n[fn]for n in x['nodes']])
  left=stack(before).min(0)if fn=='lo'else stack(before).max(0);right=stack(after).min(0)if fn=='lo'else stack(after).max(0);assert np.array_equal(left,right)
 old=roofcheck(before);new=roofcheck(after);oc=sum(len(r['coplanarOverlaps'])for r in old);nc=sum(len(r['coplanarOverlaps'])for r in new);oa=sum(r['overlapArea']for r in old);na=sum(r['overlapArea']for r in new)
 assert oc==40 and abs(oa-48.226465)<.005,(oc,oa);assert nc==0 and na==0,(nc,na)
 r=dict(scope='Exact generic standalone local same-family correction. Original geometry/placement not claimed.',canonicalSHA256=before['sha'],revisionSHA256=after['sha'],actualNodes=947,unchangedNodes=907,changedNodes=sorted(changed),allLocalPositionNormalIndexTemplatesExact=True,allUnchangedNodeTransformsAndUVExact=True,allEmbeddedImagesAndMaterialRecordsExact=True,globalBoundsExact=True,beforeCoplanarNodePairs=oc,beforeCoplanarArea=oa,afterCoplanarNodePairs=nc,afterCoplanarArea=na,beforeRoofs=old,afterRoofs=new)
 Path(sys.argv[3]).write_text(json.dumps(r,indent=2)+'\n');print(oc,oa,'->',nc,na,'907 exact unaffected nodes; 1690 roof rays each')
