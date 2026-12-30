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
  # Material-depth priority: touching structural members use the source outer plane only
  # for full primary cap / main ribs (m0/m2). Secondary colors are recessed by a few
  # millimetres, eliminating differently coloured coincident exterior surfaces without
  # enlarging the OBB or moving original stock roof/base planes. Internal overlapping
  # structural joint solids remain intentionally separate, not a collision mesh.
  inset={0:0.,1:.006,2:0.,3:.012,4:.018}[m]
  if inset:
   q=q.copy()
   for ax in (0,1):
    if ax==1 and m==1:continue
    shrink=inset*(.5 if ax==1 else 1.0);mi=float(q[:,ax].min());ma=float(q[:,ax].max());span=ma-mi
    if span>1e-8:
     d=min(shrink,span*.12);q[:,ax]=(q[:,ax]-(mi+ma)*.5)*(1-2*d/span)+(mi+ma)*.5
   d=min(inset,(b-a)*.12);a+=d;b-=d
  # normalize winding, independent of shape constructor
  area=np.sum(q[:,0]*np.roll(q[:,1],-1)-q[:,1]*np.roll(q[:,0],-1))
  if area<0:q=q[::-1]
  limits=np.array([inset,inset*.5 if m in (3,4) else 0,inset])
  for ax in range(2):
   q=clip(q,ax,lo[ax]+limits[ax],1)
   if len(q)<3:break
   q=clip(q,ax,hi[ax]-limits[ax],-1)
   if len(q)<3:break
  a=max(a,lo[2]+limits[2]);b=min(b,hi[2]-limits[2])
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
 gl={'asset':{'version':'2.0','generator':'Nine Dragon H14 source-bound structural architecture'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':path.stem}],'meshes':[{'primitives':[]}],'materials':[],'bufferViews':[],'accessors':[],'buffers':[]};blob=bytearray()
 def acc(a,kind,ctype,target):
  a=np.asarray(a);blob.extend(b'\0'*((-len(blob))%4));off=len(blob);raw=a.tobytes();blob.extend(raw);bv=len(gl['bufferViews']);gl['bufferViews'].append(dict(buffer=0,byteOffset=off,byteLength=len(raw),target=target));r=dict(bufferView=bv,componentType=ctype,count=len(a),type=kind)
  if kind=='VEC3' and target==34962:r.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  i=len(gl['accessors']);gl['accessors'].append(r);return i
 for m in sorted(set(map(int,M))):
  tri=V[T[M==m]];N=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);N/=np.linalg.norm(N,axis=1)[:,None];Q=tri.reshape(-1,3)
  a=acc(Q.astype('<f4'),'VEC3',5126,34962);b=acc(np.repeat(N,3,axis=0).astype('<f4'),'VEC3',5126,34962);c=acc(np.arange(len(Q),dtype='<u4'),'SCALAR',5125,34963)
  gl['meshes'][0]['primitives'].append({'attributes':{'POSITION':a,'NORMAL':b},'indices':c,'material':len(gl['materials'])})
  gl['materials'].append({'name':(['deck steel','web steel','splice/flange','underframe','counterbrace'] if p['g'] in ['286','299','123','2125'] or p['id'] in ['205','252'] else ['cast cap','sealed masonry core','edge band','underside rib','bearing detail'])[m],'pbrMetallicRoughness':{'baseColorFactor':np.r_[np.clip(mat[m],0,1),1].tolist(),'roughnessFactor':.62 if p['g'] in ['286','299','123','2125'] or p['id'] in ['205','252'] else .90,'metallicFactor':.62 if p['g'] in ['286','299','123','2125'] or p['id'] in ['205','252'] else .04}})
 blob.extend(b'\0'*((-len(blob))%4));gl['buffers'].append({'byteLength':len(blob)})
 j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
 return hashlib.sha256(path.read_bytes()).hexdigest()
def design(p,f):
    W,H,D=p['size'];x,y,z=np.asarray(p['size'],float)/2;elems=[]
    def B(a,b,c,d,u,v,m,name):
        if c-a>1e-7 and d-b>1e-7 and v-u>1e-7:elems.append((rect(a,b,c,d),u,v,m,name))
    def S(a,b,c,d,width,u,v,m,name):
        if v-u>1e-7:elems.append((beam(a,b,c,d,width),u,v,m,name))
    def P(q,u,v,m,name):
        if v-u>1e-7:elems.append((np.asarray(q,float),u,v,m,name))
    def front(side,dep):
        return (-z,-z+dep) if side<0 else (z-dep,z)
    def side_range(side,dep):
        return (-x,-x+dep) if side<0 else(x-dep,x)
    def cap_pair(cap,dx,dz):
        # One intact full stock top and base, all other solids stop between these elevations.
        B(-x,y-cap,x,y,-z,z,0,'exact original full top cap')
        B(-x,-y,x,-y+cap,-z,z,0,'exact original full base cap')
        lo=-y+cap;hi=y-cap
        B(-x+dx,lo,x-dx,hi,-z+dz,z-dz,1,'closed opaque structural center')
        for sx in (-1,1):
            aa,bb=side_range(sx,dx*1.9)
            for sz in (-1,1):
                u,v=front(sz,dz*1.9)
                B(aa,lo,bb,hi,u,v,2,'continuous original silhouette corner post')
        return lo,hi
    def ring(y0,y1,dx,dz,m,name,edge=.0):
        # Belt courses preserving original envelope without covering the top cap.
        B(-x+edge,y0,x-edge,y1,-z+edge,-z+dz,m,name)
        B(-x+edge,y0,x-edge,y1,z-dz,z-edge,m,name)
        B(-x+edge,y0,-x+dx,y1,-z+dz,z-dz,m,name)
        B(x-dx,y0,x-edge,y1,-z+dz,z-dz,m,name)
    if f in(0,1,2):
        # Actual native kind=truss, mat=lattice source. These are three structurally distinct
        # open-web geometry families; they retain the original top deck footprint and stock
        # outer dimensions exactly. No new collision, roof or source owner inserted.
        deck=H*(.17 if f==0 else .13);ch=H*(.13 if f==0 else .10)
        web=H*(.071 if f==0 else .065);face=min(D*.11,.52)
        B(-x,y-deck,x,y,-z,z,0,'complete exact stock top deck')
        low=-y+ch*.57;high=y-deck
        nodes=np.linspace(-x+web*.65,x-web*.65,[13,10,12][f])
        for sz in (-1,1):
            u,v=front(sz,face)
            B(-x,-y,x,-y+ch,u,v,1,'full continuous lower chord')
            B(-x,high-web*.47,x,high,u,v,2,'full upper welded flange fascia')
            for i,n in enumerate(nodes):
                ww=web*.42 if i not in(0,len(nodes)-1) else web*.85
                B(n-ww,low,n+ww,high,u,v,1,'portal post')
                B(n-web*.89,low-web*.14,n+web*.89,low+web*.69,u,v,3,'lower node seat')
                B(n-web*.83,high-web*.86,n+web*.83,high,u,v,2,'upper node seat')
            for k,(a,b) in enumerate(zip(nodes[:-1],nodes[1:])):
                mid=(a+b)*.5
                if f==0:
                    # Low transfer web: alternate raised/lowered triangular field, twin inner hanger stubs.
                    pivot=low+H*.44 if k%2==0 else high-H*.34
                    S(a,low,mid,pivot,web,u+.018,v-.018,1,'lower triangular transfer brace')
                    S(mid,pivot,b,high,web,u+.018,v-.018,1,'upper triangular transfer brace')
                    S(mid,pivot,mid,high if k%2==0 else low,web*.69,u+.045,v-.045,4,'short kingpost')
                    B(mid-web*.62,pivot-web*.62,mid+web*.62,pivot+web*.62,u,v,2,'triangular node gusset')
                elif f==1:
                    # Deep K-braced shell. Two diagonals meet a central upright tied to opposite ends,
                    # full-height posts and broad mid-wall steel plates create a large, legible silhouette.
                    if k%2==0:
                        S(a,low,b,high-H*.32,web,u+.024,v-.024,1,'lower K member')
                        S(a,high,b,high-H*.32,web,u+.024,v-.024,1,'upper K member')
                        B(b-web*.72,high-H*.32-web*.69,b+web*.72,high-H*.32+web*.69,u,v,2,'K mid-junction plate')
                    else:
                        S(a,high-H*.32,b,low,web,u+.024,v-.024,1,'return lower K member')
                        S(a,high-H*.32,b,high,web,u+.024,v-.024,1,'return upper K member')
                        B(a-web*.72,high-H*.32-web*.69,a+web*.72,high-H*.32+web*.69,u,v,2,'return junction plate')
                    if k%3==0:B(mid-web*.29,low,mid+web*.29,high-web*.11,u+.06,v-.06,4,'secondary compression hanger')
                else:
                    # Alternating crossed lattice X panel and deep chevron, unlike former Warren or Pratt.
                    S(a,low,b,high,web,u+.015,v-.015,1,'primary lattice diagonal')
                    if k%2==0:
                        S(a,high,b,low,web*.76,u+.042,v-.042,4,'crossed wind diagonal')
                        B(mid-web*.66,(low+high)*.5-web*.65,mid+web*.66,(low+high)*.5+web*.65,u,v,3,'central X node plate')
                    else:
                        S(a,high,mid,low+H*.24,web*.76,u+.04,v-.04,4,'short opposing V-brace')
                        S(mid,low+H*.24,b,high,web*.76,u+.04,v-.04,4,'short opposing V-brace return')
            for n in (nodes[0],nodes[-1]):
                B(n-web*.92,low,n+web*.92,high,u,v,2,'end portal compression plate')
        for n in nodes:
            B(n-web*.46,-y+ch*.05,n+web*.46,-y+ch*.78,-z+face*.65,z-face*.65,3,'transverse lower cross beam')
        if f==1:
            for a,b in zip(nodes[:-1],nodes[1:]):
                mid=(a+b)*.5
                B(mid-web*.30,high-web*.8,mid+web*.30,high,-z+face*.7,z-face*.7,4,'upper cross seat under deck')
        return elems
    if f==3:
        # Opaque folded steel girder at existing groups 4 and 7. Strong diagonal flange crease
        # with regular thickened web panels, original upper/lower plane and closed central web.
        cap=H*.18;dep=min(z*.4,.29);lo,hi=cap_pair(cap,min(x*.10,.27),dep)
        nodes=np.linspace(-x+.31,x-.31,9)
        for sz in (-1,1):
            u,v=front(sz,dep)
            for k,n in enumerate(nodes):
                B(n-.13,lo,n+.13,hi,u,v,2,'web compression rib')
                if k%2==0:B(n-.29,(lo+hi)*.5-.11,n+.29,(lo+hi)*.5+.11,u,v,3,'polygonal web connection seat')
            for k,(a,b) in enumerate(zip(nodes[:-1],nodes[1:])):
                d=b-a;mid=(a+b)*.5
                P([(a+.18,lo),(b-.18,lo),(b-d*.32,lo+H*.22),(a+d*.32,lo+H*.22)],u,v,3,'folded lower web shoe')
                P([(a+.18,hi),(a+d*.32,hi-H*.18),(b-d*.32,hi-H*.18),(b-.18,hi)],u,v,2,'folded upper web shoe')
                S(a+.20,lo+H*.20,b-.20,hi-H*.16,.09,u+(dep*.18 if sz<0 else 0),v-(dep*.18 if sz>0 else 0),4,'recessed diagonal web fold')
        return elems
    if f in(4,8,9):
        # All are actual opaque tower support pillars. Full upper/base slab load path remains,
        # physically distinct collar layouts and deep continuous side shadow ribs.
        cap=min(.65,H*.055);dx=min(.29,x*.33);dz=min(.29,z*.33);lo,hi=cap_pair(cap,dx,dz);hh=hi-lo
        if f==4:
            levels=[lo+hh*.11,lo+hh*.47,lo+hh*.82]
            belts=[min(.32,H*.018),min(.50,H*.026),min(.34,H*.019)]
        elif f==8:
            levels=[lo+hh*.085,lo+hh*.27,lo+hh*.44,lo+hh*.62,lo+hh*.80,lo+hh*.93]
            belts=[.53,.31,.55,.31,.55,.53]
        else:
            levels=[lo+hh*.14,lo+hh*.34,lo+hh*.72,lo+hh*.89]
            belts=[.42,.25,.25,.42]
        for j,(h,b) in enumerate(zip(levels,belts)):
            ring(h-b*.5,h+b*.5,dx,dz,2 if j%2==0 else 3,'continuous load transfer collar')
            if f==8:
                ring(h-b*.92,h-b*.68,dx*.83,dz*.83,4,'secondary recessed collar course',.035)
        a=[lo]+[h for h in levels]+[hi]
        for sz in(-1,1):
            u,v=front(sz,dz)
            if f==8:
                # Long tower pier: two slender flutes between original corners and a central pier rail.
                for n in np.linspace(-x*.59,x*.59,3):
                    B(n-.095,lo,n+.095,hi,u,v,4,'long continuous pier flute')
            elif f==9:
                for n in [-x*.46,x*.46]:
                    B(n-.18,lo,n+.18,hi,u,v,2,'paired wide recessed pier ribs')
            else:
                B(-x*.15,lo,x*.15,hi,u,v,2,'continuous broad load-bearing central spine')
            for j,(bot,top) in enumerate(zip(a[:-1],a[1:])):
                h=top-bot;off=min(.42,h*.18)
                if f==4:
                    P([(-x*.73,bot),(-x*.18,bot+off),(-x*.18,top-off),(-x*.73,top)],u,v,3,'left tapered shoulder pier')
                    P([(x*.18,bot+off),(x*.73,bot),(x*.73,top),(x*.18,top-off)],u,v,3,'right tapered shoulder pier')
                elif f==8:
                    for left in [-x*.8,x*.32]:
                        wid=x*.48
                        P([(left,bot+.04),(left+wid,bot+off),(left+wid,bot+off+.23),(left,bot+.32)],u,v,3,'asymmetric collar gusset band')
                else:
                    S(-x*.67,bot+off,x*.67,top-off,min(.21,h*.09),u+(dz*.14 if sz<0 else 0),v-(dz*.14 if sz>0 else 0),4,'short pier raised diagonal brace')
        for sx in(-1,1):
            aa,bb=side_range(sx,dx)
            for zz in ([-z*.42,z*.42] if f!=4 else [0]):
                B(aa,lo,bb,hi,zz-.105,zz+.105,4,'side continuous load rail')
            for h,b in zip(levels,belts):
                B(aa,h-b*.5,bb,h+b*.5,-z*.43,z*.43,2,'side collar extension')
        return elems
    if f in(5,11):
        # Heavy masonry bearing pedestal. A complete opaque core is stepped back between full
        # intact bearing planes. Large different visible footprints: existing square 6.459m
        # footing and wide 25×27m load-transfer base.
        cap=H*(.16 if f==5 else .14);dx=min(.56,x*.22);dz=min(.56,z*.22);lo,hi=cap_pair(cap,dx,dz);hh=hi-lo
        if f==5:
            ring(lo+hh*.11,lo+hh*.28,dx,dz,2,'thick footing horizontal toe course')
            ring(hi-hh*.25,hi-hh*.09,dx,dz,2,'thick footing shoulder course')
            runs=3
        else:
            for j,h in enumerate([lo+hh*.10,lo+hh*.38,lo+hh*.74]):
                ring(h,h+hh*.16,dx,dz,2 if j%2==0 else 3,'large foundation tier course')
            runs=8
        for sz in(-1,1):
            u,v=front(sz,dz)
            ns=np.linspace(-x+.25,x-.25,runs+1)
            for n in ns:
                B(n-.15,lo,n+.15,hi,u,v,2,'broad vertical foundation expansion pier')
            for a,b in zip(ns[:-1],ns[1:]):
                w=b-a
                P([(a+w*.22,lo+.05),(b-w*.22,lo+.05),(b-w*.29,hi-.08),(a+w*.29,hi-.08)],u+(dz*.25 if sz<0 else 0),v-(dz*.25 if sz>0 else 0),4,'taper recessed footing field')
        for sx in(-1,1):
            aa,bb=side_range(sx,dx)
            for zz in np.linspace(-z+.3,z-.3,runs+1):
                B(aa,lo,bb,hi,zz-.15,zz+.15,2,'side footing joint pier')
        return elems
    if f==6:
        # Existing 18.6m long narrow closed steel wall strip (13 real repeated owners).
        # Broader physical lap ribs and repeated diagonally folded plates, no apertures.
        cap=H*.13;dep=min(z*.33,.095);lo,hi=cap_pair(cap,min(.25,x*.05),dep)
        ns=np.linspace(-x+.27,x-.27,11)
        for sz in(-1,1):
            u,v=front(sz,dep)
            B(-x,lo,x,lo+.12,u,v,3,'continuous lower lap return')
            B(-x,hi-.12,x,hi,u,v,2,'continuous upper lap return')
            for n in ns:
                B(n-.085,lo,n+.085,hi,u,v,2,'true standing folded seam')
            for k,(a,b) in enumerate(zip(ns[:-1],ns[1:])):
                d=b-a;mid=(a+b)*.5
                P([(a+.1,lo+.12),(b-.10,lo+.12),(b-d*.25,hi-.12),(a+d*.30,hi-.12)],u+(dep*.28 if sz<0 else 0),v-(dep*.28 if sz>0 else 0),4,'closed recessed folded siding sheet')
                B(mid-.06,lo+.15,mid+.06,hi-.13,u,v,3,'secondary embossed seam finger')
        return elems
    if f in(7,10):
        # Existing bridge spans / broad elevated deck. Continuous original roof (walk surface)
        # and underside remain, physically recessed edge beam faces and full load-bearing core.
        cap=H*(.22 if f==7 else .18);dep=min(z*.09,.35 if f==7 else .15)
        lo,hi=cap_pair(cap,min(x*.05,.28),dep)
        if f==7:
            ns=np.linspace(-x+.32,x-.32,13)
            for sz in(-1,1):
                u,v=front(sz,dep)
                B(-x,hi-H*.10,x,hi,u,v,2,'continuous deep bridge lip')
                B(-x,lo,x,lo+H*.10,u,v,3,'continuous lower bridge soffit return')
                for j,n in enumerate(ns):
                    width=.16 if j%3 else .28
                    B(n-width,lo,n+width,hi,u,v,2,'bridge shear key plate')
                for j,(a,b) in enumerate(zip(ns[:-1],ns[1:])):
                    wid=(b-a)*.17
                    P([(a+wid,lo),(b-wid,lo),(b-wid*.45,lo+H*.20),(a+wid*.45,lo+H*.20)],u,v,3,'tapered underside haunch')
                    P([(a+wid,hi),(a+wid*.45,hi-H*.15),(b-wid*.45,hi-H*.15),(b-wid,hi)],u,v,2,'tapered edge bevel')
        else:
            # Wide but low platform fascia: nested double returns spaced around entire original
            # perimeter, true coarse edge profiles rather than another narrow bridge girder.
            ring(hi-.055,hi,dep,dep,2,'broad platform drip edge')
            ring(lo,lo+.055,dep,dep,3,'broad platform underside return')
            ns=np.linspace(-x+.25,x-.25,9)
            for sz in(-1,1):
                u,v=front(sz,dep)
                for a,b in zip(ns[:-1],ns[1:]):
                    w=b-a
                    P([(a+.08,lo+.06),(b-.08,lo+.06),(b-w*.28,hi-.06),(a+w*.28,hi-.06)],u,v,4,'shallow taper drip field')
            for sx in(-1,1):
                aa,bb=side_range(sx,min(.28,x*.05))
                for zz in np.linspace(-z+.25,z-.25,8):
                    B(aa,lo,bb,hi,zz-.085,zz+.085,2,'platform side fascia stiffener')
        return elems
    raise ValueError(f)


FAMILIES=[
 ('01-shallow-kingpost-transfer-lattice','286',['2778'],'Actual 39.356m shallow lattice bridge: paired alternating kingpost fields, exact continuous deck'),
 ('02-deep-k-braced-transfer-truss','299',['2948'],'Actual 53.381m deep native open truss: full K compression lattice panels, cross ties and original deck'),
 ('03-x-chevron-rail-lattice','123',['485'],'Actual 41.243m native truss: alternate full X wind braces and opposing lower chevron lattice, exact deck'),
 ('04-folded-closed-steel-transfer-web','4+7',['205','252'],'Actual two 18.6m steel girder spans, large folded web panel, opaque backing and stock intact top/base'),
 ('05-shouldered-masonry-portal-pier','4+7',['202','204','249','251'],'Actual tall closed 17.4m square portal piers, full load-bearing core and stepped shoulder collars'),
 ('06-tiered-square-bearing-footing','4+7',['201','203','248'],'Actual square 6.459m bearing pedestal bases, full stock top/base and stepped cast shoulder courses'),
 ('07-folded-steel-lap-wall-bank','2125',['19594','19588','19548','19582','19524','19530','19553','19536','19542','19570','19576','19558','19564'],'Actual thirteen 18.6m narrow closed steel lap skins, real repeated source positions, coarse geometric seams and folded plates'),
 ('08-haunched-transfer-deck-fascia','1799',['17427','17431','17439','17443'],'Actual four 28–31m original closed bridge spans, deep edge lip, tapered haunches and full original deck/underside'),
 ('09-tall-collared-compression-pier','2576',['21206','21203','21209','21202'],'Actual tall 42.5m opaque compression piers with three flutes, stepped collar fields and closed bearing core'),
 ('10-short-crossfold-pier','2576',['21210','21207','21204'],'Actual 18.5m shorter opaque poles: twin load rails, diagonal buttress panels, retaining original caps'),
 ('11-deep-platform-drip-fascia','2576',['21240'],'Actual broad 21×18m low platform with entire original top/underside, coarse drip returns on all edges'),
 ('12-broad-tiered-bearing-base','2576',['21211'],'Actual 25×27m heavy load-transfer base, three recessed bearing courses and complete original upper/lower planes'),
]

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
rec=dict(sourceCommit=D['receipt']['source'],sourceGroups=sorted(set(r['group'] for r in selected),key=int),selectedNativeRows=len(selected),targetUniqueSourcePieces=len(ownerFamily),uniqueDesigns=len(models),heldNativeRows=len(held),heldOwners=sorted(set(r['piece'] for r in held)),sourceWindowRegisterFileHashes=register_files,registeredClosedViews=0,priorRankedSourceRows=sum(r['priorExactRankRow'] for r in fits),stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=vo,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),maxTopCornerErrorM=max(r['maxTopCornerErrorM'] for r in fits if r['maxTopCornerErrorM'] is not None),sourceTopAreaM2=sum(r['stockTopAreaM2'] for r in fits),candidateTopAreaM2=sum(r['sourceTopAreaM2'] for r in fits),priorSourceSamples=sum(r['priorSourceRayHits'] for r in fits),nearRoofCollision='No changes to stock near/collision or roof/top. Dynamic whole-owner gate for near/card cover required. All worker fronts and nonselected owners unchanged. These are optional FAR art GLBs; no runtime stitching or gameplay tested.',memberOverlapNote='Closed convex prisms overlap within physical joints. A 6–18mm material-depth priority inset separates unlike-colored exterior layers while original m0/m2 caps/rails retain stock outer planes. Not watertight union or collision mesh.')
wr('fit-receipt.json',rec);print(json.dumps(rec,indent=2))
