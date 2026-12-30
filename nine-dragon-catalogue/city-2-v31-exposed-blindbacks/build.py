"""Exact existing group1443 render-only casing meshes. No collision, aperture or source city changes.
All vertices contained in stock per-row OBB; no new opening. Five parameterised model systems."""
import sys, json, gzip, math, struct, hashlib, pathlib, glob, collections
from itertools import product
P=pathlib.Path(sys.argv[1]); out=pathlib.Path(sys.argv[2]); out.mkdir(exist_ok=True,parents=True)
register=pathlib.Path(sys.argv[3])
src=json.load(gzip.open(P)); rows=src['rows']; palette=src['palette']; pieces={p['id']:p for p in src['group']}
# Read exact all group 1443 aperture inventory; its owners cannot be swapped.
windows=[]; owned=set(); faces=0
for f in sorted(register.glob('view-addresses-*.json.gz')):
    for cell in json.load(gzip.open(f)):
        for row in cell['rows']:
            ids=[i[1] for i in row['o'] if str(i[0])=='1443']
            if not ids or not row['v']:continue
            owned.update(ids); faces+=1
            face=row['f']; x,y,z,ang=face[2:6]; ca,si=math.cos(math.radians(ang)),math.sin(math.radians(ang))
            for b in row['v']:
                u=b[5]+b[9]+b[11]/2; v=b[6]+b[10]+b[12]/2
                windows.append(dict(pieceIds=ids,face=face[0],row=b[0],col=b[1],seed=b[2],center=[x+u*ca+.008*si,y+v,z-u*si+.008*ca],yaw=ang,wide=b[11],high=b[12],kind=b[3],lit=b[17],walk=b[13]))
# No source window owner is remeshed; native front archive is not edited. Bounding geometry proves no new occlusion relative to original.
def eligible(r):
    return str(r['group'])=='1443' and r['far'] and r['phone'] and not r['inside'] and r['hull'] is None and r['was'] is None and r['row'] is not None and abs(r['rot']['x'])<1e-7 and abs(r['rot']['z'])<1e-7 and r['piece'] not in owned and r['paint'] and r['paint'].get('pitch') is None
DESIGNS={
 'back-01-folded-floor-course':'Continuous stepped cast fascia with chamfered underside, intact stock deck top',
 'back-02-fluted-shear-blade':'Double-channel recessed thin blade, opaque web and original edge envelope',
 'back-03-stepped-pilaster':'Tapered load-bearing shaft casing with plinth, collar and capital',
 'back-04-terraced-footing':'Broad tapered footing assembly; recessed waist and full original upper bearing deck',
 'back-05-offset-cantilever':'Asymmetric diagonal support bracket with narrower lower toe and broad bearing top',
}
def family(r):
    if not eligible(r):return
    x,y,z=r['half']; p=r['paint']['as']; kind=pieces[r['piece']]['kind']
    if kind=='slab' and p in (16,18,19) and y<.75 and x>3 and z>2:return 'back-01-folded-floor-course'
    if kind or p not in (16,19):return
    if p==16 and y>3 and z<.55 and x>1.15:return 'back-02-fluted-shear-blade'
    if p==16 and y>1.5 and min(x,z)>.38 and max(x,z)<1.4:return 'back-03-stepped-pilaster'
    if p==16 and .7<y<1 and min(x,z)>1.15:return 'back-04-terraced-footing'
    if p==19 and .5<y<.7 and min(x,z)>.35:return 'back-05-offset-cantilever'
# Local face coordinate frames with U x V = outward. Each replacement is
# a CLOSED opaque solid inside its exact individual source box. Stock top unchanged.
FACES=[(0,1,2,-1,1,1),(0,-1,2,1,1,1),(1,1,0,1,2,-1),(1,-1,0,1,2,1),(2,1,0,1,1,1),(2,-1,0,-1,1,1)]
def mesh(r,design,tier):
    half=r['half']; verts=[]; tris=[]; mats=[]; weld={}
    def pt(v):
        v=tuple(round(x,6) for x in v)
        if v not in weld:weld[v]=len(verts);verts.append(v)
        return weld[v]
    def poly(p,mat):
        q=[pt(v) for v in p]
        for i in range(1,len(q)-1):tris.append((q[0],q[i],q[i+1]));mats.append(mat)
    # Thin tall blade: a full original rectangular boundary on each broad face.
    # Split inset face into 5 transverse bands. Two bands are depressed,
    # while interleaved strips stay solid material; all edge vertices weld.
    if design=='back-02-fluted-shear-blade':
        for axis,sign,u,us,v,vs in FACES:
            W,H=half[u],half[v];d=half[axis]
            def xyz(p,dep):
                a=[0.,0.,0.];a[axis]=sign*(d-dep);a[u]=us*p[0];a[v]=vs*p[1];return a
            outer=[(-W,-H),(W,-H),(W,H),(-W,H)]
            if axis!=2:poly([xyz(p,0) for p in outer],0);continue
            wi,hi=.89*W,.91*H
            cuts=[-wi,-.52*wi,-.22*wi,.22*wi,.52*wi,wi] if tier=='far' else [-wi,-.74*wi,-.54*wi,-.20*wi,.20*wi,.54*wi,.74*wi,wi]
            inner=[(-wi,-hi),(wi,-hi),(wi,hi),(-wi,hi)]
            # bottom/top border fans with identical segmented inner boundary.
            poly([xyz(p,0) for p in [outer[0],outer[1],*[(x,-hi) for x in reversed(cuts)]]],0)
            poly([xyz(p,0) for p in [outer[2],outer[3],*[(x,hi) for x in cuts]]],0)
            poly([xyz(p,0) for p in [outer[1],outer[2],inner[2],inner[1]]],0)
            poly([xyz(p,0) for p in [outer[3],outer[0],inner[0],inner[3]]],0)
            # Concave/sloped U grooves up to 30% of native half-depth. 
            ds=[0]*len(cuts)
            if tier=='far':ds=[0,0,min(.13,d*.33),min(.13,d*.33),0,0]
            else:ds=[0,0,min(.10,d*.25),min(.15,d*.36),min(.15,d*.36),min(.10,d*.25),0,0]
            # bottom/top edge seams connect exact original inset ring to sloped channel.
            for i in range(len(cuts)-1):
                x,x1=cuts[i:i+2];a,b=ds[i:i+2]
                poly([xyz((x,-hi),a),xyz((x1,-hi),b),xyz((x1,hi),b),xyz((x,hi),a)],2 if min(a,b)>0 else 1 if max(a,b)>0 else 0)
                if a or b:
                    # Triangulate only nondegenerate segments where depth is nonzero at either end.
                    a0,b0=xyz((x,-hi),0),xyz((x1,-hi),0)
                    ad,bd=xyz((x,-hi),a),xyz((x1,-hi),b)
                    pp=[a0,b0,bd,ad]; clean=[]
                    for p in pp:
                        if not clean or p!=clean[-1]:clean.append(p)
                    if clean[-1]==clean[0]:clean.pop()
                    if len(clean)>=3:poly(clean,3)
                    aa,bb=xyz((x,hi),0),xyz((x1,hi),0);aad,bbd=xyz((x,hi),a),xyz((x1,hi),b)
                    pp=[aad,bbd,bb,aa];clean=[]
                    for p in pp:
                        if not clean or p!=clean[-1]:clean.append(p)
                    if clean[-1]==clean[0]:clean.pop()
                    if len(clean)>=3:poly(clean,3)
        return verts,tris,mats
    # Ring-stack casing profiles. Different silhouette geometry per system.
    # tuple y, width, depth, offset x/depth, material of outgoing band.
    if design=='back-01-folded-floor-course':
        levels=[(-1,.91,.88,0,0,2),(-.60,.91,.88,0,0,2),(-.36,1,.91,0,0,3),(.06,.95,.89,0,0,2),(.42,1,1,0,0,1),(1,1,1,0,0,0)]
        if tier=='near':levels.insert(4,(.19,.95,.93,0,0,1))
    elif design=='back-03-stepped-pilaster':
        levels=[(-1,1,1,0,0,2),(-.85,1,1,0,0,1),(-.76,.78,.78,0,0,3),(.60,.78,.78,0,0,0),(.79,.92,.92,0,0,1),(.89,1,1,0,0,3),(1,1,1,0,0,0)]
        if tier=='near':levels.insert(4,(.68,.81,.81,0,0,2))
    elif design=='back-04-terraced-footing':
        levels=[(-1,1,1,0,0,2),(-.62,1,1,0,0,1),(-.22,.78,.80,0,0,2),(.20,.68,.76,0,0,3),(.54,.84,.84,0,0,1),(1,1,1,0,0,0)]
        if tier=='near':levels.insert(3,(-.04,.73,.77,0,0,3))
    else:
        levels=[(-1,.43,.54,.31,0,2),(-.54,.59,.66,.23,0,2),(.04,.75,.81,.13,0,3),(.48,1,.94,0,0,1),(1,1,1,0,0,0)]
        if tier=='near':levels.insert(3,(.26,.90,.88,.05,0,3))
    X,Y,Z=half
    def ring(l):
        y,w,d,ox,oz,mat=l
        # Viewed from above, this winding faces outward with +Y on upper cap.
        return [(X*(ox+w*a),y*Y,Z*(oz+d*b)) for a,b in ((-1,-1),(-1,1),(1,1),(1,-1))]
    rings=[ring(l) for l in levels]
    poly(list(reversed(rings[0])),2)
    for i,(lo,hi) in enumerate(zip(rings,rings[1:])):
        for j in range(4):
            k=(j+1)%4
            poly([lo[j],lo[k],hi[k],hi[j]],levels[i][5])
    poly(rings[-1],0)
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
    if mat==3:return (.12,.15,.145)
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
    d=dict(asset=dict(version='2.0',generator='City2 exposed group 1443 architecture'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=name,mesh=0)],meshes=[dict(primitives=prim)],buffers=[dict(byteLength=offset)],bufferViews=views,accessors=access,materials=materials)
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
    placement.append(dict(design=k,row=r['row'],piece=r['piece'],activePieceIndex=r['pieceIndex'],group=r['group'],cell=r['cell'],center=r['center'],half=r['half'],rot=r['rot'],paint=r['paint'],farTriangles=len(fart),nearTriangles=len(neart),farVolume=vf,nearVolume=vn))
    if k not in reps:
        reps[k]={'source':r,'glb':[]}
        for tier,vm,tm,mm in [('far',farv,fart,farm),('near',nearv,neart,nearm)]:
            f=out/(k+'-'+tier+'.glb');sha=glb(f,r,vm,tm,mm,k+'-'+tier);reps[k]['glb'].append(dict(file=f.name,sha256=sha,triangles=len(tm)))
assert len(counts)==len(DESIGNS)
assert all(r['piece'] not in owned for r,k in targets)
for k in counts:counts[k]['surfaceArea']=round(counts[k]['surfaceArea'],3)
receipt=dict(commit=src['receipt']['sourceCommit'],sourceGroup='1443',sourceNativeRows=src['receipt']['group1443NativeRows'],nativeContextRows=len(rows),sourceWindowViews=len(windows),sourceFaces=faces,windowOwners=len(owned),designs=dict(counts),targetRows=len(targets),targetDistinctPieceIds=len({r['piece'] for r,k in targets}),stockTriangles=len(targets)*12,farTriangles=sum(c['farTriangles'] for c in counts.values()),nearTriangles=sum(c['nearTriangles'] for c in counts.values()),sourceCutCount=src['receipt']['cutCount'],badMesh=0,outsideEnvelopeVertices=0,closedManifoldMeshes=2*len(targets),sourceWindowOwnerRemeshed=0,stockTopFaceChanged=0,collisionChanged=False,sourceRenderChanged=False,note='All candidate meshes validated, contain no vertex outside individual native OBB, watertight and positive signed volume, top unchanged. Limiting to native solid rows with no cuts/hull, no original window owner. No live renderer/physics changes or claims.')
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
