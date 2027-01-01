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
# Export GLBs by primitive, no redundant material variants.
def export(path,p,V,T,M,mat):
 gl={'asset':{'version':'2.0','generator':'Nine Dragon group627 source-bound facade relief'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':path.stem}],'meshes':[{'primitives':[]}],'materials':[],'bufferViews':[],'accessors':[],'buffers':[]};blob=bytearray()
 def acc(a,kind,ctype,target):
  a=np.asarray(a);blob.extend(b'\0'*((-len(blob))%4));off=len(blob);raw=a.tobytes();blob.extend(raw);bv=len(gl['bufferViews']);gl['bufferViews'].append(dict(buffer=0,byteOffset=off,byteLength=len(raw),target=target));r=dict(bufferView=bv,componentType=ctype,count=len(a),type=kind)
  if kind=='VEC3' and target==34962:r.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  i=len(gl['accessors']);gl['accessors'].append(r);return i
 for m in sorted(set(map(int,M))):
  tri=V[T[M==m]];N=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);N/=np.linalg.norm(N,axis=1)[:,None];Q=tri.reshape(-1,3)
  a=acc(Q.astype('<f4'),'VEC3',5126,34962);b=acc(np.repeat(N,3,axis=0).astype('<f4'),'VEC3',5126,34962);c=acc(np.arange(len(Q),dtype='<u4'),'SCALAR',5125,34963)
  gl['meshes'][0]['primitives'].append({'attributes':{'POSITION':a,'NORMAL':b},'indices':c,'material':len(gl['materials'])})
  gl['materials'].append({'name':(['deck steel','web steel','splice/flange','underframe','counterbrace'] if p['g'] in ['3','2','127','2123'] else ['cast cap','sealed masonry core','edge band','underside rib','bearing detail'])[m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[np.clip(mat[m],0,1),1].tolist(),'roughnessFactor':.62 if p['g'] in ['3','2','127','2123'] else .90,'metallicFactor':.62 if p['g'] in ['3','2','127','2123'] else .04}})
 blob.extend(b'\0'*((-len(blob))%4));gl['buffers'].append({'byteLength':len(blob)})
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()

# Six distinct topologically connected opaque perimeter shells. Preserve top
# and bottom planes exactly; vertical relief always cuts inward, never extends
# beyond the original source owner, and no new holes or windows are introduced.
FAMILY=[
('01-tile-platform-deep-coffer','Tile slab with alternating cast bearing ribs, continuous cornice and recessed long frieze compartments'),
('02-upper-concrete-corbel','Upper concrete housing support with wide inset fields and massive stepped bearing shoulders'),
('03-intermediate-raked-cassette','Middle tier cast shell with paired sloped spandrel cassettes and pronounced horizontal collar'),
('04-low-tier-fluted-pilaster','Lower tiers with closely spaced pilasters and alternating narrow recessed fields'),
('05-thin-tile-edge-fold','Thin actual tiled walkway slab with molded bent rim and a repeating broad relief fascia'),
('06-narrow-pedestal-return','Narrow concrete pedestal with asymmetric legibility: double belt courses and recessed stepped vertical face')
]
def family(p):
    if p['look']['surface']==2:return 0 if p['size'][1]>1 else 4
    if p['size'][0]<5:return 5
    if p['c'][1]>210:return 1
    if p['c'][1]>160:return 2
    return 3
def design(p,f):
    x,y,z=np.array(p['size'])/2
    # band tuples normalised y coordinate (-1..1), recess strength, material
    # actual outer cap and base have recess exactly zero. Ribs land at full
    # envelope; recessed bays are continuous closed opaque backing surfaces.
    if f==0:
        bands=[(-1,0,0),(-.77,0,2),(-.63,1,3),(.56,1,1),(.76,0,2),(.88,.35,3),(1,0,0)]
        depth=.38;pitch=5.25;pattern=[(0,0),(.20,.92),(.80,.92),(.95,0)]
    elif f==1:
        bands=[(-1,0,0),(-.80,0,2),(-.6,.85,3),(.34,.85,1),(.65,0,2),(1,0,0)]
        depth=.36;pitch=4.2;pattern=[(0,0),(.24,1),(.76,1),(.94,0)]
    elif f==2:
        bands=[(-1,0,0),(-.76,.86,3),(-.23,0,0),(-.04,0,2),(.45,.92,1),(.85,0,2),(1,0,0)]
        depth=.30;pitch=4.3;pattern=[(0,0),(.24,.86),(.50,1),(.76,.86)]
    elif f==3:
        bands=[(-1,0,0),(-.70,1,3),(.65,1,1),(.87,0,2),(1,0,0)]
        depth=.30;pitch=3.2;pattern=[(0,0),(.18,1),(.58,1),(.65,.35),(.89,0)]
    elif f==4:
        bands=[(-1,0,0),(-.70,.45,3),(-.05,1,1),(.75,0,2),(1,0,0)]
        depth=.14;pitch=4.2;pattern=[(0,0),(.33,1),(.67,1),(.87,0)]
    else:
        bands=[(-1,0,0),(-.76,.9,3),(-.2,.9,1),(-.03,0,2),(.2,.8,3),(.72,0,2),(1,0,0)]
        depth=.22;pitch=4.2;pattern=[(0,0),(.30,1),(.55,1),(.82,.35)]
    # direct varying count of panels along each face, keeping corners exact.
    # Small corner setback on first/last bays prevents self intersections.
    depth=min(depth,x*.12,z*.12);spec=[]
    # walk around rectangle CCW in the XZ plane; inward is positive z on south.
    corners=[np.array([-x,-z]),np.array([x,-z]),np.array([x,z]),np.array([-x,z])]
    for side,(A,B) in enumerate(zip(corners,corners[1:]+corners[:1])):
        v=B-A;length=np.linalg.norm(v);u=v/length;n=np.array([-u[1],u[0]])
        margin=min(.35,length*.07);count=max(1,round((length-2*margin)/pitch));span=(length-2*margin)/count
        spec.append((A,n,0))
        for i in range(count):
            for t,k in pattern:
                if i>0 and t==0: pass
                spec.append((A+u*(margin+(i+t)*span),n,k))
        spec.append((B-u*margin,n,0))
    R=[];V=[];T=[];M=[]
    for h,s,m in bands:
        ring=[np.array([a[0]+n[0]*depth*k*s,h*y,a[1]+n[1]*depth*k*s]) for a,n,k in spec]
        R.append(np.asarray(ring))
    def tri(a,b,c,m):
        area=np.linalg.norm(np.cross(b-a,c-a))
        assert area>1e-10,(p['id'],a,b,c)
        i=len(V);V.extend([a,b,c]);T.append([i,i+1,i+2]);M.append(m)
    N=len(spec)
    # Material assignments are coherent on cast bearing zones; darkest
    # backing is not artificial black cutout; native tint base retained.
    for l in range(len(R)-1):
        a,b=R[l:l+2];col=bands[l][2]
        for i in range(N):
            j=(i+1)%N
            k=max(spec[i][2],spec[j][2])
            m=col if k>.05 else (2 if abs(bands[l][0])<.85 else col)
            tri(a[i],b[i],a[j],m);tri(a[j],b[i],b[j],m)
    for i in range(N):
        j=(i+1)%N
        tri(np.array([0,-y,0]),R[0][i],R[0][j],0)
        tri(np.array([0,y,0]),R[-1][j],R[-1][i],0)
    return np.asarray(V),np.asarray(T),np.asarray(M),[{} for b in bands]
ownerFamily={p['id']:family(p) for p in D['group']}
FAMILIES=[(name,'627',[p['id'] for p in D['group'] if family(p)==i],desc) for i,(name,desc) in enumerate(FAMILY)]
selected=[r for r in D['rows'] if r['piece'] in ownerFamily];held=[r for r in D['rows'] if r['piece'] not in ownerFamily]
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
assert all(len(v[2]) for v in FAMILIES)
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
rec=dict(sourceCommit=D['receipt']['source'],sourceGroups=['627'],selectedNativeRows=len(selected),targetUniqueSourcePieces=len(ownerFamily),uniqueDesigns=len(models),heldNativeRows=len(held),heldOwners=sorted(set(r['piece'] for r in held)),sourceWindowRegisterFileHashes=register_files,registeredClosedViews=0,priorRankedSourceRows=sum(r['priorExactRankRow'] for r in fits),stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=vo,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),maxTopCornerErrorM=max(r['maxTopCornerErrorM'] for r in fits if r['maxTopCornerErrorM'] is not None),sourceTopAreaM2=sum(r['stockTopAreaM2'] for r in fits),candidateTopAreaM2=sum(r['sourceTopAreaM2'] for r in fits),priorSourceSamples=sum(r['priorSourceRayHits'] for r in fits),nearRoofCollision='No changes to stock near/collision or roof/top. Dynamic whole-owner gate for near/card cover required. All worker-conditional and horizontal-conditional rows, and one nonrectangular arch, excluded. These are optional FAR art GLBs; no runtime stitching or gameplay tested.',memberOverlapNote='Single watertight perimeter-banded opaque render shell; no collision update.')
wr('fit-receipt.json',rec);print(json.dumps(rec,indent=2))
