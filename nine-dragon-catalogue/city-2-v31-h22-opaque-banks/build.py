"""Source-bound H17 opaque architectural systems, exact current native source OBBs; not collision geometry."""
import sys,json,gzip,pathlib,math,collections,hashlib,struct
import numpy as np
P=pathlib.Path(sys.argv[1]); W=pathlib.Path(sys.argv[2]); REG=pathlib.Path(sys.argv[3]); ART=pathlib.Path(sys.argv[4]); W.mkdir(exist_ok=True,parents=True)
D=json.load(gzip.open(P/'source-native.json.gz'))
def matrix(p):
 q=p.get('nativeRot')
 if q is not None:
    x,y,z,w=[q[k] for k in ('x','y','z','w')]
    assert abs(x*x+y*y+z*z+w*w-1)<1e-5
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
 return np.eye(3)
def srgb(n):return np.array([((n>>k)&255)/255 for k in [16,8,0]],float)**2.2
def matcolors(p):
 base=srgb(D['palette'][p['look']['tint']])
 return [base,base*.83+np.array([.014,.012,.010]),base*.94+np.array([.025,.021,.018]),base*.62+np.array([.014,.016,.017]),base*.88+np.array([.020,.022,.020])]
# Export GLBs by primitive, no redundant material variants.
def export(path,p,V,T,M,mat):
 gl={'asset':{'version':'2.0','generator':'Nine Dragon source-bound towers, structural transfer and multi-view terrace edges H22'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':path.stem}],'meshes':[{'primitives':[]}],'materials':[],'bufferViews':[],'accessors':[],'buffers':[]};blob=bytearray()
 def acc(a,kind,ctype,target):
  a=np.asarray(a);blob.extend(b'\0'*((-len(blob))%4));off=len(blob);raw=a.tobytes();blob.extend(raw);bv=len(gl['bufferViews']);gl['bufferViews'].append(dict(buffer=0,byteOffset=off,byteLength=len(raw),target=target));r=dict(bufferView=bv,componentType=ctype,count=len(a),type=kind)
  if kind=='VEC3' and target==34962:r.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  i=len(gl['accessors']);gl['accessors'].append(r);return i
 for m in sorted(set(map(int,M))):
  tri=V[T[M==m]];N=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);N/=np.linalg.norm(N,axis=1)[:,None];Q=tri.reshape(-1,3)
  a=acc(Q.astype('<f4'),'VEC3',5126,34962);b=acc(np.repeat(N,3,axis=0).astype('<f4'),'VEC3',5126,34962);c=acc(np.arange(len(Q),dtype='<u4'),'SCALAR',5125,34963)
  gl['meshes'][0]['primitives'].append({'attributes':{'POSITION':a,'NORMAL':b},'indices':c,'material':len(gl['materials'])})
  gl['materials'].append({'name':(['deck steel','web steel','splice/flange','underframe','counterbrace'] if p['look']['surface'] in (3,22) else ['cast cap','sealed masonry core','edge band','underside rib','bearing detail'])[m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[np.clip(mat[m],0,1),1].tolist(),'roughnessFactor':.62 if p['look']['surface'] in (3,22) else .90,'metallicFactor':.62 if p['look']['surface'] in (3,22) else .04}})
 blob.extend(b'\0'*((-len(blob))%4));gl['buffers'].append({'byteLength':len(blob)})
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()

# Fourteen distinct topologically connected opaque perimeter shells. Preserve top
# and bottom planes exactly; vertical relief always cuts inward, never extends
# beyond the original source owner, and no new holes or windows are introduced.
SELECTION=json.load(open(P/'model-selection.json'))['families']
FAMILY=[(x['name'],x['description']) for x in SELECTION]
familyBy={p:i for i,x in enumerate(SELECTION) for p in x['owners']}
def family(p):return familyBy[p['id']]
def design(p,f):
    x,y,z=np.array(p['size'])/2
    k=SELECTION[f]['profile']
    # Profile specific vertical envelope and independent underside load paths.
    # These are generated closed solids, not textures or recolors.
    # H22 macros: physically large distinct bearing systems, deliberately broad
    # lateral breaks (not sub-pixel periodic ribs). Shape and profile functions
    # differ by service podium vs tower vs thin roof.
    profiles=[
      ([0,.03,.94,.94,.26,.4,.94,.9,.2,0],.82,4.6,'cross-bearings',1.08,.12,0),
      ([0,.05,.74,.74,.14,.96,.96,.28,.82,.12,0],.92,5.8,'longitudinal-galleries',1.02,.27,0),
      ([0,.05,.52,.52,.10,.91,.91,.12,1,1,.14,.78,.78,.1,0],.43,1.85,'flat',0,.19,.12),
      ([0,.05,.9,.9,.15,.46,.92,.92,.13,0],.36,2.35,'flat',0,.16,.10),
      ([0,.05,.70,.70,.08,1,1,1,.18,.9,.9,.06,0],.13,1.12,'flat',0,.17,.025),
      ([0,.04,.91,.91,.14,.43,.83,.15,0],.67,3.35,'paired-beams',.83,.11,0),
      ([0,.09,.55,.96,.96,.15,.60,.96,.96,.12,.71,.05,0],.22,1.8,'flat',0,.29,.055),
      ([0,.02,.95,.95,.20,.75,.75,.23,.98,.98,.09,0],.20,1.14,'flat',0,.07,.04),
      ([0,.04,.79,.95,.13,.79,.95,.13,.55,0],.44,3.8,'parallel-ribs',.62,.19,0),
      ([0,.08,.88,.42,.88,.18,.60,.90,.10,0],.38,3.25,'staggered-cassets',.52,.31,0),
      ([0,.1,.65,.96,.18,.92,.46,.12,0],.22,6.7,'cross-bearings',.27,.20,0),
      ([0,.04,.8,.8,.15,.95,.95,.09,.81,.2,0],.73,6.0,'longitudinal-galleries',.88,.45,0),
      ([0,.07,.9,.9,.18,.52,.52,.12,.86,.86,.08,0],.37,2.45,'flat',0,.15,.13),
      ([0,.03,.7,.7,.1,.96,.96,.28,.76,.15,0],.28,1.7,'flat',0,.27,.08),
      ([0,.05,.85,.85,.20,.95,.95,.25,.6,.05,0],.52,3.7,'paired-beams',.7,.13,0),
      ([0,.16,.74,.91,.22,.88,.12,0],.18,3.4,'parallel-ribs',.26,.15,0),
      ([0,.12,.83,.48,.92,.18,.72,0],.13,3.15,'staggered-cassets',.17,.19,0),
      ([0,.08,.85,.85,.22,.88,.39,.12,0],.08,2.6,'folded-laps',.085,.06,0)]
    amp,depth,pitch,mode,lift,skew,corner=profiles[k]
    # Per-design structural change in band positions and bay geometry.
    ts=[
      [0,.03,.11,.30,.38,.56,.67,.82,.93,1],
      [0,.04,.12,.29,.36,.43,.57,.65,.79,.94,1],
      [0,.025,.07,.14,.19,.27,.36,.41,.50,.65,.70,.80,.88,.96,1],
      [0,.035,.11,.24,.31,.42,.64,.81,.93,1],
      [0,.035,.11,.19,.24,.36,.51,.67,.72,.82,.91,.96,1],
      [0,.05,.17,.31,.41,.56,.72,.92,1],
      [0,.03,.1,.18,.30,.34,.44,.56,.69,.74,.84,.94,1],
      [0,.025,.08,.23,.29,.38,.57,.63,.72,.90,.96,1],
      [0,.04,.13,.29,.38,.45,.60,.69,.90,1],
      [0,.06,.14,.31,.44,.51,.67,.83,.94,1],
      [0,.075,.19,.34,.42,.54,.75,.91,1],
      [0,.03,.10,.31,.40,.52,.70,.76,.85,.96,1],
      [0,.045,.12,.18,.24,.35,.51,.58,.72,.86,.96,1],
      [0,.025,.11,.24,.32,.42,.64,.74,.86,.96,1],
      [0,.04,.12,.28,.39,.51,.67,.74,.88,.95,1],
      [0,.09,.24,.38,.49,.62,.89,1],
      [0,.07,.20,.36,.53,.68,.84,1],
      [0,.07,.19,.33,.44,.59,.75,.92,1]]
    t=ts[k];assert len(t)==len(amp)
    bands=[(2*a-1,b,0 if i in (0,len(amp)-1) else 1+(i%3==0))for i,(a,b)in enumerate(zip(t,amp))]
    patterns=[
      [(0,0),(.10,0),(.18,.95),(.39,1),(.47,.12),(.59,.12),(.73,1),(.90,.86),(.96,0)],
      [(0,0),(.09,0),(.2,.88),(.44,1),(.52,.1),(.65,.1),(.80,.82),(.94,0)],
      [(0,0),(.13,0),(.23,.86),(.32,1),(.55,.94),(.63,.15),(.76,.82),(.93,0)],
      [(0,0),(.07,0),(.18,1),(.32,.78),(.48,.28),(.57,.93),(.70,1),(.84,.25),(.96,0)],
      [(0,0),(.10,0),(.27,.84),(.36,1),(.52,.10),(.70,.90),(.90,.75),(.95,0)],
      [(0,0),(.1,0),(.22,.82),(.40,1),(.55,.25),(.62,.25),(.79,1),(.94,0)]]
    pattern=patterns[k%len(patterns)]
    depth=min(depth,x*.42,z*.42)
    lift=min(lift,2*y*.58)
    def axis(half):
        # mirrored coordinates on opposite faces, matching the exact
        # bottom grid to the perimeter edge segmentation, no T-junction.
        L=2*half;margin=min(.35,L*.07);count=max(1,round((L-2*margin)/pitch));span=(L-2*margin)/count
        Q=[(-half,0.)]
        for i in range(count):
            for t,k in pattern:Q.append((-half+margin+(i+t)*span,k))
        Q.extend([(half-margin,0.),(half,0.)])
        assert all(Q[i+1][0]>Q[i][0] for i in range(len(Q)-1))
        return Q
    X,Z=axis(x),axis(z)
    spec=[]
    # All four ordered faces align with exact lower/upper footprint.
    # During intermediate height bands alone, corners chamfer inward and
    # long closed girder bays rake tangent to their visible side.
    for v,k in X[:-1]:spec.append((np.array([v,-z]),np.array([0,1]),k,np.array([1,0])))
    for v,k in Z[:-1]:spec.append((np.array([x,v]),np.array([-1,0]),k,np.array([0,1])))
    for v,k in X[::-1][:-1]:spec.append((np.array([v,z]),np.array([0,-1]),k,np.array([-1,0])))
    for v,k in Z[::-1][:-1]:spec.append((np.array([-x,v]),np.array([1,0]),k,np.array([0,-1])))
    R=[];V=[];T=[];M=[]
    for h,s,m in bands:
        ring=[]
        for a,n,k,u in spec:
            gap=min(v[0]-w[0] for w,v in zip(X[:-1],X[1:])) if u[0] else min(v[0]-w[0] for w,v in zip(Z[:-1],Z[1:]))
            rake=min(skew,gap*.38)
            qv=a+n*depth*k*s+u*rake*k*h*s
            if abs(abs(a[0])-x)<1e-9 and abs(abs(a[1])-z)<1e-9:
                qv=qv-np.sign(a)*min(corner,min(x,z)*.10)*s
            ring.append([qv[0],h*y,qv[1]])
        R.append(np.asarray(ring))
    def tri(a,b,c,m):
        area=np.linalg.norm(np.cross(b-a,c-a))
        assert area>1e-10,(p['id'],a,b,c)
        i=len(V);V.extend([a,b,c]);T.append([i,i+1,i+2]);M.append(m)
    N=len(spec)
    for l in range(len(R)-1):
        a,b=R[l:l+2];col=bands[l][2]
        for i in range(N):
            j=(i+1)%N
            k=max(spec[i][2],spec[j][2]);m=col if k>.05 else (2 if abs(bands[l][0])<.85 else col)
            tri(a[i],b[i],a[j],m);tri(a[j],b[i],b[j],m)
    # Genuine underside heightfield bounded inside stock envelope, with
    # all boundary points y=-halfheight. The three-dimensional ribs and
    # recessed patches are part of single closed connected mesh.
    B=np.zeros((len(X),len(Z),3))
    def factor(i,j,kx,kz):
        if i in (0,len(X)-1) or j in (0,len(Z)-1):return 0.
        if mode=='cross-bearings':return min(kx,kz)*(.82+.18*((i+j)%2))
        if mode=='longitudinal-galleries':return kz*(.72+.28*kx)
        if mode=='paired-beams':return min(kx,1-abs(2*kz-1)*.88)
        if mode=='parallel-ribs':return kx*(.80+.20*kz)
        if mode=='staggered-cassets':return min(kx,kz)*(.22+.78*((i//2+j//2)%2))
        if mode=='folded-laps':return kz*(.45+.55*((i%3)/2))
        if mode=='cross':return max(kx,kz)*(.55+.45*min(kx,kz))
        if mode=='diagonal':return min(kx,kz)*(.45+.55*((i+j)%2))
        if mode=='radial':return min(kx,kz)*(.65+.35*((i-j)%3)/2)
        if mode=='checker':return min(kx,kz)*(0.42+.58*((i+j)%2))
        if mode=='rim':return max(kx,kz)*(.75+.25*min(kx,kz))
        if mode=='grid':return min(kx,kz)
        if mode=='double':return min(kx,1-abs(2*kz-1)*.65)
        if mode=='transverse':return kx*(.75+.25*kz)
        if mode=='longitudinal':return kz*(.70+.30*kx)
        if mode=='pair':return min(kx,1-abs(2*kz-1)*.70)
        if mode=='angular':return min(kx,kz)*(.6+.4*(i%2))
        return 0.
    for i,(xx,kx) in enumerate(X):
        for j,(zz,kz) in enumerate(Z):
            B[i,j]=[xx,-y+lift*factor(i,j,kx,kz),zz]
    if lift>0:
        for i in range(len(X)-1):
            for j in range(len(Z)-1):
                a,b,c,d=B[i,j],B[i+1,j],B[i+1,j+1],B[i,j+1]
                m=3 if np.mean([a[1],b[1],c[1],d[1]])>-y+lift*.3 else 2
                tri(a,b,c,m);tri(a,c,d,m)
    else:
        for i in range(N):
            tri(np.array([0,-y,0]),R[0][i],R[0][(i+1)%N],0)
    for i in range(N):
        tri(np.array([0,y,0]),R[-1][(i+1)%N],R[-1][i],0)
    return np.asarray(V),np.asarray(T),np.asarray(M),[{} for b in bands]
# Whole-owner gate: actual native hidden sibling exists for two selected
# fragments; hold both entire stable owners and all four current rows.
count=collections.Counter(r['piece'] for r in D['rows'])
exactBy={r['piece']:r for r in D['rows'] if count[r['piece']]==1}
ownerFamily={p['id']:family({**p,'size':[2*t for t in exactBy[p['id']]['half']]}) for p in D['group'] if count[p['id']]==1 and all(r['priorHashMatch'] and r['far'] and r['phone'] and not r['inside'] and not r['hull'] and not r['was'] and not r['near'] and r['since'] is None and r['squeezeMax']==0 and not r['skyline'] for r in D['rows'] if r['piece']==p['id'])}
FAMILIES=[(name,'+'.join(sorted({p['g'] for p in D['group'] if ownerFamily.get(p['id'])==i})),[p['id'] for p in D['group'] if ownerFamily.get(p['id'])==i],desc) for i,(name,desc) in enumerate(FAMILY)]
selected=[r for r in D['rows'] if r['piece'] in ownerFamily];held=[r for r in D['rows'] if r['piece'] not in ownerFamily]
assert all(r['piece'] not in ownerFamily for r in held), 'whole stable owners held if any split fragment'
assert all(r['priorHashMatch'] and r['far'] and r['phone'] and not r['inside'] and not r['hull'] and not r['was'] and not r['near'] and r['since'] is None and r['squeezeMax']==0 and not r['skyline'] for r in selected)
# Worker register guard: search exact actual worker owners and confirm no closed
# worker views share any chosen stable ID; full front guard separately checked.
viewhits={};register_files={}
for f in sorted(REG.glob('view-addresses-*.json.gz')):
    register_files[f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
    for c in json.load(gzip.open(f)):
        for row in c['rows']:
            for o in row['o']:
                if str(o[1]) in ownerFamily:viewhits[str(o[1])]=viewhits.get(str(o[1]),0)+1
assert len(register_files)==22 and not viewhits,viewhits
assert any(len(v[2]) for v in FAMILIES)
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
    f=ownerFamily[p['id']];name,group,ids,desc=FAMILIES[f]
    # All selected stable owners emit one whole native source box. A few
    # slab pieces have a deliberate stock 1 cm top raise during native build;
    # exact emitted source OBB takes precedence over authored raw dimensions.
    rows=[r for r in selected if r['piece']==p['id']];assert len(rows)==1
    exact=rows[0]
    p={**p,'authoredSize':p['size'],'authoredCenter':p['c'],'size':[2*t for t in exact['half']],'c':exact['center'],'nativeRot':exact['rot']}
    half=np.array(p['size'])/2
    V,T,M,mem=design(p,f); mat=matcolors(p)
    if False:
        # Opaque visual shell variants use native owner color; material values
        # differ as masonry, fascia, and shadow (not recolor model variants).
        mat=[mat[0],mat[1],np.clip(mat[0]*.92+np.array([.055,.043,.029]),0,1),mat[3],mat[4]]
    path=P/(name+'.glb')
    if not any(m['id']==name for m in models):
        sha=export(path,p,V,T,M,mat)
        norm=np.round(V/half,6).astype('<f4')
        models.append(dict(id=name,file=path.name,description=desc,group=group,piece=p['id'],sourceOwners=ids,sha256=sha,normalizedGeometrySHA256=hashlib.sha256(norm.tobytes()).hexdigest(),candidateTriangles=len(T),half=half.tolist(),shellBands=len(mem)))
    q=matrix(p);c=np.asarray(p['c'])
    for r in [r for r in selected if r['piece']==p['id']]:
        h=np.array(r['half']);rel=(np.array(r['center'])-c)@q;lo=rel-h;hi=rel+h
        assert np.all(lo>=-half-.00002) and np.all(hi<=half+.00002),(p['id'],lo,hi,half)
        assert np.max(np.abs(lo+half))<.0001 and np.max(np.abs(hi-half))<.0001, (p['id'],lo,hi,half)
        a,b,m=V,T,M;world=(a@q.T+c).astype('<f4')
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
        fit=dict(design=name,group=p['g'],piece=p['id'],pieceIndex=r['pieceIndex'],row=r['row'],cell=r['cell'],center=r['center'],half=r['half'],rot=r['rot'],paint=r['paint'],nativeHash=r['nativeHash'],stockTriangles=len(stockidx),candidateTriangles=len(b),candidateVertices=len(world),priorSourceRayHits=(prior['clearFAR'] if prior else 0),priorExactRankRow=bool(prior),previousRow=(prior['row'] if prior else None),previousPieceIndex=(prior['pieceIndex'] if prior else None),sourceEnvelopeMaxOverrunM=over,stockEnvelopeMaxOverrunM=actual_over,sourceTopPreserved=realTop,maxTopCornerErrorM=(float(topcorner) if topcorner is not None else None),sourceTopAreaM2=(float(toparea) if realTop else 0),stockTopAreaM2=(float(4*h[0]*h[2]) if realTop else 0),shellBands=len(mem),clipLocalMin=lo.tolist(),clipLocalMax=hi.tolist(),guardByLens=r['guardByLens'])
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
rec=dict(sourceCommit=D['receipt']['source'],sourceGroups=sorted({r['group'] for r in fits}),selectedNativeRows=len(selected),targetUniqueSourcePieces=len(ownerFamily),uniqueDesigns=len(models),heldNativeRows=len(held),heldOwners=sorted(set(r['piece'] for r in held)),sourceWindowRegisterFileHashes=register_files,registeredClosedViews=0,priorRankedSourceRows=sum(r['priorExactRankRow'] for r in fits),stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=vo,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),maxTopCornerErrorM=max(r['maxTopCornerErrorM'] for r in fits if r['maxTopCornerErrorM'] is not None),sourceTopAreaM2=sum(r['stockTopAreaM2'] for r in fits),candidateTopAreaM2=sum(r['sourceTopAreaM2'] for r in fits),priorSourceSamples=sum(r['priorSourceRayHits'] for r in fits),nearRoofCollision='No changes to stock near/collision or roof/top. Dynamic whole-owner gate for near/card cover required. All worker-conditional rows excluded. Horizontal-only existing opaque decks admitted with unchanged original upper plane and perimeter. Sculpted soffit interior is visual-only, not a change to near/collision; exact stock top and bottom perimeter preserved. These are optional FAR art GLBs; no runtime stitching or gameplay tested.',memberOverlapNote='Single watertight perimeter-banded opaque render shell with inward-only geometric soffit relief and original upper/lower boundary; no collision update.')
wr('fit-receipt.json',rec);print(json.dumps(rec,indent=2))
