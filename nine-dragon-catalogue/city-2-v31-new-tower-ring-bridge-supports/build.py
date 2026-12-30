"""Closed source-constrained relief shells for existing City2 FAR radial deck, piers and slabs.
No collision, worker-address, near/roof, or live runtime changes. Whole-owner gates only.
"""
import pathlib,sys,gzip,json,hashlib,struct,collections,math
import numpy as np
P=pathlib.Path(sys.argv[1]); W=pathlib.Path(sys.argv[2]); REG=pathlib.Path(sys.argv[3])
D=json.load(gzip.open(P/'source-native.json.gz')); W.mkdir(exist_ok=True,parents=True)

FAMILIES=[
 ('01-radial-crown-coffer','2700','8.882 × 4.5 × 21 m source radial crown, broad cast rim and inset multi-bay wall coffers'),
 ('02-shallow-keyed-spoke','2700','3.6 × 5 × 20.6 m source radial spoke body, sealed tall recess grooves and broad flange side belts'),
 ('03-deep-junction-spoke','2700','4.2 × 5 × 20.6 m original wider radial junction, twin recessed channels separated by integral center ridge'),
 ('04-43m-coursed-bridge-pier','1675','3.2 × 43 × 4 m actual concrete support pier, long vertical inset web and course collars'),
 ('05-cast-drip-fascia-deck','1675','Actual 1.2m bridge slab, recessed casting/drip fascia and under-deck coffers; full upper deck unchanged')]
rowsBy=collections.defaultdict(list)
for r in D['rows']:rowsBy[r['piece']].append(r)
selected=[];held=[];familyBy={}
def guard(r):
 q=r.get('prior')
 return q and r['priorHashMatch'] and q['status']=='ready-opaque-vertical' and q['workerViewsOwnerOnly']==0 and not any(q.get('priorCoverage',{}).values()) and r['far'] and r['phone'] and not any(r[x] for x in ['inside','hull','near','was','skyline']) and r['since'] is None and r['squeezeMax']==0 and q['center']==r['center'] and q['half']==r['half'] and q['rot']==r['rot'] and q['paint']==r['paint']
def qmatrix(r):
 x,y,z,w=[(r.get('rot') or {}).get(k,v) for k,v in [('x',0),('y',0),('z',0),('w',1)]]
 return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
for p in D['group']:
 rr=rowsBy[p['id']]
 # All visible and all unranked siblings held unless each fragment exact and source shape is a whole box.
 if p['shape']!='box' or len(rr)!=1 or not all(guard(r) for r in rr):
  held.extend(rr); continue
 r=rr[0]
 if p['g']=='2700':
  f=0 if p['look']['tint']==62 else (1 if abs(p['size'][0]-3.6)<.01 else 2)
 else:f=4 if p['kind']=='slab' else 3
 assert np.max(np.abs(np.array(p['size'])/2-r['half']))<.0001
 assert np.max(np.abs(np.array(p['c'])-r['center']))<.0001
 familyBy[p['id']]=f;selected.append(r)
print('selected/held',len(selected),len(held),'families',collections.Counter(familyBy.values()))
assert len(selected)==66 and set(familyBy.values())==set(range(5))
# Independent register owner proof; no address/worker fronts on these concrete pieces.
regfiles={};worker=collections.Counter()
for f in sorted(REG.glob('view-addresses-*.json.gz')):
 regfiles[f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
 for c in json.load(gzip.open(f)):
  for r in c['rows']:
   for o in r['o']:
    if str(o[1]) in familyBy:worker[str(o[1])]+=1
assert len(regfiles)==22 and not worker,worker
def srgb(n):return np.array([((n>>k)&255)/255 for k in [16,8,0]],float)**2.2
def colors(r):
 b=srgb(D['palette'][r['paint']['tint']])
 # Same tint family; cast stone, shadowed formwork shell, broad matching lip,
 # dark weathered joint. No paint replacement, illumination, glass or fake windows.
 return np.clip([b,b*.73,b*1.045+np.array([.015,.012,.009]),b*.56+np.array([.013,.011,.009]),b*.87+np.array([.018,.017,.013])],0,1)
# Per-axis continuous relief coordinates in normalized source box space.
# All neighboring boundaries share identical axis coordinate arrays, so the six
# independently tessellated surfaces weld exactly. Edges and full top remain at
# unchanged stock position. No holes or intersecting primitive overlays.
def repeat(n, width=.48, bevel=.15):
 # Structured panel recess with beveled shoulders and narrow original plane joints.
 x=[-1.]; h=[0.]
 for i in range(n):
  a=-1+2*i/n;b=-1+2*(i+1)/n;d=b-a
  for k,v in [(width*.5,0),(width*.5+bevel*.5,1),(1-width*.5-bevel*.5,1),(1-width*.5,0)]:
   x.append(a+d*k);h.append(v)
  x.append(b);h.append(0.)
 return np.array(x),np.array(h)
def custom(x,h):return np.array(x),np.array(h)
def profile(f,h):
 if f==0:
  # Two broad end bays, five longitudinal casting coffers. A wide rim is continuous.
  return [repeat(2,.17,.15),custom([-1,-.76,-.55,.53,.76,1],[0,0,1,1,0,0]),repeat(3,.15,.16)]
 if f==1:
  # One faceted longitudinal pocket, vertical keyed ribs; narrow body retained.
  return [repeat(1,.32,.25),custom([-1,-.76,-.5,.50,.76,1],[0,0,1,1,0,0]),repeat(3,.22,.14)]
 if f==2:
  # Twin-channel cast junction, central ridge is separate topology (not rescale).
  return [repeat(2,.20,.20),custom([-1,-.80,-.54,-.18,0,.18,.54,.80,1],[0,0,1,1,0,1,1,0,0]),repeat(3,.18,.22)]
 if f==3:
  # Long vertical corner flutes. Course collar spacing ~14.3m at actual 43m height.
  return [repeat(1,.30,.25),repeat(3,.20,.16),repeat(1,.30,.25)]
 # Continuous cast drip fascia. Top original. Four shallow deck underside coffer fields.
 return [repeat(2,.22,.16),custom([-1,-.76,-.53,.53,.76,1],[0,0,1,1,0,0]),repeat(3,.22,.16)]
def mesh(r,f):
 h=np.array(r['half'],float);axes=profile(f,h);V=[];T=[];M=[]
 def depth(ax,a,b,i,j):
  if ax==1:return 0. # cap policy handled separately
  # Blend panel recession by two profile fields. Pier depths 0.24m, broad slabs
  # 0.32m. At source edges or rims either factor 0, full source plane.
  da=[.30,.35,.41,.26,.17][f]
  return min(da,h[ax]*.25)*min(axes[a][1][i],axes[b][1][j])
 for ax in [0,1,2]:
  a,b=[j for j in range(3) if j!=ax]
  for sign in [-1,1]:
   offset=len(V);na=len(axes[a][0]);nb=len(axes[b][0]);dep=np.zeros((na,nb))
   for i,u in enumerate(axes[a][0]):
    for j,v in enumerate(axes[b][0]):
     d=(.16*min(axes[a][1][i],axes[b][1][j]) if ax==1 and sign==-1 and f==4 else depth(ax,a,b,i,j));dep[i,j]=d
     p=np.zeros(3);p[ax]=sign*(h[ax]-d);p[a]=u*h[a];p[b]=v*h[b];V.append(p)
   if ax==1 and not (f==4 and sign==-1):
    # Boundary-conforming fan: original flat cap does not need interior grid.
    boundary=[offset+i*nb for i in range(na)]+[offset+(na-1)*nb+j for j in range(1,nb)]+[offset+i*nb+nb-1 for i in range(na-2,-1,-1)]+[offset+j for j in range(nb-2,0,-1)]
    center=np.zeros(3);center[ax]=sign*h[ax];n=len(V);V.append(center)
    for u,v in zip(boundary,boundary[1:]+boundary[:1]):
     if np.cross(V[u]-center,V[v]-center)[ax]*sign<0:u,v=v,u
     T.append([n,u,v]);M.append(0)
    continue
   for i in range(na-1):
    for j in range(nb-1):
     q=[offset+i*nb+j,offset+(i+1)*nb+j,offset+(i+1)*nb+j+1,offset+i*nb+j+1]
     # Flat native top/bottom; material assigned by geometry depths and collar positions.
     depths=dep[i:i+2,j:j+2].reshape(-1)
     if ax==1 and sign>0:m=0
     elif max(depths)<1.e-8:
      # Cast lips/rails: occasional broad edge/collar brighter than recessed cast plate.
      m=2 if i in [0,na-2] or j in [0,nb-2] else 4
     elif min(depths)>1.e-8:m=1
     elif max(depths)-min(depths)>.1:m=3
     else:m=4
     if np.cross(V[q[1]]-V[q[0]],V[q[2]]-V[q[0]])[ax]*sign<0:q=q[::-1]
     T.extend([[q[0],q[1],q[2]],[q[0],q[2],q[3]]]);M.extend([m,m])
 used=np.unique(np.asarray(T).ravel()); remap=np.full(len(V),-1,dtype=np.int64);remap[used]=np.arange(len(used))
 return np.asarray(V)[used],remap[np.asarray(T)].astype(np.uint32),np.array(M,np.uint8)
def export(path,V,T,M,mat):
 gl={'asset':{'version':'2.0','generator':'Nine Dragon exact closed cast facade relief'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':path.stem}],'meshes':[{'primitives':[]}],'materials':[],'bufferViews':[],'accessors':[],'buffers':[]};blob=bytearray()
 def acc(a,kind,ctype,target):
  a=np.asarray(a);blob.extend(b'\0'*((-len(blob))%4));off=len(blob);raw=a.tobytes();blob.extend(raw);bv=len(gl['bufferViews']);gl['bufferViews'].append(dict(buffer=0,byteOffset=off,byteLength=len(raw),target=target));r=dict(bufferView=bv,componentType=ctype,count=len(a),type=kind)
  if kind=='VEC3' and target==34962:r.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  i=len(gl['accessors']);gl['accessors'].append(r);return i
 names=['retained stock upper plane and cast surface','recessed cast panel','cast lip and edge return','deep joint shadow cast face','weathered intermediate panel']
 for m in sorted(set(map(int,M))):
  tri=V[T[M==m]];N=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);assert (np.linalg.norm(N,axis=1)>1e-8).all();N/=np.linalg.norm(N,axis=1)[:,None];Q=tri.reshape(-1,3)
  a=acc(Q.astype('<f4'),'VEC3',5126,34962);b=acc(np.repeat(N,3,axis=0).astype('<f4'),'VEC3',5126,34962);c=acc(np.arange(len(Q),dtype='<u4'),'SCALAR',5125,34963)
  gl['meshes'][0]['primitives'].append({'attributes':{'POSITION':a,'NORMAL':b},'indices':c,'material':len(gl['materials'])})
  gl['materials'].append({'name':names[m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[mat[m],1].tolist(),'roughnessFactor':.91,'metallicFactor':0.}})
 blob.extend(b'\0'*((-len(blob))%4));gl['buffers'].append({'byteLength':len(blob)})
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()
def watertight(V,T):
 V=np.round(V,7);keys={};vid=[]
 for p in V:
  k=tuple(p);i=keys.setdefault(k,len(keys));vid.append(i)
 edges=collections.Counter();orientation=collections.Counter()
 for t in np.array(vid)[T]:
  assert len(set(t))==3
  for a,b in zip(t,np.roll(t,-1)):
   k=tuple(sorted((a,b)));edges[k]+=1;orientation[k]+=1 if a<b else -1
 assert set(edges.values())=={2} and set(orientation.values())=={0},collections.Counter(edges.values())
 return len(keys),len(edges)
# Fit exact native source row local orientation. Source bounds, wall closed
# geometry and top plane projection independent of original city-piece yaw.
models=[];fits=[];allV=[];allT=[];allC=[];allTags=[];stockV=[];stockT=[];stockC=[];stockTags=[];vo=so=0
for r in sorted(selected,key=lambda r:(familyBy[r['piece']],-r['prior']['clearFAR'])):
 f=familyBy[r['piece']];name,group,desc=FAMILIES[f];h=np.array(r['half']);V,T,M=mesh(r,f);welded,edges=watertight(V,T);mat=colors(r)
 if not any(m['id']==name for m in models):
  sha=export(P/(name+'.glb'),V,T,M,mat)
  models.append(dict(id=name,file=name+'.glb',description=desc,group=group,piece=r['piece'],sourceOwners=[q['piece'] for q in selected if familyBy[q['piece']]==f],sha256=sha,normalizedGeometrySHA256=hashlib.sha256(np.round(V/h,6).astype('<f4').tobytes()).hexdigest(),candidateTriangles=len(T),half=h.tolist(),memberPrisms=0,weldedVertices=welded,weldedManifoldEdges=edges))
 q=qmatrix(r);c=np.array(r['center']);world=(V@q.T+c).astype('<f4')
 loc=(world-c)@q;over=float(np.max(np.abs(loc)-h));assert over<.0001
 stock=np.array(r['nativeMesh']['pos']).reshape(24,3).astype('<f4');stockidx=np.array(r['nativeMesh']['idx']).reshape(-1,3)
 stockLocal=(stock-c)@q;assert np.max(abs(stockLocal)-h)<.0001
 topMask=np.all(abs(world[T][:,:,1]-(c[1]+h[1]))<.0001,axis=1)
 top=world[T[topMask]].astype(float);area=float(np.linalg.norm(np.cross(top[:,1]-top[:,0],top[:,2]-top[:,0]),axis=1).sum()/2)
 stockTop=stock[abs(stock[:,1]-(c[1]+h[1]))<.0001];candidateTop=world[abs(world[:,1]-(c[1]+h[1]))<.0001]
 terr=max(min(np.linalg.norm(s-candidateTop,axis=1)) for s in stockTop)
 assert terr<.0001 and abs(area-4*h[0]*h[2])<.005,(r['piece'],terr,area,4*h[0]*h[2])
 # Expand all surface triangle positions and colors consistently per-triangle.
 v=world[T].reshape(-1,3);t=np.arange(len(v),dtype=np.uint32).reshape(-1,3)
 col=np.repeat(np.column_stack((mat[M],np.ones(len(T)))),3,axis=0)
 row=dict(design=name,group=group,piece=r['piece'],pieceIndex=r['pieceIndex'],row=r['row'],cell=r['cell'],center=r['center'],half=r['half'],rot=r['rot'],paint=r['paint'],nativeHash=r['nativeHash'],stockTriangles=len(stockidx),candidateTriangles=len(t),candidateVertices=len(v),priorSourceRayHits=r['prior']['clearFAR'],priorExactRankRow=True,previousRow=r['prior']['row'],previousPieceIndex=r['prior']['pieceIndex'],sourceEnvelopeMaxOverrunM=over,stockEnvelopeMaxOverrunM=float((np.abs(stockLocal)-h).max()),sourceTopPreserved=True,maxTopCornerErrorM=float(terr),sourceTopAreaM2=area,stockTopAreaM2=float(4*h[0]*h[2]),weldedVertices=welded,weldedManifoldEdges=edges,guardByLens=r['guardByLens'],workerViewsOwnerOnly=0)
 fits.append(row);allV.append(v);allT.append(t+vo);allC.append(col);allTags.extend([f+1]*len(t));vo+=len(v)
 stockV.append(stock);stockT.append(stockidx+so);stockC.append(np.tile(np.r_[srgb(D['palette'][r['paint']['tint']]),1],(len(stock),1)));stockTags.extend([f+1]*len(stockidx));so+=len(stock)
def save(name,V,C,I,tags):
 np.asarray(np.concatenate(V),dtype='<f4').tofile(W/(name+'-pos.bin'));np.asarray(np.concatenate(C),dtype='<f4').tofile(W/(name+'-rgba.bin'));np.asarray(np.concatenate(I),dtype='<u4').tofile(W/(name+'-idx.bin'));np.asarray(tags,dtype='u1').tofile(W/(name+'-tags.bin'))
save('stock-target',stockV,stockC,stockT,stockTags);save('candidate',allV,allC,allT,allTags)
def wr(n,x): (P/n).write_text(json.dumps(x,indent=2)+'\n')
def gz(n,x): (P/n).write_bytes(gzip.compress(json.dumps(x,separators=(',',':')).encode(),mtime=0))
wr('representatives.json',models);gz('placements.json.gz',fits)
gz('candidate-scene.json.gz',dict(scope='source-matched exact closed opaque cast FAR candidates only; not installed',positions=np.concatenate(allV).ravel().tolist(),indices=np.concatenate(allT).ravel().tolist(),linearColors=np.concatenate(allC).ravel().tolist(),triangleFamily=allTags))
gz('held-native-rows.json.gz',held)
gz('prior-queue-selected.json.gz',[r['prior'] for r in selected])
rec=dict(sourceCommit=D['receipt']['source'],sourceGroups=['2700','1675'],selectedNativeRows=len(fits),targetUniqueSourcePieces=len(familyBy),uniqueDesigns=len(models),heldNativeRows=len(held),heldOwners=sorted(set(r['piece'] for r in held)),sourceWindowRegisterFileHashes=regfiles,registeredClosedViews=0,priorRankedSourceRows=len(fits),stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=vo,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),maxTopCornerErrorM=max(r['maxTopCornerErrorM'] for r in fits),sourceTopAreaM2=sum(r['stockTopAreaM2'] for r in fits),candidateTopAreaM2=sum(r['sourceTopAreaM2'] for r in fits),priorSourceSamples=sum(r['priorSourceRayHits'] for r in fits),nearRoofCollision='No stock near, roof/top, worker openings, phone or collision modified. Use whole-owner, native near/cover gate for opt-in FAR model only.',topology='Every source-fitted surface welds into a closed 2-manifold with all shared edges oppositely directed; no new apertures.')
wr('fit-receipt.json',rec);print(json.dumps(rec,indent=2))
