"""Source native upper New Tower exterior only. Nothing is mounted in game."""
from pathlib import Path
import sys,json,gzip,math,collections,hashlib,struct
import numpy as np
from scipy.ndimage import distance_transform_edt
from PIL import Image
P,W,R=map(Path,sys.argv[1:4])
data=json.load(gzip.open(P/'native-faces.json.gz'));allrows=data['targets']
worker=json.load(gzip.open(P/'worker-guards.json.gz'));workby={(r['owner'],r['f']['id'].split()[-1]):r for r in worker['rows']}
names={0:'x+',1:'x-',4:'z+',5:'z-'}
# Existing flight-view high-area major surfaces. Hold pitched or tiny end-caps. No standalone boxes.
rows=[]
for r in allrows:
 if abs(r['rot']['x'])+abs(r['rot']['z'])>1e-6:continue
 xs=np.array(r['facePos']);area=np.linalg.norm(np.cross(xs[1]-xs[0],xs[3]-xs[0]))
 if area<.25:continue
 rows.append(r)
DESIGN=[
 ('01-south-cast-spandrel','Group2643 actual 38.2m south-bank housing shell: chamfered twin diamond pockets inside stock opaque facade.',.38,'v'),
 ('02-tall-east-ward-arcade','Group2674 actual 55.6m east-bank shell: long recessed cast-frame pilaster girdles and wide shouldered step.',.40,'w'),
 ('03-high-west-ashlar-panel','Group2692 actual 33.5m high west ward: layered ashlar recess with canted interior facets.',.32,'s'),
 ('04-north-east-ward-reed-return','Group2682 actual 38.2m north-east facade: stepped vertical reed recess and narrow retaining slots.',.34,'c'),
 ('05-original-transfer-fascia','Four original cast transfer foundations: recessed stepped horizontal deck fascia, upper face held stock.',.26,'h'),
]
def design_of(r):
 if r['paint']['as']<64:return 4
 return {'2643':0,'2674':1,'2692':2,'2682':3}[str(r['group'])]
stats=collections.Counter();guardkeys=set();fixturekeys=set();walkkeys=set();workerfaces=set()
def corners(r):
 c=r['faceCoord'];ys=[p[1] for p in r['facePos']];C=[]
 for yy,xx in [(max(ys),min(c)),(max(ys),max(c)),(min(ys),max(c)),(min(ys),min(c))]:
  choices=[i for i in range(4) if abs(ys[i]-yy)<.01 and c[i]==xx];assert len(choices)==1;C.append(r['facePos'][choices[0]])
 return np.array(C,dtype=float)
matched=set();stats=collections.Counter(); faces=[]
def pockets(mask,L,H,mode):
 ny,nx=mask.shape
 if L<.65 or H<.35:return []
 if not mask.any():
  # High-impact repeated opaque concrete, solid guard cassette and deck edge. Preserve continuous edge clearance
  # and exact four corners; no exterior extent changes.
  if mode=='s' and L>1.1 and H>.55:return [(0.12,0.13,.88,.87)]
  if mode=='c' and L>1.1 and H>.55:return [(0.07,0.16,.46,.84),(.54,.16,.93,.84)] if L>=4.0 else [(.15,.16,.85,.84)]
  if mode=='h' and H>.32 and L>1.0:return [(0.06,.16,.94,.84)]
  if mode=='v' and H>1.4 and L>.75:return [(0.12,.10,.44,.90),(.56,.10,.88,.90)] if L>2.6 else [(0.12,.10,.88,.90)]
  if mode=='v' and L>1.0 and H>.4:return [(.07,.15,.93,.85)]
 guard=distance_transform_edt(~mask,sampling=(H/ny,L/nx))>.14
 step=.22;nu=max(1,int(L/step));nv=max(1,int(H/step))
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
  for y2 in range(y+1,min(nv,y+20)+1):
   if y2>y+1:line&=safe[y2-1]
   if not line.any():break
   p=np.flatnonzero(np.diff(np.r_[False,line,False]).astype(bool))
   for x,x2 in zip(p[::2],p[1::2]):
    width=(x2-x)*L/nu;height=(y2-y)*H/nv
    if min(width,height)<.45 or width*height<.70:continue
    if mode=='v':weight=width*height*(1.5 if height>width*1.8 else .45)
    elif mode=='h':weight=width*height*(1.7 if width>height*1.8 else .45)
    elif mode=='w':weight=width*height*(1.5 if .5<width/height<2.4 else .55)
    elif mode=='c':weight=width*height*(1.8 if width>height else .6)
    else:weight=width*height*(1.4 if height>width else .7)
    found.append((weight,x,y,x2,y2))
 used=np.zeros_like(safe);out=[]
 for _,x,y,x2,y2 in sorted(found,reverse=True):
  if used[max(0,y-1):min(nv,y2+1),max(0,x-1):min(nu,x2+1)].any():continue
  if len(out)>=9:break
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
   xx=[a,a+dx,c-dx,c];yy=[b,b+dy,b+dy*1.65,(b+d)/2,d-dy,d]
  elif mode=='v':
   xx=[a,a+dx,(a+c)/2,c-dx,c];yy=[b,b+dy,d-dy,d]
  elif mode=='w':
   xx=[a,a+dx,(a+c)/2,c-dx,c];yy=[b,b+dy,(b+d)/2,d-dy,d]
  elif mode=='c':
   xx=[a,a+dx,(a+c)/2,c-dx,c];yy=[b,b+dy,d-dy,d]
  else:
   xx=[a,a+dx,(a+c)/2,c-dx,c];yy=[b,b+dy,(b+d)/2,d-dy,d]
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
     if mode=='h':f*=.5+.5*min(1,(v-b)/(dy*2))
     if mode=='v':f*=.52+.48*(1-abs((u-a)/(c-a)*2-1))
     if mode=='w':f*=.36+.64*(1-abs((u-a)/(c-a)*2-1))*(1-abs((v-b)/(d-b)*2-1))
     if mode=='s':f*=.46+.54*abs((u-a)/(c-a)-(v-b)/(d-b))
     if mode=='c':f*=.28+.72*(v-b)/(d-b)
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
def glb(rec,path):
 tex=W/f"face-{rec['id']:03}.png";P0=np.array(rec['vertices'])-np.array(rec['source']['center']);F0=np.array(rec['triangles']);U0=np.array(rec['uv']);
 V=P0[F0.ravel()];UV=U0[F0.ravel()];F=np.arange(len(V)).reshape(-1,3);cross=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);norms=np.linalg.norm(cross,axis=1);assert norms.min()>1e-9;normals=np.repeat(cross/norms[:,None],3,axis=0)
 B=bytearray();J={'asset':{'version':'2.0','generator':'ND2 actual flight tower source-fitted relief'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':rec['design']}],'meshes':[{'primitives':[]}],'buffers':[],'bufferViews':[],'accessors':[],'materials':[{'name':'Source-masked CPU texture proxy','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'roughnessFactor':.88,'metallicFactor':0}}],'textures':[{'source':0,'sampler':0}],'samplers':[{'magFilter':9729,'minFilter':9729,'wrapS':33071,'wrapT':33071}],'images':[]}
 def view(b,t=None):
  off=len(B);B.extend(b);n=len(B)-off
  while len(B)%4:B.append(0)
  d={'buffer':0,'byteOffset':off,'byteLength':n}
  if t:d['target']=t
  i=len(J['bufferViews']);J['bufferViews'].append(d);return i
 def acc(a,kind,typ,target,limits=False):
  array=np.asarray(a,dtype=np.float32 if typ==5126 else np.uint32);v=view(array.tobytes(),target);d={'bufferView':v,'componentType':typ,'count':len(array),'type':kind}
  if limits:d.update(min=array.min(0).tolist(),max=array.max(0).tolist())
  l=len(J['accessors']);J['accessors'].append(d);return l
 pos=acc(V,'VEC3',5126,34962,True);normal=acc(normals,'VEC3',5126,34962);uv=acc(UV,'VEC2',5126,34962);ix=acc(F.ravel(),'SCALAR',5125,34963)
 J['meshes'][0]['primitives']=[{'attributes':{'POSITION':pos,'NORMAL':normal,'TEXCOORD_0':uv},'indices':ix,'material':0,'mode':4}]
 J['images']=[{'bufferView':view(tex.read_bytes()),'mimeType':'image/png'}];J['buffers']=[{'byteLength':len(B)}];s=json.dumps(J,separators=(',',':')).encode();s+=b' '*((-len(s))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(s)+8+len(B))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(B),b'BIN\0')+B)
 return dict(triangles=len(F),vertices=len(V),sha256=hashlib.sha256(path.read_bytes()).hexdigest())
def bake(r,C,di):
 L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0]);n=np.array(r['normal'],float);n/=np.linalg.norm(n);axis=(C[1]-C[0])/L
 NX=max(16,int(math.ceil(L/.16)));NY=max(16,int(math.ceil(H/.16)))
 lo,hi=r['coords'];ys=C[0,1]-(np.arange(NY)+.5)/NY*H;u=(np.arange(NX)+.5)/NX; coord=lo+(hi-lo)*u; bay=np.floor(coord).astype(int);within=coord-bay
 phase=r['phase'];tall=r['tall'];floor=np.floor(ys/tall-phase).astype(int);level=ys-(floor+phase)*tall;X=u[None,:]*L;Y=ys[:,None]
 rgb=np.zeros((NY,NX,3)); 
 if r['paint']['as']<64:
  c=data['palette'][r['paint']['tint']];base=np.array([min(.85,(((c>>shift)&255)/255)**2*1.2) for shift in (16,8,0)])
  rgb[:]=base*(.83+.035*np.sin(Y*.8))[:,:,None]
 lamp=np.zeros_like(rgb);nominal=np.zeros((NY,NX),bool);actual=np.zeros_like(nominal);write_mask=[]
 def rect(kind,x0,x1,yl,yh):
  # exact metre bounds in plane, texel centers + half texel on each edge; every rectangle also stored in normalized uv so geometry can be independently exact-validated.
  if x0>=L or x1<=0 or yl>=C[0,1] or yh<=C[3,1] or x1<=x0 or yh<=yl:return np.zeros((NY,NX),bool)
  arr=(X>=x0-L/NX*.5)&(X<=x1+L/NX*.5)&(Y>=yl-H/NY*.5)&(Y<=yh+H/NY*.5)
  write_mask.append([kind,max(0.,x0/L),max(0.,(C[0,1]-yh)/H),min(1.,x1/L),min(1.,(C[0,1]-yl)/H)])
  return arr
 if r['paint']['as']==27:
  # Native source cityWalls is(11) paper walls: line(along/1.5,.08), no emit branch. Preserve wide continuous post strips.
  dim=2 if abs(n[0])>abs(n[2]) else 0
  w0=float(C[0,dim]);w1=float(C[1,dim]);du=w1-w0
  if abs(du)<1e-6:
   nominal[:]=True;write_mask.append(['stock-paper-post-all',0.,0.,1.,1.])
  else:
   loA,hiA=sorted([w0,w1])
   for k in range(math.floor(loA/1.5)-1,math.ceil(hiA/1.5)+2):
    xx=[(k*1.5-.25-w0)/du*L,(k*1.5+.25-w0)/du*L]
    stripe=rect('stock-paper-post',min(xx),max(xx),C[3,1],C[0,1]);nominal|=stripe
    rgb[stripe]*=.55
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
 # Art direction: steel and bronze, pale warm cast concrete, lapis-grey service core.
 # desaturated stone and oxidized copper selected per vertical structural tier and native lot.
 ring=np.mod(Y-phase*tall,12.)
 slab=(ring<.52)|(ring>11.65)
 belt=(ring>8.5)&(ring<10.0)
 edge=(X<.65)|(X>L-.65)
 grey=np.array([.27,.29,.29]); limestone=np.array([.42,.38,.30]);copper=np.array([.26,.16,.09]);slate=np.array([.075,.105,.125]); patina=np.array([.115,.20,.19]); bronze=np.array([.36,.25,.125])
 sec=math.floor((r['angle']+math.pi)/(math.pi/5));primary=limestone if sec%4 in (0,1) else grey if sec%4==2 else patina
 if di==0:primary=np.array([.35,.30,.24]) # warm clay masonry
 if di==1:primary=np.array([.36,.42,.39]) # grey celadon tall housing
 if di==2:primary=np.array([.45,.42,.32]) # weathered cream western shell
 if di==3:primary=np.array([.30,.35,.35]) # desaturated cool reed
 if di==4:primary=np.array([.31,.30,.27]) # aged cast concrete foundations
 base=np.zeros_like(rgb)+primary
 base[np.broadcast_to(slab,(NY,NX))]=slate
 base[np.broadcast_to(belt,(NY,NX))]=copper if di in (1,4) else grey*.74
 base[np.broadcast_to(edge,(NY,NX))]=slate
 if di==4:
  term=(Y>np.max(ys)-1.15);base[np.broadcast_to(term,(NY,NX))]=copper
 if di==0:
  # inset bronze finish broad repeated guards, graphite edge border
  edge2=(X<L*.10)|(X>L*.9)|(Y>np.max(ys)-H*.12)|(Y<np.min(ys)+H*.12)
  base[np.broadcast_to(edge2,(NY,NX))]=slate
 if di==2:
  # deep underside band, upper edge retaining a warm fascia
  lip=Y>np.max(ys)-H*.28
  base[np.broadcast_to(lip,(NY,NX))]=bronze
 if di==1:
  ribs=(X<L*.10)|(X>L*.9);base[np.broadcast_to(ribs,(NY,NX))]=slate
 if di==0:
  # large-scale patina folded panels across the actually opaque fields.
  fold=((X*.55+(Y-Y.min())*.16)%2)<.26;base[fold]*=.83
 # a physical construction seam every 2.8m (not random pixel noise).
 mortar=(np.mod(Y+phase*.12,1.30)<.035)|(np.mod(X+(r['own']%3)*.15,2.8)<.035)
 grain=.019*(np.sin(X*.95+Y*.45)+np.cos(X*.4-Y*.56))
 proposed=(rgb*.30+base*.70)*(.83+grain[:,:,None]);proposed[mortar]*=.72
 proposed[mask]=rgb[mask]
 assert np.array_equal(rgb[mask],proposed[mask])
 stats['nominalProtectedTexels']+=int(nominal.sum());stats['actualProtectedTexels']+=int(actual.sum());stats['unionProtectedTexels']+=int(mask.sum());stats['changedOpaqueTexels']+=int(np.any(proposed!=rgb,axis=2).sum());stats['opaqueSurfaceM2']+=float((~mask).sum()/mask.size*L*H)
 def bmp(a):return Image.fromarray(np.rint(np.clip(a,0,1)**(1/2.2)*255).astype(np.uint8),'RGB')
 return rgb,proposed,lamp,mask,L,H,bmp(proposed+lamp),geometryHeld,write_mask
counts=collections.defaultdict(lambda:collections.Counter());faces=[]
for r in rows:
 i=r['id'];di=design_of(r);name,desc,depth,mode=DESIGN[di];C=corners(r);n=np.cross(C[1]-C[0],C[3]-C[0]);n/=np.linalg.norm(n);n*=1 if np.dot(n,r['normal'])>0 else -1
 r={**r,'normal':n.tolist()};stock,trial,lamp,mask,L,H,timg,hold,guardRects=bake(r,C,di)
 depth=min(depth,min(r['half'][0],r['half'][1],r['half'][2])*.44)
 rect=[] if hold else pockets(mask,L,H,mode)
 # Independent continuous bounds veto: no recess rect overlapping any listed actual/nominal guard, not merely texel samples.
 def overlap(p,q):return min(p[2],q[3])-max(p[0],q[1])>1e-8 and min(p[3],q[4])-max(p[1],q[2])>1e-8
 rect=[p for p in rect if not any(overlap(p,q) for q in guardRects)]
 V,F,U=relief(r,C,rect,L,H,mode,depth);v=np.array(V);u=np.array(U);tri=np.array(F);cross=np.cross(v[tri[:,1]]-v[tri[:,0]],v[tri[:,2]]-v[tri[:,0]])
 assert np.min(np.linalg.norm(cross,axis=1))>1e-9;assert np.min(cross@n)>0
 dist=(v-C[0])@n;assert dist.max()<1e-6 and dist.min()>=-depth-.002
 yaw=2*math.atan2(r['rot']['y'],r['rot']['w']);co,si=math.cos(yaw),math.sin(yaw);dd=v-np.array(r['center'])
 local=np.stack([dd[:,0]*co-dd[:,2]*si,dd[:,1],dd[:,0]*si+dd[:,2]*co],axis=1);assert np.max(np.abs(local)-r['half'])<.003
 for t in tri:
  if np.max(np.abs(dist[t]))>.0005:
   ll=np.min(u[t],axis=0);hh=np.max(u[t],axis=0);assert any(a-1e-6<=ll[0] and b-1e-6<=ll[1] and c+1e-6>=hh[0] and d+1e-6>=hh[1] for a,b,c,d in rect),(i,t,rect);stats['nonPlanarTrianglesSafe']+=1
 c=counts[name];c.update(sourceFaces=1,changedFaces=bool(rect),pockets=len(rect),candidateTriangles=len(F),surfaceM2=float(L*H),pocketAreaM2=sum((z-x)*(w-y)*L*H for x,y,z,w in rect),heldNoWorker=int(hold))
 rec=dict(id=i,source={k:r[k] for k in ('piece','row','activePieceIndex','group','cell','center','half','rot','face','paint','meshHash','phase','coords','own')},design=name,profile=mode,depth=depth,corners=C.tolist(),normal=n.tolist(),vertices=V,triangles=F,uv=U,pockets=rect,areaM2=float(L*H),guardRects=guardRects,maskTexels=int(mask.sum()),stockProtectedUnchanged=True,geometryHeld=hold,maxInwardDepth=float(-dist.min()))
 faces.append(rec)
 np.savez_compressed(W/f'face-{i:03}.npz',stock=stock.astype(np.float32),trial=trial.astype(np.float32),lamp=lamp.astype(np.float32),guard=mask)
 timg.save(W/f'face-{i:03}.png',optimize=True)
assert len(counts)==5 and all(c['changedFaces']>0 for c in counts.values()),counts
reps=[]
for name in [d[0] for d in DESIGN]:
 subset=[a for a in faces if a['design']==name and a['pockets']];rep=max(subset,key=lambda a:sum((c-x)*(d-y)*a['areaM2'] for x,y,c,d in a['pockets']))
 path=P/(name+'.glb');reps.append({'file':path.name,'source':rep['source'],'design':name,**glb(rep,path)})
(P/'placements.json.gz').write_bytes(gzip.compress(json.dumps(faces,separators=(',',':')).encode(),compresslevel=9))
(P/'representatives.json').write_text(json.dumps(reps,indent=2)+'\n')
receipt=dict(source=data['receipt']['source'],uniqueDesigns=5,GLBs=len(reps),sourceOwners=len(set(r['piece'] for r in rows)),sourceFaces=len(faces),sourceOutwardFaces=sum(r['radialDot']>.5 for r in rows),recallRawSourceFaces=len(allrows),workerMatchedFaces=len(workerfaces),actualGuardHoleAddresses=len(guardkeys),actualGuardFixtures=len(fixturekeys),walkBays=len(walkkeys),designs={k:dict(v) for k,v in counts.items()},**stats,stockOutwardTriangles=len(faces)*2,addedOutwardTriangles=sum(c['candidateTriangles'] for c in counts.values())-2*len(faces),collisionChanged=False,productionChanged=False,nearChanged=False,roofGeometryChanged=False,sourceMasks='Current phase-correct nominal aperture/bounce/washing/pipe/fixture rectangle union + exact current raw and clipped worker holes, projecting fixture bounds, balcony/walk bays and cut bands. Every pocket independently clear of every rectangle.',scope='Candidate exact four existing housing shells and actual foundations source-fitted FAR opaque/guarded phase replacement surfaces. No new construction. Five exemplar GLBs, fitted face arrays supplied; no renderer integration or gameplay claim.')
(P/'fit-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2),flush=True)
