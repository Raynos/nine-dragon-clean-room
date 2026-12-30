"""Existing groups8,9,184 envelope-contained render-only structural reprofile; only exact native source rows, no new objects or collision changes."""
import sys,json,gzip,pathlib,math,collections,hashlib,struct, itertools
import numpy as np
pub=pathlib.Path(sys.argv[1]);reg=pathlib.Path(sys.argv[2]);work=pathlib.Path(sys.argv[3]);work.mkdir(exist_ok=True,parents=True)
srcpub=pub;lean='--lean' in sys.argv;
if lean:pub=pub/'lean';pub.mkdir(exist_ok=True);work=work/'lean';work.mkdir(exist_ok=True)
d=json.load(gzip.open(srcpub/'source-native-infra.json.gz')); pieces={str(p['id']):p for p in d['group']}; rows=d['rows']
owned=set();nViews=0;nFaces=0
groups={'8','9','17','18','184'}
for p in sorted(reg.glob('view-addresses-*.json.gz')):
 for cell in json.load(gzip.open(p)):
  for x in cell['rows']:
   ids=[str(o[1]) for o in x['o'] if str(o[0]) in groups]
   if ids and x['v']:owned.update(ids);nViews+=len(x['v']);nFaces+=1
srcShot=json.load(open(sys.argv[4]))
hits=[g for g in srcShot['ranked'] if g['key'].split(':')[-1] in groups]
sampleKeys={(str(x['piece']),x['cell']):x['pixels'] for g in hits for x in g['rows']}
families=[
 '01-inclined-box-beam-splice-web',
 '02-longitudinal-fluted-concrete-pier',
 '03-transverse-transfer-head',
 '04-segmental-concrete-viaduct-column',
 '05-stepped-foundation-plinth']
descriptions=[
 'Actual 63.96m long inclined steel crossing bars: repeating welded splice web plates, broad shadowed central web with rolled outer edge; longitudinal side and underside panels, stock solid and endpoints retained.',
 'Actual group8 concrete piers: tall recessed longitudinal double flutes between integral full-height pilasters, broad plain end bands.',
 'Actual transverse steel crossheads: broad cast shoulder geometry and enclosed tapered channels on long girder sides; original upward and terminal faces unchanged.',
 'Actual group184 concrete viaduct shafts: stacked board-cast receding panel courses and pronounced joint rhythm, continuous solid center.',
 'Existing base/footing blocks: wide offset stepped skirt and solid faceted tapered side faces, preserving stock road and foundation planes.'
]
def family(r):
 key=str(r['piece']);g=str(r['group']);p=pieces[key];paint=r['paint'];h=np.array(r['half'])*2
 if key in owned or paint is None or paint.get('pitch') is not None or paint.get('board') or paint.get('as') not in (16,19) or r['hull'] is not None or r['inside'] or r['was'] is not None or not r['far'] or not r['phone']:return None
 if g=='9' and p['shape']=='bar' and h[0]>60:return 0
 if g=='8' and paint['as']==16 and h[1]>15:return 1
 if paint['as']==19 and p['shape']=='box' and max(h[0],h[2])>=8:return 2
 if g=='184' and paint['as']==16 and h[1]>15:return 3
 if h[1]<4 and p['shape']=='box':return 4
 return None
def srgb(n):return np.array([((n>>k)&255)/255 for k in [16,8,0]],float)**2.2
def basergb(r):return srgb(d['palette'][r['paint']['tint']])
def colors(r,fam):
 base=basergb(r)
 if fam in (0,2): # oxide-rich legacy painted steel with shadowed inset and broad highlight
  return [base,base*.64+np.array([.06,.048,.03]),base*.27+np.array([.012,.022,.024]),base*.65+np.array([.018,.032,.038]),base*1.16+np.array([.047,.02,.007])]
 if fam==1: # aged pale exposed concrete and darker preserved pilaster relief
  return [base,base*.92+np.array([.013,.019,.010]),base*.38+np.array([.028,.035,.025]),base*.6+np.array([.055,.039,.023]),base*1.05+np.array([.032,.025,.013])]
 if fam==3:
  return [base,base*.81+np.array([.038,.038,.019]),base*.32+np.array([.025,.037,.033]),base*.76+np.array([.044,.031,.012]),base*.99+np.array([.035,.029,.014])]
 return [base,base*.88+np.array([.028,.02,.013]),base*.31+np.array([.015,.027,.022]),base*.57+np.array([.057,.041,.025]),base*1.10+np.array([.015,.014,.01])]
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
  if fam==0:act=axis in (1,2) and n[1]<.4
  elif fam in (1,3,4):act=axis in (0,2) and abs(n[1])<.1
  elif fam==2:
   long=0 if dims[0]>=dims[2] else 2
   act=axis in (0,2) and axis!=long and abs(n[1])<.1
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
   margin=.19;nu=max(3,min(12,round(Lu/5.4)));nv=1;depth=min(.29,Lv*.13,dims[axis]*.105)
  elif fam==1:
   margin=.22;nu=1;nv=2;depth=min(.27,Lv*.11,dims[axis]*.09)
  elif fam==2:
   margin=.24;nu=1;nv=1;depth=min(.22,Lv*.10,dims[axis]*.09)
  elif fam==3:
   margin=.26;nu=max(3,min(6,round(Lu/3.6)));nv=1;depth=min(.31,Lv*.12,dims[axis]*.09)
  else:
   margin=.14;nu=max(1,min(2,round(Lu/4.7)));nv=1;depth=min(.20,Lv*.12,dims[axis]*.085)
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
    if fam==0:
     B=rect(a+w*.07,b+h*.12,c-w*.07,e-h*.12,0)
     C=rect(a+w*.13,b+h*.20,c-w*.13,e-h*.20,depth*.7)
     D=rect(a+w*.18,b+h*.28,c-w*.18,e-h*.28,depth)
     ringjoin(A,B,4);ringjoin(B,C,2);ringjoin(C,D,1)
     # Broad uninterrupted inner plate, slight asymmetric rib/crease under each splice.
     center=(a+w*.48,b+h*.48,depth*.70)
     for k in range(4):uvpoly([D[k],D[(k+1)%4],center],3 if k in (0,2) else 1)
    elif fam==1:
     # Two long grooves, solid broad pilasters. U follows long vertical dimension.
     B=rect(a+w*.075,b+h*.09,c-w*.075,e-h*.09,0)
     C=rect(a+w*.105,b+h*.24,c-w*.105,e-h*.24,depth*.90)
     D=rect(a+w*.125,b+h*.36,c-w*.125,e-h*.36,depth)
     ringjoin(A,B,4);ringjoin(B,C,1);ringjoin(C,D,2);uvpoly(D,3)
    elif fam==2:
     # One giant tapered cast web, asymmetric triangular shoulder surfaces.
     B=rect(a+w*.055,b+h*.11,c-w*.055,e-h*.11,0)
     C=[(a+w*.15,b+h*.25,depth),(c-w*.15,b+h*.25,depth),(c-w*.22,e-h*.27,depth*.50),(a+w*.22,e-h*.27,depth*.50)]
     ringjoin(A,B,4);ringjoin(B,C,2)
     mid=((a+c)/2,b+h*.51,depth*.70)
     for k in range(4):uvpoly([C[k],C[(k+1)%4],mid],1 if k%2 else 3)
    elif fam==3:
     # Stacked panel field, tapered joints; no narrow trim counted as model.
     B=rect(a+w*.09,b+h*.13,c-w*.09,e-h*.13,0)
     C=rect(a+w*.20,b+h*.21,c-w*.20,e-h*.21,depth*.55)
     D=rect(a+w*.25,b+h*.27,c-w*.25,e-h*.27,depth)
     ringjoin(A,B,4);ringjoin(B,C,2);ringjoin(C,D,1);uvpoly(D,3)
    else:
     # Plinth tapered skirt: full side asymmetric profile.
     B=rect(a+w*.05,b+h*.08,c-w*.05,e-h*.08,0)
     C=rect(a+w*.11,b+h*.20,c-w*.11,e-h*.20,depth*.48)
     D=rect(a+w*.18,b+h*.32,c-w*.18,e-h*.21,depth)
     ringjoin(A,B,4);ringjoin(B,C,1);ringjoin(C,D,2);uvpoly(D,3)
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
 gl={'asset':{'version':'2.0','generator':'Nine Dragon group8/9/184 source-bound mesh'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':path.stem}],'meshes':[{'primitives':[]}],'materials':[],'bufferViews':[],'accessors':[],'buffers':[]};blob=bytearray()
 def accessor(a,kind,ctype,target):
  a=np.asarray(a);pad=(-len(blob))%4;blob.extend(b'\0'*pad);offset=len(blob);raw=a.tobytes();blob.extend(raw);bv=len(gl['bufferViews']);gl['bufferViews'].append(dict(buffer=0,byteOffset=offset,byteLength=len(raw),target=target));rec=dict(bufferView=bv,componentType=ctype,count=len(a),type=kind)
  if kind=='VEC3' and target==34962:rec.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  i=len(gl['accessors']);gl['accessors'].append(rec);return i
 for m in sorted(set(map(int,M))):
  tri=local[T[M==m]];N=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);N=N/np.linalg.norm(N,axis=1)[:,None];P=tri.reshape(-1,3)
  a=accessor(P,'VEC3',5126,34962);b=accessor(np.repeat(N,3,axis=0).astype('<f4'),'VEC3',5126,34962);c=accessor(np.arange(len(P),dtype='<u4'),'SCALAR',5125,34963)
  gl['meshes'][0]['primitives'].append({'attributes':{'POSITION':a,'NORMAL':b},'indices':c,'material':len(gl['materials'])})
  gl['materials'].append({'name':['stock edge','body','shadow joint','core panel','highlighted edge'][m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[np.clip(pal[m],0,1),1].tolist(),'roughnessFactor':.68 if m==2 else .51,'metallicFactor':(.65 if m!=2 else .48) if r['paint']['as']==19 else .0}})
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
receipt=dict(variant='lean-inset' if lean else 'full-relief',sourceCommit=d['receipt']['sourceCommit'],releaseSHA256=d['receipt']['releaseSha256'],sourceGroups=[8,9,17,18,184],sourcePieces=len(pieces),sourceFragments=len(rows),sourceFarAndPhoneRows=sum(r['far'] and r['phone'] for r in rows),registeredViewOwners=len(owned),registeredClosedViews=nViews,registeredFaces=nFaces,protectedOwners=sorted(owned),protectedPaint80Rows=sum(r['paint']['as']==80 for r in rows),targetPlacements=len(fits),targetUniqueSourcePieces=len(set(r['piece'] for r in fits)),families={families[k]:sum(r['design']==families[k] for r in fits) for k in range(5)},priorStockSourceRayHitsOfFittedRows=stockH,priorStockSourceRayHitsGroup=sum(sampleKeys.values()),stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=sum(r['candidateVertices'] for r in fits),stockVerticesReplacement=24*len(fits),conservativeNativeUnpaddedAddedBytes=(sum(r['candidateVertices'] for r in fits)-24*len(fits))*20+(sum(r['candidateTriangles'] for r in fits)-12*len(fits))*12,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),minVolumeFraction=min(r['stockVolumeRetainedFraction'] for r in fits),allCandidateClosedManifold=True,unchangedNativeUpwardFaces=sum(r['upwardFacesExact'] for r in fits),apertureOwnerIntersection=sorted(set(r['piece'] for r in fits)&owned),scope='Geometry only. OBB-contained, exact source face perimeter and top maintained, source collision and navigation untouched, every registered closed-view owner and paint80 excluded. No live integration or runtime allocation proof.')
assert not receipt['apertureOwnerIntersection']
write(pub/'fit-receipt.json',receipt)
print(json.dumps(receipt,indent=2))
