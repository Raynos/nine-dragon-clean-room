# Independent finite-grid source geometry and guard policy proof. No renderer/emission claim.
import base64, hashlib, json, math, gzip, numpy as np
from pathlib import Path
P=Path(__file__).resolve().parent
def b64(d,ty):return np.frombuffer(base64.b64decode(d),ty)
def frac(x):return x-np.floor(x)
def smooth(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def box(x,a,b,w):return smooth(a-w,a+w,x)*(1-smooth(b-w,b+w,x))
def pcg(x):
 x=np.asarray(x,dtype=np.int64).astype(np.uint32)
 state=x*np.uint32(747796405)+np.uint32(2891336453)
 word=((state>>((state>>np.uint32(28))+np.uint32(4)))^state)*np.uint32(277803737)
 return ((word>>np.uint32(22))^word).astype(np.float64)/4294967296
def more(x,k):return frac((x.astype(np.float32)*np.float32(k)).astype(np.float64))
def rgb(mark):
 return np.array([[1.16,.89,.72],[.74,1.03,1.12],[1.17,1.07,.84],[.88,.92,1.11]])[int(mark)-1]
def derive(a,y,kind,own,s,soft):
 # Following source shader's actual native no/storey/own, with source phase untouched.
 tall=3.2 if kind==80 else 3; ff=y/tall-(0 if kind==80 else (kind-64)/12)
 no=np.floor(a).astype(int); x=frac(a); storey=np.floor(ff).astype(int); high=frac(ff)*tall
 shift=math.floor(np.float32(own)*np.float32(1.7))
 H=pcg(np.floor((no+shift)/4)*13+np.floor((storey+own*3)/7)*71+own*29+1700)
 C=pcg(no*3+storey*127+own*31+500); h=lambda k:more(H,k); c=lambda k:more(C,k)
 K=np.where(c(53)>=.8,c(131),h(37)); some=c(17)>=.1
 barred=K<=.24; wide=(K>=.24)&(K<=.5); balcony=(K>=.5)&(K<=.78); shut=K>=.78
 x0=barred*.3+wide*.14+balcony*.16+shut*.32+h(91)*.06;x1=barred*.68+wide*.84+balcony*.82+shut*.66
 y0=barred*1.3+wide*.92+balcony*.12+shut*.8;y1=2.36+h(57)*.2
 hole=box(x,x0,x1,s)*box(high,y0,y1,soft)*some
 rim=box(x,x0-.028,x1+.028,s)*box(high,y0-.09,y1+.07,soft)*some*(1-hole)
 wing=np.maximum(box(x,x0-.17,x0-.02,s),box(x,x1+.02,x1+.17,s))*box(high,y0-.03,y1+.03,soft)*shut*some
 on=balcony*some; span=box(x,.06,.94,s)
 rail=span*box(high,.14,1.06,soft)*on; slab=span*box(high,-.02,.16,soft)*on
 # Hung's full envelope deliberately overestimates actual strips.
 hung=span*box(high,.38,1.12,soft)*on
 cools=(c(229)>=.74)*(barred|wide)*some
 cooler=box(x,.52,.8,s)*box(high,.3,.76,soft)*cools
 hood=box(x,x0-.06,x1+.06,s)*box(high,y1+.06,y1+.24,soft)*(h(101)>=.62)*(~balcony)*some
 edge=np.maximum(x0-x,x-x1)*2.9; border=np.maximum(edge,np.maximum(y0-high,high-y1))
 bounce=smooth(.32,-.015,border)*(1-hole)*.093*some
 inhouse=frac((no+shift+x)/4)*4; pipes=np.maximum(box(inhouse,-1,.035,s),box(inhouse,2.02,2.05,s)*(h(41)>=.5))*.75
 drip=box(x,.6,.64,s+.01)*box(high,-1,.3,soft)*cools; over=span*box(high,1.06,2.75,soft)*on
 # Same spatial bound as GLSL, independently compare protective union before macro.
 protected=np.maximum.reduce([hole,rim,wing,hood,rail,slab,hung,cooler,bounce,pipes,drip,over])>0
 guard=np.maximum.reduce([hole,rim,wing,hood,rail,slab,hung,cooler])+bounce+pipes+drip+over+box(x,.045,.955,s+.035)*box(high,-.07,2.90,soft+.06)*on+box(x,x0-.19,x1+.19,s+.035)*box(high,y0-.13,y1+.30,soft+.06)*some
 return protected,guard>0,high,storey
out=[]
for f in [P/'replay-first-174k-tri.json.gz',P/'golden-carp-152-no-group0.json.gz']:
 d=json.loads(gzip.decompress(f.read_bytes())); ctr={'candidatePixelsSynthetic':0,'h19PixelsSynthetic':0,'h20VsH19Synthetic':0,'analyticVsH20Synthetic':0,'analyticPixelsSynthetic':0,'analyticProtectedViolation':0,'analyticNegativeViolation':0,'protectedSynthetic':0,'guardedSynthetic':0,'protectedViolation':0,'phaseChanges':0,'nearChanged':0,'stockZeroAmountChanged':0,'offOwnerChanged':0,'negativeControls':0,'minMultiplier':1.,'maxMultiplier':1.,'faces':0,'opaqueFaces':0,'housingFaces':0,'sourceTrianglesTagged':0,'sourceVertexBytes':0}
 eye=np.asarray(d['camera']['eye'])
 for row in d['rows']:
  if not row['target']:continue
  m=row['stock']; pos=b64(m['pos'],'<f4').reshape(-1,3); nrm=b64(m['nrm'],'i1').reshape(-1,4); paint=b64(m['paint'],'u1').reshape(-1,3); idx=b64(m['idx'],'<u4').reshape(-1,3); mask=b64(row['mask'],'<f4')
  ctr['sourceVertexBytes']+=pos.nbytes+nrm.nbytes+paint.nbytes+idx.nbytes
  assert np.all(mask[idx[:,0]]==mask[idx[:,1]]) and np.all(mask[idx[:,0]]==mask[idx[:,2]])
  ctr['sourceTrianglesTagged']+=int((mask[idx[:,0]]>0).sum())
  for i in range(0,len(mask)-3,4):
   mark=mask[i]
   if mark==0:continue
   assert np.all(mask[i:i+4]==mark) and all(abs(nrm[j,1])<=2 for j in range(i,i+4))
   kind=int(nrm[i,3])&127; own=int(paint[i,2]); ctr['faces']+=1
   v=pos[i:i+4].astype(float)+np.asarray(m['at']); py0,py1=v[:,1].min(),v[:,1].max()
   p0,p1=paint[i:i+4,1].min(),paint[i:i+4,1].max(); eq=np.linspace(.014,.986,33)
   ap,yp=np.meshgrid(p0+(p1-p0)*eq,py0+(py1-py0)*eq);ap=ap.ravel();yp=yp.ravel()
   # Source uses world X or Z along the face (same dominant parent normal). Its
   # derivative control approximates one source bay in screen width.
   axis=2 if abs(nrm[i,0])>abs(nrm[i,2]) else 0
   av0,av1=v[:,axis].min(),v[:,axis].max()
   ag,_=np.meshgrid(av0+(av1-av0)*eq,py0+(py1-py0)*eq);along=ag.ravel()
   pitch=(av1-av0)/max(1,p1-p0)
   if kind>=64:ctr['housingFaces']+=1
   else:ctr['opaqueFaces']+=1
   norm=np.linalg.norm(v.mean(axis=0)-eye); fade=smooth(90,150,norm)
   for s,soft in [(.004,.02),(.025,.14),(.09,.4),(.18,.75)]:
    if kind>=64:
     protected,guard,high,storey=derive(ap,yp,kind,own,s,soft)
     tall=3.2 if kind==80 else 3
     nativeTier=(storey+high/tall)/4
     tierWidth=soft/(tall*4)
    else:
     protected=np.zeros_like(ap,dtype=bool);guard=protected
     nativeTier=yp/13.5;tierWidth=soft/13.5
    phase=frac(yp/10.8); datum=smooth(.015,.065,phase)*smooth(.15,.09,phase)*(1-smooth(.035,.18,soft/10.8)); cap=smooth(.86,.91,phase)*smooth(.985,.96,phase)*(1-smooth(.035,.18,soft/10.8))
    # Worst-case line attenuation at full strength. Actual line <= this.
    def line(n,wide):
     aw=max(.004,s*pitch/n); off=np.abs(frac(along/n-.5)-.5)
     return (1-smooth(wide*.5,aw+wide*.5,off))*(1-smooth(.12,.5,aw))
    shade=1.08-.35*datum+.18*cap-.22*line(9.6,.045)
    panel=smooth(.20,.46,phase)*smooth(.89,.70,phase)*(1-smooth(.07,.34,soft/10.8))
    lip=smooth(.01,.055,phase)*smooth(.24,.095,phase)*(1-smooth(.05,.24,soft/10.8))
    enhancedShade=1.03+.15*panel-.34*lip+.22*cap-.22*line(11.5,.085)
    wash=np.array([[1.25,.87,.66],[.67,1.04,1.21],[1.24,1.12,.74],[.82,.90,1.21]])[int(mark)-1]
    enabled=~guard
    old=np.where(enabled[:,None],1+(np.clip(wash[None,:]*enhancedShade[:,None],.52,1.46)-1)*fade*(.84 if kind>=64 else 1),1)
    tp=frac(nativeTier);taa=1-smooth(.07,.38,tierWidth)
    plinth=smooth(.015,.075,tp)*smooth(.31,.18,tp)*taa
    broad=smooth(.23,.43,tp)*smooth(.87,.72,tp)*taa
    lintel=smooth(.66,.79,tp)*smooth(.99,.91,tp)*taa
    newShade=1.04+.20*broad-.32*plinth+.16*lintel-.18*line(18,.09)
    newWash=np.array([[1.26,.85,.65],[.64,1.08,1.23],[1.25,1.12,.72],[.78,.90,1.22]])[int(mark)-1]
    base=np.clip(newWash[None,:]*newShade[:,None],.52,1.48)
    mult=np.where(enabled[:,None],1+(base-1)*fade*(.94 if kind>=64 else 1),1)
    # Exact source face point approximation, analytical world pixel cone and signed face incidence.
    # Rectangle samples interpolate source low/high horizontal endpoints on the actual plane.
    low=v[np.argmin(v[:,axis])].copy(); highV=v[np.argmax(v[:,axis])].copy()
    grid=(along-av0)/max(1e-9,av1-av0); xyz=low[None,:]+grid[:,None]*(highV-low)[None,:];xyz[:,1]=yp
    ray=xyz-eye[None,:]; ranges=np.linalg.norm(ray,axis=1); normal=nrm[i,:3].astype(float);normal/=np.linalg.norm(normal)
    cos=np.abs(np.einsum('ij,j->i',ray,normal)/np.maximum(.01,ranges));cone=2*math.tan(math.radians(d['camera']['fov']/2))/d['viewOffset']['virtualHeight']
    footprint=ranges*cone/np.maximum(.22,cos);tw=np.clip(footprint/(tall*4 if kind>=64 else 13.5),.01,.8)
    aa=1-smooth(.07,.38,tw); pl=smooth(.015,.075,tp)*smooth(.31,.18,tp)*aa
    bp=smooth(.23,.43,tp)*smooth(.87,.72,tp)*aa; li=smooth(.66,.79,tp)*smooth(.99,.91,tp)*aa
    pw=np.clip(footprint/18,.01,.8);off=np.abs(frac(along/18-.5)-.5);pie=(1-smooth(.045,pw+.045,off))*(1-smooth(.12,.5,pw))*.18
    analyticGrade=np.clip(newWash[None,:]*(1.04+.20*bp-.32*pl+.16*li-pie)[:,None],.52,1.48)
    strength=smooth(90,150,ranges)*(.94 if kind>=64 else 1)
    analytic=np.where(enabled[:,None],1+(analyticGrade-1)*strength[:,None],1)
    ctr['analyticVsH20Synthetic']+=int(np.any(analytic!=mult,axis=1).sum())
    ctr['analyticPixelsSynthetic']+=int(np.any(analytic!=1,axis=1).sum())
    ctr['analyticProtectedViolation']+=int(np.any(analytic[protected]!=1,axis=1).sum())
    zA=np.ones_like(analytic)
    for cond,st in [(enabled,0),(np.zeros_like(enabled),strength),(enabled,smooth(90,150,90))]:
     zz=np.where(cond[:,None],1+(analyticGrade-1)*np.asarray(st)[...,None] if np.ndim(st) else 1+(analyticGrade-1)*st,1)
     ctr['analyticNegativeViolation']+=int(np.any(zz!=1,axis=1).sum()); assert np.array_equal(zz,zA)
    assert ctr['analyticProtectedViolation']==0

    ctr['h19PixelsSynthetic']+=int(np.any(old!=1,axis=1).sum());ctr['h20VsH19Synthetic']+=int(np.any(mult!=old,axis=1).sum())
    ctr['protectedSynthetic']+=int(protected.sum());ctr['guardedSynthetic']+=int(guard.sum());ctr['protectedViolation']+=int(np.any(mult[protected]!=1,axis=1).sum())
    ctr['candidatePixelsSynthetic']+=int(np.any(mult!=1,axis=1).sum());ctr['minMultiplier']=min(ctr['minMultiplier'],float(mult.min()));ctr['maxMultiplier']=max(ctr['maxMultiplier'],float(mult.max()))
    if norm<=90:ctr['nearChanged']+=int(np.any(mult!=1,axis=1).sum())
    # Explicit stock/noop/off-owner and phase equations are identities.
    z=np.ones_like(mult);base=np.clip(newWash[None,:]*newShade[:,None],.52,1.48)
    noAmount=np.where(enabled[:,None],1+(base-1)*fade*0,z)
    nearIdentity=np.where(enabled[:,None],1+(base-1)*smooth(90,150,90),z)
    noOwner=np.where(np.zeros_like(enabled[:,None]),1+(base-1)*fade,z)
    ctr['negativeControls']+=3*len(ap)
    ctr['stockZeroAmountChanged']+=int(np.any(noAmount!=1,axis=1).sum())
    ctr['nearChanged']+=int(np.any(nearIdentity!=1,axis=1).sum())
    ctr['offOwnerChanged']+=int(np.any(noOwner!=1,axis=1).sum())
    assert np.array_equal(z,noAmount) and np.array_equal(z,nearIdentity) and np.array_equal(z,noOwner)
    assert ctr['protectedViolation']==0
 out.append({'name':d['camera']['scope'],'counts':ctr,'source':d['nativeInfo']['source']})
(P/'cpu-macro-validation.json').write_text(json.dumps({'scope':'Independently sampled exact existing native face phase, geometry, source PCG facade windows/fixtures, H20 and H21 analytical native tier-aligned grade variants, four approximate derivative width controls, overestimated hung envelope, gap omitted (actual shader gate only more conservative); validates guard/multiplier arithmetic and original bytes only, not actual rendered pixels or shader parity. Distances use face centre and approximate world directional widths; no raster. Actual unchanged context excluded from synthetic guard samples (its mask is absent and stock is original).', 'results':out},indent=2)+'\n')
print(json.dumps(out,indent=2))
