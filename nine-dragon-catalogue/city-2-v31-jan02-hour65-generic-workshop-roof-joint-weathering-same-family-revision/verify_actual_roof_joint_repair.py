"""Independent exact binary repair and roof seam/contact geometry audit.
CLI original-H60.glb candidate.glb revised-design-receipt.json proof.json."""
import json,struct,hashlib,collections,sys,io
from pathlib import Path
import numpy as np
from PIL import Image
sha=lambda b:hashlib.sha256(b).hexdigest()
def pkey(p):return sha(np.where(p==0,0,p).astype('<f4').tobytes())
def fullkey(p,n,u,m):return sha(p.tobytes()+n.tobytes()+u.tobytes()+m.encode())
def decode(f):
 b=Path(f).read_bytes();assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b));n,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON';g=json.loads(b[20:20+n]);raw=b[28+n:];assert struct.unpack_from('<I4s',b,20+n)==(len(raw),b'BIN\0')
 def walk(x):
  if isinstance(x,dict):assert not {'extras','extensions','uri'}&set(x);[walk(v)for v in x.values()]
  elif isinstance(x,list):[walk(v)for v in x]
 walk(g)
 def view(i):
  q=g['bufferViews'][i];s=q.get('byteOffset',0);assert s+q['byteLength']<=len(raw);return raw[s:s+q['byteLength']]
 def acc(i):
  a=g['accessors'][i];c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];return np.frombuffer(view(a['bufferView']),dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']],count=a['count']*c,offset=a.get('byteOffset',0)).reshape(-1,c)
 data={};groups=collections.Counter();allp=[];allnorm=[];materialCount=collections.Counter()
 for pr in g['meshes'][0]['primitives']:
  at=pr['attributes'];idx=acc(pr['indices']).reshape(-1,3);P=acc(at['POSITION'])[idx];N=acc(at['NORMAL'])[idx];U=acc(at['TEXCOORD_0'])[idx];ma=g['materials'][pr['material']]['name'];allp.append(P);allnorm.append(N);materialCount[ma]+=len(P)
  for p,n,u in zip(P,N,U):
   assert np.isfinite(p).all() and np.isfinite(n).all() and np.isfinite(u).all();x=np.cross(p[1]-p[0],p[2]-p[0]);assert np.linalg.norm(x)>1e-9 and (n@(x/np.linalg.norm(x))>.99998).all()
   k=fullkey(p,n,u,ma);groups[k]+=1;data.setdefault(k,[]).append((p,n,u,ma))
 images=[view(v['bufferView'])for v in g['images']]
 for i,x in enumerate(images):
  a=np.array(Image.open(io.BytesIO(x)).convert('RGB'));assert a.shape[2]==3
  if i%2:assert abs(np.linalg.norm(a.astype(float)/127.5-1,axis=2)-1).max()<.012
 allp=np.concatenate(allp);return dict(b=b,g=g,groups=groups,data=data,images=images,P=allp,materialTriangleCounts=materialCount,bounds=[allp.reshape(-1,3).min(0).tolist(),allp.reshape(-1,3).max(0).tolist()])
def clip(p,j,v,sg):
 if not len(p):return []
 r=[]
 for a,b in zip(p,p[1:]+p[:1]):
  x=(a[j]-v)*sg;y=(b[j]-v)*sg
  if x>=0:r.append(a)
  if (x>=0)!=(y>=0):r.append(a+(b-a)*(x/(x-y)))
 return r
def crossguard(t,lo,hi):
 p=list(t.astype(float))
 for j in range(3):
  p=clip(p,j,lo[j],1);p=clip(p,j,hi[j],-1)
  if len(p)<3:return False
 p=np.array(p);return np.linalg.norm(np.cross(p[1:-1]-p[0],p[2:]-p[0]),axis=1).sum()*.5>1e-10
def closed(tri):
 edges=collections.Counter();direction=collections.Counter();vol=0
 for p in tri:
  a,b,c=p.astype(float);vol+=a@np.cross(b,c)/6;x=[tuple(v.tolist())for v in p]
  for i,j in [(0,1),(1,2),(2,0)]:edges[tuple(sorted((x[i],x[j])))]+=1;direction[x[i],x[j]]+=1
 assert set(edges.values())=={2} and all(direction[a,b]==direction[b,a]==1 for a,b in direction) and vol>1e-9;return float(vol)
def recttop(t):
 p=np.concatenate(t);v=np.unique(p[:,[0,2]],axis=0);assert len(v)==4;lo=v.min(0);hi=v.max(0);assert set(map(tuple,v))=={(x,z)for x in (lo[0],hi[0])for z in(lo[1],hi[1])}
 n=np.cross(t[0][1]-t[0][0],t[0][2]-t[0][0]);n/=np.linalg.norm(n);assert n[1]>.92
 return dict(rect=np.array([lo,hi]),normal=n,plane=float(p[0]@n))
def audit_top(rows):
 p=[]
 for i,a in enumerate(rows):
  for b in rows[i+1:]:
   if np.linalg.norm(a['normal']-b['normal'])>3e-6 or abs(a['plane']-b['plane'])>3e-5:continue
   area=float(np.prod(np.maximum(0,np.minimum(a['rect'][1],b['rect'][1])-np.maximum(a['rect'][0],b['rect'][0]))))
   if area>1e-7:p.append(area)
 return len(p),sum(p)
def main():
 of,nf,rf,out=sys.argv[1:];r=json.load(open(rf));old=decode(of);new=decode(nf);assert sha(old['b'])==r['originalH60SHA256'] and sha(new['b'])==r['candidateSHA256'];assert old['bounds']==new['bounds']
 assert old['g']['materials']==new['g']['materials'][:len(old['g']['materials'])];assert old['images']==new['images'][:len(old['images'])];assert len(new['images'])==len(old['images'])+40;assert len(set(map(sha,new['images'][len(old['images']):])))==40
 removed=collections.Counter();added=collections.Counter();oldroof=[];newroof=[];parts=[];componentRows=[];tops=collections.defaultdict(list);changedCoord=0;targetTop=0;ridgeChanges=0;ridgeNormalChanges=0;supportGroup=collections.defaultdict(list)
 for q in r['components']:
  oldtri=[];newtri=[];ot=[];nt=[]
  for t in q['triangleReceipts']:
   o=t['oldFullKey'];n=t['newFullKey'];removed[o]+=1;added[n]+=1;assert old['groups'][o]==1 and new['groups'][n]==1
   op,on,ou,om=old['data'][o][0];np_,nn,nu,nm=new['data'][n][0];assert pkey(op)==t['oldPositionKey'] and pkey(np_)==t['newPositionKey']
   miter=(q['sign']*op[:,2])< -1e-6 if q['bank']=='upper' else np.zeros(3,bool)
   expected=op[:,1:].copy();expected[miter,0]=(expected[miter,0].astype(float)+(-.68/2.36*q['sign'])*(0-expected[miter,1].astype(float))).astype('<f4');expected[miter,1]=0
   assert expected.tobytes()==np_[:,1:].tobytes()
   if miter.any():ridgeChanges+=1
   if on.tobytes()!=nn.tobytes():
    assert miter.any() and abs(nn[:,2]).min()>.99998 and np.sign(nn[:,2]).min()==-q['sign'];ridgeNormalChanges+=1
   assert np.array_equal(np_[:,0],np.clip(op[:,0],q['repairedXMin'],q['repairedXMax']))
   changedCoord+=int(np.any(op[:,0]!=np_[:,0]));oldtri.append(op);newtri.append(np_)
   if t['roofTop']:
    assert abs(nn[:,1]).min()>.92 and nm==q['newMaterial'] and nu.min()>=0 and nu.max()<=1
    ot.append(op);nt.append(np_);targetTop+=1
   else:assert om==nm
  oldtri=np.array(oldtri);newtri=np.array(newtri);parts.append(newtri)
  oldvol=closed(oldtri);newvol=closed(newtri);assert oldvol>newvol>0
  ob=recttop(ot);nb=recttop(nt);oldroof.append(ob);newroof.append(nb);assert np.array_equal(ob['rect'][:,1],nb['rect'][:,1]) and np.linalg.norm(ob['normal']-nb['normal'])<3e-6 and abs(ob['plane']-nb['plane'])<3e-5
  assert nb['rect'][0,0]==q['repairedXMin'] and nb['rect'][1,0]==q['repairedXMax']
  trow=dict(name=q['localPanelName'],oldVolume=oldvol,newVolume=newvol,oldProjection=ob['rect'].tolist(),newProjection=nb['rect'].tolist(),oldPlane=ob['plane'],newPlane=nb['plane'],normal=nb['normal'].tolist());componentRows.append(trow)
  tops[(q['bank'],q['sign'])].append((q,ob,nb,newtri))
 assert sum(removed.values())==sum(added.values())==240 and targetTop==40
 assert old['groups']-removed==new['groups']-added
 # All nonroof-material triangle attributes and protected H60 painted wall triangles are exact.
 wall=[k for k,v in old['data'].items() if v[0][3].startswith('opaque-aged-workshop-rear-bay-')];assert len(wall)==20 and all(old['groups'][k]==new['groups'][k] and k not in removed for k in wall)
 seams=0;rowChecks=[]
 for name,rs in sorted(tops.items()):
  rs.sort(key=lambda x:x[0]['bay']);assert len(rs)==5
  # Exact common plane and full old union projected footprint, contiguous without gap or overlap.
  x0=rs[0][1]['rect'][0,0];x1=rs[-1][1]['rect'][1,0];z0,z1=rs[0][1]['rect'][:,1]
  assert rs[0][2]['rect'][0,0]==x0 and rs[-1][2]['rect'][1,0]==x1
  for a,b in zip(rs[:-1],rs[1:]):
   assert a[2]['rect'][1,0]==b[2]['rect'][0,0] and a[1]['rect'][1,0]>b[1]['rect'][0,0]
   assert a[2]['plane']-b[2]['plane']<3e-5
   # Opposite full seam faces physically coincide in x and match y/z corners (no missing roof thickness).
   seam=a[2]['rect'][1,0];u=np.unique(a[3].reshape(-1,3),axis=0);v=np.unique(b[3].reshape(-1,3),axis=0);u=u[u[:,0]==seam][:,1:];v=v[v[:,0]==seam][:,1:];assert len(u)==len(v)==4
   assert np.max(abs(u[np.lexsort((u[:,1],u[:,0]))]-v[np.lexsort((v[:,1],v[:,0]))]))<1e-6
   seams+=1
  assert all(t[2]['rect'][0,1]==z0 and t[2]['rect'][1,1]==z1 for t in rs)
  area=float((x1-x0)*(z1-z0));after=float(sum(np.prod(t[2]['rect'][1]-t[2]['rect'][0])for t in rs));assert abs(area-after)<3e-5
  rowChecks.append(dict(bank=name[0],sign=name[1],oldUnionProjectedM2=area,newUnionProjectedM2=after,exactContinuousFootprint=True,sharedFullThicknessSeams=4))
 ridgeSeams=0
 for a,b in zip(sorted(tops[('upper',-1)],key=lambda x:x[0]['bay']),sorted(tops[('upper',1)],key=lambda x:x[0]['bay'])):
  u=np.unique(a[3].reshape(-1,3),axis=0);v=np.unique(b[3].reshape(-1,3),axis=0);u=u[u[:,2]==0][:,:2];v=v[v[:,2]==0][:,:2];assert len(u)==len(v)==4 and np.max(abs(u[np.lexsort((u[:,1],u[:,0]))]-v[np.lexsort((v[:,1],v[:,0]))]))<1e-6;ridgeSeams+=1
 oc,oa=audit_top(oldroof);nc,na=audit_top(newroof);assert oc==16 and oa>5.45 and nc==0 and seams==16 and ridgeSeams==5 and ridgeChanges>0 and ridgeNormalChanges==20
 guard=[]
 for q in r['localGuards']:
  lo=np.array(q['strictLocalMinXYZ'])+.001;hi=np.array(q['strictLocalMaxXYZ'])-.001;v=(lo+hi)/2;P=new['P'];mask=((P.max(1)>lo)&(P.min(1)<hi)).all(1);clips=sum(crossguard(t,lo,hi)for t in P[mask]);inside=0
  for tri in parts:
   if not ((v>=tri.min((0,1)))&(v<=tri.max((0,1)))).all():continue
   n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);inside+=int((np.sum((v-tri[:,0])*n/np.linalg.norm(n,axis=1)[:,None],axis=1)<-1e-6).all())
  assert clips==inside==0;guard.append(dict(label=q['name'],actualTriangleClipCrossings=clips,newRoofComponentContainment=inside))
 result=dict(scope='Existing independently modeled generic binary only. 20 roof slabs, four exact continuous footprint rows. No source-fit/gameplay/structural certification.',status='PASS',oldSHA256=sha(old['b']),newSHA256=sha(new['b']),triangleCount=sum(new['groups'].values()),exactRetainedNonTargetTriangles=sum(old['groups'].values())-240,allH60OpaquePaintedWallTrianglesUVMaterialGeometryNormalExact=len(wall),allOriginalH60MaterialsAndEmbeddedMapsExact=True,originalH60Maps=len(old['images']),newEmbeddedMaps=40,originalBoundsExact=True,roofTargetComponentsPositiveClosed=20,minNewComponentVolume=min(x['newVolume']for x in componentRows),roofTargetTrianglePositionChanges=changedCoord,topMaterialTargetTriangles=40,oldTopSameFacingOverlapPairs=oc,oldTopHorizontalOverlapM2=oa,newTopSameFacingOverlapPairs=nc,newTopHorizontalOverlapM2=na,physicalFullThicknessCoincidentSeamPairs=seams,upperFullThicknessCoincidentRidgePairs=ridgeSeams,upperRidgeMiterTriangles=ridgeChanges,upperRidgeMiterChangedNormals=ridgeNormalChanges,roofFootprintRows=rowChecks,localGuardChecks=guard,components=componentRows)
 Path(out).write_text(json.dumps(result,indent=2)+'\n');print('PASS',oc,nc,oa,seams,len(guard),changedCoord,len(wall))
if __name__=='__main__':main()
