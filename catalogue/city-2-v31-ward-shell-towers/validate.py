"""Independent final source-fit and embedded GLB verification; no game renderer or collision integration."""
from pathlib import Path
import json,gzip,sys,numpy as np,struct,hashlib,math,collections,io
from PIL import Image
P,W=map(Path,sys.argv[1:3]);src={x['id']:x for x in json.load(gzip.open(P/'native-faces.json.gz'))['targets']};fits=json.load(gzip.open(P/'placements.json.gz'));workers={(r['owner'],r['f']['id'].split()[-1]):r for r in json.load(gzip.open(P/'worker-guards.json.gz'))['rows']};sourceKeys={};checks=collections.Counter();FAMILIES={}
names={0:'x+',1:'x-',4:'z+',5:'z-'}
for r in fits:
 d=src[r['id']];identity=(r['source']['piece'],r['source']['row'],r['source']['cell'],r['source']['face'])
 assert identity not in sourceKeys;sourceKeys[identity]=r
 for k in ['piece','row','cell','group','center','half','rot','face','paint','own','coords','phase','meshHash','activePieceIndex']:
  assert r['source'][k]==d[k],(identity,k)
 assert r['cellMeshHash']==d['cellMeshHash']
 C=np.array(r['corners']);N=np.array(r['normal']);axis=C[1]-C[0];L=np.linalg.norm(axis);axis/=L;H=np.linalg.norm(C[3]-C[0]);top=C[0,1]
 U=np.asarray(r['uv']);V=np.asarray(r['vertices'],np.float32);VL=np.asarray(r['verticesLocal'],np.float32);F=np.asarray(r['triangles'],np.int64)
 assert np.array_equal(VL+np.array(d['origin'],np.float32),V)
 assert np.array_equal(V[:4],C.astype(np.float32));assert {tuple(x) for x in V[:4]}=={tuple(x) for x in np.asarray(d['facePos'],np.float32)}
 assert {tuple(x) for x in VL[:4]}=={tuple(x) for x in np.asarray(d['faceLocalPos'],np.float32)}
 assert np.sum(np.any((abs(U)<1e-9)|(abs(U-1)<1e-9),axis=1))==4
 assert F.min()>=0 and F.max()<len(V) and U.min()>=-1e-8 and U.max()<=1+1e-8
 tri=np.asarray(VL[F],float);cross=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);assert np.min(cross@N)>1e-9
 assert np.all(np.isfinite(V));world=V[F];worldCross=np.cross(world[:,1]-world[:,0],world[:,2]-world[:,0]);assert np.min(np.linalg.norm(worldCross,axis=1))>1e-10,identity;checks['worldFloat32NondegenerateTriangles']+=len(F)
 yaw=2*math.atan2(d['rot']['y'],d['rot']['w']);ca,si=math.cos(yaw),math.sin(yaw);delta=V-np.array(d['center']);local=np.column_stack((delta[:,0]*ca-delta[:,2]*si,delta[:,1],delta[:,0]*si+delta[:,2]*ca));assert np.max(abs(local)-d['half'])<.003
 z=(V-C[0])@N;assert max(z)<.0002 and min(z)>=-r['depth']-.0003
 # Independent source-driven exact physical rectangle projection, not the saved raster mask.
 guard=[]
 def keep(name,x0,x1,y0,y1):
  if x0>=L or x1<=0 or y0>=top or y1<=top-H or x1<=x0 or y1<=y0:return
  guard.append((name,max(0,x0/L),max(0,(top-y1)/H),min(1,x1/L),min(1,(top-y0)/H)))
 lo,hi=d['coords'];bw=L/(hi-lo);h0=(top-H)
 if d['paint']['as']==27:
  dim=2 if abs(N[0])>abs(N[2]) else 0
  a0,a1=C[0,dim],C[1,dim];du=a1-a0
  if abs(du)<1e-6:guard.append(('stock-paper-post-all',0.,0.,1.,1.))
  else:
   for k in range(math.floor(min(a0,a1)/1.5)-1,math.ceil(max(a0,a1)/1.5)+2):
    xx=[(k*1.5-.25-a0)/du*L,(k*1.5+.25-a0)/du*L];keep('stock-paper-post',min(xx),max(xx),top-H,top)
 for b in d['bays']:
  x=(b['i']-lo)*bw;y=(b['j']+d['phase'])*d['tall']
  def nom(name,a,c,d0,d1):keep(name,a*bw+x,c*bw+x,d0+y,d1+y)
  if b['pipe']:nom('pipe',-.045,.1,0,d['tall'])
  shift=math.floor(d['own']*1.7)
  if (b['i']+shift)%4==2:nom('pipe2',0,.1,0,d['tall'])
  if b['kind']=='none':continue
  nom('nominal-aperture+bounce',b['x0']-.34/bw,b['x1']+.34/bw,b['y0']-.34,b['y1']+.34)
  if b['kind']=='balcony':nom('nominal-balcony',.015,.985,-.06,2.9)
  if b['kind']=='shutters':nom('nominal-shutter',b['x0']-.21,b['x1']+.21,b['y0']-.12,b['y1']+.12)
  if b['cooler']:nom('nominal-cooler',.4,.9,-.1,.98)
  if b['hood']:nom('nominal-hood',b['x0']-.14,b['x1']+.14,b['y1']-.08,b['y1']+.40)
  if b['washing']:nom('nominal-washing',.015,.985,0,2.9)
 wr=workers.get((d['piece'],names[d['face']]))
 if wr:
  f=wr['f'];ang=math.radians(f['turn']);out=np.array([math.sin(ang),0,math.cos(ang)]);right=np.array([math.cos(ang),0,-math.sin(ang)]);A=np.array(f['at'])+out*f['before']
  if out@N>.995 and abs((A-C[0])@N)<.18:
   def mr(name,x0,x1,y0,y1,m):
    x=(A+right*x0-C[0])@axis;xx=(A+right*x1-C[0])@axis
    keep(name,min(x,xx)-m,max(x,xx)+m,A[1]+y0-m,A[1]+y1+m)
   for band in wr['bands']:mr('actual-cut',band['left'],band['right'],band['low'],band['high'],.25)
   for stage in ['raw','clipped']:
    for b in wr[stage]:
     if b['hole']:
      h=b['hole'];mr('actual-hole',b['x']+h['x'],b['x']+h['x']+h['wide'],b['y']+h['y'],b['y']+h['y']+h['high'],.52 if b['window']=='shutters' else .24)
     if b['walk'] or b['kind'] in ('door','shop','balcony'):mr('actual-bay',b['x'],b['x']+b['wide'],b['y'],b['y']+b['high'],.22)
     for kind,x,y,w,h,out,seed in b['hung']:
      cx=b['x']+b['wide']/2+x;cy=b['y']+y;mr('actual-fixture-'+kind,cx-w/2,cx+w/2,cy,cy+h,.2)
  else:
   if d['paint']['as']>=64:assert not r['pockets']
 else:
  if d['paint']['as']>=64:assert not r['pockets']
 # Each recess footprint must be separated from all real worker + phase-correct nominal rectangles.
 for a,b,c,e in r['pockets']:
  for typ,x,y,x1,y1 in guard:
   assert min(c,x1)-max(a,x)<=1e-7 or min(e,y1)-max(b,y)<=1e-7,(identity,typ,(a,b,c,e),(x,y,x1,y1))
   checks['independentPocketRectangleChecks']+=1
 for f in F:
  if np.min(z[f])<-.0004:
   lo2=U[f].min(0);hi2=U[f].max(0)
   assert any(a-1e-7<=lo2[0] and b-1e-7<=lo2[1] and c+1e-7>=hi2[0] and e+1e-7>=hi2[1] for a,b,c,e in r['pockets']),identity
   checks['inwardTriangles']+=1
 uv=U[F];a=uv[:,1]-uv[:,0];b=uv[:,2]-uv[:,0];area=np.sum(np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0]))/2;assert abs(area-1)<1e-7
 # The generated bitmap proof must keep the actual guard texels byte-exact.
 npz=np.load(W/f"face-{r['id']:03}.npz");mask=npz['guard'];assert np.array_equal(npz['stock'][mask],npz['trial'][mask]);checks['exactProtectedTexels']+=int(mask.sum())
 checks['sourceFaces']+=1;checks['sourceCornerByteComparisons']+=8;checks['verifiedCandidateTriangles']+=len(F);checks['candidateRecessPockets']+=len(r['pockets'])
 f=lo+U[:,0]*(hi-lo);checks['nativeFractionalCoordCount']+=int((np.abs(f-np.round(f))>1e-7).sum())
 if r.get('screenGeometryHeld'):checks['screenHeldFaces']+=1
 elif r['pockets']:checks['retainedGeometryFaces']+=1;checks['retainedGeometryPockets']+=len(r['pockets']);checks['retainedGeometryAddedTriangles']+=len(F)-2
# Embedded GLB parse independently of generator; normals must be valid and per-corner agree with face cross.
for row in json.load(open(P/'representatives.json')):
 p=P/row['file'];bb=p.read_bytes();magic,ver,total=struct.unpack_from('<4sII',bb);assert (magic,ver,total)==(b'glTF',2,len(bb));jsn,typ=struct.unpack_from('<I4s',bb,12);assert typ==b'JSON';j=json.loads(bb[20:20+jsn]);offset=20+jsn;bn,typ=struct.unpack_from('<I4s',bb,offset);assert typ==b'BIN\0';b=bb[offset+8:offset+8+bn];assert len(b)==bn
 def acc(k,n,dtype):
  a=j['accessors'][k];q=j['bufferViews'][a['bufferView']];o=q.get('byteOffset',0)+a.get('byteOffset',0);arr=np.frombuffer(b,dtype=dtype,count=a['count']*n,offset=o).reshape(-1,n)
  assert o+arr.nbytes<=q.get('byteOffset',0)+q['byteLength'];return arr
 prim=j['meshes'][0]['primitives'][0];at=prim['attributes'];v=acc(at['POSITION'],3,'<f4');n=acc(at['NORMAL'],3,'<f4');uv=acc(at['TEXCOORD_0'],2,'<f4');idx=acc(prim['indices'],1,'<u4').reshape(-1,3)
 assert idx.min()>=0 and idx.max()<len(v) and np.all(np.isfinite(v));tri=v[idx];cr=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);nn=np.linalg.norm(cr,axis=1);assert np.min(nn)>1e-10;cr/=nn[:,None]
 assert np.max(abs(np.linalg.norm(n,axis=1)-1))<1e-5;assert np.min((n[idx]*cr[:,None]).sum(2))>.999
 owner=src[row['faceId']];rec=next(f for f in fits if f['id']==row['faceId']);assert len(idx)==len(rec['triangles']);source=(np.array(rec['vertices'])-np.array(rec['source']['center']))[np.array(rec['triangles']).ravel()].astype(np.float32);assert np.array_equal(v,source);assert np.array_equal(uv,np.asarray(rec['uv'],np.float32)[np.array(rec['triangles']).ravel()])
 im=j['images'][0];q=j['bufferViews'][im['bufferView']];tex=Image.open(io.BytesIO(b[q['byteOffset']:q['byteOffset']+q['byteLength']]));tex.load();assert tex.width>=16 and tex.height>=16;assert hashlib.sha256(bb).hexdigest()==row['sha256']
 FAMILIES[row['design']]={'hash':row['sha256'],'triangles':len(idx),'vertices':len(v),'texture':[tex.width,tex.height],'minimumNormalAlignment':float(np.min((n[idx]*cr[:,None]).sum(2))),'faceId':row['faceId'],'screenHeld':bool(rec.get('screenGeometryHeld'))}
assert len(FAMILIES)==5 and len({r['hash'] for r in FAMILIES.values()})==5
result=dict(**checks,models=FAMILIES,uniqueSourceOwners=len(set(k[0] for k in sourceKeys)),scope='Independent exact source owner and cell corner validation, world OBB and projected UV coverage, complete real/nominal guard rectangle separation, protected texel byte equality, embedded GLB structure and flat-normal orientation. Fractional source coordinates must be reconstructed analytically; do not mount via rounded uint8 vertex coord. No live renderer/production claim.')
(P/'independent-validation.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2),flush=True)
