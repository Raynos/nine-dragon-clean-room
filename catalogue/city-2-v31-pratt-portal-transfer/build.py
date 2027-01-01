"""Five uninstalled structural systems, exact current native source OBBs; not collision geometry."""
import sys,json,gzip,pathlib,math,collections,hashlib,struct
import numpy as np
P=pathlib.Path(sys.argv[1]); W=pathlib.Path(sys.argv[2]); REG=pathlib.Path(sys.argv[3]); ART=pathlib.Path(sys.argv[4]); W.mkdir(exist_ok=True,parents=True)
D=json.load(gzip.open(P/'source-native.json.gz'))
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
  gl['materials'].append({'name':(['deck steel','web steel','splice/flange','underframe','counterbrace'] if p['g'] in ['189'] else ['cast cap','sealed masonry core','edge band','underside rib','bearing detail'])[m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[np.clip(mat[m],0,1),1].tolist(),'roughnessFactor':.62 if p['g'] in ['189'] else .90,'metallicFactor':.62 if p['g'] in ['189'] else .04}})
 blob.extend(b'\0'*((-len(blob))%4));gl['buffers'].append({'byteLength':len(blob)})
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()
def design(p,f):
    W,H,D=p['size'];x,y,z=np.asarray(p['size'],float)/2; elems=[]
    def B(a,b,c,d,u,v,m,name):
        elems.append((rect(a,b,c,d),u,v,m,name))
    def S(a,b,c,d,width,u,v,m,name):
        elems.append((beam(a,b,c,d,width),u,v,m,name))
    # Original source truss is a 23.745 m run. Keep its full top deck and
    # true source bounds. This Pratt cross-braced transfer is independent
    # of the earlier Warren model: full Vierendeel-like rectangular bays,
    # sloping tensile diagonals, end portals, double flange and cross-ties.
    deck=H*.12; footing=H*.10; web=H*.065; face=min(.46,D*.075)
    low=-y+footing*.72;high=y-deck
    nodes=np.linspace(-x+web/2,x-web/2,8)
    B(-x,y-deck,x,y,-z,z,0,'complete exact source deck top')
    for side in (-1,1):
        u,v=(-z,-z+face) if side<0 else (z-face,z)
        B(-x,-y,x,-y+footing,u,v,1,'continuous lower flange')
        B(-x,high-.21,x,high,u,v,2,'upper projecting flange return')
        for i,n in enumerate(nodes):
            wd=web*.62 if i in [0,7] else web*.38
            B(n-wd,low,n+wd,high,u,v,2,'vertical portal upright')
            B(n-web*.85,low-.04,n+web*.85,low+web*.87,u,v,3,'lower bolt seat')
            B(n-web*.85,high-web*.88,n+web*.85,high,u,v,3,'upper bolt seat')
        mid=(len(nodes)-1)/2
        for j,(a,b) in enumerate(zip(nodes[:-1],nodes[1:])):
            # Pratt principal tensile members slope toward center at lower chord.
            if j<mid:S(a,high-web*.6,b,low+web*.6,web,u+.03,v-.03,1,'long descending Pratt member')
            else:S(a,low+web*.6,b,high-web*.6,web,u+.03,v-.03,1,'long ascending Pratt member')
            if j in [0,3,6]:S(a,low+web*.8,b,high-web*.8,web*.55,u+.055,v-.055,4,'secondary end wind brace')
        # Additional horizontal chord is below central openings.
        B(-x,-y+footing*.15,x,-y+footing*.29,u-.0,v,4,'lower chord weld lip')
    for n in nodes:
        B(n-web*.32,-y+footing*.07,n+web*.32,-y+footing*.78,-z+face*.70,z-face*.70,3,'transverse floor cross tie')
    return elems

FAMILIES=[('01-pratt-portal-transfer','189',['708'],'Actual existing 23.745m native lattice truss: double flange, seven vertical Pratt cross-braced frame bays and stock full top plane.')]
ownerFamily={p:i for i,(n,g,ids,d) in enumerate(FAMILIES) for p in ids}
selected=[r for r in D['rows'] if r['piece'] in ownerFamily]
held=[r for r in D['rows'] if r['piece'] not in ownerFamily]
assert all(r['far'] and r['phone'] and not r['inside'] and not r['hull'] and not r['was'] and not r['near'] and r['since'] is None and r['squeezeMax']==0 and not r['skyline'] for r in selected)
# Whole-owner no closed worker addresses. The latest root register independently
# reconciles actual source front IDs; do not infer new apertures from the design.
viewhits={};register_files={}
for f in sorted(REG.glob('view-addresses-*.json.gz')):
    register_files[f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
    for c in json.load(gzip.open(f)):
        for row in c['rows']:
            for o in row['o']:
                if str(o[1]) in ownerFamily:viewhits[str(o[1])]=viewhits.get(str(o[1]),0)+1
assert len(register_files)==22 and not viewhits,viewhits
# Distinct design families, one representative GLB per actual profile; repeated
# full-owner exact shape fits are separately counted as placements, not models.
models=[];fits=[];allV=[];allT=[];allC=[];allTags=[];stockV=[];stockT=[];stockC=[];stockTags=[];vo=so=0
def dedup(V,T,M,mem):
    # Coincident oriented tris arise at intersecting member joints; retain only
    # the first same-winding triangle. Not a solid union/collision hull.
    S=set();keep=[]
    for i,t in enumerate(V[T]):
        q=[tuple(x) for x in np.round(t,6)]
        k=min(tuple(q[z:]+q[:z]) for z in range(3))
        if k not in S:S.add(k);keep.append(i)
    if len(keep)==len(T):return V,T,M,mem
    q=V[T[keep]].reshape(-1,3);return q,np.arange(len(q)).reshape(-1,3),M[keep],mem
for p in sorted([p for p in D['group'] if p['id'] in ownerFamily],key=lambda p:(ownerFamily[p['id']], FAMILIES[ownerFamily[p['id']]][2].index(p['id']))):
    f=ownerFamily[p['id']];name,group,ids,desc=FAMILIES[f];half=np.array(p['size'])/2
    elems=design(p,f);V,T,M,mem=dedup(*mesh(p,-half,half,elems));mat=matcolors(p)
    if f==4:
        # Opaque visual shell variants use native owner color; material values
        # differ as masonry, fascia, and shadow (not recolor model variants).
        mat=[mat[0],mat[1],np.clip(mat[0]*.92+np.array([.055,.043,.029]),0,1),mat[3],mat[4]]
    path=P/(name+'.glb')
    if not any(m['id']==name for m in models):
        sha=export(path,p,V,T,M,mat)
        norm=np.round(V/half,6).astype('<f4')
        models.append(dict(id=name,file=path.name,description=desc,group=group,piece=p['id'],sourceOwners=ids,sha256=sha,normalizedGeometrySHA256=hashlib.sha256(norm.tobytes()).hexdigest(),candidateTriangles=len(T),half=half.tolist(),memberPrisms=len(mem)))
    q=matrix(p);c=np.asarray(p['c'])
    for r in [r for r in selected if r['piece']==p['id']]:
        h=np.array(r['half']);rel=(np.array(r['center'])-c)@q;lo=rel-h;hi=rel+h
        assert np.all(lo>=-half-.00002) and np.all(hi<=half+.00002),(p['id'],lo,hi,half)
        a,b,m,mem=dedup(*mesh(p,np.maximum(lo,-half),np.minimum(hi,half),elems));world=(a@q.T+c).astype('<f4')
        loc=(world-c)@q
        over=float(np.max(np.maximum(lo-loc,loc-hi)));assert over<.0001
        stock=np.array(r['nativeMesh']['pos']).reshape(24,3).astype('<f4');stockidx=np.array(r['nativeMesh']['idx']).reshape(-1,3)
        actual=(stock-c)@q; actual_over=float(np.max(np.maximum(lo-actual,actual-hi)))
        assert actual_over<.0001,actual_over
        # True upper plane of the original solid owner; interior cell cut at y
        # is NOT a separate roof. Do not count generated interior cross section
        # as an exact original roof.
        realTop=bool(abs(hi[1]-half[1])<.00002)
        toparea=sum(np.linalg.norm(np.cross(t[1]-t[0],t[2]-t[0]))*.5 for t in world[b] if np.all(abs(t[:,1]-(r['center'][1]+h[1]))<.0001))
        if realTop:
            stocktop=stock[abs(stock[:,1]-(r['center'][1]+h[1]))<.0001];candtop=world[abs(world[:,1]-(r['center'][1]+h[1]))<.0001]
            assert len(candtop)>0
            topcorner=max(min(np.linalg.norm(s-candtop,axis=1)) for s in stocktop);assert topcorner<.0001,topcorner
            assert abs(toparea-4*h[0]*h[2])<.009,(p['id'],r['cell'],toparea,4*h[0]*h[2])
        else:topcorner=None
        colors=np.asarray([np.r_[mat[k],1] for k in m for _ in range(3)])
        prior=r['prior']
        fit=dict(design=name,group=p['g'],piece=p['id'],pieceIndex=r['pieceIndex'],row=r['row'],cell=r['cell'],center=r['center'],half=r['half'],rot=r['rot'],paint=r['paint'],nativeHash=r['nativeHash'],stockTriangles=len(stockidx),candidateTriangles=len(b),candidateVertices=len(world),priorSourceRayHits=(prior['clearFAR'] if prior else 0),priorExactRankRow=bool(prior),previousRow=(prior['row'] if prior else None),previousPieceIndex=(prior['pieceIndex'] if prior else None),sourceEnvelopeMaxOverrunM=over,stockEnvelopeMaxOverrunM=actual_over,sourceTopPreserved=realTop,maxTopCornerErrorM=(float(topcorner) if topcorner is not None else None),sourceTopAreaM2=(float(toparea) if realTop else 0),stockTopAreaM2=(float(4*h[0]*h[2]) if realTop else 0),memberPrisms=len(mem),clipLocalMin=lo.tolist(),clipLocalMax=hi.tolist(),guardByLens=r['guardByLens'])
        fits.append(fit);allV.append(world);allT.append(b+vo);allC.append(colors);allTags.extend([f+1]*len(b));vo+=len(world)
        stockV.append(stock);stockT.append(stockidx+so);stockC.append(np.tile(np.r_[srgb(D['palette'][p['look']['tint']]),1],(len(stock),1)));stockTags.extend([f+1]*len(stockidx));so+=len(stock)
def save(name,V,C,I,tags):
    np.asarray(np.concatenate(V),dtype='<f4').tofile(W/(name+'-pos.bin'));np.asarray(np.concatenate(C),dtype='<f4').tofile(W/(name+'-rgba.bin'));np.asarray(np.concatenate(I),dtype='<u4').tofile(W/(name+'-idx.bin'));np.asarray(tags,dtype='u1').tofile(W/(name+'-tags.bin'))
save('stock-target',stockV,stockC,stockT,stockTags);save('candidate',allV,allC,allT,allTags)
def wr(n,x): (P/n).write_text(json.dumps(x,indent=2)+'\n')
def gz(n,x): (P/n).write_bytes(gzip.compress(json.dumps(x,separators=(',',':')).encode(),mtime=0))
wr('representatives.json',models);gz('placements.json.gz',fits)
gz('candidate-scene.json.gz',dict(scope='source-matched original owners only; render-only FAR candidates, not installed',positions=np.concatenate(allV).ravel().tolist(),indices=np.concatenate(allT).ravel().tolist(),linearColors=np.concatenate(allC).ravel().tolist(),triangleFamily=allTags))
gz('held-native-rows.json.gz',held)
rec=dict(sourceCommit=D['receipt']['source'],sourceGroups=['189'],selectedNativeRows=len(selected),targetUniqueSourcePieces=len(ownerFamily),uniqueDesigns=len(models),heldNativeRows=len(held),heldOwners=sorted(set(r['piece'] for r in held)),sourceWindowRegisterFileHashes=register_files,registeredClosedViews=0,priorRankedSourceRows=sum(r['priorExactRankRow'] for r in fits),stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=vo,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),maxTopCornerErrorM=max(r['maxTopCornerErrorM'] for r in fits if r['maxTopCornerErrorM'] is not None),sourceTopAreaM2=sum(r['stockTopAreaM2'] for r in fits),candidateTopAreaM2=sum(r['sourceTopAreaM2'] for r in fits),priorSourceSamples=sum(r['priorSourceRayHits'] for r in fits),nearRoofCollision='No changes to stock near/collision or roof/top. Dynamic whole-owner gate for near/card cover required. All worker fronts and nonselected owners unchanged. These are optional FAR art GLBs; no runtime stitching or gameplay tested.',memberOverlapNote='Closed convex prisms overlap within physical joints. Not watertight union or collision mesh.')
wr('fit-receipt.json',rec);print(json.dumps(rec,indent=2))
