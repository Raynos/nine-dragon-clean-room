"""Six uninstalled structural systems, exact current native source OBBs; not collision geometry."""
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
  gl['materials'].append({'name':(['deck steel','web steel','splice/flange','underframe','counterbrace'] if p['g'] in ['61','14','2617'] else ['cast cap','sealed masonry core','edge band','underside rib','bearing detail'])[m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[np.clip(mat[m],0,1),1].tolist(),'roughnessFactor':.62 if p['g'] in ['61','14','2617'] else .90,'metallicFactor':.62 if p['g'] in ['61','14','2617'] else .04}})
 blob.extend(b'\0'*((-len(blob))%4));gl['buffers'].append({'byteLength':len(blob)})
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()
def design(p,f):
    L,H,W=p['size']; x,y,z=np.asarray(p['size'])/2
    elems=[]
    def add(poly,z0,z1,m,name):
        elems.append((np.array(poly,float),float(z0),float(z1),m,name))
    def B(x0,y0,x1,y1,z0,z1,m,name):
        if x1-x0>1e-8 and y1-y0>1e-8 and z1-z0>1e-8:
            add(rect(x0,y0,x1,y1),z0,z1,m,name)
    def dia(x0,y0,x1,y1,w,z0,z1,m,name):
        add(beam(x0,y0,x1,y1,w),z0,z1,m,name)
    if f in (0,1):
        deck=H*.12; chord=H*.095; web=H*(.073 if f==0 else .064); width=min(.62,W*.084)
        B(-x,y-deck,x,y,-z,z,0,'stock upper deck exact')
        bot=-y+chord/2; top=y-deck-web*.22; mid=(bot+top)/2
        count=9 if f==0 else 7
        stations=np.linspace(-x+web*.68,x-web*.68,count+1)
        for side in (-1,1):
            z0,z1=(-z,-z+width) if side==-1 else (z-width,z)
            B(-x,-y,x,-y+chord,z0,z1,1,'continuous closed bottom chord')
            B(-x,y-deck-web*.47,x,y-deck,z0,z1,2,'vestibule top fascia')
            def webB(a,b,c,d,w,m,name,off=.015):
                dia(a,b,c,d,w,z0+off,z1-off,m,name)
            if f==0:
                # Two alternating short diagonal rises across the broad low span:
                # one long principal diagonal to an offset mid-height node, a
                # second short kickback creates a staggered lattice, not an X bay.
                for i,(a,b) in enumerate(zip(stations[:-1],stations[1:])):
                    n=a+(b-a)*(.36 if i%2==0 else .64)
                    if i%2==0:
                        webB(a,bot,n,mid,web,1,'low rising spindle')
                        webB(n,mid,b,top,web,1,'upper advancing spindle')
                        webB(n,mid,a,top,web*.82,4,'upper return')
                    else:
                        webB(a,top,n,mid,web,1,'high falling spindle')
                        webB(n,mid,b,bot,web,1,'lower advancing spindle')
                        webB(n,mid,a,bot,web*.82,4,'lower return')
                    B(n-web*.47,mid-web*.49,n+web*.47,mid+web*.49,z0+.006,z1-.006,2,'offset mid gusset')
                for i,a in enumerate(stations):
                    B(a-web*.6,bot,a+web*.6,top,z0+.032,z1-.032,2,'post')
                # Continuous slim center tie at the actual mid-height.
                B(-x,mid-web*.21,x,mid+web*.21,z0+.04,z1-.04,3,'mid belt')
            else:
                # Two oblique families spanning TWO panel lengths, intermediate
                # crossover nodes, no single-bay X pattern. End panels resolve
                # to the existing deck and lower chord.
                for i,a in enumerate(stations[:-2]):
                    b=stations[i+2]
                    webB(a,bot,b,top,web,1,'long inclined rising web',.025)
                    webB(a,top,b,bot,web*.83,4,'long inclined falling web',.065)
                    m=(a+b)/2
                    B(m-web*.61,mid-web*.53,m+web*.61,mid+web*.53,z0+.006,z1-.006,2,'double intersection gusset')
                for a,b in [(stations[0],stations[1]),(stations[-2],stations[-1])]:
                    webB(a,top,b,bot,web*.87,1,'short panel end shoe',.038)
                    webB(a,bot,b,top,web*.76,4,'return shoe',.073)
                for i,a in enumerate(stations):
                    if i in [0,len(stations)-1] or i%2==0:
                        B(a-web*.6,bot,a+web*.6,top,z0+.031,z1-.031,2,'wide spacing upright')
            for a in (stations[0],stations[-1]):
                B(a-web*.77,bot-web*.12,a+web*.77,top+web*.14,z0+.003,z1-.003,2,'end bearing post')
        for a in stations:
            B(a-web*.55,-y,a+web*.55,-y+chord*.91,-z+width*.05,z-width*.05,3,'cross-frame lower tie')
        return elems
    if f==2:
        # The opaque existing building/pier shaft. Continuous sealed backing;
        # offset architectural collars and pilasters, not fabricated windows.
        cap=min(.38,H*.015)
        d=min(.31,z*.23,x*.15)
        B(-x,y-cap,x,y,-z,z,0,'solid full roof cap')
        B(-x,-y,x,-y+cap,-z,z,2,'solid foot plinth')
        B(-x+d,-y+cap,x-d,y-cap,-z+d,z-d,1,'full opaque pier core')
        for sx in [-1,1]:
            for sz in [-1,1]:
                a,b=(x-d*.8,x) if sx==1 else (-x,-x+d*.8)
                c,e=(z-d*.8,z) if sz==1 else (-z,-z+d*.8)
                # connect to core with no transparent opening in silhouette
                a,b=(x-2*d,x) if sx==1 else (-x,-x+2*d)
                c,e=(z-2*d,z) if sz==1 else (-z,-z+2*d)
                B(a,-y+cap,b,y-cap,c,e,0,'corner engaged pilaster')
        # Vertical flat seam piers on the long faces; masonry spandrels stay opaque.
        for a in (-x*.4,0,x*.4):
            for sz in [-1,1]:
                za,zb=(z-d,z-.015) if sz==1 else (-z+.015,-z+d)
                B(a-d*.30,-y+cap,a+d*.30,y-cap,za,zb,2,'vertical rib')
        for k,h in enumerate(np.linspace(-y+cap+.4,y-cap-.4,11)):
            h1=h+.17;h0=h-.17
            B(-x+d,h0,x-d,h1,-z,-z+d,2,'full cross-front collar')
            B(-x+d,h0,x-d,h1,z-d,z,2,'full cross-back collar')
            B(-x,h0,-x+d,h1,-z+d,z-d,2,'side collar')
            B(x-d,h0,x,h1,-z+d,z-d,2,'other side collar')
        return elems
    if f==3:
        # Concrete transfer/storey plates. Band at the long edge, stepped
        # opaque web, shallow undercut at outer perimeter, transverse ribs.
        top=H*.36; d=min(.24,x*.075,z*.075)
        B(-x,y-top,x,y,-z,z,0,'unchanged full upper plate')
        B(-x+d,-y+H*.18,x-d,y-top,-z+d,z-d,1,'continuous inset bearing body')
        B(-x+d*2,-y+H*.16,x-d*2,-y+H*.25,-z+d*2,z-d*2,3,'stepped inset underplate')
        for x0 in (-x*.68,x*.68):
            B(x0-d*.64,-y+H*.055,x0+d*.64,-y+H*.23,-z+d*2,z-d*2,2,'exposed longitudinal bearing rib')
        for sx in (-1,1):
            a,b=(x-d,x) if sx==1 else (-x,-x+d)
            B(a,y-top-H*.18,b,y-top,-z,z,2,'long external fascia shoulder')
        for sz in (-1,1):
            a,b=(z-d,z) if sz==1 else (-z,-z+d)
            B(-x+d,y-top-H*.18,x-d,y-top,a,b,2,'end fascia shoulder')
        for a in np.linspace(-z+d*3,z-d*3,max(4,int(W/2.5))):
            B(-x+d,-y,x-d,-y+H*.20,a-d*.7,a+d*.7,3,'exposed underside transverse rib')
        return elems
    if f==4:
        # Repeated square metal balcony trays. Exact roof/walking top,
        # turned lip profile, paired orthogonal underdeck braces and
        # full-depth compact square underside pan, distinct construction
        # from the cast transfer mass.
        top=H*.31; d=.12
        B(-x,y-top,x,y,-z,z,0,'stock deck top')
        B(-x+d,-y+H*.19,x-d,y-top,-z+d,z-d,1,'solid metal tray pan')
        # Four folded vertical rim returns: geometry stops short of source top.
        for a,b in [(-x,-x+d),(x-d,x)]:
            B(a,-y+H*.26,b,y-top,-z,z,2,'folded side return')
        for a,b in [(-z,-z+d),(z-d,z)]:
            B(-x+d,-y+H*.26,x-d,y-top,a,b,2,'folded end return')
        # Paired longitudinal and transverse folded underside bands. All
        # members have nonzero depth; no painted-on geometry.
        for a in np.linspace(-x+d*2,x-d*2,4):
            B(a-d*.40,-y,a+d*.40,-y+H*.19,-z+d*2,z-d*2,3,'long hemmed underside ribs')
        for a in np.linspace(-z+d*2,z-d*2,4):
            B(-x+d*2,-y+H*.055,x-d*2,-y+H*.19,a-d*.4,a+d*.4,3,'transverse folded returns')
        # corner bearing clips at four corners
        for a in (-x+d*.8,x-d*.8):
            for b in (-z+d*.8,z-d*.8):
                B(a-d*.72,-y+H*.16,a+d*.72,-y+H*.31,b-d*.72,b+d*.72,4,'corner seat')
        return elems
    if f==5:
        # Long common balcony deck/support plate. Full opaque deck continuously
        # carries its own original extent. Two deep longitudinal beams and
        # square cap shoes across bays read like a heavy transfer deck.
        top=H*.35; d=.18
        B(-x,y-top,x,y,-z,z,0,'exact continuous deck')
        B(-x+d,-y+H*.22,x-d,y-top,-z+d,z-d,1,'full opaque subdeck')
        for k,zz in enumerate((-z*.72,z*.72,0)):
            B(-x+d,-y,x-d,-y+H*.24,zz-d*.9,zz+d*.9,3,'continuous longitudinal girder')
        for a in np.linspace(-x+d*3,x-d*3,13):
            B(a-d*.9,-y+H*.05,a+d*.9,-y+H*.25,-z+d*2,z-d*2,2,'transverse cross member')
            for zz in [-z*.72,z*.72]:
                B(a-d*1.30,-y+H*.01,a+d*1.30,-y+H*.15,zz-d*1.35,zz+d*1.35,4,'cross member splice cap')
        for zz0,zz1 in [(-z,-z+d),(z-d,z)]:
            B(-x,y-top-H*.24,x,y-top,zz0,zz1,2,'full visible edge fascia')
        return elems
    raise ValueError(f)

FAMILIES=[
('01-offset-belt-truss','61',['337'],'46.8m existing wide low span; two-stage staggered web, center tie belt, paired side frames and original deck'),
('02-double-intersection-web','14',['282'],'33m existing tall crossing; oblique double-intersection lattice, end posts and original full deck'),
('03-collared-pier-shaft','503',['3441'],'34m existing opaque shaft; engaged corner pilasters, blind masonry cores and continuous cross-collars'),
('04-stepped-transfer-plate','503',['3470','3472'],'Two existing thick cast transfer/storey plate profiles with deep fascia, full bearing body and stepped underside'),
('05-folded-balcony-tray','2617',['21523','21521','21535','21536','21537','21534','21509','21538','21524','21522','21525','21508','21510','21512'],'Existing fourteen steel square balcony trays; paired folded rims, two-direction understiffeners and corner seats'),
('06-long-transfer-deck','2617',['21527','21514'],'Two existing 35.6m balcony carry-decks; longitudinal girder and transverse lattice of supports under stock plate')]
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
            if not row['v']:continue
            for o in row['o']:
                if str(o[1]) in ownerFamily:viewhits[str(o[1])]=viewhits.get(str(o[1]),0)+len(row['v'])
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
    if f>=2:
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
        fit=dict(design=name,group=group,piece=p['id'],pieceIndex=r['pieceIndex'],row=r['row'],cell=r['cell'],center=r['center'],half=r['half'],rot=r['rot'],paint=r['paint'],nativeHash=r['nativeHash'],stockTriangles=len(stockidx),candidateTriangles=len(b),candidateVertices=len(world),priorSourceRayHits=(prior['clearFAR'] if prior else 0),priorExactRankRow=bool(prior),previousRow=(prior['row'] if prior else None),previousPieceIndex=(prior['pieceIndex'] if prior else None),sourceEnvelopeMaxOverrunM=over,stockEnvelopeMaxOverrunM=actual_over,sourceTopPreserved=realTop,maxTopCornerErrorM=(float(topcorner) if topcorner is not None else None),sourceTopAreaM2=(float(toparea) if realTop else 0),stockTopAreaM2=(float(4*h[0]*h[2]) if realTop else 0),memberPrisms=len(mem),clipLocalMin=lo.tolist(),clipLocalMax=hi.tolist(),guardByLens=r['guardByLens'])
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
rec=dict(sourceCommit=D['receipt']['source'],sourceGroups=['61','14','503','2617'],selectedNativeRows=len(selected),targetUniqueSourcePieces=len(ownerFamily),uniqueDesigns=len(models),heldNativeRows=len(held),heldOwners=sorted(set(r['piece'] for r in held)),sourceWindowRegisterFileHashes=register_files,registeredClosedViews=0,priorRankedSourceRows=sum(r['priorExactRankRow'] for r in fits),stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=vo,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),maxTopCornerErrorM=max(r['maxTopCornerErrorM'] for r in fits if r['maxTopCornerErrorM'] is not None),sourceTopAreaM2=sum(r['stockTopAreaM2'] for r in fits),candidateTopAreaM2=sum(r['sourceTopAreaM2'] for r in fits),priorSourceSamples=sum(r['priorSourceRayHits'] for r in fits),nearRoofCollision='No changes to stock near/collision or roof/top. Dynamic whole-owner gate for near/card cover required. Source arch 3458 entirely held with its 8 nonrectangular hulls preserved; column21498 unchanged. These are optional FAR art GLBs; no runtime stitching or gameplay tested.',memberOverlapNote='Closed convex prisms overlap within physical joints. Not watertight union or collision mesh.')
wr('fit-receipt.json',rec);print(json.dumps(rec,indent=2))
