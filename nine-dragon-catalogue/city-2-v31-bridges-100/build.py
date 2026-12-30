"""Source-specific far-only wall relief trials. Native collision, close meshes and near addresses untouched.
Use actual Cells.joinMesh face coordinate phase and union of Thrown + closed-address masks.
No extra aperture, no outward envelope expansion; source geometry remains authoritative."""
import json,gzip,math,sys,pathlib,struct,hashlib,collections,io
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
P=pathlib.Path(sys.argv[1]); R=pathlib.Path(sys.argv[2]); W=pathlib.Path(sys.argv[3]); W.mkdir(exist_ok=True)
src=json.load(gzip.open(W/'native-stock.json.gz')); faces=json.load(gzip.open(P/'native-faces.json.gz'))
worker=json.load(gzip.open(P/'worker-guards.json.gz')); assert worker['pin']==src['receipt']['sourceCommit']; workerBy={str(h['piece']):h['fronts'] for h in worker['targets']}
rows=[r for r in src['rows'] if str(r['group']) in ('100',)]
groups={str(r['piece']):r for r in src['group']} if False else {str(r['id']):r for r in src['group']}
assert len(rows)==3 and len(groups)==3
by=collections.defaultdict(list); ownerfaces=0;windowCount=0;sourceViewKeys=set();nonclosed=[]
for f in sorted(R.glob('view-addresses-*.json.gz')):
 for c in json.load(gzip.open(f)):
  for r in c['rows']:
   ids=[str(i[1]) for i in r['o'] if str(i[0]) in ('100',)]
   if not ids:continue
   ownerfaces+=1
   f0=r['f'];x,y,z,ang=f0[2:6];a=math.radians(ang);ca,si=math.cos(a),math.sin(a)
   for b in r['v']:
    u=b[5]+b[9]+b[11]/2;v=b[6]+b[10]+b[12]/2
    w=dict(pieceIds=ids,face=f0[0],row=b[0],col=b[1],seed=b[2],center=[x+u*ca+.008*si,y+v,z-u*si+.008*ca],normal=[si,0,ca],wide=b[11],high=b[12],kind=b[3],lit=b[18],walk=b[13],hung=b[22] if len(b)>22 else [],bayCenter=[x+(b[5]+b[7]/2)*ca+.008*si,y+b[6]+b[8]/2,z-(b[5]+b[7]/2)*si+.008*ca],bayWide=b[7],bayHigh=b[8])
    for ident in ids:by[ident].append(w)
    key=(f0[0],b[0],b[1],b[2]);assert key not in sourceViewKeys;sourceViewKeys.add(key)
assert len(sourceViewKeys)==110 and ownerfaces==8
# Actual procedural blade family, not apartments. All four housing-looking wall surfaces are structural back paint80.
DESIGN={
 '376':('lower-bank','Lower stepped structural bank'),
 '377':('upper-bank','Upper wall supporting existing bearing shelf'),
}
CAP=('arch-05-stepped-bearing-shelf','Existing roof-bearing cap; preserved top plane with three recessed bearing steps')
FAMILIES={
 '01-transfer-spandrel':('Layered deep lateral transfer ledge, horizontal structural shadow courses',.38),
 '02-shear-slot':('Folded vertical shear recess with central ridge and two angled recessed channels',.46),
 '03-diamond-coffer':('Deep diamond concrete cassette, diamond tension pattern in solid wall',.30),
 '04-raked-masonry':('Asymmetric angled masonry ledgers with repeated sloping face steps',.34),
}
def Ccorn(r):
 coords=r['faceCoord'];y=[p[1] for p in r['facePos']]
 C=[]
 for yy,xx in [(max(y),min(coords)),(max(y),max(coords)),(min(y),max(coords)),(min(y),min(coords))]:
  choices=[i for i in range(4) if abs(y[i]-yy)<.01 and coords[i]==xx]
  assert len(choices)==1,r;C.append(r['facePos'][choices[0]])
 return np.array(C,dtype=float)
stats=collections.Counter();matched=set();images=[];faceMesh=[];modelRows=[]
# Per face normalized top-down uv, high Y -> 0. Material proxy uses actual source wash and owner numbers.
def bake(r,C):
 L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0]);n=np.array(r['normal']);n/=np.linalg.norm(n);along=(C[1]-C[0])/L
 # Keep square physical texels and conservative union mask guard, ~8cm/pixel.
 NX=max(16,int(math.ceil(L/.065)));NY=max(16,int(math.ceil(H/.065)))
 low,high=r['coords'];y=C[0,1]-(np.arange(NY)+.5)/NY*H
 u=(np.arange(NX)+.5)/NX;coord=low+(high-low)*u;bay=np.floor(coord).astype(int);within=coord-bay;floor=np.floor(y/3.2).astype(int);level=y-floor*3.2
 rgb=np.zeros((NY,NX,3));nominal=np.zeros((NY,NX),bool);actual=np.zeros_like(nominal)
 for t in r['bays']:
  m=(floor[:,None]==t['j'])&(bay[None,:]==t['i'])
  if not m.any():continue
  rgb[m]=np.array(t['base'])*1.38+.069
  # source pitch and owner-specific nominal shading proxy.
  course=m&(level[:,None]<.15);rgb[course]*=.63
  if t['kind']=='none':continue
  def box(a,b,c,d):return m&(within[None,:]>=a)&(within[None,:]<=c)&(level[:,None]>=b)&(level[:,None]<=d)
  hole=box(t['x0'],t['y0'],t['x1'],t['y1'])
  behind=t['behind'];color=np.array([.025,.032,.045])+np.array(behind['hue'])*behind['lit']*.44
  rgb[hole]=color
  k=(within-t['x0'])/max(.001,t['x1']-t['x0'])
  bar=hole&((np.abs(k[None,:]-.33)<.03)|(np.abs(k[None,:]-.66)<.03))
  if t['kind']=='barred':bar=hole&((np.abs((k[None,:]*7)%1-.5)<.08)|(np.abs((level[:,None]/.5)%1-.5)<.06))
  rgb[bar]=(.09,.10,.10)
  nominal|=box(t['x0']-.055,t['y0']-.15,t['x1']+.055,t['y1']+.15)
  if t['kind']=='balcony':nominal|=box(.025,0,.975,2.81)
  if t['kind']=='shutters':nominal|=box(t['x0']-.21,t['y0']-.08,t['x1']+.21,t['y1']+.08)
  if t.get('cooler'):nominal|=box(.46,.18,.86,.87)
  if t.get('hood'):nominal|=box(t['x0']-.11,t['y1']-.04,t['x1']+.11,t['y1']+.34)
  if t.get('pipe'):nominal|=box(-.02,0,.065,3.2)
 # Match exact worker address planes after current fragment split.
 for w in by[str(r['piece'])]:
  wc=np.array(w['center']);wn=np.array(w['normal'])
  if wn@n<.997 or abs((wc-C[0])@n)>.045:continue
  xx=(wc-C[0])@along;yy=wc[1]
  if yy+w['high']/2<C[3,1] or yy-w['high']/2>C[0,1]:continue
  ext=.18
  if 'shutter' in w['kind']:ext=.5
  guardY=.22;guardX=ext
  if 'balcony' in w['kind']:guardY=.45;guardX=.65
  if any(k in w['hung'] for k in ('airbox','hood','cage','washing','pipe')):guardY=max(guardY,.5);guardX=max(guardX,.6)
  actual|=(np.abs(u[None,:]*L-xx)<=w['wide']/2+guardX)&(np.abs(y[:,None]-yy)<=w['high']/2+guardY)
  # Worker stores fixture names, not exact individual bounds in this register.
  # Reserve the whole actual bay and 0.15m perimeter if any fixture is present.
  if w['hung']:
   bc=np.array(w['bayCenter']);bx=(bc-C[0])@along;by0=bc[1];actual|=(np.abs(u[None,:]*L-bx)<=w['bayWide']/2+.15)&(np.abs(y[:,None]-by0)<=w['bayHigh']/2+.15)
  matched.add((w['face'],w['row'],w['col'],w['seed']))
 # Direct pinned native Passages guard (all bays, including open walk doors,
 # not merely the closed-address register). Preserve complete fixture bays
 # rather than trying to re-fit their attached geometry.
 wfmatch=0
 for f in workerBy[str(r['piece'])]:
  angle=math.radians(f['turn']);wa=np.array(f['at']);wn=np.array([math.sin(angle),0,math.cos(angle)]);walong=np.array([math.cos(angle),0,-math.sin(angle)])
  if wn@n<.997 or abs((wa-C[0])@n)>.045:continue
  wfmatch+=1
  def actual_rect(x0,y0,x1,y1,mx=.0,my=.0):
   xx0=(wa+walong*x0-C[0])@along;xx1=(wa+walong*x1-C[0])@along
   return (u[None,:]*L>=min(xx0,xx1)-mx)&(u[None,:]*L<=max(xx0,xx1)+mx)&(y[:,None]>=wa[1]+min(y0,y1)-my)&(y[:,None]<=wa[1]+max(y0,y1)+my)
  for b in f['bays']:
   bx,b_y,bw,bh=(b[k] for k in ('x','y','wide','high'))
   full=b.get('walk') or b.get('fill',{}).get('is') in ('shop','door','shutter') or b.get('hung')
   if full:
    actual|=actual_rect(bx,b_y,bx+bw,b_y+bh,.17,.17)
    stats['directFullBayGuards']+=1;stats['directWalkGuards']+=bool(b.get('walk'));stats['directFixtureGuards']+=bool(b.get('hung'))
   hole=b.get('hole')
   if hole:
    xx=bx+hole['x'];yy=b_y+hole['y'];ww=hole['wide'];hh=hole['high']
    actual|=actual_rect(xx,yy,xx+ww,yy+hh,.22,.25)
    stats['directHoleGuards']+=1
  for band in f['bands']:
   actual|=actual_rect(band['left'],band['low'],band['right'],band['high'],.2,.2)
   stats['directCutBands']+=1
 assert wfmatch==1,(r['piece'],r['face'],wfmatch)
 stats['directWorkerFacesMatched']+=wfmatch
 mask=nominal|actual
 # Building-level architectural palette with broad 4–8m panels, three-storey
 # weathered terraces and foundation cap. Only fully unprotected stock texels
 # may change. Fixed housing-like views and nominal fixture masks are untouched.
 X=u[None,:]*L;Y=y[:,None];piece=str(r['piece'])
 base=np.array([.145,.255,.249]); accent=np.array([.255,.133,.068]); highlight=np.array([.46,.36,.19])
 # Anchor y to group 100 lower wall and across both exact wide faces. Changes
 # span multiple bays and level groups, not per-window random variants.
 phase=np.mod(Y-63.5,13.6);bayphase=np.mod(X+np.where(r['face'] in (5,1),.4,0),7.8)
 belt=(phase<1.1)|(phase>12.7);crest=(phase>11.4)&(phase<12.4)
 vertical=(bayphase<1.2)|(bayphase>7.1)
 main=np.broadcast_to(np.where(bayphase<3.6,.94,1.11),(NY,NX))
 foundation=np.broadcast_to(Y<66.7,(NY,NX)); upper=np.broadcast_to(Y>95.1,(NY,NX))
 darker=np.broadcast_to(belt|(vertical&(phase>1.1)&(phase<11.4)),(NY,NX))
 color=np.broadcast_to(base,(NY,NX,3)).copy()
 color[darker]=np.array([.069,.13,.128])
 color[np.broadcast_to(crest,(NY,NX))]=highlight
 color[foundation]=accent; color[upper]=highlight
 # Strong shadow planes at 2–4m architectural boundaries, with subtle mineral grain.
 grain=(np.sin(X*.63+Y*.12)+np.cos(X*.15-Y*.35))*.013
 new=np.clip((rgb*.18+color*.82)*main[:,:,None]+grain[:,:,None],.008,.85)
 new[mask]=rgb[mask]
 assert np.array_equal(rgb[mask],new[mask])
 stats.update(faces=1,nominalProtectedTexels=int(nominal.sum()),actualProtectedTexels=int(actual.sum()),unionProtectedTexels=int(mask.sum()),changedOpaqueTexels=int(np.any(rgb!=new,axis=2).sum()))
 def bmp(a):return Image.fromarray(np.rint(np.clip(a,0,1)**(1/2.2)*255).astype(np.uint8),'RGB')
 return bmp(rgb),bmp(new),mask,L,H
def pockets(mask,L,H,mode):
 ny,nx=mask.shape
 if L<4 or H<2:return []
 guard=distance_transform_edt(~mask,sampling=(H/ny,L/nx))>.16
 step=.4;nu=max(1,int(L/step));nv=max(1,int(H/step))
 # Conservative fit requires every underlying texel in each coarse cell is safe, plus external border.
 safe=np.zeros((nv,nu),bool)
 for iy in range(1,nv-1):
  a=math.floor(iy/nv*ny);b=math.ceil((iy+1)/nv*ny)
  for ix in range(1,nu-1):
   c=math.floor(ix/nu*nx);d=math.ceil((ix+1)/nu*nx)
   safe[iy,ix]=bool(np.all(guard[a:b,c:d]))
 # Enumerate maximal horizontal/vertical rectangles cheaply. Preference for long continuous areas.
 found=[]
 for y in range(nv):
  line=safe[y].copy()
  for y2 in range(y+1,min(nv,y+15)+1):
   if y2>y+1:line&=safe[y2-1]
   if not line.any():break
   p=np.flatnonzero(np.diff(np.r_[False,line,False]).astype(bool))
   for x,x2 in zip(p[::2],p[1::2]):
    width=(x2-x)*L/nu;height=(y2-y)*H/nv
    if min(width,height)<.72 or width*height<1.5:continue
    if mode=='v':weight=width*height*(1.5 if height>width*1.8 else .45)
    elif mode=='h':weight=width*height*(1.7 if width>height*1.8 else .45)
    elif mode=='w':weight=width*height*(1.5 if .5<width/height<2.4 else .55)
    else:weight=width*height*(1.4 if height>width else .7)
    found.append((weight,x,y,x2,y2))
 used=np.zeros_like(safe);out=[]
 for _,x,y,x2,y2 in sorted(found,reverse=True):
  if used[max(0,y-1):min(nv,y2+1),max(0,x-1):min(nu,x2+1)].any():continue
  if len(out)>=16:break
  a=x/nu;b=y/nv;c=x2/nu;d=y2/nv
  q=guard[math.floor(b*ny):math.ceil(d*ny),math.floor(a*nx):math.ceil(c*nx)]
  assert q.all()
  used[y:y2,x:x2]=True;out.append((a,b,c,d))
 return out
# Four independent support profiles, each with an exact fitted rectangular
# boundary. The editable repeatable patch shape is the geometry: each family
# uses a distinct tessellation and depth function, not color variants.
def family(rect,L,H,face):
 a,b,c,d=rect;w=(c-a)*L;h=(d-b)*H
 if w>=2.3 and w/h>=1.8:return '01-transfer-spandrel'
 if h>=2.5 and h>w*1.25:return '02-shear-slot'
 if b>.36:return '03-diamond-coffer'
 return '04-raked-masonry'
def make_patch(r,C,rect,L,H,style):
 a,b,c,d=rect;w=(c-a)*L;h=(d-b)*H
 # Fractional grid profiles guarantee 0 inward displacement at all boundaries.
 if style=='01-transfer-spandrel':
  xx=[0,.08,.92,1]; yy=[0,.11,.21,.32,.57,.66,.83,.91,1]
  def f(x,y):
   levels={.11:.24,.21:.80,.32:.33,.57:1.,.66:.37,.83:.72,.91:.23}
   return levels.get(y,0) if 0<x<1 else 0
 elif style=='02-shear-slot':
  xx=[0,.08,.21,.35,.42,.5,.58,.65,.79,.92,1]; yy=[0,.07,.25,.75,.93,1]
  def f(x,y):
   if not (0<x<1 and 0<y<1):return 0
   # V trenches, center rib rises almost to plane, tapered ends.
   depth={.08:.27,.21:1.,.35:.61,.42:.28,.5:.18,.58:.28,.65:.61,.79:1.,.92:.27}[x]
   return depth*({.07:.23,.25:.95,.75:1.,.93:.23}[y])
 elif style=='03-diamond-coffer':
  xx=[0,.10,.26,.5,.74,.90,1]; yy=[0,.12,.28,.5,.72,.88,1]
  def f(x,y):
   if not (0<x<1 and 0<y<1):return 0
   t=abs(x-.5)+abs(y-.5)
   return min(1,max(0,(.68-t)/.17))*(.36 if t<.17 else 1)
 else:
  xx=[0,.12,.35,.60,.84,1]; yy=[0,.12,.32,.48,.65,.84,1]
  def f(x,y):
   if not (0<x<1 and 0<y<1):return 0
   # sloped repeating ridges, a deep concave battlement rather than a diamond.
   return (.95 if ((x*.92+y)*4.8)%1<.48 else .27)*min(1,x*5,(1-x)*5,y*5,(1-y)*5)
 depth=min(FAMILIES[style][1],min(w,h)*.40)
 n=np.array(r['normal']);n/=np.linalg.norm(n);V=[];UV=[]
 for y in yy:
  for x in xx:
   u=a+(c-a)*x;v=b+(d-b)*y;z=f(x,y)*depth
   P=C[0]+(C[1]-C[0])*u+(C[3]-C[0])*v-n*z
   V.append(P.tolist());UV.append([u,v])
 F=[];reverse=np.dot(np.cross(C[1]-C[0],C[3]-C[0]),n)<0;nx=len(xx)
 for j in range(len(yy)-1):
  for i in range(nx-1):
   k=j*nx+i;ts=([k,k+1,k+nx+1],[k,k+nx+1,k+nx])
   F.extend([z[::-1] if reverse else z for z in ts])
 return V,F,UV
# Rectangular cutout partition in the native plane. No triangles overlap
# the disjoint guard-clear pocket meshes. Planar stock remains outside them.
def relief(r,C,rects,L,H,mode,depth):
 n=np.array(r['normal']);V=[];UV=[];F=[];parts=[]
 reverse=np.dot(np.cross(C[1]-C[0],C[3]-C[0]),n)<0
 def quad(a,b,c,d):
  st=len(V);pts=[(a,b),(c,b),(c,d),(a,d)]
  for u,v in pts:
   V.append((C[0]+(C[1]-C[0])*u+(C[3]-C[0])*v).tolist());UV.append([u,v])
  F.extend([z[::-1] if reverse else z for z in [[st,st+1,st+2],[st,st+2,st+3]]])
 xs=sorted({0.,1.,*(a for a,b,c,d in rects),*(c for a,b,c,d in rects)})
 ys=sorted({0.,1.,*(b for a,b,c,d in rects),*(d for a,b,c,d in rects)})
 for b,d in zip(ys,ys[1:]):
  for a,c in zip(xs,xs[1:]):
   if any(a0-1e-8<=(a+c)/2<=c0+1e-8 and b0-1e-8<=(b+d)/2<=d0+1e-8 for a0,b0,c0,d0 in rects):continue
   quad(a,b,c,d)
 for rect in rects:
  style=family(rect,L,H,r['face'])
  v,f,u=make_patch(r,C,rect,L,H,style);st=len(V);V.extend(v);UV.extend(u);F.extend([[i+st for i in a] for a in f])
  parts.append(dict(design=style,rect=rect,vertices=v,triangles=f,uv=u,area_m2=(rect[2]-rect[0])*L*(rect[3]-rect[1])*H))
 return V,F,UV,parts
# Geometry and textures per exact face; cap solid is its own design, walls retain top/bottom plane.
faceLookup={}
for r in faces['targets']:
 C=Ccorn(r); n=np.cross(C[1]-C[0],C[3]-C[0]); n/=np.linalg.norm(n); n*=1 if np.dot(n,r['normal'])>0 else -1; r={**r,'normal':n.tolist()};stock,trial,mask,L,H=bake(r,C)
 assert np.array_equal(np.asarray(stock)[mask],np.asarray(trial)[mask])
 protectedSHA=hashlib.sha256(np.asarray(stock)[mask].tobytes()).hexdigest();maskSHA=hashlib.sha256(np.packbits(mask).tobytes()).hexdigest()
 idx=len(images);sname=f'face-{idx:02d}-stock.png';tname=f'face-{idx:02d}-trial.png'
 stock.save(W/sname,optimize=True);trial.save(W/tname,optimize=True)
 piece=str(r['piece']);name,desc=DESIGN[piece];mode='h' if piece=='376' else 'v';depth=.46
 rect=pockets(mask,L,H,mode)
 V,F,U,modules=relief(r,C,rect,L,H,mode,depth)
 maxd=max(abs((np.array(p)-C[0])@np.array(r['normal'])) for p in V)
 assert maxd<=depth+.002
 # Every non-planar triangle's entire UV bounding box must be inside one
 # of the conservative opaque rectangles. Thus affine interpolation cannot
 # intrude into any protected union pixel (nor grow outside original OBB).
 nonplanar=0
 for tr in F:
  ds=[abs((np.array(V[i])-C[0])@np.array(r['normal'])) for i in tr]
  if max(ds)>.0005:
   lo=np.min(np.array([U[i] for i in tr]),axis=0);hi=np.max(np.array([U[i] for i in tr]),axis=0)
   assert any(a-1e-6<=lo[0] and b-1e-6<=lo[1] and c+1e-6>=hi[0] and d+1e-6>=hi[1] for a,b,c,d in rect),(r['row'],r['face'],lo,hi)
   nonplanar+=1
 stats['nonplanarTrianglesSafe']+=nonplanar
 # Inward only, exact stock face outer border and all protected source pixels unchanged in UV.
 faceData=dict(row=r['row'],piece=piece,cell=r['cell'],face=r['face'],normal=r['normal'],corners=C.tolist(),stock=sname,trial=tname,vertices=V,triangles=F,uv=U,pockets=rect,width=float(L),height=float(H),maxInwardDepth=float(maxd),maskPixels=int(mask.sum()),design=name,modules=modules,protectedStockAndCandidateRGBAHash=protectedSHA,protectedMaskPackedHash=maskSHA,maskShape=list(mask.shape))
 faceLookup[(piece,r['cell'],r['face'])]=faceData
 images.append(faceData)
 stats['pockets']+=len(rect)
 stats['profilePatchArea_m2']+=sum((c-a)*(d-b)*L*H for a,b,c,d in rect)
assert len(matched)==len(sourceViewKeys),(len(matched),len(sourceViewKeys),sourceViewKeys-matched)
# world transform in source Y-up.
def world(r,p):
 q=r['rot'];a=2*math.atan2(q['y'],q['w']);c,s=math.cos(a),math.sin(a)
 return [r['center'][0]+p[0]*c+p[2]*s,r['center'][1]+p[1],r['center'][2]-p[0]*s+p[2]*c]
def stockface(r,axis,sgn):
 h=r['half'];uv=[(axis+1)%3,(axis+2)%3];coords=[]
 for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
  a=[0.,0.,0.];a[axis]=h[axis]*sgn;a[uv[0]]=i*h[uv[0]];a[uv[1]]=j*h[uv[1]];coords.append(world(r,a))
 return coords,[[0,1,2],[0,2,3]] if sgn>0 else [[2,1,0],[3,2,0]]
def cap(r):
 # Wide rectangular cap with intact upper bearing plane, inset lower step, chamfered underside.
 h=r['half'];lev=[(-1,.72,.84,'dark'),(-.60,.72,.84,'dark'),(-.39,.88,.92,'shadow'),(-.05,.88,.92,'shadow'),(.16,.96,.97,'edge'),(.54,1,1,'edge'),(1,1,1,'stock')]
 # local positive volume, ordered in xz plane normal -Y for clockwise xz coordinate order.
 v=[];f=[];m=[]
 for y,a,b,_ in lev:
  for x,z in [(-a,-b),(a,-b),(a,b),(-a,b)]:v.append(world(r,[x*h[0],y*h[1],z*h[2]]))
 f.extend([[0,1,2],[0,2,3]]);m.extend(['dark']*2)
 for i in range(len(lev)-1):
  for k in range(4):
   a=i*4+k;b=i*4+(k+1)%4;c=b+4;d=a+4;f.extend([[a,c,b],[a,d,c]]);m.extend([lev[i][3]]*2)
 a=(len(lev)-1)*4;f.extend([[a,a+2,a+1],[a,a+3,a+2]]);m.extend(['stock']*2)
 return v,f,m
# Build complete opaque wall/cap replacement per native fragment. Do not install meshes automatically.
materials={'stock':[.24,.26,.23,1],'edge':[.40,.32,.21,1],'shadow':[.12,.10,.075,1],'dark':[.09,.075,.064,1]}
def glb(name,parts,center,path):
 J=dict(asset={'version':'2.0','generator':'Nine Dragon City actual bridge back architectural candidate'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'mesh':0,'name':name}],meshes=[{'primitives':[]}],materials=[],bufferViews=[],accessors=[],buffers=[],images=[],textures=[],samplers=[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}])
 data=bytearray();cache={}
 def view(blob,target=None):
  off=len(data);data.extend(blob);length=len(blob)
  while len(data)%4:data.append(0)
  d={'buffer':0,'byteOffset':off,'byteLength':length}
  if target:d['target']=target
  i=len(J['bufferViews']);J['bufferViews'].append(d);return i
 def acc(a,typ,component,target,bounds=False):
  a=np.asarray(a,dtype=np.float32 if component==5126 else np.uint32);v=view(a.tobytes(),target);i=len(J['accessors']);d=dict(bufferView=v,componentType=component,count=len(a),type=typ)
  if bounds:d.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  J['accessors'].append(d);return i
 def mat(key):
  if key in cache:return cache[key]
  m={'name':key,'pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.87,'baseColorFactor':materials.get(key,[1.,1.,1.,1.])}}
  if key.endswith('.png'):
   im=len(J['images']);J['images'].append({'bufferView':view((W/key).read_bytes()),'mimeType':'image/png'});tx=len(J['textures']);J['textures'].append({'source':im,'sampler':0});m['pbrMetallicRoughness']['baseColorTexture']={'index':tx}
  i=len(J['materials']);J['materials'].append(m);cache[key]=i;return i
 for part in parts:
  V=np.array(part['vertices'])-np.array(center);F=np.array(part['triangles']); used, remap=np.unique(F.ravel(),return_inverse=True);F=remap.reshape(-1,3);V=V[used]; UV=np.array(part.get('uv',[[0,0]]*len(part['vertices'])))[used]
  # area/finite, flat-ish normals are averaged per unique vertex, geometry stays exact
  cross=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
  assert np.min(np.linalg.norm(cross,axis=1))>1e-8,(name,part["mat"],float(np.min(np.linalg.norm(cross,axis=1))))
  nr=np.zeros_like(V)
  for k in range(3):np.add.at(nr,F[:,k],cross)
  nr/=np.maximum(1e-12,np.linalg.norm(nr,axis=1))[:,None]
  # Sharp concave folds can make an averaged vertex normal point behind a
  # neighbouring triangle. Split only these corners, retaining exact positions,
  # UVs, index winding and all other smooth normals.
  unit=cross/np.linalg.norm(cross,axis=1)[:,None]
  bad=np.argwhere(np.einsum('ij,ikj->ik',unit,nr[F])<1e-5)
  if len(bad):
   old=F[bad[:,0],bad[:,1]].copy(); start=len(V)
   V=np.concatenate([V,V[old]],axis=0);UV=np.concatenate([UV,UV[old]],axis=0);nr=np.concatenate([nr,unit[bad[:,0]]],axis=0)
   F[bad[:,0],bad[:,1]]=np.arange(start,start+len(bad))
  assert np.min(np.einsum('ij,ikj->ik',unit,nr[F]))>0
  p=acc(V,'VEC3',5126,34962,True);n=acc(nr,'VEC3',5126,34962)
  assert np.min(np.linalg.norm(nr,axis=1))>.999; uv=acc(UV,'VEC2',5126,34962)
  J['meshes'][0]['primitives'].append({'attributes':{'POSITION':p,'NORMAL':n,'TEXCOORD_0':uv},'indices':acc(F.ravel(),'SCALAR',5125,34963),'material':mat(part['mat']),'mode':4})
 J['buffers']=[{'byteLength':len(data)}];bs=json.dumps(J,separators=(',',':')).encode();bs+=b' '*((-len(bs))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(bs)+8+len(data))+struct.pack('<I4s',len(bs),b'JSON')+bs+struct.pack('<I4s',len(data),b'BIN\0')+data)
 return len(data),sum(len(x['triangles']) for x in parts)
count=collections.defaultdict(lambda:dict(placements=0,triangles=0,stockTriangles=0,pockets=0))
for r in rows:
 p=str(r['piece']);name=DESIGN[p][0] if p in DESIGN else CAP[0];parts=[];stockparts=[]
 if p in DESIGN:
  for face in range(6):
   key=(p,r['cell'],face);a=faceLookup.get(key)
   if a:
    part={k:a[k] for k in ('vertices','triangles','uv')};part['mat']=a['trial'];parts.append(part)
    C=np.array(a['corners']);V,F,U,_=relief(a,C,[],a['width'],a['height'],'h',0)
    stockparts.append(dict(vertices=V,triangles=F,uv=U,mat=a['stock']))
   else:
    V,F=stockface(r,face//2,1 if face%2==0 else -1);part=dict(vertices=V,triangles=F,mat='stock');parts.append(part);stockparts.append(part)
 else:
  V,F,M=cap(r)
  for key in sorted(set(M)):parts.append(dict(vertices=V,triangles=[f for f,m in zip(F,M) if m==key],mat=key))
  for i in range(6):
   V,F=stockface(r,i//2,1 if i%2==0 else -1);stockparts.append(dict(vertices=V,triangles=F,mat='stock'))
 # Exact original OBB proof. The inset depth is rendered only in opaque protected-free rectangles.
 q=r['rot'];a=2*math.atan2(q['y'],q['w']);c,s=math.cos(a),math.sin(a)
 def local(v):
  x,y,z=np.array(v)-np.array(r['center']);return [x*c-z*s,y,x*s+z*c]
 maxerr=max(max(abs(np.array(local(v)))-np.array(r['half'])) for part in parts for v in part['vertices'])
 assert maxerr<.004,(p,maxerr)
 keyname=name+'-'+p+'-'+r['cell'].replace(',','_');fp=P/(keyname+'.glb')
 # Keep representative per source row fragment; identical design count separate.
 _,nt=glb(keyname,parts,r['center'],fp)
 d=count[name];d['placements']+=1;d['triangles']+=nt;d['stockTriangles']+=12;d['pockets']+=sum(len(a['pockets']) for a in images if a['piece']==p and a['cell']==r['cell'])
 modelRows.append(dict(source=r,design=name,glb=fp.name,glbSha256=hashlib.sha256(fp.read_bytes()).hexdigest(),candidate=parts,stock=stockparts,triangles=nt,maxOutsideEnvelope=float(maxerr)))
assert len(count)==3
# Export one exact existing fit for each independent wall design.
# All placements are reusable profile fits, not separate full wall geometry alternatives.
fits=[];familyCount=collections.Counter();reps={}
for a in images:
 for m in a['modules']:
  k=m['design'];familyCount[k]+=1;row=next(r for r in rows if str(r['piece'])==a['piece'] and r['cell']==a['cell'])
  rowkey=tuple(m['rect'])
  rec=dict(design=k,source=row,face=a['face'],rect=m['rect'],area_m2=m['area_m2'],triangles=len(m['triangles']))
  fits.append(rec)
  if k not in reps or m['area_m2']>reps[k][0]['area_m2']:reps[k]=(m,a,row)
assert set(reps)==set(FAMILIES),(familyCount,reps.keys())
representatives=[]
for k,(m,a,r) in sorted(reps.items()):
 fp=P/(k+'-representative.glb');part={**m,'mat':a['trial']}
 _,nt=glb(k,[part],r['center'],fp)
 representatives.append(dict(design=k,source=r,face=a['face'],rect=m['rect'],glb=fp.name,glbSha256=hashlib.sha256(fp.read_bytes()).hexdigest(),triangles=nt,area_m2=m['area_m2'],maxOutsideEnvelope=0))
(P/'module-fits.json.gz').write_bytes(gzip.compress(json.dumps(fits,separators=(',',':')).encode(),compresslevel=9))
(P/'module-representatives.json').write_text(json.dumps(representatives,indent=2)+'\n')
# Receipt includes proof of far-only candidate and exact addresses; GLB textures are offline proxies, not engine shader.
receipt=dict(sourceCommit=src['receipt']['sourceCommit'],sourceGroups=['100'],uniqueDesigns=5,representativeModuleGLBs=len(reps),assemblyGLBs=len(count),modulePlacements=len(fits),profileSystems={k:{'description':FAMILIES[k][0],'fittedPlacements':v} for k,v in familyCount.items()},capDesign=CAP[0],placements=len(rows),uniqueSourcePieces=len(groups),sourceClosedAddresses=len(sourceViewKeys),sourceFaces=ownerfaces,matchedWindowAddresses=len(matched),actualCuts=src['receipt']['cutCount'],designs=count,**stats,addedTriangles=sum(d['triangles']-d['stockTriangles'] for d in count.values()),directWorkerApproaches=worker['sourceApproaches'],collisionChanged=False,productionChanged=False,nearChanged=False,sourceRenderChanged=False,scope='Native actual source row fragments. All new vertices inside source envelope. Nominal and actual mask union byte-identical CPU proxy; no live shader/near/far runtime or physical collision change. Far-only candidates, hold until exact per-face runtime masks/handoff/Whole capacity proven.')
(P/'fit-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
(P/'placements.json.gz').write_bytes(gzip.compress(json.dumps([{k:v for k,v in r.items() if k not in ('candidate','stock')} for r in modelRows],separators=(',',':')).encode(),compresslevel=9))
(W/'model-scene.json.gz').write_bytes(gzip.compress(json.dumps(modelRows,separators=(',',':')).encode(),compresslevel=6))
(P/'faces-proof.json.gz').write_bytes(gzip.compress(json.dumps([{k:v for k,v in f.items() if k not in ('vertices','triangles','uv','modules')} for f in images],separators=(',',':')).encode(),compresslevel=9))
print(json.dumps(receipt,indent=2))
