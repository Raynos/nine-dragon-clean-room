"""Source-fitted vertical recess-only architectural remaster. No new geometry outside the old OBB."""
import sys,pathlib,json,gzip,hashlib,struct,math,collections
import numpy as np
P=pathlib.Path(sys.argv[1]); Q=pathlib.Path(sys.argv[2])
D=json.load(gzip.open(P/'current-native-10-198.json.gz','rt'))
queue=json.load(gzip.open(Q,'rt'))
admitted=[x for x in queue if x['group'] in ('10','198') and x['status']=='ready-opaque-vertical']
native={(r['cell'],str(r['piece']),r['nativeHash']):r for r in D['rows']}
for x in admitted:
 r=native[(x['cell'],x['piece'],x['nativeMeshHash'])]
 assert r['nativeHash']==x['nativeMeshHash'] and r['paint']==x['paint'] and r['far'] and r['phone'] and not r['inside'] and not r['hull'] and not r['was']
 assert np.allclose(r['center'],x['center'],atol=1e-10) and np.allclose(r['half'],x['half'],atol=1e-10)
 assert x['workerViewsOwnerOnly']==0 and not x['nativeHoldReasons'] and not x['mappedGeom'] and not x['mappedTargetHold']
 assert all(not (k['possibleCards130'] or k['possibleCards90'] or k['skyline']) for k in x['coverByLens'])
assert len(admitted)==13
FAMILIES=[
 ('01-spliced-plinth-pockets','Low compression pier: two deep inset compression bay pockets per cast band, with thick corner piers and transverse web.', ['271']),
 ('02-split-tapered-pier','Intermediate shaft: two asymmetric tapered slots and a nested cast joint, split across long upper/lower courses.', ['272']),
 ('03-fluted-crown-pier','Upper single shaft: three fine continuous flutes and a double upper/lower collar, long tapered pocket bottoms.', ['273']),
 ('04-heavy-twin-pier','Paired lower shafts: broad four-storey recessed spandrel bays flanked by independent load-bearing corner piers.', ['721','726']),
 ('05-stepped-middle-twin','Paired midshafts: stacked double pockets and inset narrow service slots with alternating stepped ends.', ['722','727','723','728']),
 ('06-narrow-upper-twin','Paired upper shafts: three taper-sided central vertical cassettes and an uninterrupted shoulder collar.', ['724','729']),
 ('07-closed-crown-tie','Original crown ties: sealed flanged web recessed between eight raised transverse stiffeners. No holes or new bridge.', ['730','741'])
]
def rgb(n):return np.array([((n>>i)&255)/255 for i in (16,8,0)])**2
def mats(r):
 base=rgb(D['palette'][r['paint']['tint']])
 if r['paint']['as']==19:
  fac=[1,.88,.58,.76,1.08]; accent=[(.0,.0,.0),(.01,.012,.016),(.014,.011,.006),(.014,.01,.006),(.007,.005,0)]
 else:
  fac=[1,.86,.72,.91,1.03]; accent=[(0,0,0),(.008,.007,.005),(.006,.007,.009),(.009,.008,.008),(.004,.003,0)]
 return [np.clip(base*k+np.asarray(a),0,1) for k,a in zip(fac,accent)]
def pockets(f,w,h,side):
 # Each pocket is rectangle outer boundary + tapered inner floor corners, a physically opaque recession.
 # Coordinates in fractions of actual native wall plane; place boundaries away from top and bottom.
 p=[]
 def add(u0,v0,u1,v1,depth=.10,inset=.08,taper=0,kind='cast-pocket'):
  p.append((u0,v0,u1,v1,depth,inset,taper,kind))
 if f==0:
  for y0,y1 in [(0.075,.32),(.365,.61),(.66,.92)]:
   add(.15,y0,.50,y1,.095,.105,.05,'wide compression bay')
   add(.56,y0,.86,y1,.14,.115,-.14,'deep narrow compression bay')
 elif f==1:
  for y0,y1 in [(.06,.43),(.49,.94)]:
   add(.11,y0,.45,y1,.16,.075,.23,'tapered rebate')
   add(.53,y0,.89,y1,.105,.14,-.16,'bevel-ended rebate')
 elif f==2:
  for u0,u1 in [(.105,.325),(.39,.61),(.675,.895)]:
   add(u0,.09,u1,.91,.13,.11,.08 if side%2 else -.08,'elongated drainage flute')
  add(.15,.033,.85,.064,.06,.09,0,'lower collar seam')
  add(.15,.936,.85,.967,.06,.09,0,'upper collar seam')
 elif f==3:
  for y0,y1 in [(.055,.26),(.29,.475),(.505,.69),(.725,.945)]:
   add(.145,y0,.855,y1,.115,.08,.10,'cast end-loaded web recession')
 elif f==4:
  for i,(y0,y1) in enumerate([(.055,.315),(.365,.635),(.685,.945)]):
   if (i+side)%2:
    add(.16,y0,.40,y1,.14,.12,.15,'narrow stepped channel')
    add(.47,y0,.86,y1,.08,.12,-.17,'broad stepped pocket')
   else:
    add(.16,y0,.55,y1,.08,.12,-.17,'broad stepped pocket')
    add(.62,y0,.86,y1,.14,.12,.15,'narrow stepped channel')
 elif f==5:
  for y0,y1 in [(.08,.34),(.39,.67),(.72,.92)]:
   add(.20,y0,.80,y1,.15,.13,.28 if side%2 else -.28,'central inward chamfer cassette')
 elif f==6 and w>h*4:
  for i in range(9):
   a=.04+i*.103
   add(a,.17,a+.09,.83,.13,.11,0,'sealed iron web recess')
 return p

def model(f,r):
 c=np.array(r['center']); V0=np.array(r['nativeMesh']['pos']).reshape(-1,3)-c
 F0=np.array(r['nativeMesh']['idx']).reshape(-1,3)
 assert len(V0)==24 and len(F0)==12
 V=[];T=[];M=[]; rec=[]
 def tri(a,b,c,m,normal):
  vv=np.array([a,b,c]);n=np.cross(vv[1]-vv[0],vv[2]-vv[0])
  if np.linalg.norm(n)<1e-9: return
  assert np.dot(n,normal)>=-1e-8 # projected winding preserved
  k=len(V);V.extend(vv.tolist());T.append([k,k+1,k+2]);M.append(m)
 def quad(a,b,c,d,m,n):tri(a,b,c,m,n);tri(a,c,d,m,n)
 for i in range(6):
  v=V0[i*4:i*4+4]; n=np.cross(v[1]-v[0],v[2]-v[0]); n/=np.linalg.norm(n)
  # Preserve the exact native stock horizontal planes, and all beam end faces.
  vertical=abs(n[1])<1e-5
  if not vertical:
   quad(*v,0,n); rec.append(dict(face=i,protected=True,reason='horizontal stock roof/floor byte-derived corner geometry',areaM2=float(np.linalg.norm(np.cross(v[1]-v[0],v[3]-v[0])))));continue
  # Make frame basis u horizontal, v up; maintain original face winding.
  p0=v[np.argmin(v[:,1]+1e-7*v[:,0]+1e-7*v[:,2])]
  vlow=v[np.abs(v[:,1]-v[:,1].min())<1e-4]; assert len(vlow)==2
  p1=vlow[np.argmax(np.linalg.norm(vlow-p0,axis=1))]
  if np.dot(np.cross(p1-p0,np.array([0,1,0])),n)<0:p0,p1=p1,p0
  w=float(np.linalg.norm(p1-p0));h=float(v[:,1].max()-v[:,1].min())
  U=(p1-p0)/w;Y=np.array([0,1,0]);
  def xyz(uv,depth=0):return p0+U*(uv[0]*w)+Y*(uv[1]*h)-n*depth
  pp=pockets(f,w,h,i)
  if not pp:
   quad(*v,0,n);rec.append(dict(face=i,protected=True,reason='stock structural end face',areaM2=w*h));continue
  # Create a disjoint background tessellation using pocket boundaries as cuts.
  # Inset each pocket downward from exact original envelope, with no opening.
  xs=sorted(set([0,1]+[q[k] for q in pp for k in (0,2)]));ys=sorted(set([0,1]+[q[k] for q in pp for k in (1,3)]))
  before=len(T); area=0; floors=0;maxd=0; pocket_data=[]
  for xa,xb in zip(xs,xs[1:]):
   for ya,yb in zip(ys,ys[1:]):
    mx=(xa+xb)/2;my=(ya+yb)/2
    occupied=sum(q[0]<mx<q[2] and q[1]<my<q[3] for q in pp)
    assert occupied<=1
    if occupied:continue
    # tinted structural edges only near cast joints, retain original average albedo.
    mat=4 if (ya==0 or yb==1) else 0
    quad(xyz((xa,ya)),xyz((xb,ya)),xyz((xb,yb)),xyz((xa,yb)),mat,n)
    area+=(xb-xa)*(yb-ya)*w*h
  for u0,v0,u1,v1,d,inset,taper,kind in pp:
   # limit depth by shortest envelope dimension so opposing pockets never meet.
   depth=min(d*min(w,float(min(r['half'][0],r['half'][2])*2)),.30 if f!=6 else .19)
   dx=(u1-u0)*inset; dy=min((v1-v0)*.14,max(.012,(v1-v0)*.035))
   amax=(u1-u0)*.25; shift=taper*(u1-u0)
   # narrower pocket end modifies topology, not just color.
   b=[(u0+dx+max(0,shift),v0+dy),(u1-dx-max(0,shift),v0+dy),
      (u1-dx+min(0,shift),v1-dy),(u0+dx-max(0,shift)-min(0,shift),v1-dy)]
   # avoid skew and ensure closed ring
   b=[(u0+dx+max(0,shift),v0+dy),(u1-dx-max(0,shift),v0+dy),
      (u1-dx-max(0,-shift),v1-dy),(u0+dx+max(0,-shift),v1-dy)]
   assert b[0][0]<b[1][0] and b[3][0]<b[2][0]
   a=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)]
   # Background edges may split along grid lines; triangulate ring strips with matching outer edge nodes.
   for k in range(4):
    j=(k+1)%4; aa=xyz(a[k]);ab=xyz(a[j]);bb=xyz(b[j],depth);ba=xyz(b[k],depth)
    # sloping pocket cheeks, no black holes
    quad(aa,ab,bb,ba,1 if k in (0,2) else 3,n)
   quad(*(xyz(t,depth) for t in b),2,n)
   pa=(u1-u0)*(v1-v0)*w*h;floors+=pa;maxd=max(maxd,depth)
   pocket_data.append(dict(outerUV=a,innerUV=b,depthM=depth,projectedAreaM2=pa,kind=kind))
  assert abs(area+floors-w*h)<1.e-5
  rec.append(dict(face=i,protected=False,areaM2=w*h,recessAreaM2=floors,originalPlaneAreaM2=area,pockets=pocket_data,maxDepthM=maxd,triangles=len(T)-before,worldNormal=n.tolist()))
 V=np.asarray(V); T=np.asarray(T); M=np.asarray(M)
 assert np.allclose(np.min(V,axis=0),np.min(V0,axis=0),atol=1e-6) and np.allclose(np.max(V,axis=0),np.max(V0,axis=0),atol=1e-6)
 assert np.max(np.maximum(V-np.max(V0,axis=0),np.min(V0,axis=0)-V))<1e-6
 # actual native horizontal face triangles must have identical vertices and winding
 stock_h=sorted(tuple(map(tuple,np.round(V0[t],6))) for t in F0 if np.ptp(V0[t,1])<1e-6)
 candidate_h=sorted(tuple(map(tuple,np.round(V[t],6))) for t in T if np.ptp(V[t,1])<1e-6)
 # pockets can contain horizontal triangles? actual depth walls slope, none planar Y except endpoints unaffected.
 for t in stock_h:assert t in candidate_h
 # All stock envelope corners remain.
 corners=np.unique(V0.round(6),axis=0);assert max(min(np.linalg.norm(corners[i]-V,axis=1)) for i in range(len(corners)))<1e-5
 return V,T,M,rec

def export(path,V,T,M,col,steel):
 gl={'asset':{'version':'2.0','generator':'Nine Dragon exact source vertical architectural relief'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':path.stem}],'meshes':[{'primitives':[]}],'materials':[],'bufferViews':[],'accessors':[],'buffers':[]};blob=bytearray()
 def acc(a,kind,ctype,target):
  a=np.asarray(a);blob.extend(b'\0'*((-len(blob))%4));off=len(blob);raw=a.tobytes();blob.extend(raw);bv=len(gl['bufferViews']);gl['bufferViews'].append(dict(buffer=0,byteOffset=off,byteLength=len(raw),target=target));r=dict(bufferView=bv,componentType=ctype,count=len(a),type=kind)
  if kind=='VEC3' and target==34962:r.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  k=len(gl['accessors']);gl['accessors'].append(r);return k
 for m in sorted(set(map(int,M))):
  tri=V[T[M==m]];N=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);N/=np.linalg.norm(N,axis=1)[:,None];Q=tri.reshape(-1,3)
  a=acc(Q.astype('<f4'),'VEC3',5126,34962);b=acc(np.repeat(N,3,axis=0).astype('<f4'),'VEC3',5126,34962);c=acc(np.arange(len(Q),dtype='<u4'),'SCALAR',5125,34963)
  gl['meshes'][0]['primitives'].append({'attributes':{'POSITION':a,'NORMAL':b},'indices':c,'material':len(gl['materials'])})
  gl['materials'].append({'name':['stock surface','recess bevel','opaque recessed web','side jamb','original envelope collar'][m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[col[m],1].tolist(),'roughnessFactor':.68 if steel else .86,'metallicFactor':.47 if steel else .0}})
 blob.extend(b'\0'*((-len(blob))%4));gl['buffers'].append({'byteLength':len(blob)})
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()

models=[];fits=[];scene=[]
for f,(name,desc,ids) in enumerate(FAMILIES):
 found=sorted([x for x in admitted if x['piece'] in ids],key=lambda x:ids.index(x['piece']))
 assert {x['piece'] for x in found}==set(ids)
 for k,x in enumerate(found):
  r=native[(x['cell'],x['piece'],x['nativeMeshHash'])]; V,T,M,rec=model(f,r);C=mats(r);nrm=np.round(V/np.max(np.abs(V),axis=0),5).astype('<f4')
  geomhash=hashlib.sha256(nrm.tobytes()).hexdigest()
  if k==0:
   gh=export(P/(name+'.glb'),V,T,M,C,r['paint']['as']==19)
   models.append(dict(id=name,description=desc,representativePiece=x['piece'],nativeCenter=r['center'],nativeHalf=r['half'],GLB=name+'.glb',SHA256=gh,normalizedGeometrySHA256=geomhash,triangles=len(T),modelVertices=len(V),worldAlignedOrigin='representative stock center; no extra quaternion on exported GLB; regenerate native face frame per mapping for different sizes'))
  fit={k0:x[k0] for k0 in ['piece','pieceIndex','row','cell','center','half','rot','paint','group','near','phone','far','clearFAR','clearFARwall','nativeMeshHash','workerViewsOwnerOnly','status','coverByLens']}
  fit.update(priorRow=fit['row'],row=r['row'],design=name,sourceBoxFaces=6,stockTriangles=12,candidateTriangles=len(T),faces=rec,reliefFaces=sum(not g['protected'] for g in rec),recessAreaM2=sum(g.get('recessAreaM2',0) for g in rec),opaqueAreaM2=sum(g.get('areaM2',0) for g in rec),protectedHorizontalTriangles=4,collisionAndNear='unchanged: candidate only; do not apply near or collision')
  fits.append(fit);scene.append(dict(piece=x['piece'],group=x['group'],family=name,center=r['center'],V=(V+np.array(r['center'])).tolist(),T=T.tolist(),M=M.tolist(),colors=[a.tolist() for a in C]))
assert len(fits)==13 and len(models)==7
assert len(set(m['normalizedGeometrySHA256'] for m in models))==7 and len(set(m['SHA256'] for m in models))==7
def jwrite(name,data): (P/name).write_text(json.dumps(data,indent=2)+'\n')
def gzwrite(name,data):
 with gzip.open(P/name,'wt',compresslevel=6) as z:json.dump(data,z,separators=(',',':'))
gzwrite('placements.json.gz',fits)
gzwrite('candidate-scene.json.gz',scene)
jwrite('representatives.json',models)
jwrite('fit-receipt.json',dict(source=D['receipt']['sourceCommit'],release=D['receipt']['releaseSha256'],queueSourceSHA256=hashlib.sha256(Q.read_bytes()).hexdigest(),distinctGLBs=len(models),exactNativeRows=len(fits),distinctStableIds=len(set(x['piece'] for x in fits)),recessAreaM2=sum(x['recessAreaM2'] for x in fits),opaqueAreaM2=sum(x['opaqueAreaM2'] for x in fits),reliefFaces=sum(x['reliefFaces'] for x in fits),recessCount=sum(len(face.get('pockets',[])) for x in fits for face in x['faces']),stockTriangles=sum(x['stockTriangles'] for x in fits),candidateTriangles=sum(x['candidateTriangles'] for x in fits),readyFARsamples=sum(x['clearFARwall'] for x in fits),windowOwners=0,notes='Preceding queue nonoverlap exact key and source mesh hash; worker and boundary reconciliation separately. Does not mean installed.'))
print(json.load(open(P/'fit-receipt.json')))
