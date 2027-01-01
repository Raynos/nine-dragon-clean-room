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
  gl['materials'].append({'name':(['deck steel','web steel','splice/flange','underframe','counterbrace'] if p['g'] in ['3','2','127','2123'] else ['cast cap','sealed masonry core','edge band','underside rib','bearing detail'])[m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[np.clip(mat[m],0,1),1].tolist(),'roughnessFactor':.62 if p['g'] in ['3','2','127','2123'] else .90,'metallicFactor':.62 if p['g'] in ['3','2','127','2123'] else .04}})
 blob.extend(b'\0'*((-len(blob))%4));gl['buffers'].append({'byteLength':len(blob)})
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()
def design(p,f):
    W,H,D=p['size'];x,y,z=np.array(p['size'],float)/2
    elems=[]
    def B(x0,y0,x1,y1,z0,z1,m,name):
        if x1-x0>1e-8 and y1-y0>1e-8 and z1-z0>1e-8:elems.append((rect(x0,y0,x1,y1),z0,z1,m,name))
    def Dg(a,b,c,d,width,z0,z1,m,name):
        elems.append((beam(a,b,c,d,width),z0,z1,m,name))
    def poly(q,z0,z1,m,name):
        elems.append((np.array(q,float),z0,z1,m,name))
    if f in (0,1,2):
        # These are opaque native paint19 steel girder boxes, not truss placeholders.
        # Maintain original entire top and base footprints (render shell, not new collision),
        # and an opaque body behind any inset; no new see-through gaps.
        cap=H*(.21 if f==0 else .15); d=min(D*.18,.38)
        B(-x,y-cap,x,y,-z,z,0,'continuous exact source top flange')
        B(-x,-y,x,-y+cap,-z,z,0,'continuous exact source bottom flange')
        B(-x,-y+cap,x,y-cap,-z+d,z-d,1,'opaque solid full length backing')
        if f==0:
            # Wide shallow transfer girders. Repeated folded shallow trapezoid
            # slip panels are backed by the sealed central mass and trapped
            # between the uninterrupted steel flange lips.
            n=7;stations=np.linspace(-x,x,n+1)
            for side in (-1,1):
                za,zb=(-z,-z+d) if side<0 else (z-d,z)
                for k,a in enumerate(stations):
                    B(a-.12,-y+cap,a+.12,y-cap,za,zb,2,'full depth flange stiffener')
                for a,b in zip(stations[:-1],stations[1:]):
                    w=(b-a)*.16;yy=y-cap;yb=-y+cap
                    # broad trapezoid pads create a varied shadow geometry
                    poly([(a+w,yb),(b-w,yb),(b-w*.44,yb+H*.20),(a+w*.44,yb+H*.20)],za,zb,3,'folded lower bearing flange')
                    poly([(a+w,yy),(a+w*.44,yy-H*.20),(b-w*.44,yy-H*.20),(b-w,yy)],za,zb,2,'folded upper bearing flange')
                    B(a+w,yb+H*.24,b-w,yy-H*.24,za+(0 if side<0 else d*.37),zb-(d*.37 if side<0 else 0),4,'recessed center plate')
            # visible end bearing covers
            B(-x,-y+cap,-x+.32,y-cap,-z,z,2,'closed end compression diaphragm')
            B(x-.32,-y+cap,x,y-cap,-z,z,2,'closed end compression diaphragm')
        elif f==1:
            # Deep narrow beam as a welded box with continuous horizontal
            # hat rib, shear-key double diagonals on an opaque backing,
            # broad individual end shoes. Not a recolour of shallow beam.
            stations=np.linspace(-x+.21,x-.21,7); yb=-y+cap;yy=y-cap
            for side in (-1,1):
                za,zb=(-z,-z+d) if side<0 else (z-d,z)
                B(-x,-.09,x,.09,za+(.045 if side<0 else 0),zb-(.045 if side>0 else 0),3,'continuous center stiffener rib')
                for i,a in enumerate(stations):
                    B(a-.10,yb,a+.10,yy,za,zb,2,'vertical welded diaphragm rib')
                for i,(a,b) in enumerate(zip(stations[:-1],stations[1:])):
                    n=(a+b)/2
                    if i%2==0:
                        Dg(a+.1,yb+.02,n,.0,.17,za+(.022 if side<0 else 0),zb-(.022 if side>0 else 0),2,'lower compression chevron')
                        Dg(n,0,b-.1,yy-.02,.17,za+(.022 if side<0 else 0),zb-(.022 if side>0 else 0),2,'upper compression chevron')
                    else:
                        Dg(a+.1,yy-.02,n,0,.17,za+(.022 if side<0 else 0),zb-(.022 if side>0 else 0),2,'upper return chevron')
                        Dg(n,0,b-.1,yb+.02,.17,za+(.022 if side<0 else 0),zb-(.022 if side>0 else 0),2,'lower return chevron')
                    B(n-.17,-.17,n+.17,.17,za,zb,4,'overlapping raised gusset seat')
                for a in (-x+.18,x-.18):
                    B(a-.18,yb,a+.18,yy,za,zb,2,'end bearing cap')
        else:
            # Deep square transfer box with two stepped continuous flange
            # bands and framed vertical built-up splices, no chevron topology.
            top=y-cap;bot=-y+cap
            stations=np.linspace(-x,x,9)
            for side in (-1,1):
                za,zb=(-z,-z+d) if side<0 else (z-d,z)
                B(-x,top-H*.13,x,top,za+(.032 if side<0 else 0),zb-(.032 if side>0 else 0),2,'upper raised flange return')
                B(-x,bot,x,bot+H*.13,za+(.032 if side<0 else 0),zb-(.032 if side>0 else 0),3,'bottom raised flange return')
                a0,b0=(za+d*.27,zb) if side==1 else (za,zb-d*.27)
                B(-x,-H*.075,x,H*.075,a0,b0,4,'raised continuous middle weld band')
                for i,a in enumerate(stations):
                    width=.18 if i%2==0 else .12
                    B(a-width,bot,a+width,top,za+(.012 if side<0 else 0),zb-(.012 if side>0 else 0),2,'paired vertical stiffener')
                    if i%2==0:
                        for off in (-H*.20,H*.20):
                            B(a-.28,off-.13,a+.28,off+.13,za,zb,3,'broad splice plate')
                for a,b in zip(stations[:-1],stations[1:]):
                    za2,zb2=(za,zb-d*.45) if side==-1 else (za+d*.45,zb)
                    B(a+.31,bot+H*.17,b-.31,-H*.10,za2,zb2,4,'recessed lower steel cassette')
                    B(a+.31,H*.10,b-.31,top-H*.17,za2,zb2,4,'recessed upper steel cassette')
            B(-x,bot,-x+.21,top,-z,z,2,'closed end diaphragm')
            B(x-.21,bot,x,top,-z,z,2,'closed end diaphragm')
        return elems
    if f==3:
        # Existing actual kind=truss/lattice, near appearance untouched.
        # Warren geometry, continuous exact top deck, alternating triangular
        # web with horizontal splice blocks and discrete intermediate
        # cantilever shoes, dual exterior frames.
        deck=H*.12;chord=H*.12;web=H*.076;width=min(.63,D*.115)
        B(-x,y-deck,x,y,-z,z,0,'continuous unchanged deck')
        bot=-y+chord/2;top=y-deck-web*.25
        nodes=np.linspace(-x+web*.65,x-web*.65,11)
        for side in (-1,1):
            a,b=(-z,-z+width) if side<0 else (z-width,z)
            B(-x,-y,x,-y+chord,a,b,1,'continuous closed lower chord')
            B(-x,y-deck-web*.36,x,y-deck,a,b,2,'continuous upper fascia')
            for i,(s,t) in enumerate(zip(nodes[:-1],nodes[1:])):
                mid=(s+t)/2
                Dg(s,bot,mid,top,web,a+.015,b-.015,1,'Warren ascending principal diagonal')
                Dg(mid,top,t,bot,web,a+.015,b-.015,1,'Warren descending principal diagonal')
                B(mid-web*.78,top-web*.7,mid+web*.78,top+web*.23,a,b,2,'upper triangular-node splice')
                if i%2==0:
                    B(mid-web*.36,bot,mid+web*.36,top,a+.075,b-.075,4,'secondary vertical hanger')
            for n in nodes:
                B(n-web*.69,bot-web*.36,n+web*.69,bot+web*.48,a,b,3,'lower node splice block')
            for n in [nodes[0],nodes[-1]]:
                B(n-web*.65,bot,n+web*.65,top,a,b,2,'vertical end compression post')
        for n in nodes:
            B(n-web*.48,-y,n+web*.48,-y+chord*.85,-z+width*.1,z-width*.1,3,'transverse lower frame connector')
        return elems
    if f==4:
        # Exact worker-free closed steel shell. No new simulated apartment
        # openings, glazing, light emission, or silhouette expansion.
        cap=.37;d=.24
        B(-x,y-cap,x,y,-z,z,0,'continuous unchanged roof')
        B(-x,-y,x,-y+cap,-z,z,2,'continuous unchanged floor')
        B(-x+d,-y+cap,x-d,y-cap,-z+d,z-d,1,'closed opaque shell backing')
        for sx in [-1,1]:
            for sz in [-1,1]:
                a,b=(x-2*d,x) if sx>0 else (-x,-x+2*d)
                c,e=(z-2*d,z) if sz>0 else (-z,-z+2*d)
                B(a,-y+cap,b,y-cap,c,e,0,'deep corner seam column')
        yb,yt=-y+cap,y-cap
        for side in (-1,1):
            za,zb=(-z,-z+d) if side<0 else (z-d,z)
            # ribbed broad steel skin with continuous horizontal seams.
            for j,a in enumerate(np.linspace(-x+d*2,x-d*2,13)):
                w=.15 if j%3==0 else .065
                B(a-w,yb,a+w,yt,za,zb,2 if j%3==0 else 4,'full height standing seam ribs')
            for a in (-y*.45,y*.45):
                B(-x+d,a-.10,x-d,a+.10,za+(.018 if side<0 else 0),zb-(.018 if side>0 else 0),3,'continuous folded horizontal skin joint')
        for side in (-1,1):
            a,b=(-x,-x+d) if side<0 else (x-d,x)
            for j,zz in enumerate(np.linspace(-z+d*2,z-d*2,9)):
                w=.15 if j%4==0 else .065
                B(a,yb,b,yt,zz-w,zz+w,2 if j%4==0 else 4,'side standing seam rails')
            for h in (-y*.45,y*.45):
                B(a+(.018 if side<0 else 0),h-.10,b-(.018 if side>0 else 0),h+.10,-z+d,z-d,3,'side folded skin joint')
        return elems
    raise ValueError(f)

FAMILIES=[
('01-folded-shallow-transfer','3+2',['198','183'],'Actual 18.6m shallow steel transfer girders, full sealed central core; folded trapezoid flange pads and intact top/base'),
('02-shear-key-welded-box','3',['199','200'],'Actual narrow 18.6m box girders, diagonal compression ribs and welded center stiffener on opaque backing'),
('03-stepped-splice-transfer','2',['182'],'Actual deeper 18.6m transfer girder, stepped upper/lower bands and broad steel splice plates'),
('04-warren-hanger-lattice','127',['491'],'Actual 41.542m open lattice source truss; double Warren triangular frame, intermediate hangers and exact continuous deck'),
('05-standing-seam-shell','2123',['19513','19514'],'Actual two worker-free steel shells; opaque standing seam skin, corner seams and retained original roof/floor')]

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
rec=dict(sourceCommit=D['receipt']['source'],sourceGroups=['3','2','127','2123'],selectedNativeRows=len(selected),targetUniqueSourcePieces=len(ownerFamily),uniqueDesigns=len(models),heldNativeRows=len(held),heldOwners=sorted(set(r['piece'] for r in held)),sourceWindowRegisterFileHashes=register_files,registeredClosedViews=0,priorRankedSourceRows=sum(r['priorExactRankRow'] for r in fits),stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=vo,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),maxTopCornerErrorM=max(r['maxTopCornerErrorM'] for r in fits if r['maxTopCornerErrorM'] is not None),sourceTopAreaM2=sum(r['stockTopAreaM2'] for r in fits),candidateTopAreaM2=sum(r['sourceTopAreaM2'] for r in fits),priorSourceSamples=sum(r['priorSourceRayHits'] for r in fits),nearRoofCollision='No changes to stock near/collision or roof/top. Dynamic whole-owner gate for near/card cover required. Conditional worker rows 192 and 186 unchanged. These are optional FAR art GLBs; no runtime stitching or gameplay tested.',memberOverlapNote='Closed convex prisms overlap within physical joints. Not watertight union or collision mesh.')
wr('fit-receipt.json',rec);print(json.dumps(rec,indent=2))
