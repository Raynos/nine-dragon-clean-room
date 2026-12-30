"""Exact existing group445 render-only casing meshes. No collision, aperture or source city changes.
All vertices contained in stock per-row OBB; no new opening. Five parameterised model systems."""
import sys, json, gzip, math, struct, hashlib, pathlib, glob, collections
from itertools import product
P=pathlib.Path(sys.argv[1]); out=pathlib.Path(sys.argv[2]); out.mkdir(exist_ok=True,parents=True)
register=pathlib.Path(sys.argv[3])
src=json.load(gzip.open(P)); rows=src['rows']; palette=src['palette']; pieces={p['id']:p for p in src['group']}
# Read exact all group 445 aperture inventory; its owners cannot be swapped.
windows=[]; owned=set(); faces=0
for f in sorted(register.glob('view-addresses-*.json.gz')):
    for cell in json.load(gzip.open(f)):
        for row in cell['rows']:
            ids=[i[1] for i in row['o'] if str(i[0])=='445']
            if not ids or not row['v']:continue
            owned.update(ids); faces+=1
            face=row['f']; x,y,z,ang=face[2:6]; ca,si=math.cos(math.radians(ang)),math.sin(math.radians(ang))
            for b in row['v']:
                u=b[5]+b[9]+b[11]/2; v=b[6]+b[10]+b[12]/2
                windows.append(dict(pieceIds=ids,face=face[0],row=b[0],col=b[1],seed=b[2],center=[x+u*ca+.008*si,y+v,z-u*si+.008*ca],yaw=ang,wide=b[11],high=b[12],kind=b[3],lit=b[17],walk=b[13]))
# No source window owner is remeshed; native front archive is not edited. Bounding geometry proves no new occlusion relative to original.
def eligible(r):
    return str(r['group'])=='445' and r['far'] and r['phone'] and not r['inside'] and r['hull'] is None and r['was'] is None and r['row'] is not None and abs(r['rot']['x'])<1e-7 and abs(r['rot']['z'])<1e-7 and r['piece'] not in owned and r['paint'] and r['paint'].get('pitch') is None
DESIGNS={
 'well-01-column':'Deep channel and moulded end collars in tall existing tower uprights',
 'well-02-gallery-beam':'Stepped layered band and dark continuous drip channel in existing gallery beam',
 'well-03-spandrel':'Closed pre-cast cassette reveal / tapered panel on existing broad wall masses',
 'well-04-radial-brace':'Tapered elongated opaque web with canted flanges on existing radial cross-members',
 'well-05-terrace-slab':'Recessed slab-edge fascia with intact full stock walking top and concrete lower drip',
}
def family(r):
    if not eligible(r):return
    x,y,z=r['half']; p=r['paint']['as']; kind=pieces[r['piece']]['kind']
    if p==18 and kind=='slab' and y<=.45 and x>=3 and z>=2:return 'well-05-terrace-slab'
    if p!=16:return
    if y>3 and min(x,z)<2.5:return 'well-01-column'
    if x>3 and .9<y<1.5 and .6<z<1.2:return 'well-02-gallery-beam'
    if x>4 and 1.6<y<3 and z>1.4:return 'well-03-spandrel'
    if x<1 and .5<y<1.2 and z>1.8:return 'well-04-radial-brace'
# Outward face coordinate frames, right handed U x V = face outward.
FACES=[(0,1,2,-1,1,1),(0,-1,2,1,1,1),(1,1,0,1,2,-1),(1,-1,0,1,2,1),(2,1,0,1,1,1),(2,-1,0,-1,1,1)]
def mesh(r,design,tier):
    half=r['half']; verts=[]; tris=[]; mats=[]; weld={}
    def pt(v):
        v=tuple(round(x,6) for x in v)
        if v not in weld:weld[v]=len(verts);verts.append(v)
        return weld[v]
    def facepoly(p,mat):
        q=[pt(v) for v in p]
        for i in range(1,len(q)-1):tris.append((q[0],q[i],q[i+1]));mats.append(mat)
    for axis,sign,u,us,v,vs in FACES:
        W,H=half[u],half[v]; d=half[axis]
        def xyz(p,dep):
            a=[0.,0.,0.];a[axis]=sign*(d-dep);a[u]=us*p[0];a[v]=vs*p[1];return a
        outer=[(-W,-H),(W,-H),(W,H),(-W,H)]
        # Top and bottom untouched; only intended structural faces receive recesses.
        do=axis!=1 and ((design=='well-01-column') or (design in ('well-02-gallery-beam','well-03-spandrel') and axis==2) or (design=='well-04-radial-brace' and axis==0) or design=='well-05-terrace-slab')
        if not do:facepoly([xyz(p,0) for p in outer],0);continue
        # Different shape/proportion mechanics, not recolors. Profiles maintain intact envelope.
        if design=='well-01-column':
            ratios=(.25,.07);depth=min(.22,d*.22);profile=[(-.75,-.93),(.75,-.93),(.75,.93),(-.75,.93)];edge=1;panel=2
        elif design=='well-02-gallery-beam':
            ratios=(.08,.32);depth=min(.15,d*.24);profile=[(-.92,-.68),(.92,-.68),(.92,.68),(-.92,.68)];edge=1;panel=3
        elif design=='well-03-spandrel':
            ratios=(.15,.18);depth=min(.27,d*.22);profile=[(-.84,-.82),(.84,-.82),(.67,.80),(-.67,.80)];edge=1;panel=4
        elif design=='well-04-radial-brace':
            ratios=(.10,.24);depth=min(.12,d*.25);profile=[(-.88,-.62),(.88,-.34),(.88,.65),(-.88,.35)];edge=1;panel=3
        else:
            ratios=(.05,.34);depth=min(.16,d*.04,.18);profile=[(-.94,-.55),(.94,-.55),(.94,.58),(-.94,.58)];edge=1;panel=2
        inner=[(a*W,b*H) for a,b in profile]
        if tier=='near':
            mid=[((a*.45+b*.55),(c*.45+e*.55)) for (a,c),(b,e) in zip(outer,inner)]
            levels=[(outer,0,0),(mid,0,edge),(inner,depth,panel)]
        else:levels=[(outer,0,0),(inner,depth,panel)]
        for k in range(len(levels)-1):
            p,dd,_=levels[k];q,ee,mi=levels[k+1]
            for i in range(4):
                j=(i+1)%4
                facepoly([xyz(p[i],dd),xyz(p[j],dd),xyz(q[j],ee),xyz(q[i],ee)],edge if k==0 else 2)
        facepoly([xyz(p,depth) for p in inner],panel)
    return verts,tris,mats

def validate(r,v,t,m):
    H=r['half']; eps=2e-6
    assert all(all(abs(p[k])<=H[k]+eps for k in range(3)) for p in v)
    assert all(abs(max(p[k] for p in v)-H[k])<eps and abs(min(p[k] for p in v)+H[k])<eps for k in range(3))
    edges=collections.Counter();directed=collections.Counter();signedvol=0
    for a,b,c in t:
        assert len({a,b,c})==3 and max(a,b,c)<len(v)
        A,B,C=v[a],v[b],v[c];x=[B[k]-A[k] for k in range(3)];y=[C[k]-A[k] for k in range(3)];cross=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]
        assert sum(k*k for k in cross)>1e-16
        signedvol+=sum(A[k]*cross[k] for k in range(3))/6
        for e in [(a,b),(b,c),(c,a)]:edges[tuple(sorted(e))]+=1;directed[e]+=1
    assert all(c==2 for c in edges.values()),'closed manifold'
    assert all(directed[(a,b)]==directed[(b,a)]==1 for a,b in edges),'opposite winding on each welded edge'
    assert signedvol>0 and signedvol<=8*math.prod(H)+1e-2*max(1,math.prod(H))
    # exact y top plane: two untouched triangles, all four original corner vertices.
    top=[f for f in t if all(abs(v[i][1]-H[1])<eps for i in f)]
    assert len(top)==2
    assert {tuple(v[i]) for f in top for i in f}=={(round(a*H[0],6),round(H[1],6),round(b*H[2],6)) for a,b in product((-1,1),repeat=2)}
    return signedvol

def rgb(r,mat):
    c=palette[r['paint']['tint']]; b=tuple(((c>>k)&255)/255 for k in [16,8,0])
    # restrained warm oxidised rail stone. Preserve original hue of stock materials in main; these are review proxies.
    linear=tuple(q**2.2 for q in b)
    if mat==0:return linear
    if mat==1:return tuple(min(.75,q*1.16+.045) for q in linear)
    if mat==2:return tuple(q*.52+.012 for q in linear)
    if mat==3:return (.12,.19,.16)
    return (.32,.21,.125)
def glb(path,r,v,t,m,name):
    # GLTF 2.0 individual material primitives; deindex by face for explicit hard normals.
    chunks=[]; views=[]; access=[]; prim=[];offset=0
    def add(data,typ,comp,count,minmax=None):
        nonlocal offset
        b=data + b'\0' *((4-len(data)%4)%4); i=len(views);views.append(dict(buffer=0,byteOffset=offset,byteLength=len(data)));chunks.append(b);offset+=len(b)
        j=len(access);a=dict(bufferView=i,componentType=comp,count=count,type=typ)
        if minmax:a['min'],a['max']=minmax
        access.append(a);return j
    materials=[]
    for mat in sorted(set(m)):
        pv=[];nv=[]
        for f,mi in zip(t,m):
            if mi!=mat:continue
            a,b,c=[v[i] for i in f];x=[b[k]-a[k] for k in range(3)];y=[c[k]-a[k] for k in range(3)];n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];l=math.sqrt(sum(z*z for z in n));n=[z/l for z in n]
            pv.extend((a,b,c));nv.extend([n]*3)
        p=add(struct.pack('<'+'f'*len(pv)*3,*[k for q in pv for k in q]),'VEC3',5126,len(pv),([min(q[k] for q in pv) for k in range(3)],[max(q[k] for q in pv) for k in range(3)]))
        n=add(struct.pack('<'+'f'*len(nv)*3,*[k for q in nv for k in q]),'VEC3',5126,len(nv))
        idx=add(struct.pack('<'+'H'*len(pv),*range(len(pv))),'SCALAR',5123,len(pv),([0],[len(pv)-1]))
        mi=len(materials);materials.append(dict(name=f'{name}-material-{mat}',pbrMetallicRoughness={'baseColorFactor':[*rgb(r,mat),1],'roughnessFactor':.82,'metallicFactor':.03}))
        prim.append(dict(attributes=dict(POSITION=p,NORMAL=n),indices=idx,material=mi,mode=4))
    d=dict(asset=dict(version='2.0',generator='City2 Well source casing'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=name,mesh=0)],meshes=[dict(primitives=prim)],buffers=[dict(byteLength=offset)],bufferViews=views,accessors=access,materials=materials)
    a=json.dumps(d,separators=(',',':')).encode();a+=b' ' *((4-len(a)%4)%4);b=b''.join(chunks)
    buf=struct.pack('<4sII',b'glTF',2,12+8+len(a)+8+len(b))+struct.pack('<I4s',len(a),b'JSON')+a+struct.pack('<I4s',len(b),b'BIN\0')+b
    path.write_bytes(buf);return hashlib.sha256(buf).hexdigest()

# Select candidates; reject source masks and all cut/partial row fragments. Keep actual group and source addresses.
targets=[(r,family(r)) for r in rows if family(r)]
ids={(r['row'],r['cell'],tuple(r['center'])) for r,k in targets};assert len(ids)==len(targets)
counts=collections.defaultdict(lambda:{'placements':0,'farTriangles':0,'nearTriangles':0,'stockTriangles':0,'surfaceArea':0})
placement=[]; reps={}; errors={}
for r,k in targets:
    farv,fart,farm=mesh(r,k,'far'); nearv,neart,nearm=mesh(r,k,'near')
    vf=validate(r,farv,fart,farm);vn=validate(r,nearv,neart,nearm)
    c=counts[k];c['placements']+=1;c['farTriangles']+=len(fart);c['nearTriangles']+=len(neart);c['stockTriangles']+=12;c['surfaceArea']+=8*(r['half'][0]*r['half'][1]+r['half'][0]*r['half'][2]+r['half'][1]*r['half'][2])
    # vertices in exact local frame; native owner/row/centre and half recorded (do not use row index alone).
    placement.append(dict(design=k,row=r['row'],piece=r['piece'],group=r['group'],cell=r['cell'],center=r['center'],half=r['half'],rot=r['rot'],paint=r['paint'],farTriangles=len(fart),nearTriangles=len(neart),farVolume=vf,nearVolume=vn))
    if k not in reps:
        reps[k]={'source':r,'glb':[]}
        for tier,vm,tm,mm in [('far',farv,fart,farm),('near',nearv,neart,nearm)]:
            f=out/(k+'-'+tier+'.glb');sha=glb(f,r,vm,tm,mm,k+'-'+tier);reps[k]['glb'].append(dict(file=f.name,sha256=sha,triangles=len(tm)))
assert len(counts)==len(DESIGNS)
assert all(r['piece'] not in owned for r,k in targets)
for k in counts:counts[k]['surfaceArea']=round(counts[k]['surfaceArea'],3)
receipt=dict(commit=src['receipt']['sourceCommit'],sourceGroup='445',sourceNativeRows=src['receipt']['group445NativeRows'],nativeContextRows=len(rows),sourceWindowViews=len(windows),sourceFaces=faces,windowOwners=len(owned),designs=dict(counts),targetRows=len(targets),targetDistinctPieceIds=len({r['piece'] for r,k in targets}),stockTriangles=len(targets)*12,farTriangles=sum(c['farTriangles'] for c in counts.values()),nearTriangles=sum(c['nearTriangles'] for c in counts.values()),sourceCutCount=src['receipt']['cutCount'],badMesh=0,outsideEnvelopeVertices=0,closedManifoldMeshes=2*len(targets),sourceWindowOwnerRemeshed=0,stockTopFaceChanged=0,collisionChanged=False,sourceRenderChanged=False,note='All candidate meshes validated, contain no vertex outside individual native OBB, watertight and positive signed volume, top unchanged. Limiting to native solid rows with no cuts/hull, no original window owner. No live renderer/physics changes or claims.')
(out/'fit-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
(out/'representatives.json').write_text(json.dumps(reps,indent=2)+'\n')
(out/'placements.json.gz').write_bytes(gzip.compress(json.dumps(placement,separators=(',',':')).encode(),compresslevel=9))
(out/'window-context.json.gz').write_bytes(gzip.compress(json.dumps(windows,separators=(',',':')).encode(),compresslevel=9))
cells=collections.defaultdict(lambda:{'rows':0,'stockTriangles':0,'farTriangles':0,'nearTriangles':0})
for q in placement:
    a=cells[q['cell']];a['rows']+=1;a['stockTriangles']+=12;a['farTriangles']+=q['farTriangles'];a['nearTriangles']+=q['nearTriangles']
for c,a in cells.items():
    a['extraFarTriangles']=a['farTriangles']-a['stockTriangles']
    a['extraFarIndexBytesU32']=a['extraFarTriangles']*3*4
(out/'cell-cost-receipt.json').write_text(json.dumps({'note':'Extra triangle/index count only, no vertex memory or frame-time claim','cells':cells,'maxExtraFarTrianglesPerCell':max(c['extraFarTriangles'] for c in cells.values())},indent=2)+'\n')
print(json.dumps(receipt,indent=2))
