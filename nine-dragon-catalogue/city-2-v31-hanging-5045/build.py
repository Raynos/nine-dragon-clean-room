"""Source-specific far-only wall relief trials. Native collision, close meshes and near addresses untouched.
Use actual Cells.joinMesh face coordinate phase and union of Thrown + closed-address masks.
No extra aperture, no outward envelope expansion; source geometry remains authoritative."""
import json,gzip,math,sys,pathlib,struct,hashlib,collections,io
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
P=pathlib.Path(sys.argv[1]); R=pathlib.Path(sys.argv[2]); W=pathlib.Path(sys.argv[3]); W.mkdir(exist_ok=True)
src=json.load(gzip.open(W/'native-stock.json.gz')); faces=json.load(gzip.open(P/'native-faces.json.gz'))
rows=[r for r in src['rows'] if str(r['group'])=='5045' and r['far'] and r['phone'] and not r['was'] and not r['hull'] and not r['inside'] and r['paint'] and r['paint']['as'] in (16,80) and r['half'][1]>8 and r['half'][0]==.5 and abs(r['rot']['x'])<1e-8 and abs(r['rot']['z'])<1e-8]
groups={str(r['piece']):r for r in src['group']} if False else {str(r['id']):r for r in src['group']}
assert len(rows)==24 and len(groups)==341
targetIds={str(r['piece']) for r in rows}; groupClosedViews=0; groupFaces=0
by=collections.defaultdict(list); ownerfaces=0;windowCount=0;sourceViewKeys=set();nonclosed=[]
for f in sorted(R.glob('view-addresses-*.json.gz')):
 for c in json.load(gzip.open(f)):
  for r in c['rows']:
   allids=[str(i[1]) for i in r['o'] if str(i[0])=='5045']
   if allids:groupClosedViews+=len(r['v']);groupFaces+=1
   ids=[i for i in allids if i in targetIds]
   if not ids:continue
   ownerfaces+=1
   f0=r['f'];x,y,z,ang=f0[2:6];a=math.radians(ang);ca,si=math.cos(a),math.sin(a)
   for b in r['v']:
    u=b[5]+b[9]+b[11]/2;v=b[6]+b[10]+b[12]/2
    w=dict(pieceIds=ids,face=f0[0],row=b[0],col=b[1],seed=b[2],center=[x+u*ca+.008*si,y+v,z-u*si+.008*ca],normal=[si,0,ca],wide=b[11],high=b[12],kind=b[3],lit=b[18],walk=b[13],hung=b[22] if len(b)>22 else [],bayCenter=[x+(b[5]+b[7]/2)*ca+.008*si,y+b[6]+b[8]/2,z-(b[5]+b[7]/2)*si+.008*ca],bayWide=b[7],bayHigh=b[8])
    for ident in ids:by[ident].append(w)
    key=(f0[0],b[0],b[1],b[2]);assert key not in sourceViewKeys;sourceViewKeys.add(key)
assert len(sourceViewKeys)>200 and groupClosedViews==430
# Actual procedural blade family, not apartments. All four housing-looking wall surfaces are structural back paint80.
# Four source-bound wall systems run through existing four relief stacks. Fifth is an actual non-windowed shear blade.
DESIGN={}
for ids,design in [
 (range(44804,44808),('hh-01-deep-ledger-courses','Staggered terracotta ledger courses with asymmetrical bevel shoulder','h',.32)),
 (range(44814,44818),('hh-02-folded-channel-web','Folded teal vertical shear web with asymmetric channel profile','v',.38)),
 ([44824,44825,44826,44827],('hh-03-faceted-stone-cassette','Broad angular stone cassettes with central faceted pocket','w',.3)),
 ([44821,44822,44831,44832],('hh-04-stepped-transfer-register','Stepped dark transfer register - taper in height','s',.34))]:
 for p in ids:DESIGN[str(p)]=design
CAP=('hh-05-opaque-braced-shear-blade','Four-tier deep central shear profile on source solid unpainted structural back')
assert set(DESIGN)=={str(r['piece']) for r in rows if r['paint']['as']==80}
assert not any(by[str(r['piece'])] for r in rows if r['paint']['as']==16)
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
  if t.get('washing'):nominal|=box(.01,0,.99,2.81)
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
 mask=nominal|actual
 # Coherent full-height architecture fields, not per-pane recolors. Guard all source aperture and fixture footprints.
 # Group 104 warmer mineral red & tan, 124 slightly muted marine green and buff.
 X=(u[None,:]*L);Y=y[:,None];piece=str(r['piece']);mode=DESIGN[piece][2]
 if mode=='h':
  base=np.array([.46,.24,.13]);accent=np.array([.18,.075,.04]);highlight=np.array([.60,.37,.20])
 elif mode=='v':
  base=np.array([.16,.31,.30]);accent=np.array([.05,.12,.12]);highlight=np.array([.31,.44,.39])
 elif mode=='w':
  base=np.array([.55,.43,.30]);accent=np.array([.20,.18,.15]);highlight=np.array([.69,.56,.39])
 else:
  base=np.array([.28,.30,.25]);accent=np.array([.082,.12,.12]);highlight=np.array([.45,.40,.24])
 # Large continuous silhouette bands anchored in world level, repeated 12.8m not per source row.
 phase=np.mod(Y-324.5,18.75);belt=(phase<1.85)|(phase>17.65)|(np.abs(phase-9.375)<.75);crest=(phase>15.45)&(phase<16.45)
 if mode=='v':
  div=np.minimum(np.mod(X+1,5.1),5.1-np.mod(X+1,5.1));rib=div<.72;field=np.where(rib,.52,1.11)
 elif mode=='h':
  field=np.where(np.mod(Y,9.6)<2.6,.66,1.13)+np.zeros_like(X)
 elif mode=='w':
  div=np.mod(X+np.floor(Y/9.6)*1.7,5.4);field=np.where((div<1.35),.59,1.12)
 else:
  div=np.mod(X,4.1);field=np.where((div<.95)|(phase<3.2),.59,1.19)
 # tinted walls with broad darker recess fields & visible stable color bands, never fake illuminated glass.
 blend=np.broadcast_to(np.where(belt,.95,.88),(NY,NX))
 tgt=np.where(np.broadcast_to(belt,(NY,NX))[:,:,None],accent,base)
 tgt=np.where(np.broadcast_to(crest,(NY,NX))[:,:,None],highlight,tgt)
 grain=(np.sin(X*.7+Y*.11)+np.cos(X*.12-Y*.3))*.022
 new=np.clip((rgb*(1-blend[:,:,None])+tgt*blend[:,:,None])*field[:,:,None]+grain[:,:,None],.008,.8)
 new[mask]=rgb[mask]
 assert np.array_equal(rgb[mask],new[mask])
 stats.update(faces=1,nominalProtectedTexels=int(nominal.sum()),actualProtectedTexels=int(actual.sum()),unionProtectedTexels=int(mask.sum()),changedOpaqueTexels=int(np.any(rgb!=new,axis=2).sum()))
 def bmp(a):return Image.fromarray(np.rint(np.clip(a,0,1)**(1/2.2)*255).astype(np.uint8),'RGB')
 return bmp(rgb),bmp(new),mask,L,H
# Fit deterministic disjoint rectangular pockets only in completely opaque native areas.
# Distance guard includes texture raster uncertainty and interpolation; edge zones remain stock plane.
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
    if min(width,height)<.40 or width*height<.62:continue
    if mode=='v':weight=width*height*(1.5 if height>width*1.8 else .45)
    elif mode=='h':weight=width*height*(1.7 if width>height*1.8 else .45)
    elif mode=='w':weight=width*height*(1.5 if .5<width/height<2.4 else .55)
    else:weight=width*height*(1.4 if height>width else .7)
    found.append((weight,x,y,x2,y2))
 used=np.zeros_like(safe);out=[]
 for _,x,y,x2,y2 in sorted(found,reverse=True):
  if used[max(0,y-1):min(nv,y2+1),max(0,x-1):min(nu,x2+1)].any():continue
  if len(out)>=12:break
  a=x/nu;b=y/nv;c=x2/nu;d=y2/nv
  q=guard[math.floor(b*ny):math.ceil(d*ny),math.floor(a*nx):math.ceil(c*nx)]
  assert q.all()
  used[y:y2,x:x2]=True;out.append((a,b,c,d))
 return out
# Grid only at bounded pocket extents and integral chamfer boundaries. Each pocket completely inside opaque union.
# Keep plane intact at all pocket boundaries; relief only inward. Four distinct depth profiles.
def relief(r,C,rects,L,H,mode,depth):
 if not rects:
  V=C.tolist();UV=[[0,0],[1,0],[1,1],[0,1]]
  F=[[0,1,2],[0,2,3]]
  if np.dot(np.cross(C[1]-C[0],C[2]-C[0]),r['normal'])<0:F=[t[::-1] for t in F]
  return V,F,UV
 xs={0.,1.};ys={0.,1.};profiles=[]
 for a,b,c,d in rects:
  wi=(c-a)*L;he=(d-b)*H
  dx=min(.24,wi*.2)/L;dy=min(.24,he*.2)/H
  if mode=='h':
   xx=[a,a+dx,c-dx,c];yy=[b,b+dy,b+2*dy,d-dy,d]
  elif mode=='v':
   xx=[a,a+dx,a+2*dx,c-dx,c];yy=[b,b+dy,d-dy,d]
  elif mode=='w':
   xx=[a,a+dx,(a+c)/2,c-dx,c];yy=[b,b+dy,(b+d)/2,d-dy,d]
  else:
   xx=[a,a+dx,c-dx,c];yy=[b,b+dy,(b+d)/2,d-dy,d]
  xs.update(xx);ys.update(yy);profiles.append((a,b,c,d,dx,dy,xx))
 ys=sorted({round(s,7) for s in ys});n=np.array(r['normal']);n=n/np.linalg.norm(n)
 # Sparse strip tessellation: split only active pocket spans in each y band.
 # Level boundaries carry union of adjacent strips to eliminate interior T-junctions.
 bands=[]
 for lo,hi in zip(ys,ys[1:]):
  X={0.,1.}
  for a,b,c,d,dx,dy,xx in profiles:
   if b<(lo+hi)/2<d:X.update(xx)
  bands.append(X)
 levels=[sorted({round(x,7) for x in (bands[max(0,j-1)]|bands[min(len(bands)-1,j)])}) for j in range(len(ys))]
 V=[];UV=[];ids=[]
 for v,xs in zip(ys,levels):
  ids.append([])
  for u in xs:
   z=0.
   for a,b,c,d,dx,dy,_ in profiles:
    if a+1e-7<u<c-1e-7 and b+1e-7<v<d-1e-7:
     f=min(1,(u-a)/dx,(c-u)/dx,(v-b)/dy,(d-v)/dy)
     if mode=='h':f*=.6+.4*min(1,(v-b)/(dy*2))
     if mode=='v':f*=.55+.45*min(1,(u-a)/(dx*2))
     if mode=='w':f*=.63+.37*(1-abs((u-a)/(c-a)*2-1))
     if mode=='s':f*=.60+.40*(v-b)/(d-b)
     z=depth*f
   p=C[0]+(C[1]-C[0])*u+(C[3]-C[0])*v-n*z
   ids[-1].append(len(V));V.append(p.tolist());UV.append([u,v])
 F=[]
 reverse=np.dot(np.cross(C[1]-C[0],C[3]-C[0]),n)<0
 def tri(t):F.append(t[::-1] if reverse else t)
 for j in range(len(ys)-1):
  top,bottom=levels[j:j+2];A,B=ids[j:j+2];a=b=0
  while a<len(A)-1 or b<len(B)-1:
   t=top[a+1] if a<len(A)-1 else 2
   s=bottom[b+1] if b<len(B)-1 else 2
   if abs(t-s)<1e-8:tri([A[a],A[a+1],B[b+1]]);tri([A[a],B[b+1],B[b]]);a+=1;b+=1
   elif t<s:tri([A[a],A[a+1],B[b]]);a+=1
   else:tri([A[a],B[b+1],B[b]]);b+=1
 return V,F,UV
# Geometry and textures per exact face; cap solid is its own design, walls retain top/bottom plane.
faceLookup={}
for r in faces['targets']:
 C=Ccorn(r); n=np.cross(C[1]-C[0],C[3]-C[0]); n/=np.linalg.norm(n); n*=1 if np.dot(n,r['normal'])>0 else -1; r={**r,'normal':n.tolist()};stock,trial,mask,L,H=bake(r,C)
 idx=len(images);sname=f'face-{idx:02d}-stock.png';tname=f'face-{idx:02d}-trial.png'
 stock.save(W/sname,optimize=True);trial.save(W/tname,optimize=True)
 piece=str(r['piece']);name,desc,mode,depth=DESIGN[piece]
 rect=pockets(mask,L,H,mode)
 V,F,U=relief(r,C,rect,L,H,mode,depth)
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
 faceData=dict(row=r['row'],piece=piece,cell=r['cell'],face=r['face'],normal=r['normal'],corners=C.tolist(),stock=sname,trial=tname,vertices=V,triangles=F,uv=U,pockets=rect,width=float(L),height=float(H),maxInwardDepth=float(maxd),maskPixels=int(mask.sum()),design=name)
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
 # Slab-like vertical support spine: full original edges, inward sculpted broad fields.
 # Only thick +/-X faces carry pocket-centered angular bands (preserves load-top and edge).
 h=r['half'];v=[];f=[];m=[]
 for axis in range(3):
  for sg in (-1,1):
   C,F=stockface(r,axis,sg)
   if axis!=0:
    n=len(v);v.extend(C);f.extend([[n+j for j in t] for t in F]);m.extend(['stock']*len(F));continue
   # Rings from actual original full boundary; four independent depth changes in silhouette.
   # C follows Y,Z local coordinates; sign correct physical depth.
   def ring(w,k,dep):
    a=[]
    for yy,zz in [(-1,-1),(1,-1),(1,1),(-1,1)]:
     a.append(world(r,[sg*(h[0]-dep), yy*h[1]*w, zz*h[2]*k]))
    return a
   n=len(v);levels=[(1.,1.,0.,'stock'),(.90,.90,0.,'edge'),(.80,.79,.14,'shadow'),(.65,.69,.31,'dark'),(.53,.60,.31,'dark')]
   for a,b,c,z in levels:v.extend(ring(a,b,c))
   for j in range(len(levels)-1):
    for k in range(4):
     a=n+j*4+k;b=n+j*4+(k+1)%4;c=b+4;d=a+4
     ts=[[a,b,c],[a,c,d]]
     f.extend(ts if sg>0 else [t[::-1] for t in ts]);m.extend([levels[j][3]]*2)
   a=n+(len(levels)-1)*4;ts=[[a,a+1,a+2],[a,a+2,a+3]];f.extend(ts if sg>0 else [t[::-1] for t in ts]);m.extend(['dark']*2)
 return v,f,m
# Build complete opaque wall/cap replacement per native fragment. Do not install meshes automatically.
materials={'stock':[.24,.26,.23,1],'edge':[.40,.31,.18,1],'shadow':[.105,.17,.15,1],'dark':[.043,.075,.075,1]}
def glb(name,parts,center,path):
 J=dict(asset={'version':'2.0','generator':'Nine Dragon City actual Hanging Houses structural facade candidate'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'mesh':0,'name':name}],meshes=[{'primitives':[]}],materials=[],bufferViews=[],accessors=[],buffers=[],images=[],textures=[],samplers=[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}])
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
    C=np.array(a['corners']);V,F,U=relief(a,C,[],a['width'],a['height'],'h',0)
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
assert len(count)==5
# Receipt includes proof of far-only candidate and exact addresses; GLB textures are offline proxies, not engine shader.
receipt=dict(sourceCommit=src['receipt']['sourceCommit'],sourceGroups=['5045'],uniqueDesigns=len(count),placements=len(rows),uniqueSourcePieces=len(targetIds),groupOriginalPieceCount=len(groups),groupClosedViews=groupClosedViews,groupFaces=groupFaces,sourceClosedAddresses=len(sourceViewKeys),sourceFaces=ownerfaces,matchedWindowAddresses=len(matched),actualCuts=src['receipt']['cutCount'],designs=count,**stats,addedTriangles=sum(d['triangles']-d['stockTriangles'] for d in count.values()),collisionChanged=False,productionChanged=False,nearChanged=False,sourceRenderChanged=False,scope='Native actual source row fragments. All new vertices inside source envelope. Nominal and actual mask union byte-identical CPU proxy; no live shader/near/far runtime or physical collision change. Far-only candidates, hold until exact per-face runtime masks/handoff/Whole capacity proven.')
(P/'fit-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
(P/'placements.json.gz').write_bytes(gzip.compress(json.dumps([{k:v for k,v in r.items() if k not in ('candidate','stock')} for r in modelRows],separators=(',',':')).encode(),compresslevel=9))
(W/'model-scene.json.gz').write_bytes(gzip.compress(json.dumps(modelRows,separators=(',',':')).encode(),compresslevel=6))
(P/'faces-proof.json.gz').write_bytes(gzip.compress(json.dumps([{k:v for k,v in f.items() if k not in ('vertices','triangles','uv')} for f in images],separators=(',',':')).encode(),compresslevel=9))
print(json.dumps(receipt,indent=2))
