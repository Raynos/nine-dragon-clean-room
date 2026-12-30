"""Existing group283 envelope-contained render-only structural reprofile; only exact native source rows, no new objects or collision changes."""
import sys,json,gzip,pathlib,math,collections,hashlib,struct, itertools
import numpy as np
pub=pathlib.Path(sys.argv[1]);reg=pathlib.Path(sys.argv[2]);work=pathlib.Path(sys.argv[3]);work.mkdir(exist_ok=True,parents=True)
srcpub=pub;lean='--lean' in sys.argv;
if lean:pub=pub/'lean';pub.mkdir(exist_ok=True);work=work/'lean';work.mkdir(exist_ok=True)
d=json.load(gzip.open(srcpub/'source-native-group283.json.gz')); pieces={str(p['id']):p for p in d['group']}; rows=d['rows']
owned=set(); nViews=0; nFaces=0
for p in sorted(reg.glob('view-addresses-*.json.gz')):
 for cell in json.load(gzip.open(p)):
  for x in cell['rows']:
   ids=[str(o[1]) for o in x['o'] if str(o[0])=='283']
   if ids and x['v']:owned.update(ids);nViews+=len(x['v']);nFaces+=1
assert len(owned)==12 and nViews==537 and nFaces==39
srcShot=json.load(gzip.open(sys.argv[4]))
hits=next(x for x in srcShot['results'] if x['id']=='golden/train-bridge')['ranked']
sampleKeys={(str(q['piece']['id']),x['cell']):x['n'] for q in hits if str((q.get('piece') or {}).get('group'))=='283' for x in q['rows']}
assert sum(sampleKeys.values())==297
families=[
 '01-arch-folded-web',
 '02-hanger-collar-spine',
 '03-road-fascia-channel',
 '04-bearing-cast-cap',
 '05-deck-coffer-soffit']
descriptions=[
 'Double steel arch: broad folded steel web with four-layer rolled lip and recessed facet field. Original four perimeter edges and end connections retained.',
 'Continuous vertical or diagonal hanger: channel inset and repeated large external collar plates inside stock bar envelope; no opening.',
 'Existing roadway box girder: three-stage stepped web and longitudinal raised center course; preserve upper bearing/road surface.',
 'Existing transfer and bearing castings: tapered solid shoulder pockets, broad outer collar and inset faceted core; upper bearing face exact.',
 'Existing deck slab: two-axis recessed solid underside coffers, exact original roof/walking plane and fascia retained.'
]
def family(r):
 key=str(r['piece']);p=pieces[key];paint=r['paint'];h=np.array(r['half'])*2
 if key in owned or paint is None or paint.get('pitch') is not None or paint.get('board') or paint.get('as')==80 or r['hull'] is not None or r['inside'] or r['was'] is not None or not r['far'] or not r['phone']:return None
 if p['shape']=='bar' and paint['as']==38 and h[0]>6 and h[1]>3:return 0
 if p['shape']=='bar' and paint['as']==19 and h[0]>7 and min(h[1:])>=1.15:return 1
 if p['shape']=='box' and paint['as']==19 and max(h[0],h[2])>=6 and h[1]>=1.1 and (max(h[0],h[2])>=2.2*min(h[0],h[2]) or h[1]<=2.2):return 2
 if p['shape']=='box' and paint['as']==19 and min(h[0],h[2])>=2.3 and h[1]>=1.8:return 3
 if p['shape']=='box' and paint['as']==18 and p['kind']=='slab' and min(h[0],h[2])>=4.5:return 4
 return None
def srgb(n):return np.array([((n>>k)&255)/255 for k in [16,8,0]],float)**2.2
def basergb(r):return srgb(d['palette'][r['paint']['tint']])
def colors(r,fam):
 base=basergb(r)
 # Coherent native steel palette, broad lighter steel edge/dark oxide/rust shade.
 # Literal linear RGB, not native packed shader parameters; only rendering candidate materials.
 if fam==0: return [base,base*.88+np.array([.018,.025,.032]),base*.39+np.array([.016,.027,.031]),base*.57+np.array([.075,.055,.023]),base*1.13]
 if fam in (1,2,3):return [base,base*1.22+np.array([.045,.01,.004]),base*.44+np.array([.009,.020,.023]),base*.82+np.array([.038,.018,.009]),base*1.37+np.array([.022,.018,.012])]
 return [base,base*1.06+np.array([.01,.02,.028]),base*.45+np.array([.01,.016,.023]),base*.72+np.array([.018,.017,.014]),base*1.14]
FACES=[(0,1,2,3),(4,5,6,7),(8,9,10,11),(12,13,14,15),(16,17,18,19),(20,21,22,23)]
def quatmat(q):
 x,y,z,w=[q[a] for a in 'xyzw']
 return np.array([[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],[2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],[2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]])
def build(r,fam):
 stock=np.asarray(r['nativeMesh']['pos']).reshape(24,3)
 # Common six outward faces from native Cells.joinMesh retain original 24 xyz values.
 V=[];T=[];M=[];faceReceipts=[];frameEdges=0;topKept=0
 pal=colors(r,fam)
 def tri(a,b,c,mat):
  n=np.cross(b-a,c-a);area=np.linalg.norm(n)*.5
  assert area>1e-7,(r['piece'],fam,a,b,c)
  k=len(V);V.extend([a,b,c]);T.append([k,k+1,k+2]);M.append(mat)
 def poly(v,mat):
  for i in range(1,len(v)-1):tri(np.asarray(v[0]),np.asarray(v[i]),np.asarray(v[i+1]),mat)
 for face,q in enumerate(FACES):
  P=stock[list(q)]
  n=np.cross(P[1]-P[0],P[2]-P[0]);n=n/np.linalg.norm(n)
  original=P.copy()
  # Pick broad structural faces only; no deck top, no lower route/egress plane modification.
  axis=face//2; dims=np.array(r['half'])*2
  act=False
  if fam==0:act=axis==2 and abs(n[1])<.45
  elif fam==1:act=axis in (1,2) and abs(n[1])<.35
  elif fam==2:
   long=0 if dims[0]>=dims[2] else 2
   act=axis in (0,2) and axis!=long and abs(n[1])<.1
  elif fam==3:act=axis in (0,2) and abs(n[1])<.1
  elif fam==4:act=face==3 and n[1]<-.95
  if n[1]>.4:act=False;topKept+=1
  if not act:poly(P,0);continue
  # rotate quad cyclically so first edge U is longer dimension; winding unchanged
  if np.linalg.norm(P[1]-P[0]) < np.linalg.norm(P[3]-P[0]):P=np.roll(P,-1,axis=0)
  Lu=np.linalg.norm(P[1]-P[0]);Lv=np.linalg.norm(P[3]-P[0])
  if min(Lu,Lv)<.75:poly(original,0);continue
  u=P[1]-P[0];v=P[3]-P[0]
  # Each face remains strictly inside stock OBB, all four boundary lines exact.
  assert np.linalg.norm(P[0]+u+v-P[2])<.001
  def xyz(q):
   a,b,z=q
   return (P[0]*(1-a)*(1-b)+P[1]*a*(1-b)+P[2]*a*b+P[3]*(1-a)*b)-n*z
  def uvpoly(a,mat):poly([xyz(q) for q in a],mat)
  def rect(a,b,c,d,z):return [(a,b,z),(c,b,z),(c,d,z),(a,d,z)]
  # Full original boundary preserved. Inside margin generous enough to isolate neighboring face recess.
  if fam==0:
   margin=max(.30,min(Lv*.12,.66)); nu=max(1,min(4,round(Lu/4.8)));nv=1; depth=min(.37,Lv*.085,dims[axis]*.10)
  elif fam==1:
   margin=max(.12,min(Lv*.17,.27));nu=max(1,min(5,round(Lu/13)));nv=1;depth=min(.16,Lv*.105,dims[axis]*.07)
  elif fam==2:
   margin=max(.14,min(Lv*.16,.32));nu=max(1,min(4,round(Lu/7)));nv=1;depth=min(.19,Lv*.13,dims[axis]*.07)
  elif fam==3:
   margin=max(.19,min(Lv*.15,.43));nu=1;nv=1;depth=min(.26,Lv*.11,dims[axis]*.065)
  else:
   margin=max(.42,min(Lv*.12,.8));nu=max(1,min(4,round(Lu/5.5)));nv=max(1,min(2,round(Lv/5)));depth=min(.12,dims[axis]*.18)
  if lean:nu=min(nu,2);nv=1;depth*=.64
  mu=min(.23,margin/Lu);mv=min(.23,margin/Lv)
  U=np.linspace(mu,1-mu,nu+1); W=np.linspace(mv,1-mv,nv+1)
  # Outer-to-inner perimeter strips triangulated from outer corner then all border samples;
  # same vertices are used by internal bay cells. No cracks and no added edge points on stock boundary.
  outer=rect(0,0,1,1,0)
  bottom=[(a,W[0],0) for a in reversed(U)];right=[(U[-1],b,0) for b in reversed(W)]
  top=[(a,W[-1],0) for a in U];left=[(U[0],b,0) for b in W]
  for i,seg in enumerate([bottom,right,top,left]):uvpoly([outer[i],outer[(i+1)%4],*seg],1)
  def ringjoin(A,B,m):
   for j in range(4):uvpoly([A[j],A[(j+1)%4],B[(j+1)%4],B[j]],m)
  for i in range(nu):
   for j in range(nv):
    a,c=U[i],U[i+1];b,e=W[j],W[j+1];w=c-a;h=e-b
    A=rect(a,b,c,e,0)
    if lean:
     # Lower-cost structural variant. Same perimeter, large material/core region;
     # single inward bevel with no tiny intermediate rib strips. Keep topology
     # meaningfully distinct by face selection, profile shape and bay layout.
     if fam==0:
      B=rect(a+w*.16,b+h*.18,c-w*.16,e-h*.18,depth)
      ringjoin(A,B,1);center=((a+c)/2,(b+e)/2,depth*.48)
      for k in range(4):uvpoly([B[k],B[(k+1)%4],center],3 if k in (0,3) else 2)
     elif fam==1:
      B=rect(a+w*.09,b+h*.29,c-w*.09,e-h*.29,depth);ringjoin(A,B,4);uvpoly(B,2)
     elif fam==2:
      B=rect(a+w*.10,b+h*.365,c-w*.10,e-h*.365,depth);ringjoin(A,B,1);uvpoly(B,3)
     elif fam==3:
      B=[(a+w*.22,b+h*.22,depth),(c-w*.22,b+h*.22,depth),(c-w*.12,e-h*.19,depth*.36),(a+w*.12,e-h*.19,depth*.36)]
      ringjoin(A,B,2);center=((a+c)/2,b+h*.49,depth*.65)
      for k in range(4):uvpoly([B[k],B[(k+1)%4],center],3 if k<2 else 1)
     else:
      B=rect(a+w*.13,b+h*.13,c-w*.13,e-h*.13,depth);ringjoin(A,B,1);uvpoly(B,3)
     continue
    if fam==0:
     B=rect(a+w*.09,b+h*.10,c-w*.09,e-h*.10,0)
     C=rect(a+w*.18,b+h*.20,c-w*.18,e-h*.20,depth*.62)
     D=rect(a+w*.24,b+h*.28,c-w*.24,e-h*.28,depth)
     ringjoin(A,B,1);ringjoin(B,C,4);ringjoin(C,D,2)
     # Folded massive steel web, a shallow central chevron crown completely
     # behind the outer shell, creating directional facet normal and tone.
     center=((a+c)/2,(b+e)/2,depth*.66)
     for k in range(4):uvpoly([D[k],D[(k+1)%4],center],3 if k in (0,3) else 2)
    elif fam==1:
     B=rect(a+w*.045,b+h*.23,c-w*.045,e-h*.23,0)
     C=rect(a+w*.095,b+h*.35,c-w*.095,e-h*.35,depth)
     ringjoin(A,B,4);ringjoin(B,C,1);uvpoly(C,2)
    elif fam==2:
     B=rect(a+w*.045,b+h*.13,c-w*.045,e-h*.13,depth*.30)
     C=rect(a+w*.09,b+h*.23,c-w*.09,e-h*.23,depth)
     ringjoin(A,B,4);ringjoin(B,C,2)
     # Retain a broad horizontal solid raised course behind the source face,
     # tapered to the dark perimeter; not an extra opening or silhouette.
     D=rect(a+w*.13,b+h*.405,c-w*.13,e-h*.405,depth*.20)
     ringjoin(C,D,3);uvpoly(D,4)
    elif fam==3:
     B=rect(a+w*.06,b+h*.10,c-w*.06,e-h*.10,0)
     # Shoulder taper trapezoid, narrower bottom, broad crown
     C=[(a+w*.23,b+h*.24,depth*.80),(c-w*.23,b+h*.24,depth*.80),(c-w*.13,e-h*.22,depth*.36),(a+w*.13,e-h*.22,depth*.36)]
     ringjoin(A,B,4);ringjoin(B,C,2)
     center=((a+c)/2,b+h*.51,depth)
     for k in range(4):uvpoly([C[k],C[(k+1)%4],center],3 if k<2 else 1)
    else:
     B=rect(a+w*.09,b+h*.09,c-w*.09,e-h*.09,0)
     C=rect(a+w*.18,b+h*.20,c-w*.18,e-h*.20,depth)
     ringjoin(A,B,1);ringjoin(B,C,2);uvpoly(C,3)
  faceReceipts.append({'face':face,'normal':n.tolist(),'lengths':[float(Lu),float(Lv)],'bays':nu*nv,'recessMaxM':float(depth),'sourceAreaM2':float(Lu*Lv),'stockCorners':original.tolist()})
 # Local exact OBB fit using current source rotation/half/center. All triangles lie in convex source OBB.
 ar=np.asarray(V);triangles=np.asarray(T)
 local=(ar-np.asarray(r['center']))@quatmat(r['rot'])
 err=float(np.max(np.abs(local)-np.asarray(r['half'])))
 assert err<.00015,(r['piece'],r['row'],err)
 assert faceReceipts
 # Weld via rounded coordinates in OBB (float native corners at hundreds of meters).
 # Intra-face points must form closed manifold; fascia profile may split vertical
 # side edges of C; geometrically coincident T-junctions handled before export.
 def manifold(verts,idx):
  vu={}; vi=[]
  for t in verts:
   k=tuple(np.round(t,5));vi.append(vu.setdefault(k,len(vu)))
  counts=collections.Counter(tuple(sorted((vi[a],vi[b]))) for q in idx for a,b in zip(q,np.roll(q,-1)))
  if any(v!=2 for v in counts.values()):
   points={i:k for k,i in vu.items()}; print("bad_edges",[(points[a],points[b]) for (a,b),n in counts.items() if n!=2][:12])
  return counts
 # Original rect triangle winding and all outward normals from native source; depth
 # only toward interior. For every upward native face coordinates/indices unchanged.
 # Compute T-junction splitting below if family2. 
 # Validate normals & orientation, edges; native coords float rounding may vary on arithmetic.
 counts=manifold(ar,triangles); bad=sum(v!=2 for v in counts.values())
 assert bad==0,(r['row'],r['piece'],fam,bad,collections.Counter(counts.values()))
 # Signed volume positive and within original box envelope ± numeric rounding.
 verts=ar[triangles];vol=np.sum(np.einsum('ij,ij->i',verts[:,0]-r['center'],np.cross(verts[:,1]-r['center'],verts[:,2]-r['center'])))/6
 stockVol=8*np.prod(r['half']);assert stockVol*.78 <=vol<=stockVol*1.00015,(r['piece'],vol,stockVol)
 return ar,np.asarray(T),np.asarray(M),faceReceipts,err,float(vol/stockVol),topKept
# Choose eligible rows; compile all and collect exact source proof (hits map is prior source frame)
fits=[]; representative={}; famCount=collections.Counter(); allV=[];allC=[];allI=[];allTag=[];stockV=[];stockC=[];stockI=[]
vc=0; sc=0
for r in rows:
 fam=family(r)
 if fam is None:continue
 try:ar,ix,mi,fr,err,vfrac,top=build(r,fam)
 except AssertionError as e:
  print('FAILED',r['piece'],r['row'],r['cell'],e); raise
 assert ar.shape[1]==3 and len(ix)==len(mi)
 pal=colors(r,fam); cs=np.array([np.r_[pal[m],1] for m in mi for _ in range(3)])
 assert len(cs)==len(ar)
 key=[str(r['piece']),r['cell']];hits=sampleKeys.get(tuple(key),0)
 rec=dict(design=families[fam],row=r['row'],piece=r['piece'],pieceIndex=r['pieceIndex'],group=r['group'],cell=r['cell'],center=r['center'],half=r['half'],rot=r['rot'],paint=r['paint'],nativeHash=r['nativeHash'],sourceEnvelopeMaxOverrunM=err,stockVolumeRetainedFraction=vfrac,upwardFacesExact=top,stockTriangles=12,candidateTriangles=len(ix),candidateVertices=len(ar),priorSourceRayHits=hits,faces=fr)
 fits.append(rec);famCount[fam]+=1
 if fam not in representative or hits>representative[fam][0]:representative[fam]=(hits,r,ar,ix,mi,pal,rec)
 allV.append(ar);allC.append(cs);allI.append(ix+vc);allTag.extend([fam+1]*len(ix));vc+=len(ar)
 sv=np.asarray(r['nativeMesh']['pos']).reshape(24,3);si=np.asarray(r['nativeMesh']['idx']).reshape(-1,3)
 stockV.append(sv);stockI.append(si+sc);stockC.append(np.tile(np.r_[basergb(r),1],(len(sv),1)));sc+=len(sv)
assert len(representative)==5
def arr(a,typ,name):np.asarray(a,dtype=typ).tofile(work/name)
for name,V,C,I in [('stock-target',stockV,stockC,stockI),('candidate',allV,allC,allI)]:
 arr(np.concatenate(V),'float32',name+'-pos.bin');arr(np.concatenate(C),'float32',name+'-rgba.bin');arr(np.concatenate(I),'uint32',name+'-idx.bin')
arr(allTag,'uint8','candidate-tags.bin')
write=lambda path,o:path.write_text(json.dumps(o,indent=2)+'\n')
def gz(path,o):
 path.write_bytes(gzip.compress(json.dumps(o,separators=(',',':')).encode(),compresslevel=6,mtime=0))
gz(pub/'placements.json.gz',fits)
scene={'scope':'source-native exact-world render-only replacement geometry, not installed','positions':np.concatenate(allV).astype('float32').ravel().tolist(),'indices':np.concatenate(allI).ravel().tolist(),'linearColors':np.concatenate(allC).astype('float32').ravel().tolist(),'triangleFamily':allTag}
gz(pub/'candidate-scene.json.gz',scene)
# Each GLB is a verified representative from an actual source row. Local source OBB axes, centered.
# Flat PBR materials and normals per triangle (only indexed vertices in each primitive).
def export_glb(path,r,V,T,M,pal):
 q=quatmat(r['rot']);local=((V-r['center'])@q).astype('<f4')
 gl={'asset':{'version':'2.0','generator':'Nine Dragon group283 source-bound mesh'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':path.stem}],'meshes':[{'primitives':[]}],'materials':[],'bufferViews':[],'accessors':[],'buffers':[]};blob=bytearray()
 def accessor(a,kind,ctype,target):
  a=np.asarray(a);pad=(-len(blob))%4;blob.extend(b'\0'*pad);offset=len(blob);raw=a.tobytes();blob.extend(raw);bv=len(gl['bufferViews']);gl['bufferViews'].append(dict(buffer=0,byteOffset=offset,byteLength=len(raw),target=target));rec=dict(bufferView=bv,componentType=ctype,count=len(a),type=kind)
  if kind=='VEC3' and target==34962:rec.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  i=len(gl['accessors']);gl['accessors'].append(rec);return i
 for m in sorted(set(map(int,M))):
  tri=local[T[M==m]];N=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);N=N/np.linalg.norm(N,axis=1)[:,None];P=tri.reshape(-1,3)
  a=accessor(P,'VEC3',5126,34962);b=accessor(np.repeat(N,3,axis=0).astype('<f4'),'VEC3',5126,34962);c=accessor(np.arange(len(P),dtype='<u4'),'SCALAR',5125,34963)
  gl['meshes'][0]['primitives'].append({'attributes':{'POSITION':a,'NORMAL':b},'indices':c,'material':len(gl['materials'])})
  gl['materials'].append({'name':['stock edge','rolled steel','oxide shadow','core plate','highlighted collar'][m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[np.clip(pal[m],0,1),1].tolist(),'roughnessFactor':.68 if m==2 else .51,'metallicFactor':.65 if m!=2 else .48}})
 pad=(-len(blob))%4;blob.extend(b'\0'*pad);gl['buffers'].append({'byteLength':len(blob)})
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()
representatives=[]
for f,(h,r,V,T,M,pal,rec) in sorted(representative.items()):
 path=pub/(families[f]+'.glb');sha=export_glb(path,r,V,T,M,pal)
 norm=np.round(((V-r['center'])@quatmat(r['rot']))/np.asarray(r['half']),5)
 representatives.append(dict(id=families[f],file=path.name,description=descriptions[f],sha256=sha,normalizedGeometrySHA256=hashlib.sha256(norm.tobytes()).hexdigest(),piece=r['piece'],row=r['row'],cell=r['cell'],candidateTriangles=len(T),half=r['half'],priorSourceRayHits=h))
assert len(set(x['normalizedGeometrySHA256'] for x in representatives))==5
write(pub/'representatives.json',representatives)
stockH=sum(r['priorSourceRayHits'] for r in fits)
receipt=dict(variant='lean-inset' if lean else 'full-relief',sourceCommit=d['receipt']['sourceCommit'],releaseSHA256=d['receipt']['releaseSha256'],sourceGroup=283,sourcePieces=len(pieces),sourceFragments=len(rows),sourceFarAndPhoneRows=sum(r['far'] and r['phone'] for r in rows),registeredViewOwners=len(owned),registeredClosedViews=nViews,registeredFaces=nFaces,protectedOwners=sorted(owned),protectedPaint80Rows=sum(r['paint']['as']==80 for r in rows),targetPlacements=len(fits),targetUniqueSourcePieces=len(set(r['piece'] for r in fits)),families={families[k]:sum(r['design']==families[k] for r in fits) for k in range(5)},priorStockSourceRayHitsOfFittedRows=stockH,priorStockSourceRayHitsGroup=297,stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=sum(r['candidateVertices'] for r in fits),stockVerticesReplacement=24*len(fits),conservativeNativeUnpaddedAddedBytes=(sum(r['candidateVertices'] for r in fits)-24*len(fits))*20+(sum(r['candidateTriangles'] for r in fits)-12*len(fits))*12,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),minVolumeFraction=min(r['stockVolumeRetainedFraction'] for r in fits),allCandidateClosedManifold=True,unchangedNativeUpwardFaces=sum(r['upwardFacesExact'] for r in fits),apertureOwnerIntersection=sorted(set(r['piece'] for r in fits)&owned),scope='Geometry only. OBB-contained, exact source face perimeter and top maintained, source collision and navigation untouched, every registered closed-view owner and paint80 excluded. No live integration or runtime allocation proof.')
assert not receipt['apertureOwnerIntersection']
write(pub/'fit-receipt.json',receipt)
print(json.dumps(receipt,indent=2))
