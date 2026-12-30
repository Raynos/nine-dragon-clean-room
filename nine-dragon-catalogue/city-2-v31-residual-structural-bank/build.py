"""Native exact source FAR replacement candidates. Distinct structures, not LODs.
Every source slab/bridge top is byte-position-equivalent at original footprint.
The candidate is a render-only assembly and is not a physics or gameplay change."""
from geometry import *
import sys,gzip,pathlib,collections
P=pathlib.Path(sys.argv[1]); W=pathlib.Path(sys.argv[2]);D=json.load(gzip.open(W/'source-native.json.gz'))
prior=json.load(gzip.open(W/'ranked-remaining-source-owners.json.gz'))
groups={'143':'01-shallow-paired-lattice','131':'02-k-diagonal-compression','22':'03-double-storey-cross-lattice','1951':'04-ribbed-floor-plate','443':'05-stepped-sheet-steel-shell'}
pieces={'552','497','290','18070','18028','3103'}
pp={s['id']:s|{'rgb':D['palette'][s['look']['tint']]} for s in D['group'] if s['id'] in pieces}
current=[r for r in D['rows'] if str(r['piece']) in pp]
pkeys={(str(r['piece']),r['cell'],r['nativeMeshHash']):r for r in prior if str(r['piece']) in pieces}
assert len(current)==len(pkeys)==7
for r in current:
 q=pkeys[(r['piece'],r['cell'],r['nativeHash'])]
 assert r['center']==q['center'] and r['half']==q['half'] and r['rot']==(q['rot'] or {'x':0,'y':0,'z':0,'w':1}) and r['paint']==q['paint']
 assert q['workerViewsOwnerOnly']==0 and not any(q[z] for z in ['mappedGeom','mappedMaterial','mappedTargetHold','staticSkyline','inside','hull','was','nativeHoldReasons'])
 assert r['cellLocalCornerMaxError']<=1e-5,(r['piece'],r['cellLocalCornerMaxError'])
 assert r['far'] and r['phone'] and not r['inside'] and not r['was'] and not r['hull']
 assert q['status'] in ['ready-opaque-vertical','conditional-horizontal-top']

def design(p):
 L,H,W=p['size'];x=L/2;y=H/2;z=W/2;g=p['g']
 e=[]
 def add(poly,z0,z1,m,n):
  assert z0<z1
  e.append((np.asarray(poly,float),z0,z1,m,n))
 def box(x0,y0,z0,x1,y1,z1,m,n):
  if min(x1-x0,y1-y0,z1-z0)>1e-6:add(rect(x0,y0,x1,y1),z0,z1,m,n)
 if g=='1951':
  # Two native 15.5m floor plates; full upper plate continuous, full perimeter
  # flange reaches the original underside. Soffit deeply coffered, no extra
  # structure below stock footprint. Ribs are separate physical members.
  t=H*.44;b=H*.11;h=-y
  box(-x,y-t,-z,x,y,z,0,'continuous exact upper deck')
  box(-x,h,-z,-x+.30,y-t,z,1,'long perimeter flange')
  box(x-.30,h,-z,x,y-t,z,1,'long perimeter flange')
  box(-x+.30,h,-z,x-.30,y-t,-z+.30,1,'closed transverse end flange')
  box(-x+.30,h,z-.30,x-.30,y-t,z,1,'closed transverse end flange')
  for a in [-x*.64,0,x*.64]:
   box(a-.16,-y,-z+.30,a+.16,y-t,z-.30,3,'deep longitudinal rib')
  for a in np.linspace(-z*.72,z*.72,5):
   box(-x+.30,-y+.06,a-.16,x-.30,y-t,a+.16,2,'cross girder between coffer bays')
  return e
 if g=='443':
  # An actual opaque steel housing shell, no address apertures established.
  # Three-level blind corrugated panels and clasped load collar preserve the
  # roof and all opaque coverage. No invented glazing or door holes.
  c=.19;bt=.25;tp=.44;rr=.55;dk=.22
  box(-x,-y,-z,x,-y+bt,z,1,'full stock base')
  box(-x,y-tp,-z,x,y,z,0,'stock upper cap')
  box(-x+c,-y+bt,-z+c,x-c,y-tp,z-c,1,'continuous opaque core')
  for xs in [-1,1]:
   for zs in [-1,1]:
    x0=-x if xs<0 else x-rr;x1=x0+rr
    z0=-z if zs<0 else z-rr;z1=z0+rr
    box(x0,-y+bt,z0,x1,y-tp,z1,2,'continuous corner angle')
  # fascia bands and full-height section ribs register panels
  for Y in [-y+bt+H*.28,-y+bt+H*.62]:
   for sign in [-1,1]:
    za,zb=(-z,-z+c) if sign<0 else (z-c,z)
    box(-x+rr,Y,za,x-rr,Y+dk,zb,3,'horizontal load belt')
    xa,xb=(-x,-x+c) if sign<0 else (x-c,x)
    box(xa,Y,-z+rr,xb,Y+dk,z-rr,3,'horizontal load belt')
  for a in np.linspace(-x+rr+.4,x-rr-.4,7):
   for sign in [-1,1]:
    za,zb=(-z,-z+c) if sign<0 else (z-c,z)
    box(a-.06,-y+bt,za+(.025 if sign<0 else 0),a+.06,y-tp,zb-(.025 if sign>0 else 0),0,'standing metal seam')
  for a in np.linspace(-z+rr+.4,z-rr-.4,7):
   for sign in [-1,1]:
    xa,xb=(-x,-x+c) if sign<0 else (x-c,x)
    box(xa+(.025 if sign<0 else 0),-y+bt,a-.06,xb-(.025 if sign>0 else 0),y-tp,a+.06,0,'standing metal seam')
  return e
 # lattice authored on native truss; make 3 distinct actual structural systems
 # with continuous original full roof/deck, web breaks only where paint38 is
 # already lattice. All members fit original bounds; no new playable bridge.
 d=H*(.22 if g=='143' else .145);lc=H*.12;wb=H*.078;sz=max(.22,min(z*.16,.62))
 box(-x,y-d,-z,x,y,z,0,'full exact traversable top deck')
 low=-y+lc*.64;high=y-d-wb*.5;mid=(low+high)/2
 n={'143':10,'131':12,'22':8}[g];edges=np.linspace(-x+wb,x-wb,n+1)
 for side in [-1,1]:
  za,zb=(-z,-z+sz) if side<0 else (z-sz,z)
  def B(a,b,c,d,width=wb,m=1,name='diagonal'):
   offset=.018+((len(e)%17)*.0016)+(m*.006);add(beam(a,b,c,d,width),za+offset,zb-offset*.88,m,name)
  box(-x,-y,za,x,-y+lc,zb,1,'continuous box bottom chord')
  box(-x,y-d-wb*.6,za,x,y-d,zb,2,'upper side plate')
  for j,a in enumerate(edges):
   box(a-wb*.6,low,za+.009,a+wb*.6,high,zb-.009,2,'vertical compression post')
   # local connector plates visibly distinct from actual diagonal structure
   for yy in [low,high,mid]:
    box(a-wb*.84,yy-wb*.47,za+.003,a+wb*.84,yy+wb*.47,zb-.003,4,'splice reinforcement')
  for j,(a,b) in enumerate(zip(edges[:-1],edges[1:])):
   m=(a+b)/2
   if g=='143':
    # Interlocking paired slender diagonals with intermediate node rail:
    # shallow crossing is naturally read as continuous woven lattice.
    B(a,low,m,high,wb*.90,1,'paired lattice rising left')
    B(m,high,b,low,wb*.90,1,'paired lattice rising right')
    B(a,high,m,low,wb*.64,4,'paired lattice descending left')
    B(m,low,b,high,wb*.64,4,'paired lattice descending right')
    B(a,mid,b,mid,wb*.50,2,'central stringer')
   elif g=='131':
    # K panels run long spans; distinct full-height post to midpoint of
    # adjacent post, compression/tension pair alternates by span.
    a1,b1=(a,b) if j%2==0 else (b,a)
    B(a1,high,b1,mid,wb*1.17,1,'K upper compression')
    B(a1,low,b1,mid,wb*1.10,1,'K lower tie')
    B(a,mid,b,mid,wb*.52,4,'horizontal middle rail')
   else:
    # Split storeys of X-braced gusset fields; 8m wide bridge supports an
    # intermediate stiff horizontal chord and two independent crossed bays.
    B(a,low,b,mid,wb*.86,1,'lower diagonal A')
    B(a,mid,b,low,wb*.86,4,'lower diagonal B')
    B(a,mid,b,high,wb*.95,1,'upper diagonal A')
    B(a,high,b,mid,wb*.95,4,'upper diagonal B')
    B(a,mid,b,mid,wb*.88,2,'intermediate lower floor chord')
 for j,a in enumerate(edges):
  box(a-wb*.54,low-wb*.46,-z,a+wb*.54,low+wb*.45,z,3,'transverse lower beam')
  if g=='22' and j%2==0:
   box(a-wb*.43,mid-wb*.34,-z,a+wb*.43,mid+wb*.34,z,3,'mid-depth cross frame')
 return e

models=[]; fits=[];allV=[];allT=[];allC=[];allTags=[];stockV=[];stockT=[];stockC=[];stockTags=[];vo=so=0
for p in sorted(pp.values(),key=lambda r:list(groups).index(r['g'])):
 f=list(groups).index(p['g']);h=np.array(p['size'])/2; elems=design(p); V,T,M,member=mesh(p,-h,h,elems);mat=matcolors(p)
 if p['g']=='443':mat=[mat[0]*1.18,mat[0]*.75,mat[0]*1.2+np.array([.025,.021,.005]),mat[0]*.46,mat[0]*.85]
 path=P/(groups[p['g']]+'.glb')
 if not any(m['id']==groups[p['g']] for m in models):
  sha=export(path,p,V,T,M,mat)
  models.append(dict(id=groups[p['g']],file=path.name,group=p['g'],piece=p['id'],sha256=sha,normalizedGeometrySHA256=hashlib.sha256(np.round(V/h,5).astype('<f4').tobytes()).hexdigest(),candidateTriangles=len(T),half=h.tolist(),memberPrisms=len(member)))
 q=matrix(p);c=np.array(p['c'])
 for r in [r for r in current if r['piece']==p['id']]:
  hh=np.array(r['half']); rel=(np.array(r['center'])-c)@q; lo=rel-hh;hi=rel+hh
  assert np.max(np.maximum(-h-lo,hi-h))<1e-5
  a,b,m,mem=mesh(p,np.maximum(lo,-h),np.minimum(hi,h),elems); world=(a@q.T+c).astype('<f4')
  loc=(world-c)@q; err=float(np.max(np.maximum(lo-loc,loc-hi)))
  assert err<.0001
  stock=np.array(r['nativeMesh']['pos']).reshape(24,3).astype('<f4');stockidx=np.array(r['nativeMesh']['idx']).reshape(-1,3)
  stocktop=stock[stock[:,1]>r['center'][1]+hh[1]-.001];candtop=world[world[:,1]>r['center'][1]+hh[1]-.001]
  terr=max(min(np.linalg.norm(s-candtop,axis=1)) for s in stocktop);assert terr<.0001,terr
  toparea=sum(np.linalg.norm(np.cross(t[1]-t[0],t[2]-t[0]))*.5 for t in world[b] if np.all(t[:,1]>r['center'][1]+hh[1]-.001))
  assert abs(toparea-4*hh[0]*hh[2])<.005,(p['id'],toparea,4*hh[0]*hh[2])
  prev=pkeys[(r['piece'],r['cell'],r['nativeHash'])]
  colors=np.asarray([np.r_[mat[k],1] for k in m for _ in range(3)])
  fit=dict(design=groups[p['g']],group=p['g'],piece=p['id'],pieceIndex=r['pieceIndex'],row=r['row'],cell=r['cell'],center=r['center'],half=r['half'],rot=r['rot'],paint=r['paint'],nativeHash=r['nativeHash'],priorQueueRow=prev['row'],priorQueueIndex=prev['pieceIndex'],priorQueueStatus=prev['status'],stockTriangles=len(stockidx),candidateTriangles=len(b),candidateVertices=len(world),priorSourceRayHits=prev['clearFAR'],sourceEnvelopeMaxOverrunM=err,maxTopCornerErrorM=float(terr),sourceTopAreaM2=float(toparea),stockTopAreaM2=float(4*hh[0]*hh[2]),memberPrisms=len(mem),clipLocalMin=lo.tolist(),clipLocalMax=hi.tolist(),nativeCellLocalCornerMaxError=r['cellLocalCornerMaxError'],workerViewsOwnerOnly=prev['workerViewsOwnerOnly'])
  fits.append(fit);allV.append(world);allT.append(b+vo);allC.append(colors);allTags.extend([f+1]*len(b));vo+=len(world)
  stockV.append(stock);stockT.append(stockidx+so);stockC.append(np.tile(np.r_[srgb(p['rgb']),1],(len(stock),1)));stockTags.extend([f+1]*len(stockidx));so+=len(stock)
def save(name,V,C,I,tags):
 for t,a,ty in [('pos',np.concatenate(V),'<f4'),('rgba',np.concatenate(C),'<f4'),('idx',np.concatenate(I),'<u4'),('tags',tags,'u1')]:np.asarray(a,dtype=ty).tofile(W/(name+'-'+t+'.bin'))
save('stock-target',stockV,stockC,stockT,stockTags);save('candidate',allV,allC,allT,allTags)
def wr(n,x): (P/n).write_text(json.dumps(x,indent=2)+'\n')
def gz(n,x): (P/n).write_bytes(gzip.compress(json.dumps(x,separators=(',',':')).encode(),mtime=0))
assert len(models)==5 and len(set(r['normalizedGeometrySHA256'] for r in models))==5
wr('representatives.json',models);gz('placements.json.gz',fits)
gz('candidate-scene.json.gz',dict(scope='exact source fitted render-only geometry; not installed',positions=np.concatenate(allV).ravel().tolist(),indices=np.concatenate(allT).ravel().tolist(),linearColors=np.concatenate(allC).ravel().tolist(),triangleFamily=allTags))
gz('source-native-selected.json.gz',dict(rows=current,pieces=list(pp.values())))
gz('prior-queue-selected.json.gz',list(pkeys.values()))
rec=dict(sourceCommit=D['receipt']['sourceCommit'],sourceGroups=list(groups),selectedNativeRows=len(current),targetUniqueSourcePieces=len(pp),uniqueDesigns=len(models),heldFoundationShellSlab='443/3102 remains stock',stockTrianglesReplacement=sum(r['stockTriangles'] for r in fits),candidateTriangles=sum(r['candidateTriangles'] for r in fits),candidateVertices=vo,maxEnvelopeOverrunM=max(r['sourceEnvelopeMaxOverrunM'] for r in fits),maxTopCornerErrorM=max(r['maxTopCornerErrorM'] for r in fits),sourceTopAreaM2=sum(r['stockTopAreaM2'] for r in fits),candidateTopAreaM2=sum(r['sourceTopAreaM2'] for r in fits),priorSourceSamples=sum(r['priorSourceRayHits'] for r in fits),maxNativeCellCornerErrorM=max(r['nativeCellLocalCornerMaxError'] for r in fits),workerViewsOwnerOnly=sum(r['workerViewsOwnerOnly'] for r in fits),memberOverlapNote='closed physical member prisms overlap within joints; not a single manifold collision solid.')
wr('fit-receipt.json',rec);print(json.dumps(rec,indent=2))
