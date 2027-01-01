from pathlib import Path
import numpy as np,json,struct,hashlib,collections
D=Path(__file__).resolve().parent
M=json.loads((D/'manifest.json').read_text())
def polygon_area(p):
 return .5*sum(float(np.cross(p[(i+1)%len(p)]-p[i],p[(i+2)%len(p)]-p[(i+1)%len(p)])) for i in range(len(p))) if False else .5*sum(p[i][0]*p[(i+1)%len(p)][1]-p[i][1]*p[(i+1)%len(p)][0]for i in range(len(p)))
def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def clip(poly,b):
 if polygon_area(b)<0:b=b[::-1]
 q=[np.asarray(x)for x in poly]
 for j in range(len(b)):
  c,d=b[j],b[(j+1)%len(b)];ed=d-c
  inp=q;q=[]
  if not inp:return q
  seg=inp[-1];ds=cross(ed,seg-c)
  for p in inp:
   dp=cross(ed,p-c);ok=dp>=-1e-9;old=ds>=-1e-9
   if ok!=old:q.append(seg+(p-seg)*(ds/(ds-dp)))
   if ok:q.append(p)
   seg,ds=p,dp
 return q
out=[];all_pass=True
for entry in M['models']:
 p=D/entry['path'];b=p.read_bytes();assert hashlib.sha256(b).hexdigest()==entry['sha256']
 magic,v,length=struct.unpack_from('<III',b);assert magic==0x46546c67 and v==2 and length==len(b)
 n,jt=struct.unpack_from('<II',b,12);assert jt==0x4e4f534a
 j=json.loads(b[20:20+n]);ln,bt=struct.unpack_from('<II',b,20+n);assert bt==0x004e4942 and ln==len(b)-28-n;raw=b[28+n:]
 assert len(j['buffers'])==1 and 'uri'not in j['buffers'][0] and all('uri'not in x for x in j['images'])
 def ac(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];num={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];ty={5126:'<f4',5125:'<u4'}[a['componentType']]
  return np.frombuffer(raw,dtype=ty,count=a['count']*num,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,num)
 planes=collections.defaultdict(list);tri_count=0;parts=0;uv_error=0;minvol=1e10
 for mesh in j['meshes']:
  for prim in mesh['primitives']:
   xyz=ac(prim['attributes']['POSITION']).astype(float);nr=ac(prim['attributes']['NORMAL']).astype(float);uv=ac(prim['attributes']['TEXCOORD_0']).astype(float);ii=ac(prim['indices']).reshape(-1,3)
   assert len(xyz)%24==0 and len(ii)==len(xyz)//24*12 and np.isfinite(xyz).all() and np.isfinite(uv).all()
   for i in range(len(xyz)//24):
    pts=xyz[i*24:(i+1)*24];norm=nr[i*24:(i+1)*24];tex=uv[i*24:(i+1)*24];idx=ii[i*12:(i+1)*12]-i*24
    assert idx.max()<24 and idx.min()>=0
    welded=np.round(pts,5);_,ids=np.unique(welded,axis=0,return_inverse=True);assert len(set(ids))==8
    edges=collections.Counter();vol=0
    for tri in idx:
     a,c,e=pts[tri];cn=np.cross(c-a,e-a);assert np.linalg.norm(cn)>1e-8 and cn@norm[tri[0]]>0
     vol+=a@np.cross(c,e)/6
     for q,r in zip(ids[tri],np.roll(ids[tri],-1)):edges[tuple(sorted((q,r)))]+=1
     for q,r in zip(tri,np.roll(tri,-1)):
      uv_error=max(uv_error,abs(np.linalg.norm(pts[q]-pts[r])/4.8-np.linalg.norm(tex[q]-tex[r])))
    assert set(edges.values())=={2} and vol>0;minvol=min(minvol,vol)
    for f in range(6):
     q=pts[f*4:f*4+4];n=norm[f*4];d=q[0]@n
     key=tuple(np.round(n,4))+(round(d,4),)
     major=int(np.argmax(abs(n)));xy=np.delete(q,major,axis=1)
     planes[key].append((parts,xy,major))
    parts+=1;tri_count+=12
 overlaps=[]
 for key,g in planes.items():
  for i,(pi,a,axis) in enumerate(g):
   for pj,b,axis2 in g[i+1:]:
    if pi==pj or axis!=axis2:continue
    if np.any(a.max(0)<=b.min(0)+1e-5)or np.any(b.max(0)<=a.min(0)+1e-5):continue
    p2=clip(a,b)
    if len(p2)>2:
     area=abs(polygon_area(p2))/abs(key[axis])
     if area>.01:overlaps.append({'components':[pi,pj],'areaM2':area,'plane':key})
 assert parts==entry['closedHexComponents'] and tri_count==entry['indexedTriangles'] and uv_error<=1e-5
 all_pass&=not overlaps
 out.append({'model':entry['name'],'parts':parts,'triangles':tri_count,'minSignedVolumeM3':minvol,'maxPhysicalMetreUVError':uv_error,'broadSameDirectionCoplanarPairs':len(overlaps),'coplanarPairs':overlaps[:20],'status':'PASS'if not overlaps else 'HOLD'})
 print(entry['name'],parts,tri_count,'broad coplanar',len(overlaps),'uv',uv_error)
(D/'independent-actual-opaque-model-QA.json').write_text(json.dumps({'scope':'Independent closed actual binary components, physical metre UV, same-direction broad coplanar checks. No source fit or native installation.','allPassed':all_pass,'actualModels':out},indent=2)+'\n')
if not all_pass:raise SystemExit(2)
