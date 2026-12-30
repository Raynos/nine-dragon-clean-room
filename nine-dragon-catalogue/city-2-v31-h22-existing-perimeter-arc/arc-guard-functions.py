"""H22 source masked group0 radial seam preflight; no actual GPU or installed geometry."""
from pathlib import Path
import sys,json,gzip,math,collections,hashlib
import numpy as np
from scipy.ndimage import distance_transform_edt
from PIL import Image
P=Path(sys.argv[1]);RO=Path(sys.argv[2])
data=json.load(gzip.open(P/'native-faces.json.gz'))
worker=json.load(gzip.open(P/'worker-guards.json.gz'))
workby={(r['owner'],r['f']['id'].split()[-1]):r for r in worker['rows']}
names={0:'x+',1:'x-',4:'z+',5:'z-'}
stats=collections.Counter();guardkeys=set();fixturekeys=set();walkkeys=set();workerfaces=set()
# Derived from previous H21 exact worker and source nominal mask implementation, not a new shader.
def corners(r):
 c=r['faceCoord'];ys=[p[1] for p in r['facePos']];C=[]
 for yy,xx in [(max(ys),min(c)),(max(ys),max(c)),(min(ys),max(c)),(min(ys),min(c))]:
  choices=[i for i in range(4) if abs(ys[i]-yy)<.01 and c[i]==xx];assert len(choices)==1;C.append(r['facePos'][choices[0]])
 return np.array(C,dtype=float)
matched=set();stats=collections.Counter(); faces=[]
def bake(r,C,di):
 L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0]);n=np.array(r['normal'],float);n/=np.linalg.norm(n);axis=(C[1]-C[0])/L
 NX=max(24,int(math.ceil(L/.115)));NY=max(24,int(math.ceil(H/.115)))
 lo,hi=r['coords'];ys=C[0,1]-(np.arange(NY)+.5)/NY*H;u=(np.arange(NX)+.5)/NX; coord=lo+(hi-lo)*u; bay=np.floor(coord).astype(int);within=coord-bay
 phase=r['phase'];tall=r['tall'];floor=np.floor(ys/tall-phase).astype(int);level=ys-(floor+phase)*tall;X=u[None,:]*L;Y=ys[:,None]
 rgb=np.zeros((NY,NX,3));lamp=np.zeros_like(rgb);nominal=np.zeros((NY,NX),bool);actual=np.zeros_like(nominal);write_mask=[]
 if r['paint']['as'] in (16,18):
  color=data['palette'][r['paint']['tint']]
  base=np.array([min(.85,(((color>>shift)&255)/255)**2*1.2) for shift in (16,8,0)])
  # Shared stock proxy only: real native concrete has stain/patch/roughness; this approximates its base palette.
  rgb[:]=base*(.89+.04*np.sin(Y*.67))[:,:,None]
  if r['paint']['as']==16:rgb[np.broadcast_to((np.mod(Y,.6)<.035),(NY,NX))]*=.83
  if r['paint']['as']==19:rgb[np.broadcast_to((np.mod(X,.5)<.15),(NY,NX))]*=.8
  if r['paint']['as']==27:rgb[np.broadcast_to((np.mod(X,1.5)<.12),(NY,NX))]*=.55
 def rect(kind,x0,x1,yl,yh):
  # exact metre bounds in plane, texel centers + half texel on each edge; every rectangle also stored in normalized uv so geometry can be independently exact-validated.
  if x0>=L or x1<=0 or yl>=C[0,1] or yh<=C[3,1] or x1<=x0 or yh<=yl:return np.zeros((NY,NX),bool)
  arr=(X>=x0-L/NX*.5)&(X<=x1+L/NX*.5)&(Y>=yl-H/NY*.5)&(Y<=yh+H/NY*.5)
  write_mask.append([kind,max(0.,x0/L),max(0.,(C[0,1]-yh)/H),min(1.,x1/L),min(1.,(C[0,1]-yl)/H)])
  return arr
 for t in r['bays']:
  m=(floor[:,None]==t['j'])&(bay[None,:]==t['i'])
  if not m.any():continue
  by0=(t['j']+phase)*tall;bx0=(t['i']-lo)/(hi-lo)*L;bw=L/(hi-lo)
  rgb[m]=np.array(t['base'])*.87+.029
  course=m&(level[:,None]<.13);rgb[course]*=.62
  # Use given source procedural nominal addresses for exact mask bounds. CPU texture only.
  def box(a,b,c,d):return m&(within[None,:]>=a)&(within[None,:]<=c)&(level[:,None]>=b)&(level[:,None]<=d)
  def protect(typ,a,b,c,d):
   return rect(typ,bx0+a*bw,bx0+c*bw,by0+b,by0+d)
  if t['pipe']:nominal|=protect('nominal-pipe',-.045,0,.10,tall)
  # Alternate native bricksOf pipe2 is a second thin branch at bay 2; conservatively reserve this stripe for every eligible second bay.
  shift=math.floor(r['own']*1.7)
  if (t['i']+shift)%4==2:nominal|=protect('nominal-pipe2',0,0,.10,tall)
  if t['kind']=='none':continue
  hole=box(t['x0'],t['y0'],t['x1'],t['y1']);b=t['behind']
  rgb[hole]=[.018,.031,.044]
  k=(within-t['x0'])/max(.001,t['x1']-t['x0'])
  bars=hole&((np.abs(k[None,:]-.33)<.04)|(np.abs(k[None,:]-.66)<.04))
  if t['kind']=='barred':bars=hole&((np.abs((k[None,:]*7)%1-.5)<.11)|(np.abs((level[:,None]/.5)%1-.5)<.095))
  rgb[bars]=[.070,.074,.068]
  lamp[hole]=np.array(b['hue'])*b['lit']*.56;lamp[bars]*=.14
  # New current shader has bounce up to .32m and sill stains. Preserve ±.34m.
  a=t['x0']-.34/bw;c=t['x1']+.34/bw
  nominal|=protect('nominal-aperture-bounce',a,t['y0']-.34,c,t['y1']+.34)
  if t['kind']=='balcony':
   rail=box(.06,.14,.94,1.06);rgb[rail]=[.07,.09,.10]
   slab=box(.06,0,.94,.16);rgb[slab]=[.22,.23,.22]
   lamp[rail]*=.35;nominal|=protect('nominal-balcony',.015,-.06,.985,2.90)
  if t['kind']=='shutters':
   wings=box(t['x0']-.17,t['y0'],t['x0']-.02,t['y1'])|box(t['x1']+.02,t['y0'],t['x1']+.17,t['y1'])
   rgb[wings]=[.13,.17,.17];nominal|=protect('nominal-shutter',t['x0']-.21,t['y0']-.12,t['x1']+.21,t['y1']+.12)
  if t['cooler']:
   co=box(.48,.24,.85,.86);rgb[co]=[.34,.34,.33];nominal|=protect('nominal-cooler',.40,-.10,.90,.98)
  if t['hood']:nominal|=protect('nominal-hood',t['x0']-.14,t['y1']-.08,t['x1']+.14,t['y1']+.40)
  if t['washing']:nominal|=protect('nominal-washing',.015,0,.985,2.90)
 # Protect entire worker bays when doors, balconies, shop, or walkway; directly project all raw and clipped hung fixture bounding rectangles and hole bounds.
 w=workby.get((r['piece'],names[r['face']]))
 geometryHeld=w is None and r['paint']['as']>=64
 if w:
  f=w['f'];ang=math.radians(f['turn']);fn=np.array([math.sin(ang),0,math.cos(ang)]); along=np.array([math.cos(ang),0,-math.sin(ang)]);origin=np.array(f['at'])+fn*f['before'];
  if np.dot(fn,n)<.995 or abs((origin-C[0])@n)>.18:
   geometryHeld=True
  else:
   workerfaces.add((w['owner'],f['id']))
   # All nonplanar triangles restricted beyond exact guard rectangles. A fixture may reach outside its bay, so bounds are actual transformed h.
   def wf(typ,x0,x1,y0,y1,margin=.18):
    a=(origin+along*x0-C[0])@axis;b=(origin+along*x1-C[0])@axis
    return rect(typ,min(a,b)-margin,max(a,b)+margin,origin[1]+y0-margin,origin[1]+y1+margin)
   for band in w['bands']:actual|=wf('actual-cut',band['left'],band['right'],band['low'],band['high'],.25)
   for stage in ['raw','clipped']:
    for b in w[stage]:
     key=(w['owner'],f['id'],b['row'],b['col'],b['seed'])
     if b['hole']:
      h=b['hole'];guardkeys.add(key)
      actual|=wf('actual-hole-'+b['kind'],b['x']+h['x'],b['x']+h['x']+h['wide'],b['y']+h['y'],b['y']+h['y']+h['high'],.24 if b['window']!='shutters' else .52)
     if b['walk'] or b['kind'] in ('door','shop','balcony'):
      actual|=wf('actual-bay-'+b['kind'],b['x'],b['x']+b['wide'],b['y'],b['y']+b['high'],.22)
      if b['walk']:walkkeys.add(key)
     for kind,x,y,wide,high,out,seed in b['hung']:
      mx=b['x']+b['wide']/2+x;my=b['y']+y
      actual|=wf('actual-fixture-'+kind,mx-wide/2,mx+wide/2,my,my+high,.20)
      fixturekeys.add((*key,kind,seed))
 mask=nominal|actual
 # Native housing hue is authoritative. No pale concrete ribbons or saturated hue substitution.
 # Subtle restrained weathering and structural courses only, retaining actual original stock-proxy color.
 Y0=Y-C[3,1]
 phase_height=np.mod(Y-phase*tall,tall)
 hor=(phase_height<.18)|(phase_height>tall-.12)
 vert=(np.mod(X+.1,2.9)<.095)
 edge=(X<.14)|(X>L-.14)
 weather=.025*np.sin(Y*.61+X*.54)+.012*np.cos(X*2.1-Y*.14)
 shade=np.broadcast_to(1+weather,(NY,NX)).copy()
 shade[np.broadcast_to(hor,(NY,NX))]*=.76
 shade[np.broadcast_to(vert,(NY,NX))]*=.88
 shade[np.broadcast_to(edge,(NY,NX))]*=.9
 base=rgb*np.clip(shade,.65,1.03)[:,:,None]
 dist=distance_transform_edt(~mask,sampling=(H/NY,L/NX))
 blend=np.clip(dist/.23,0.,1.)*.85;blend[mask]=0
 proposed=rgb*(1-blend[:,:,None])+base*blend[:,:,None]
 proposed[mask]=rgb[mask]
 if geometryHeld:proposed[:]=rgb
 assert np.array_equal(rgb[mask],proposed[mask])
 stats['nominalProtectedTexels']+=int(nominal.sum());stats['actualProtectedTexels']+=int(actual.sum());stats['unionProtectedTexels']+=int(mask.sum());stats['changedOpaqueTexels']+=int(np.any(proposed!=rgb,axis=2).sum());stats['opaqueSurfaceM2']+=float((~mask).sum()/mask.size*L*H)
 def bmp(a):return Image.fromarray(np.rint(np.clip(a,0,1)**(1/2.2)*255).astype(np.uint8),'RGB')
 return rgb,proposed,lamp,mask,L,H,bmp(proposed+lamp),geometryHeld,write_mask

# Ring geometry preflight: six original stacked 31m source tiers; do not invent a skyline.
# Candidate only if wholly radial z+/z- and exact worker guard succeeds.
rings=json.load(gzip.open(RO/'group0-ring-exact-current-owners.json.gz'))
allraw={r['piece']:r['raw'] for r in rings['accepted']+rings['held']}
tiers=[79.5,110.5,141.5,172.5,203.5,234.5]
DESIGNS=[
  ('foundation-pilaster',.55,'vertical'),('low-retaining-web',.52,'vertical'),
  ('deep-bearing-spandrel',.46,'horizontal'),('middle-arc-coffer',.44,'paired'),
  ('upper-setback-web',.40,'vertical'),('crown-spandrel',.36,'horizontal')]
TOL=.18
MARGIN=.90
Y_MARGIN=.75

def neighborPrismConflict(r,C,N,rect,L,H,depth):
 a,b,c,d=rect
 # Orthogonal pocket envelope exactly source geometry plane downwards and inward;
 # half-depth extended 2cm to conservatively detect co-owned seams.
 A=(C[1]-C[0])/L; B=(C[3]-C[0])/H
 X=C[0]+(C[1]-C[0])*(a+c)/2+(C[3]-C[0])*(b+d)/2-N*(depth/2)
 # world XZ 2-dimensional OBB, vertical overlap separate, all 127 original source segments.
 axes=[A[[0,2]],N[[0,2]]];center=X[[0,2]]
 hx=[(c-a)*L/2+.025,depth/2+.025]
 low=X[1]-(d-b)*H/2-.025;high=X[1]+(d-b)*H/2+.025
 for k,r0 in allraw.items():
  if k==r['piece']:continue
  pos=np.array(r0['c']);half=np.array(r0['size'])/2
  if high<=pos[1]-half[1] or low>=pos[1]+half[1]:continue
  if np.linalg.norm(pos[[0,2]]-center)>40:continue
  ang=math.radians(r0['yaw']);ax=[np.array([math.cos(ang),-math.sin(ang)]),np.array([math.sin(ang),math.cos(ang)])];h=[half[0],half[2]]
  v=pos[[0,2]]-center
  intersect=True
  for axis in axes+ax:
   rad=sum(abs(u@axis)*z for u,z in zip(axes,hx))+sum(abs(u@axis)*z for u,z in zip(ax,h))
   if abs(v@axis)>=rad:intersect=False;break
  if intersect:return k
 return None

def structuralPockets(mask,L,H,mode,C,r,N,depth,guardRects):
 ny,nx=mask.shape
 # Conservative exact guard raster plus continuous veto, held perimeter strip.
 guard=distance_transform_edt(~mask,sampling=(H/ny,L/nx))>TOL
 nu,nv=max(1,round(L/.20)),max(1,round(H/.20))
 safe=np.zeros((nv,nu),bool)
 for iy in range(nv):
  y0,y1=iy*H/nv,(iy+1)*H/nv
  if y0<Y_MARGIN or H-y1<Y_MARGIN:continue
  a,b=math.floor(iy/nv*ny),math.ceil((iy+1)/nv*ny)
  for ix in range(nu):
   x0,x1=ix*L/nu,(ix+1)*L/nu
   if x0<MARGIN or L-x1<MARGIN:continue
   c,d=math.floor(ix/nu*nx),math.ceil((ix+1)/nu*nx)
   safe[iy,ix]=bool(guard[a:b,c:d].all())
 found=[]
 for y in range(nv):
  line=safe[y].copy()
  if not line.any():continue
  for y2 in range(y+1,min(nv,y+55)+1):
   if y2>y+1:line&=safe[y2-1]
   if not line.any():break
   ix0=np.flatnonzero(np.diff(np.r_[False,line,False].astype(np.int8))!=0)
   for x,x2 in zip(ix0[::2],ix0[1::2]):
    width=(x2-x)*L/nu;height=(y2-y)*H/nv
    if min(width,height)<.57 or max(width,height)<1.2 or width*height<.85:continue
    # Favor aligned repeated broad panels, never count dimensions as separate families.
    worldY=C[0,1]-(y+y2)*H/nv/2
    seam=abs((worldY+1.6)%3.2-1.6)
    course=abs((worldY+4.8)%9.6-4.8)
    vert=height>width*1.35;hor=width>height*1.35
    weight=width*height*(1.65 if ((mode=='vertical' and vert)or(mode=='horizontal' and hor))else .92)
    if mode=='horizontal':weight*=1+.35*max(0,1-seam/1.2)
    if mode=='paired':weight*=1+.18*max(0,1-course/3)
    if max(width,height)<2.2:weight*=.70
    found.append((weight,int(x),y,int(x2),y2))
 used=np.zeros_like(safe);out=[];veto=collections.Counter()
 def overlap(p,q):
  # independently reject continuous source nominal/actual rectangle expanded 18cm
  return min(p[2],q[3]+TOL/L)-max(p[0],q[1]-TOL/L)>1e-8 and min(p[3],q[4]+TOL/H)-max(p[1],q[2]-TOL/H)>1e-8
 for _,x,y,x2,y2 in sorted(found,reverse=True):
  if len(out)>=12:break
  if used[max(0,y-1):min(nv,y2+1),max(0,x-1):min(nu,x2+1)].any():continue
  rect=(x/nu,y/nv,x2/nu,y2/nv)
  if any(overlap(rect,q)for q in guardRects):veto['continuous_guard']+=1;continue
  hit=neighborPrismConflict(r,C,N,rect,L,H,depth)
  if hit:veto['original_neighbor_prism']+=1;continue
  used[y:y2,x:x2]=True;out.append(rect)
 return out,dict(veto)
 
faces=[];counts=collections.defaultdict(collections.Counter)
for r in data['targets']:
 if r['face'] not in (4,5):continue
 C=corners(r)
 N=np.cross(C[1]-C[0],C[3]-C[0]);N/=np.linalg.norm(N);N*=1 if N@np.array(r['normal'])>0 else -1
 r={**r,'normal':N.tolist()};stock,trial,lamp,mask,L,H,img,hold,guardRects=bake(r,C,0)
 tier=tiers.index(r['center'][1]);name,depth,mode=DESIGNS[tier];side='outer' if r['face']==4 else 'inner';name=side+'-'+name
 rect,veto=([],{})if hold else structuralPockets(mask,L,H,mode,C,r,N,depth,guardRects)
 if hold:assert not rect
 # Explicit source-plane seam and protected address gate: no relief outside ring.
 for a,b,c,d in rect:
  assert a*L>=MARGIN-1e-5 and (1-c)*L>=MARGIN-1e-5 and b*H>=Y_MARGIN-1e-5 and (1-d)*H>=Y_MARGIN-1e-5
  assert not neighborPrismConflict(r,C,N,(a,b,c,d),L,H,depth)
 area=sum((c-a)*(d-b)*L*H for a,b,c,d in rect)
 counts[name].update(faces=1,geometryEligibleFaces=bool(rect),heldMissingWorker=int(hold),pockets=len(rect),surfaceM2=L*H,pocketM2=area,opaqueM2=(~mask).sum()/mask.size*L*H,broadPockets=sum(max((c-a)*L,(d-b)*H)>=2.2 for a,b,c,d in rect),**veto)
 faces.append(dict(id=r['id'],owner=r['piece'],row=r['row'],cell=r['cell'],tier=tier,side=side,design=name,profile=mode,depth=depth,corners=C.tolist(),normal=N.tolist(),pockets=rect,guardRects=guardRects,sourceMeshHash=r['meshHash'],sourceCenter=r['center'],sourceHalf=r['half'],surfaceArea=L*H,guardHeld=hold,pocketM2=area,veto=veto))
 if len(faces)%20==0:print('radial preflight',len(faces),'/',202,flush=True)
assert len(faces)==202
rec={'sourcePin':data['receipt']['source']['source'],'scope':'CPU conservative safe existing group0 radial inward prism design preflight; zero GPU, no actual mesh or gameplay installed. Source stock roof, four edges, tangent faces, collision, near unchanged. Source current exact 127 ring segment SAT neighbors, other-group screen/occlusion validation pending.','sourceOwners':101,'radialFaces':202,'heldTangentFaces':202,'actualWorkerMatchedRadialFaces':len(workerfaces),'families':{k:dict(v)for k,v in counts.items()},'totalPockets':sum(len(f['pockets'])for f in faces),'geometryEligibleFaces':sum(bool(f['pockets'])for f in faces),'geometryEligibleOwners':len({f['owner']for f in faces if f['pockets']}),'proposedPocketAreaM2':sum(f['pocketM2']for f in faces),'guardRasterMarginM':TOL,'tangentSeamMarginM':MARGIN,'tierSeamMarginM':Y_MARGIN,'maxDepthM':max(f['depth']for f in faces)}
(P/'arc-radial-pocket-preflight.json.gz').write_bytes(gzip.compress(json.dumps(faces,separators=(',',':')).encode(),mtime=0))
(P/'arc-radial-pocket-summary.json').write_text(json.dumps(rec,indent=2,default=lambda x:x.item())+'\n')
print(json.dumps(rec,indent=2,default=lambda x:x.item()))
