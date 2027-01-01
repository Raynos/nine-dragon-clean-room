import numpy as np, json,gzip,sys,os,hashlib,struct,math
from pathlib import Path
from collections import Counter
P=Path(__file__).resolve().parent; R=Path(sys.argv[1] if len(sys.argv)>1 else P.parent/'recovery'); OUT=Path(sys.argv[2] if len(sys.argv)>2 else P)
OUT.mkdir(parents=True,exist_ok=True)
NAMES=['compressed-masonry-rebates','timber-rail-lintel-bands','faceted-exposed-hewn-collars','walk-clearance-drainage-sills','tapered-weathered-hood-seats']
def read(path):return json.load(gzip.open(path))
def gz(path,data):path.write_bytes(gzip.compress(json.dumps(data,separators=(',',':'),allow_nan=False).encode(),compresslevel=9,mtime=0))
def p(m):return np.array(m['attrs']['position'][3],np.float32).reshape(-1,3)
def tri(m):return np.array(m['index'],np.int64).reshape(-1,3)
def get(m,k):v=m['attrs'][k];return np.array(v[3]).reshape(-1,v[0])
def hashbytes(a):return hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()
def local(w,r):
    a=math.radians(r['turn']);c,s=math.cos(a),math.sin(a);d=np.asarray(w)-r['at'];return d@np.array([[c,0,s],[0,1,0],[-s,0,c]])
def world(q,r):
    a=math.radians(r['turn']);c,s=math.cos(a),math.sin(a)
    return np.asarray(q)@np.array([[c,0,-s],[0,1,0],[s,0,c]])+r['at']
def terrain(data):
    return np.concatenate([np.array(t['pos'],float).reshape(-1,3)[np.array(t['idx']).reshape(-1,3)] for t in data['terrain']])
# Native terrain ray projection in local aperture basis. Outer lip backed by the actual land, not a proxy slab.
def rays(near, points):
    # solve barycentric for x/y in window plane; find frontmost z within original source's 1.2m ray
    a=near[:,0];u=near[:,1]-a;v=near[:,2]-a;det=u[:,0]*v[:,1]-v[:,0]*u[:,1];valid=np.abs(det)>1e-8
    a=a[valid];u=u[valid];v=v[valid];det=det[valid];out=[]
    for x,y in points:
        dx=x-a[:,0];dy=y-a[:,1];s=(dx*v[:,1]-dy*v[:,0])/det;t=(u[:,0]*dy-u[:,1]*dx)/det
        z=a[:,2]+s*u[:,2]+t*v[:,2];okay=(s>=-1e-3)&(t>=-1e-3)&(s+t<=1.001)&(np.abs(z)<=1.2)
        out.append(float(np.max(z[okay])) if okay.any() else None)
    return out
def sidepoints(n):
    # n subdivision counts each edge. corners CCW outside looking from +z.
    a=np.array([[-1,-1],[1,-1],[1,1],[-1,1]],float);return [(side,float(j/count),a[side]*(1-j/count)+a[(side+1)%4]*(j/count)) for side,count in enumerate(n) for j in range(count)]
def subset(m,idx):
    i=np.asarray(idx,dtype=np.int64).ravel()
    v,inv=np.unique(i,return_inverse=True)
    a={}
    for k,z in m['attrs'].items():a[k]=z[:3]+[get(m,k)[v].ravel().tolist()]
    return {'attrs':a,'index':inv.tolist()}
def native_merge(a,b):
    an=len(a['attrs']['position'][3])//3
    return {'attrs':{k:z[:3]+[z[3]+b['attrs'][k][3]] for k,z in a['attrs'].items()},'index':a['index']+[x+an for x in b['index']]}
def newseat(r,terraintri,design,scan):
    old=r['stockSeat'];stock=local(p(old),r);lo,hi=stock.min(0),stock.max(0);w=r['wide']/2;h=r['height']/2
    if r['tight']:return None,{'status':'held-tight'}
    # actual source triangle neighbourhood. Stable exact test on source land normals in the original plane.
    mask=np.all(terraintri.max(1)>=np.array(r['at'])-2.4,axis=1)&np.all(terraintri.min(1)<=np.array(r['at'])+2.4,axis=1)
    near=local(terraintri[mask],r)
    inner=rays(near,[(0,0),(-w,-h),(w,-h),(-w,h),(w,h),(0,h),(0,-h)])
    outer=rays(near,[(x*(w+.13),y*(h+.13)) for x in (-1,1) for y in (-1,0,1)])
    if any(x is None for x in inner+outer):return None,{'status':'held-terrain-miss','inner':inner,'outer':outer}
    if max(inner)>.065 or max(outer)>.185 or min(inner+outer)<-.16:return None,{'status':'held-native-guard','inner':inner,'outer':outer}
    # minimum of native measured extent and source generator's fit test allowance. Do not invent air/footpath.
    outerX=[min(w+.098,-lo[0]-.004),min(w+.098,hi[0]-.004)]
    outerY=[min(h+.085,-lo[1]-.004),min(h+.098,hi[1]-.004)]
    if min(outerX)<=w+.035 or min(outerY)<=h+.025:return None,{'status':'held-stock-envelope'}
    a=int(r['seed']);rng=np.random.default_rng(a+design*299)
    layouts={1:([2,2,2,2],[0,.48,.74,1]),2:([3,1,3,1],[0,.42,1]),3:([4,4,4,4],[0,.31,.69,1]),4:([1,2,1,2],[0,.55,.8,1]),5:([2,3,4,3],[0,.37,.68,1])}
    subdiv,levels=layouts[design];outline=sidepoints(subdiv)
    cap=max(.03,min(hi[2]-.005,.246 if r['way'] else .32))
    if cap<.18:return None,{'status':'held-lip'}
    # each row is constrained to the original aperture frame and surveyed ring. Structural profiles have different cross-section and subdivision.
    rings=[];outerXY=[]
    for side,t,q in outline:
        x=q[0]*outerX[1 if q[0]>=0 else 0];y=q[1]*outerY[1 if q[1]>=0 else 0];outerXY.append([x,y])
    edgeval=rays(near,outerXY)
    if any(x is None for x in edgeval):return None,{'status':'held-outer-seam'}
    # Actual contact t. Keep outermost edge below source rock surface by 1mm where native seat penetrated.
    if any(x<lo[2]+.003 or x>cap-.03 for x in edgeval):return None,{'status':'held-contact-envelope'}
    for k,l in enumerate(levels):
        ring=[]
        for j,(side,t,q) in enumerate(outline):
            x0,y0=q[0]*w,q[1]*h;xe,ye=outerXY[j]
            # non-linear offset changes band depth; all profiles keep same exact aperture perimeter.
            x=x0+(xe-x0)*l;y=y0+(ye-y0)*l
            if k==0:z=max(lo[2]+.003,.018)
            elif k==len(levels)-1:z=max(lo[2]+.003,edgeval[j]-.002)
            else:
                level=k/(len(levels)-1)
                if design==1:z=cap*(.83 if k==1 else .96)
                elif design==2:z=cap*(1.0 if side in (0,2) else .76)
                elif design==3:z=cap*(.70+.27*rng.random()) if k==1 else cap*(.66+.22*rng.random())
                elif design==4:z=min(cap,.237)*(1.0 if side==0 else .69 if k==1 else .83)
                else:z=cap*(1.0 if side==2 else .70 if side==1 or side==3 else .83) if k==1 else cap*.64
                z=max(z,edgeval[j]+.018)
            ring.append([x,y,z])
        rings.append(np.array(ring))
    localt=[];materials=[];M=len(outline)
    for k in range(len(rings)-1):
        for i in range(M):
            j=(i+1)%M;A,B,C,D=rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i]
            # winding CCW from inner to outer; normal outward; choose geometric cross then orient to +z
            for t in ([A,D,C],[A,C,B]):
                t=np.array(t);cross=np.cross(t[1]-t[0],t[2]-t[0]);n=np.linalg.norm(cross)
                if n<1e-8:continue
                if cross[2]<0:t=t[[0,2,1]]
                localt.append(t)
                # native wood/stone identity unchanged; deep cut region receives rock, raised rebate receives matching structural scan
                sidei=outline[i][0]
                material=('rock-dark' if k==len(rings)-2 else ('wood-planks' if r['kind']=='wood' and sidei!=0 else 'concrete-stained'))
                # darker slope lip, brighter sill/face; deterministic existing native palette, no arbitrary new building paint
                tint=[1.9,2.,2.] if material=='rock-dark' else ([1.5,1.5,1.6] if material=='wood-planks' else [1.15,1.12,1.05])
                fac=(.78 if k==0 else 1.0) * (.86 if sidei==2 else 1)
                materials.append((material,[v*fac for v in tint]))
    localt=np.array(localt)
    # Geometry check: each triangle lies entirely outside the pane's open rectangle (all vertices on a common outside side).
    eps=2e-6
    blocked=~(np.all(localt[:,:,0]<=-w+eps,axis=1)|np.all(localt[:,:,0]>=w-eps,axis=1)|np.all(localt[:,:,1]<=-h+eps,axis=1)|np.all(localt[:,:,1]>=h-eps,axis=1))
    if blocked.any():return None,{'status':'held-opening-guard','intersected':int(blocked.sum())}
    if np.any(localt.min((0,1))<lo-2e-5) or np.any(localt.max((0,1))>hi+2e-5):return None,{'status':'held-bounds-guard'}
    # Actual front lips stand visible: count surface probes in front of native terrain, compare stock envelope.
    mid=localt.mean(1);ground=rays(near,mid[:,:2]);good=np.array([g is not None and q[2]>g+.005 for q,g in zip(mid,ground)])
    if good.mean()<.55:return None,{'status':'held-obscure','visibleFaceProbeFraction':float(good.mean())}
    at=world(localt.reshape(-1,3),r).astype(np.float32);normal=np.cross(at.reshape(-1,3,3)[:,1]-at.reshape(-1,3,3)[:,0],at.reshape(-1,3,3)[:,2]-at.reshape(-1,3,3)[:,0]);normal/=np.maximum(1e-9,np.linalg.norm(normal,axis=1)[:,None])
    normal=np.repeat(normal,3,axis=0)
    tint=np.array([v for _,v in materials]);surfs=np.array([next(i for i,s in enumerate(scan) if s['id']==m) for m,_ in materials])
    c=np.repeat(np.concatenate([np.minimum(255,np.rint(tint*127.5)),np.full((len(tint),1),64)],1).astype(np.uint8),3,axis=0)
    surf=np.repeat(np.column_stack([surfs,np.full(len(surfs),80),np.zeros((len(surfs),2))]).astype(np.uint8),3,axis=0)
    A={'position':[3,False,'Float32Array',at.ravel().tolist()],'normal':[4,True,'Int8Array',np.column_stack([np.rint(normal*127),np.zeros(len(normal))]).astype(np.int8).ravel().tolist()],'uv':[2,False,'Float32Array',localt.reshape(-1,3)[:,:2].astype(np.float32).ravel().tolist()],'aTint':[4,True,'Uint8Array',c.ravel().tolist()],'aSurf':[4,True,'Uint8Array',surf.ravel().tolist()],'aRun':[2,False,'Float32Array',[60,60]*len(at)],'aFar':[4,True,'Int8Array',[0,0,0,127]*len(at)]}
    # Preserve exact native exterior hewn and moss coordinates/indices/scan data. This keeps broad silhouette and cliff attachment that a simplified ring alone erased.
    keepids={i for i,s in enumerate(scan) if s['id'] in ('rock-dark','plaster-mossy')}
    I=tri(old);layers=get(old,'aSurf')[I[:,0],0];keep=np.isin(layers,list(keepids));native=subset(old,I[keep])
    # Exact native material UV scale on authored geometry.
    uvol=localt.reshape(-1,3)[:,:2]/np.repeat([scan[n]['metres'] for n in surfs],3)[:,None]
    A['uv'][3]=uvol.astype(np.float32).ravel().tolist()
    new={'attrs':A,'index':list(range(len(at)))}
    merged=native_merge(native,new)
    return merged,{'authoredMesh':new,'status':'fit','stockLo':lo.tolist(),'stockHi':hi.tolist(),'candidateLo':localt.min((0,1)).tolist(),'candidateHi':localt.max((0,1)).tolist(),'innerTerrain':inner,'outerTerrain':outer,'outerContact':edgeval,'visibleFaceProbeFraction':float(good.mean()),'newAuthoredTriangles':len(at)//3,'exactHewnAndMossTriangles':int(keep.sum()),'removedOriginalSeatTrimTriangles':int((~keep).sum()),'newTriangles':len(merged['index'])//3}
# convert native attrs to source mean/scan tints; pane uses stock identity and lit scalar approximate. No fictitious light fixture.
def mesharrays(m,scan,pane=False):
    v=p(m);idx=tri(m);n=get(m,'normal')[:,:3].astype(float);n/=127 if m['attrs']['normal'][2]=='Int8Array' else 1
    if pane:
        par=get(m,'aPane');tint=get(m,'aTint');L=par[:,3];lamp=tint[:,0].astype(int)
        lamps=np.array([[.95,.64,.28],[.86,.65,.48],[.48,.67,.95],[.37,.75,.84],[.9,.48,.28],[.95,.65,.36],[.95,.84,.58]])
        c=.035+L[:,None]*lamps[np.clip(lamp,0,6)]*.45
    elif 'aSurf' in m['attrs']:
        se=get(m,'aSurf');ti=get(m,'aTint')[:,:3]/127.5
        means=np.array([np.array(s['mean'])*s['lift'] for s in scan]+[[.4,.4,.4]]*(256-len(scan)))
        means[255]=[1,1,1];c=means[se[:,0].astype(int)]*ti
    else:
        c=np.clip(get(m,'aTint')[:,:3]/255,.05,1)*.65
    c=np.clip(c,0,1)
    return v,idx,n.astype(np.float32),c.astype(np.float32)
def merge(parts):
    v=[];i=[];n=[];c=[];off=0
    for a,b,d,e in parts:
        v.append(a);i.append(b+off);n.append(d);c.append(e);off+=len(a)
    return np.concatenate(v),np.concatenate(i),np.concatenate(n),np.concatenate(c)
def glb(path,mesh,origin,meta):
    v,i,n,c=mesh;v=(v-origin).astype('<f4');n=n.astype('<f4');c=np.column_stack([c,np.ones(len(c),np.float32)]).astype('<f4');i=i.astype('<u4').ravel()
    views=[];acc=[];blob=bytearray()
    for a,ctype,typ,target in [(v,5126,'VEC3',34962),(n,5126,'VEC3',34962),(c,5126,'VEC4',34962),(i,5125,'SCALAR',34963)]:
        off=len(blob);blob.extend(a.tobytes());ln=len(blob)-off
        views.append({'buffer':0,'byteOffset':off,'byteLength':ln,'target':target});ac={'bufferView':len(views)-1,'componentType':ctype,'count':len(a),'type':typ}
        if len(acc)==0:ac.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        acc.append(ac)
    d={'asset':{'version':'2.0','generator':'ND2 exact native RockHome exterior bank mid-LOD authoring'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':meta['name'],'translation':origin.tolist(),'extras':meta}],'meshes':[{'primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'COLOR_0':2},'indices':3,'material':0}]}],'materials':[{'name':'native scan mean preview only','pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.86},'doubleSided':False}],'buffers':[{'byteLength':len(blob)}],'bufferViews':views,'accessors':acc}
    j=json.dumps(d,separators=(',',':')).encode();j+=b' '*(4-len(j)%4 if len(j)%4 else 0)
    path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
    return {'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'meshVertices':len(v),'meshTriangles':len(i)//3,'topologySHA256':hashbytes(i),'bytes':path.stat().st_size}
summary=[];fitting=[]
for b in range(1,6):
 d=read(R/('bank-%d.json.gz'%b));tt=terrain(d);before=[];after=[];receipts=[];seats=[]
 for r in d['rows']:
    old=r['stockSeat'];new,q=newseat(r,tt,b,d['scan']);authored=q.pop('authoredMesh',None);m=new or old
    stock=mesharrays(old,d['scan']);candidate=mesharrays(m,d['scan'])
    before.append(stock);after.append(candidate)
    for name,part in r['kept'].items():
        if not part['index']:continue
        v=mesharrays(part,d['scan'],name=='panes');before.append(v);after.append(v)
    rec={k:r[k] for k in ['address','ordinal','at','own','turn','wide','height','is','way','air','tight','tile','frontId','kind','restHash','paneHash','seatTriangles','stockTriangles','behind']}
    rec.update(q);rec['candidateSeatTriangles']=len(m['index'])//3;receipts.append(rec)
    if new:seats.append({'address':r['address'],'ordinal':r['ordinal'],'authoredMesh':authored,'retainStockSeatScanIds':['rock-dark','plaster-mossy'],'preserveAllNonSeat' : True})
 bst,cand=merge(before),merge(after);origin=np.mean([r['at'] for r in d['rows']],axis=0).astype(np.float32)
 info=glb(OUT/(f'{b:02d}-{NAMES[b-1]}.glb'),cand,origin,{'name':NAMES[b-1],'cell':d['cell'],'source':d['source'],'mode':'opt-in mid-LOD candidate; near worker unchanged','recordCount':len(d['rows']),'fitted':len(seats)})
 reg={'cell':d['cell'],'design':NAMES[b-1],'source':d['source'],'stockTriangles':len(bst[1]),'candidateTriangles':len(cand[1]),'stockSeatTriangles':sum(r['seatTriangles'] for r in receipts),'candidateSeatTriangles':sum(r['candidateSeatTriangles'] for r in receipts),'records':len(receipts),'fitted':len(seats),'held':dict(Counter(r['status'] for r in receipts if r['status']!='fit')),'nativeRestExact':len(receipts),'nativePaneExact':len(receipts),'glb':info};summary.append(reg)
 gz(OUT/f'{b:02d}-replacements.json.gz',{'source':d['source'],'cell':d['cell'],'design':NAMES[b-1],'seatReplacements':seats,'preserveStockAllOtherParts':True,'readme':'Merge authoredMesh after exact stock seat triangles whose native aSurf layer id is rock-dark or plaster-mossy; preserve other independent worker skins and panes. Tight/held rows unchanged.'})
 fitting+=receipts
 np.savez_compressed(R/f'bank-{b}-render.npz',stockV=bst[0],stockI=bst[1],stockC=bst[3],candidateV=cand[0],candidateI=cand[1],candidateC=cand[3],terrain=tt.astype(np.float32),centers=np.array([r['at'] for r in d['rows']]),turns=np.array([r['turn'] for r in d['rows']]))
 print(reg,flush=True)
gz(OUT/'placement-receipt.json.gz',fitting)
(OUT/'validation.json').write_text(json.dumps({'source':summary[0]['source'],'designs':summary,'records':len(fitting),'fitted':sum(x['fitted'] for x in summary),'stockTriangles':sum(x['stockTriangles'] for x in summary),'candidateTriangles':sum(x['candidateTriangles'] for x in summary),'nativeRestPreserved':len(fitting),'nativePanesPreserved':len(fitting),'nearSourceUnchanged':True,'physicsChanged':False,'terrainChanged':False,'installed':False,'notes':'Exact native output copied for all non-seat components, source native mesh in world coordinates. Candidate seat geometry bounded inside stock AABB, outside exact aperture, outer contact checked against native land.'},indent=2))
