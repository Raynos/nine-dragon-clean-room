"""Four uninstalled structural systems, exact current native source OBBs; not collision geometry."""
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
  gl['materials'].append({'name':(['deck steel','web steel','splice/flange','underframe','counterbrace'] if p['kind']=='slab' else ['cast cap','sealed masonry core','edge band','underside rib','bearing detail'])[m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[np.clip(mat[m],0,1),1].tolist(),'roughnessFactor':.62 if p['kind']=='slab' else .90,'metallicFactor':.62 if p['kind']=='slab' else .04}})
 blob.extend(b'\0'*((-len(blob))%4));gl['buffers'].append({'byteLength':len(blob)})
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()
def design(p,f):
    W,H,D=p['size'];x,y,z=np.array(p['size'],float)/2
    elems=[]
    def B(x0,y0,x1,y1,z0,z1,m,name):
        if x1-x0>1e-8 and y1-y0>1e-8 and z1-z0>1e-8:elems.append((rect(x0,y0,x1,y1),z0,z1,m,name))
    def poly(q,z0,z1,m,name):
        elems.append((np.array(q,float),z0,z1,m,name))
    if f==0:
        # Actual 0.5m shallow exterior plates provide a continuous top.
        # Rolled/deep fascia strips, folded inset perimeter bevel and paired
        # long underside channel ribs. Original opaque roof/deck remains exact.
        t=H*.31;d=.14
        B(-x,y-t,x,y,-z,z,0,'uninterrupted source deck top')
        B(-x+d,-y+H*.22,x-d,y-t,-z+d,z-d,1,'continuous closed bearing core')
        # Continuous folded long side fascia: step outward at the upper lip,
        # inset to form a true bevel on each lower return.
        for sx in [-1,1]:
            a=sx*x;b=sx*(x-d);c=sx*(x-d*.44)
            poly([(a,y-t),(a,y-t-H*.16),(c,-y+H*.25),(b,-y+H*.25),(b,y-t)],-z,z,2,'folded long wall fascia bevel')
        for za,zb in [(-z,-z+d),(z-d,z)]:
            B(-x+d,-y+H*.25,x-d,y-t,za,zb,2,'closed end cap')
        for a in (-x*.71,x*.71):
            B(a-.13,-y,a+.13,-y+H*.25,-z+d*.9,z-d*.9,3,'closed longitudinal roll channel')
        for b in np.linspace(-z+d*3,z-d*3,max(5,int(D/2))):
            B(-x+d,-y+H*.09,x-d,-y+H*.27,b-.085,b+.085,4,'transverse support shoe')
        return elems
    if f==1:
        # Distinct, thicker 0.6m exterior steel plates on actual repeated
        # elevations. Cast/web seat profile and transverse deep returns with
        # folded seam caps, no diagonal or shallow rolled profile reuse.
        t=H*.28;d=.17
        B(-x,y-t,x,y,-z,z,0,'continuous upper bearing plate')
        B(-x+d,-y+H*.32,x-d,y-t,-z+d,z-d,1,'continuous sealed plate core')
        for sx in [-1,1]:
            a,b=(x-d,x) if sx==1 else (-x,-x+d)
            B(a,y-t-H*.24,b,y-t,-z,z,2,'full deep upper fascia')
            aa,bb=(x-d*.85,x-d*.20) if sx==1 else (-x+d*.20,-x+d*.85)
            B(aa,-y+H*.25,bb,y-t-H*.24,-z+d*.1,z-d*.1,4,'lower hat channel side lip')
        # Underplate pan seams and transverse stiffener beams; no holes through the top.
        B(-x+2*d,-y+H*.18,x-2*d,-y+H*.34,-z+2*d,z-2*d,3,'stepped recessed lower panel')
        for za,zb in [(-z,-z+d),(z-d,z)]:
            B(-x+d,-y+H*.22,x-d,y-t,za,zb,2,'closed end cap')
        for b in np.linspace(-z+d*2,z-d*2,max(5,int(D/1.65))):
            B(-x+d,-y,x-d,-y+H*.22,b-.10,b+.10,2,'transverse deep tee stiffener')
            for a in (-x*.70,x*.70):
                B(a-.19,-y+H*.07,a+.19,-y+H*.25,b-.17,b+.17,4,'tee splice cap')
        return elems
    if f==2:
        # Actual narrower inner plate line. Rectangular closed central tray
        # with independent folded end/side returns and diagonal under-seat
        # embossing. Geometry regenerates for both actual .5/.6m thicknesses.
        t=H*.36;d=.145
        B(-x,y-t,x,y,-z,z,0,'exact continuous deck top')
        B(-x+d,-y+H*.24,x-d,y-t,-z+d,z-d,1,'continuous closed bearing tray')
        for a,b in [(-x,-x+d),(x-d,x)]:
            B(a,-y+H*.27,b,y-t,-z,z,2,'square folded long lip')
        for za,zb in [(-z,-z+d),(z-d,z)]:
            B(-x+d,-y+H*.27,x-d,y-t,za,zb,3,'rectangular folded end return')
        for a in (-x*.52,0,x*.52):
            B(a-.11,-y,a+.11,-y+H*.26,-z+d,z-d,4,'continuous triple longitudinal channel')
        for b in np.linspace(-z+d*3,z-d*3,max(4,int(D/2.7))):
            for a in (-x*.72,x*.72):
                B(a-.14,-y+H*.055,a+.14,-y+H*.30,b-.16,b+.16,2,'paired edge seat clip')
            B(-x+d,-y+H*.065,x-d,-y+H*.25,b-.070,b+.070,3,'short web cross brace')
        return elems
    if f==3:
        # Actual 4.1m opaque base source under first exterior line,
        # paint16 structural mass. Use solid backing, retained horizontal
        # planes, large recess bands, no household-window invention.
        cap=.31;d=.32
        B(-x,y-cap,x,y,-z,z,0,'original full upper plane')
        B(-x,-y,x,-y+cap,-z,z,0,'original full lower plane')
        B(-x+d,-y+cap,x-d,y-cap,-z+d,z-d,1,'closed concrete backing')
        for sx in [-1,1]:
            a,b=(x-2*d,x) if sx==1 else (-x,-x+2*d)
            for sz in [-1,1]:
                c,e=(z-2*d,z) if sz==1 else (-z,-z+2*d)
                B(a,-y+cap,b,y-cap,c,e,2,'engaged corner-bearing pier')
        for side in [-1,1]:
            za,zb=(-z,-z+d) if side<0 else (z-d,z)
            for a in np.linspace(-x+d*2,x-d*2,4):
                B(a-.13,-y+cap,a+.13,y-cap,za,zb,2,'engaged primary vertical pilaster')
            for h in (-y*.37,y*.37):
                a,b=(za+.035,zb) if side<0 else (za,zb-.035)
                B(-x+d,h-.095,x-d,h+.095,a,b,3,'recessed broad transverse horizontal course')
        for side in [-1,1]:
            a,b=(-x,-x+d) if side<0 else (x-d,x)
            for zz in np.linspace(-z+d*2,z-d*2,8):
                B(a,-y+cap,b,y-cap,zz-.11,zz+.11,2,'long face full-height rib')
            for h in (-y*.37,y*.37):
                aa,bb=(a+.025,b) if side<0 else (a,b-.025)
                B(aa,h-.13,bb,h+.13,-z+d,z-d,3,'recessed long structural joint')
        return elems
    raise ValueError(f)

FAMILIES=[
('01-rolled-outer-plate','2668',['22379','22374','22371','22392','22357','22344','22339','22336','22384','22363','22366','22328','22331','22349','22387','22352'],'Sixteen existing 0.5m outer-line plates with rolled fascia bevel and paired underside channels'),
('02-deep-tee-outer-plate','2668',['22381','22376','22389','22346','22368','22341','22360','22333','22325','22354'],'Ten existing 0.6m outer-line plates, deeper layered fascia and independent transverse tee beams'),
('03-closed-inner-service-tray','2668',['22295','22292','22319','22316','22322','22289','22313','22304','22310','22301'],'Ten existing narrow inner-line plates, folded closed perimeter and triple longitudinal channels'),
('04-coursed-base-bearing','2668',['22358'],'One existing 4.1m tall solid support mass, closed core with structural piers and recessed masonry courses')]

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
    if f==3:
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
rec=dict(sourceCommit=D['receipt']['source'],sourceGroups=['2668'],selectedNativeRows=len(selected),targetUniqueSourcePieces=len(ownerFamily),uniqueDesigns=len(models),heldNativeRows=len(held),heldOwners=sorted(set(r['piece'] for r in held)),sourceWindowRegisterFileHashes=register_files,registeredClosedViews=0,priorRankedSourceRows=sum(r['priorExactRankRow'] for r in fits),stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=vo,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),maxTopCornerErrorM=max(r['maxTopCornerErrorM'] for r in fits if r['maxTopCornerErrorM'] is not None),sourceTopAreaM2=sum(r['stockTopAreaM2'] for r in fits),candidateTopAreaM2=sum(r['sourceTopAreaM2'] for r in fits),priorSourceSamples=sum(r['priorSourceRayHits'] for r in fits),nearRoofCollision='No changes to stock near/collision or roof/top. Dynamic whole-owner gate for near/card cover required. All nonqueued source owners unchanged. These are optional FAR art GLBs; no runtime stitching or gameplay tested.',memberOverlapNote='Closed convex prisms overlap within physical joints. Not watertight union or collision mesh.')
wr('fit-receipt.json',rec);print(json.dumps(rec,indent=2))
