"""Nine Dragon native lattice-tagged FAR truss conversion. No new crossing; all fits exact source owner.
Full original model is clipped to every source cell fragment rather than designing independently."""
import sys,json,gzip,pathlib,math,collections,hashlib,struct
import numpy as np
P=pathlib.Path(sys.argv[1]); W=pathlib.Path(sys.argv[2]); REG=pathlib.Path(sys.argv[3]); RANK=pathlib.Path(sys.argv[4])
W.mkdir(exist_ok=True,parents=True)
D=json.load(gzip.open(P/'source-native-major.json.gz'))
GROUPS=['201','187','6833','17','18']
FAMILIES=['01-warren-deck-truss','02-pratt-through-girder','03-vierendeel-service-frame','04-double-cross-lattice','05-k-braced-transfer-span']
DESC=['Warren alternating triangulated web and deep deck chord; broad repeated triangles on stock 61.8m span.',
'Pratt inward diagonals, intermediate upright compression posts and deep top/bottom chords along the existing 73.4m span.',
'Vierendeel portal system with rectangular open apertures and tapered haunch knees, compact 3.8m high existing service frame.',
'Double cross-braced lattice bays and continuous deep edge chords along existing 31.1m broad crossing.',
'K-braced transfer span with two-storey triangular web knees landing midway on vertical posts; existing 34m crossing.']
parts={p['id']:p for p in D['group'] if p['g'] in GROUPS}
rows=[r for r in D['rows'] if str(r['group']) in GROUPS]
assert len(parts)==5 and len(rows)==9
held=[r for r in D['rows'] if str(r['group']) not in GROUPS]
seen=set(); windows=0; faces=0
for f in sorted(REG.glob('view-addresses-*.json.gz')):
 for c in json.load(gzip.open(f)):
  for x in c['rows']:
   if x['v'] and any(str(o[1]) in parts for o in x['o']):
    seen.update(str(o[1]) for o in x['o'] if str(o[1]) in parts);windows+=len(x['v']);faces+=1
assert len(list(REG.glob('view-addresses-*.json.gz')))==22
assert not seen,(seen,windows)
rank=json.load(gzip.open(RANK)); keys={(q['cell'],q['row'],str(q['piece'])):q for q in rank if q['group'] in GROUPS}
def matrix(p):
 a=p['yaw']*math.pi/180;c=math.cos(a);s=math.sin(a)
 return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def srgb(n):return np.array([((n>>k)&255)/255 for k in [16,8,0]],float)**2.2
def matcolors(p):
 base=srgb(D['palette'][p['look']['tint']])
 return [base,base*.61+np.array([.04,.035,.024]),base*.87+np.array([.087,.06,.038]),base*.45+np.array([.024,.028,.032]),base*.88+np.array([.025,.033,.029])]
# Polygon functions: all members are convex extruded beam sections; clip only xy polygon,
# then interval in z. CCW polygon required. Render member overlaps only within solid joint zones.
def rect(x0,y0,x1,y1):return np.array([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],float)
def beam(x0,y0,x1,y1,w):
 v=np.array([x1-x0,y1-y0]);v=v/np.linalg.norm(v);n=np.array([-v[1],v[0]])*w/2
 return np.array([np.array([x0,y0])-n,np.array([x1,y1])-n,np.array([x1,y1])+n,np.array([x0,y0])+n])
def clip(poly,axis,lim,sign):
 out=[]
 for a,b in zip(poly,np.roll(poly,-1,axis=0)):
  da=(a[axis]-lim)*sign; db=(b[axis]-lim)*sign
  if da>=-1e-12:out.append(a)
  if (da>0 and db<0) or (da<0 and db>0):
   out.append(a+(b-a)*da/(da-db))
 return np.array(out)
def design(p):
 f=GROUPS.index(p['g']); L,H,W=p['size'];x=L/2;y=H/2;z=W/2
 deck=max(.28,H*.11); chord=max(.25,H*.09); web=max(.20,H*.065); zweb=max(.20,min(W*.13,.48))
 # A continuous deck preserves exact stock upper plane. Bottom longitudinal chords
 # at the original envelope sides retain full extents with an open central underside.
 elems=[]
 def add(poly,z0,z1,m,name):
  # Layer beams, flanges, plates on deliberately distinct depth planes. Overlap at
  # a physical joint remains but no equal-depth broad differently coloured surfaces.
  if name not in ('full continuous deck','transverse floor beam','lower box chord'):
   off={'edge fascia flange':.012,'end post':.025,'Warren alternating diagonal':.052,'Pratt compression post':.028,
        'Pratt inward tension diagonal':.052,'Vierendeel wide portal':.042,'upper haunch':.018,'lower haunch':.018,
        'cross lattice diagonal':.052,'cross lattice counter-diagonal':.065,'lattice upright':.028,
        'K compression column':.027,'K upper brace':.052,'K lower brace':.065,'connection plate':.007}[name]
   z0+=off;z1-=off*.63
  elems.append((np.array(poly,float),z0,z1,m,name))
 add(rect(-x,y-deck,x,y),-z,z,0,'full continuous deck')
 for s in [-1,1]:
  z0,z1=(-z,-z+zweb) if s==-1 else (z-zweb,z)
  add(rect(-x,-y,x,-y+chord),z0,z1,1,'lower box chord')
  add(rect(-x,y-deck-web*.65,x,y-deck),z0,z1,2,'edge fascia flange')
  # Same full original station coordinates for all fragments.
  n=[10,12,13,6,8][f]; edges=np.linspace(-x+web*.6,x-web*.6,n+1)
  low=-y+chord*.68; high=y-deck-web*.3; mid=(low+high)/2
  # End posts at physical boundary, face remains open elsewhere.
  for a in [edges[0],edges[-1]]:
   add(rect(a-web*.6,low,a+web*.6,high+web*.4),z0,z1,2,'end post')
  for i,(a,b) in enumerate(zip(edges[:-1],edges[1:])):
   if f==0:
    v=beam(a,low,b,high,web) if i%2==0 else beam(a,high,b,low,web)
    add(v,z0,z1,1,'Warren alternating diagonal')
   elif f==1:
    if i>0:add(rect(a-web*.45,low,a+web*.45,high),z0,z1,2,'Pratt compression post')
    v=beam(a,high,b,low,web) if i<n/2 else beam(a,low,b,high,web)
    add(v,z0,z1,1,'Pratt inward tension diagonal')
   elif f==2:
    ww=web*1.48
    if i>0:add(rect(a-ww/2,low,a+ww/2,high),z0,z1,1,'Vierendeel wide portal')
    # 4 short knee haunches: keep large open rectangular aperture.
    t=min((b-a)*.20,(high-low)*.18)
    for X,sg in [(a,1),(b,-1)]:
     add(np.array([[X,high],[X+sg*t,high],[X,high-t]])[::(-1 if sg<0 else 1)],z0,z1,2,'upper haunch')
     add(np.array([[X,low],[X,low+t],[X+sg*t,low]])[::(-1 if sg<0 else 1)],z0,z1,2,'lower haunch')
   elif f==3:
    add(beam(a,low,b,high,web*.82),z0,z1,1,'cross lattice diagonal')
    # Cross member occupies a slightly inward depth lane; avoids co-planar diagonal surfaces.
    zc0,zc1=(z0+zweb*.30,z1+zweb*.30) if s<0 else (z0-zweb*.30,z1-zweb*.30)
    add(beam(a,high,b,low,web*.82),zc0,zc1,4,'cross lattice counter-diagonal')
    if i>0:add(rect(a-web*.43,low,a+web*.43,high),z0,z1,2,'lattice upright')
   else:
    if i>0:add(rect(a-web*.52,low,a+web*.52,high),z0,z1,2,'K compression column')
    add(beam(a,mid,b,high,web*.94),z0,z1,1,'K upper brace')
    add(beam(a,mid,b,low,web*.94),z0,z1,1,'K lower brace')
  # Nodes reinforced by small but distance-legible flange plates at repeating main stations.
  for i,a in enumerate(edges):
   for yy in [low,high]:
    sz=web*.7
    add(rect(a-sz,yy-sz*.65,a+sz,yy+sz*.65),z0,z1,2,'connection plate')
 # Full width floor beams across at bay stations, no opaque web closure.
 for a in edges:
  add(rect(a-web*.44,-y,a+web*.44,-y+chord*1.18),-z,z,3,'transverse floor beam')
 # Cross-framework is physically connected to deck/chords without any added volume outside stock original.
 return elems
def mesh(p,lo,hi,elems):
 V=[];T=[];M=[]; member=[]
 def tri(a,b,c,m):
  n=np.cross(b-a,c-a)
  if np.linalg.norm(n)<1e-10:return
  k=len(V);V.extend([a,b,c]);T.append([k,k+1,k+2]);M.append(m)
 def poly(v,m):
  for j in range(1,len(v)-1):tri(v[0],v[j],v[j+1],m)
 for obj,(q,a,b,m,name) in enumerate(elems):
  if len(q)<3:continue
  # normalize winding, independent of shape constructor
  area=np.sum(q[:,0]*np.roll(q[:,1],-1)-q[:,1]*np.roll(q[:,0],-1))
  if area<0:q=q[::-1]
  for ax in range(2):
   q=clip(q,ax,lo[ax],1)
   if len(q)<3:break
   q=clip(q,ax,hi[ax],-1)
   if len(q)<3:break
  a=max(a,lo[2]);b=min(b,hi[2])
  if len(q)<3 or b-a<1e-7:continue
  # remove duplicate corners produced by clipping
  ps=[]
  for c in q:
   if not ps or np.linalg.norm(c-ps[-1])>1e-9:ps.append(c)
  if len(ps)>2 and np.linalg.norm(ps[0]-ps[-1])<1e-9:ps.pop()
  q=np.asarray(ps)
  if len(q)<3:continue
  cnt=len(T); p0=np.column_stack([q,np.full(len(q),a)]);p1=np.column_stack([q,np.full(len(q),b)])
  poly(p0[::-1],m);poly(p1,m)
  for j in range(len(q)):
   k=(j+1)%len(q);poly(np.array([p0[j],p0[k],p1[k],p1[j]]),m)
  if len(T)>cnt:member.append({'kind':name,'triangles':len(T)-cnt,'sourceIndex':obj})
 V=np.asarray(V);T=np.asarray(T);M=np.asarray(M)
 assert len(V) and np.max(np.maximum(lo-V,V-hi))<1e-6
 return V,T,M,member
# Export GLBs by primitive, no redundant material variants.
def export(path,p,V,T,M,mat):
 gl={'asset':{'version':'2.0','generator':'Nine Dragon source-bound lattice span'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':path.stem}],'meshes':[{'primitives':[]}],'materials':[],'bufferViews':[],'accessors':[],'buffers':[]};blob=bytearray()
 def acc(a,kind,ctype,target):
  a=np.asarray(a);blob.extend(b'\0'*((-len(blob))%4));off=len(blob);raw=a.tobytes();blob.extend(raw);bv=len(gl['bufferViews']);gl['bufferViews'].append(dict(buffer=0,byteOffset=off,byteLength=len(raw),target=target));r=dict(bufferView=bv,componentType=ctype,count=len(a),type=kind)
  if kind=='VEC3' and target==34962:r.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  i=len(gl['accessors']);gl['accessors'].append(r);return i
 for m in sorted(set(map(int,M))):
  tri=V[T[M==m]];N=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);N/=np.linalg.norm(N,axis=1)[:,None];Q=tri.reshape(-1,3)
  a=acc(Q.astype('<f4'),'VEC3',5126,34962);b=acc(np.repeat(N,3,axis=0).astype('<f4'),'VEC3',5126,34962);c=acc(np.arange(len(Q),dtype='<u4'),'SCALAR',5125,34963)
  gl['meshes'][0]['primitives'].append({'attributes':{'POSITION':a,'NORMAL':b},'indices':c,'material':len(gl['materials'])})
  gl['materials'].append({'name':['deck steel','web steel','splice/flange','underframe','counterbrace'][m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[np.clip(mat[m],0,1),1].tolist(),'roughnessFactor':.62,'metallicFactor':.62}})
 blob.extend(b'\0'*((-len(blob))%4));gl['buffers'].append({'byteLength':len(blob)})
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()
models=[]; fits=[]; allV=[];allT=[];allC=[];allTags=[];stockV=[];stockT=[];stockC=[];stockTags=[];vo=so=0
for p in sorted(parts.values(),key=lambda p:GROUPS.index(p['g'])):
 f=GROUPS.index(p['g']); half=np.array(p['size'])/2;elems=design(p);V,T,M,member=mesh(p,-half,half,elems);mat=matcolors(p);path=P/(FAMILIES[f]+'.glb')
 sha=export(path,p,V,T,M,mat)
 norm=np.round(V/half,5).astype('<f4')
 models.append(dict(id=FAMILIES[f],file=path.name,description=DESC[f],group=p['g'],piece=p['id'],sha256=sha,normalizedGeometrySHA256=hashlib.sha256(norm.tobytes()).hexdigest(),candidateTriangles=len(T),half=half.tolist(),memberPrisms=len(member)))
 q=matrix(p); c=np.array(p['c'])
 pr=[r for r in rows if str(r['piece'])==p['id']]
 for r in pr:
  assert r['far'] and r['phone'] and not r['inside'] and not r['was'] and not r['hull'] and r['paint']['as']==38
  h=np.array(r['half']);rel=(np.array(r['center'])-c)@q;lo=rel-h;hi=rel+h
  assert np.all(lo>=-half-.00001) and np.all(hi<=half+.00001)
  a,b,m,mem=mesh(p,np.maximum(lo,-half),np.minimum(hi,half),elems);world=(a@q.T+c).astype('<f4')
  # Independently check actual native solid corners and stock top deck footprint.
  stock=np.array(r['nativeMesh']['pos']).reshape(24,3).astype('<f4');stockidx=np.array(r['nativeMesh']['idx']).reshape(-1,3)
  loc=(world-c)@q
  assert np.max(np.maximum(lo-loc,loc-hi))<.0001
  stocktop=stock[stock[:,1]>r['center'][1]+h[1]-.001]; candtop=world[world[:,1]>r['center'][1]+h[1]-.001]
  topcorner=max(min(np.linalg.norm(s-candtop,axis=1)) for s in stocktop);assert topcorner<.0001,topcorner
  toparea=sum(np.linalg.norm(np.cross(t[1]-t[0],t[2]-t[0]))*.5 for t in world[b] if np.all(t[:,1]>r['center'][1]+h[1]-.001))
  assert abs(toparea-4*h[0]*h[2])<.005
  colors=np.asarray([np.r_[mat[k],1] for k in m for _ in range(3)])
  k=(r['cell'],r['row'],str(r['piece']));prior=keys[k]['potentialClearFar']
  fit=dict(design=FAMILIES[f],group=p['g'],piece=p['id'],pieceIndex=r['pieceIndex'],row=r['row'],cell=r['cell'],center=r['center'],half=r['half'],rot=r['rot'],paint=r['paint'],nativeHash=r['nativeHash'],stockTriangles=len(stockidx),candidateTriangles=len(b),candidateVertices=len(world),priorSourceRayHits=prior,sourceEnvelopeMaxOverrunM=float(np.max(np.maximum(lo-loc,loc-hi))),maxTopCornerErrorM=float(topcorner),sourceTopAreaM2=float(toparea),stockTopAreaM2=float(4*h[0]*h[2]),memberPrisms=len(mem),clipLocalMin=lo.tolist(),clipLocalMax=hi.tolist())
  fits.append(fit);allV.append(world);allT.append(b+vo);allC.append(colors);allTags.extend([f+1]*len(b));vo+=len(world)
  stockV.append(stock);stockT.append(stockidx+so);stockC.append(np.tile(np.r_[srgb(D['palette'][p['look']['tint']]),1],(len(stock),1)));stockTags.extend([f+1]*len(stockidx));so+=len(stock)
def save(name,V,C,I,tags):
 np.asarray(np.concatenate(V),dtype='<f4').tofile(W/(name+'-pos.bin'));np.asarray(np.concatenate(C),dtype='<f4').tofile(W/(name+'-rgba.bin'));np.asarray(np.concatenate(I),dtype='<u4').tofile(W/(name+'-idx.bin'));np.asarray(tags,dtype='u1').tofile(W/(name+'-tags.bin'))
save('stock-target',stockV,stockC,stockT,stockTags);save('candidate',allV,allC,allT,allTags)
def wr(n,x): (P/n).write_text(json.dumps(x,indent=2)+'\n')
def gz(n,x): (P/n).write_bytes(gzip.compress(json.dumps(x,separators=(',',':')).encode(),mtime=0))
wr('representatives.json',models);gz('placements.json.gz',fits)
gz('candidate-scene.json.gz',dict(scope='native exact source groups; render-only FAR proof, not installed',positions=np.concatenate(allV).ravel().tolist(),indices=np.concatenate(allT).ravel().tolist(),linearColors=np.concatenate(allC).ravel().tolist(),triangleFamily=allTags))
rec=dict(sourceCommit=D['receipt']['sourceCommit'],sourceGroups=GROUPS,selectedNativeRows=len(rows),targetUniqueSourcePieces=len(parts),heldGroup185Rows=len(held),sourceWindowAddressShards=22,registeredClosedViews=windows,registeredFaces=faces,sourceApertureOwners=sorted(seen),stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=vo,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),maxTopCornerErrorM=max(r['maxTopCornerErrorM'] for r in fits),sourceTopAreaM2=sum(r['stockTopAreaM2'] for r in fits),candidateTopAreaM2=sum(r['sourceTopAreaM2'] for r in fits),priorSourceSamples=sum(r['priorSourceRayHits'] for r in fits),nativeStockRenderNote='paint 38 far cityWalls is opaque; source mat lattice; candidate removes solid interior render-only, no collision changes',memberOverlapNote='Individual closed convex beam prisms overlap within physical welded joint zones; not a single manifold union, no watertight collision replacement.')
wr('fit-receipt.json',rec);print(json.dumps(rec,indent=2))
