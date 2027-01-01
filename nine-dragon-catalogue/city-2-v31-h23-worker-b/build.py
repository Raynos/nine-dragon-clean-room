"""Group445 source native housing exterior only. Nothing is mounted in game."""
from pathlib import Path
import sys,json,gzip,math,collections,hashlib,struct
import numpy as np
from scipy.ndimage import distance_transform_edt
from PIL import Image
P,W,R=map(Path,sys.argv[1:4])
data=json.load(gzip.open(P/'native-faces.json.gz'));allrows=data['targets']
worker=json.load(gzip.open(P/'worker-guards.json.gz'));workby={(r['owner'],r['f']['id'].split()[-1]):r for r in worker['rows']}
names={0:'x+',1:'x-',4:'z+',5:'z-'}
# Actual source faces are exact current native upright source cell vertices.
rows=[r for r in allrows if r['coords'][1]>r['coords'][0]]
# Family assignment follows the existing radial wall's distinct architectural tiers.
# Casework geometry is chosen by phase, elevation, load and source width, not color.
# Coherent architecture families across current existing shape and height classes:
# shared proportions and phase deliberately share a design, not a new recolor.
DESIGN=[('01-1427-compact-stacked-court-paired-pier-cassettes', 'Existing exact source short/narrow/compact/72 compact stacked-court paired-pier cassettes; guarded inward opaque profile', 0.165, 'R41'), ('02-1427-long-raised-gallery-load-bearing-side-courses', 'Existing exact source short/narrow/broad/68 long raised gallery load-bearing side courses; guarded inward opaque profile', 0.2, 'R39'), ('03-1059-compact-east-dwelling-vertical-rainscreen-bays', 'Existing exact source short/narrow/compact/64 compact east dwelling vertical rainscreen bays; guarded inward opaque profile', 0.165, 'R33'), ('04-1427-mid-height-narrow-entry-rebate-panels', 'Existing exact source short/narrow/compact/68 mid-height narrow entry rebate panels; guarded inward opaque profile', 0.165, 'R43'), ('05-1427-deep-upper-terrace-paired-horizontal-stringers', 'Existing exact source short/narrow/broad/72 deep upper terrace paired horizontal stringers; guarded inward opaque profile', 0.2, 'R32'), ('06-1443-short-upper-terrace-shoulder-casing', 'Existing exact source short/narrow/compact/68 short upper terrace shoulder casing; guarded inward opaque profile', 0.13, 'R48'), ('07-1427-long-lower-west-courtyard-rain-spine-channels', 'Existing exact source short/narrow/broad/64 long lower west courtyard rain-spine channels; guarded inward opaque profile', 0.2, 'R31'), ('08-1059-compact-east-aperture-side-service-piers', 'Existing exact source short/narrow/compact/68 compact east aperture-side service piers; guarded inward opaque profile', 0.165, 'R44'), ('09-1425-long-lower-west-block-foundation-apron', 'Existing exact source short/narrow/broad/68 long lower west block foundation apron; guarded inward opaque profile', 0.2, 'R42'), ('10-1427-short-narrow-gallery-lateral-drain-casing', 'Existing exact source short/narrow/compact/70 short narrow gallery lateral drain casing; guarded inward opaque profile', 0.165, 'R38'), ('11-1427-long-compact-return-recessed-window-belt', 'Existing exact source short/narrow/compact/64 long compact return recessed window belt; guarded inward opaque profile', 0.165, 'R37'), ('12-1425-long-low-west-retaining-wall-ribs', 'Existing exact source short/narrow/broad/66 long low west retaining-wall ribs; guarded inward opaque profile', 0.2, 'R40'), ('13-1668-northern-broad-balcony-return-casing', 'Existing exact source short/narrow/broad/68 northern broad balcony return casing; guarded inward opaque profile', 0.2, 'R36'), ('14-1425-western-tall-deep-court-double-belt-reveal', 'Existing exact source short/narrow/broad/74 western tall deep court double belt reveal; guarded inward opaque profile', 0.2, 'R47'), ('15-1443-upper-compact-court-wall-rebates', 'Existing exact source short/narrow/compact/72 upper compact court wall rebates; guarded inward opaque profile', 0.165, 'R49'), ('16-1059-east-long-return-masonry-weather-course', 'Existing exact source short/narrow/broad/64 east long return masonry weather course; guarded inward opaque profile', 0.2, 'R35'), ('17-5053-short-stepwell-compact-lateral-pier-frame', 'Existing exact source short/narrow/compact/72 short stepwell compact lateral pier frame; guarded inward opaque profile', 0.13, 'R45'), ('18-1668-northern-long-gallery-horizontal-spandrel', 'Existing exact source short/narrow/broad/72 northern long gallery horizontal spandrel; guarded inward opaque profile', 0.2, 'R50'), ('19-5053-short-stair-front-weather-pan-recess', 'Existing exact source short/narrow/compact/70 short stair-front weather-pan recess; guarded inward opaque profile', 0.13, 'R51'), ('20-1425-lower-compact-west-band-casing', 'Existing exact source short/narrow/compact/64 lower compact west band casing; guarded inward opaque profile', 0.165, 'R46'), ('21-1425-deep-low-west-gallery-longitudinal-rebated-panels', 'Existing exact source short/narrow/broad/72 deep low west gallery longitudinal rebated panels; guarded inward opaque profile', 0.2, 'R31'), ('22-5053-short-low-stair-return-base-fascia', 'Existing exact source short/narrow/compact/66 short low stair-return base fascia; guarded inward opaque profile', 0.13, 'R45'), ('23-1059-east-tall-deep-court-vertical-casing', 'Existing exact source short/narrow/broad/68 east tall deep court vertical casing; guarded inward opaque profile', 0.2, 'R37'), ('24-1668-north-broad-horizontal-bearing-strip', 'Existing exact source short/narrow/broad/66 north broad horizontal bearing strip; guarded inward opaque profile', 0.2, 'R36'), ('25-1668-north-very-deep-long-wall-rain-channels', 'Existing exact source short/narrow/broad/75 north very deep long wall rain channels; guarded inward opaque profile', 0.2, 'R34'), ('26-5053-short-uneven-stair-court-corner-dado', 'Existing exact source short/narrow/compact/74 short uneven stair-court corner dado; guarded inward opaque profile', 0.13, 'R48'), ('27-1059-east-compact-short-shaft-casing', 'Existing exact source short/narrow/compact/72 east compact short shaft casing; guarded inward opaque profile', 0.165, 'R44'), ('28-5053-short-broad-stair-floor-weather-lip', 'Existing exact source short/narrow/compact/64 short broad stair-floor weather lip; guarded inward opaque profile', 0.13, 'R46'), ('29-1668-north-narrow-mid-height-court-panel-recess', 'Existing exact source short/narrow/compact/68 north narrow mid-height court panel recess; guarded inward opaque profile', 0.165, 'R41'), ('30-5053-stair-side-compact-shoulder-rain-rebate', 'Existing exact source short/narrow/compact/68 stair-side compact shoulder rain rebate; guarded inward opaque profile', 0.13, 'R39'), ('31-1668-north-narrow-short-gallery-jamb-casings', 'Existing exact source short/narrow/compact/72 north narrow short gallery jamb casings; guarded inward opaque profile', 0.165, 'R43'), ('32-5053-wide-thin-one-floor-stair-front-apron', 'Existing exact source short/narrow/compact/69 wide thin one-floor stair-front apron; guarded inward opaque profile', 0.13, 'R50'), ('33-5053-wide-thin-short-stair-floor-corner-reveal', 'Existing exact source short/narrow/compact/65 wide thin short stair-floor corner reveal; guarded inward opaque profile', 0.13, 'R51'), ('34-1425-compact-western-upper-wall-weather-frame', 'Existing exact source short/narrow/compact/72 compact western upper wall weather frame; guarded inward opaque profile', 0.165, 'R42'), ('35-1425-western-lower-short-block-corner-plinth', 'Existing exact source short/narrow/compact/68 western lower short block corner plinth; guarded inward opaque profile', 0.165, 'R38')]
def design_of(r):
 g=str(r["piece"])
 if g in ('12882', '12872', '12683', '12778', '12681', '12780', '12880', '12675', '12674', '12771', '12871', '12696', '12772', '12698', '12793', '12902', '12900', '12795'):return 0
 if g in ('12960', '12739', '12836', '12958', '12741', '12959', '12961', '12838', '12740', '12742', '12837', '12839'):return 1
 if g in ('8092', '8093', '8177', '8287', '8178', '8288', '8249', '8151', '8250', '7967', '8152', '8137', '8251', '8252'):return 2
 if g in ('12922', '12711', '12713', '12808', '12920', '12810', '12697', '12903', '12699', '12794', '12796', '12901'):return 3
 if g in ('12979', '12978', '12754', '12755', '12851', '12852'):return 4
 if g in ('13301', '13314', '13230', '13172', '13159', '13242', '13484', '13383', '13170', '13240', '13312', '13370', '13157', '13228', '13158', '13299', '13300', '13229', '13483', '13382', '13467', '13482', '13381', '13156', '13380', '13227', '13481'):return 5
 if g in ('12726', '12727', '12940', '12823', '12941', '12824'):return 6
 if g in ('7995', '7942', '7966', '8229', '8112', '7943', '7952', '8136', '8113', '8199', '8210', '8122', '7770', '8231', '7794'):return 7
 if g in ('12253', '12302', '12301', '12202', '12203', '12252', '12459'):return 8
 if g in ('12682', '12883', '12881', '12684', '12779', '12781'):return 9
 if g in ('12921', '12923', '12712', '12714', '12809', '12811'):return 10
 if g in ('12290', '12291', '12191', '12192', '12242', '12241'):return 11
 if g in ('15651', '15621', '15591', '15682', '15641', '15593', '15611', '15623', '15581', '15583', '15613'):return 12
 if g in ('12230', '12180', '12278', '12179', '12229', '12279', '12366', '12419', '12418'):return 13
 if g in ('13451', '13356', '13313', '13241', '13171', '13355', '13501', '13239', '13169', '13397', '13450', '13311', '13500'):return 14
 if g in ('7981', '7982', '7809', '7810'):return 15
 if g in ('48164', '48210', '48209'):return 16
 if g in ('15610', '15640', '15580', '15582', '15612'):return 17
 if g in ('48213', '48166', '48211', '48216', '48175', '48215', '48168', '48217', '48165', '48170'):return 18
 if g in ('12281', '12280', '12269', '12267'):return 19
 if g in ('12396', '12458', '12457', '12395'):return 20
 if g in ('48190', '48179', '48186', '48189', '48192', '48181'):return 21
 if g in ('8079', '8164', '8080'):return 22
 if g in ('15652', '15622', '15592', '15624', '15594', '15654'):return 23
 if g in ('15680', '15681'):return 24
 if g in ('48200', '48196', '48207', '48453', '48199', '48204', '48202'):return 25
 if g in ('7951', '8209', '8211'):return 26
 if g in ('48195', '47922'):return 27
 if g in ('15631', '15601', '15692', '15571', '15660', '15572', '15704', '15602', '15693'):return 28
 if g in ('48178', '48440', '47912'):return 29
 if g in ('15703', '15669', '15705'):return 30
 if g in ('47914', '47913'):return 31
 if g in ('47923', '47924'):return 32
 if g in ('12193',):return 33
 if g in ('12169', '12167', '12217', '12420'):return 34
 raise ValueError(g)
stats=collections.Counter();guardkeys=set();fixturekeys=set();walkkeys=set();workerfaces=set()
def corners(r):
 c=r['faceCoord'];ys=[p[1] for p in r['facePos']];C=[]
 for yy,xx in [(max(ys),min(c)),(max(ys),max(c)),(min(ys),max(c)),(min(ys),min(c))]:
  choices=[i for i in range(4) if abs(ys[i]-yy)<.01 and c[i]==xx];assert len(choices)==1;C.append(r['facePos'][choices[0]])
 return np.array(C,dtype=float)
matched=set();stats=collections.Counter(); faces=[]
def pockets(mask,L,H,mode):
 ny,nx=mask.shape
 if mode in ('R01','R08') and H<=1.05 and L>=1.2:
  # Source slab top untouched. Arc rim uses repeated coffering spans; landing nose smaller paired relief bays.
  n=max(1,round(L/(2.55 if mode=='h' else 1.85)))
  out=[]
  for i in range(n):
   a=(i*L/n+.17)/L;b=.075/H;c=((i+1)*L/n-.17)/L;d=1-.075/H
   if c<=a or d<=b:continue
   if np.all(~mask[max(0,int(np.floor(b*ny))):min(ny,int(np.ceil(d*ny))),max(0,int(np.floor(a*nx))):min(nx,int(np.ceil(c*nx)))]):out.append((a,b,c,d))
  return out
 if L<1.6 or H<1.6:return []
 guard=distance_transform_edt(~mask,sampling=(H/ny,L/nx))>.13
 step=.20 if L<7 or H<7 else .24;nu=max(1,int(L/step));nv=max(1,int(H/step))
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
    if min(width,height)<(.36 if L<6 or H<6 else .42) or width*height<(.45 if L<6 or H<6 else .58):continue
    if mode in ('R02','R04','R05','R06','R08','R09','R11','R13','R15','R17','R19','R22','R26','R27','R31','R33','R34','R35','R37','R38','R40','R41','R43','R44','R47','R49'):weight=width*height*(1.9 if height>width*1.25 else .52)
    elif mode in ('R01','R03','R07','R10','R12','R14','R16','R18','R20','R21','R23','R24','R25','R28','R32','R36','R39','R42','R45','R46','R48','R50','R51'):weight=width*height*(1.8 if width>height*1.5 else .48)
    elif mode=='w':weight=width*height*(1.5 if .5<width/height<2.4 else .55)
    elif mode=='c':weight=width*height*(1.8 if width>height else .6)
    else:weight=width*height*(1.4 if height>width else .7)
    found.append((weight,x,y,x2,y2))
 used=np.zeros_like(safe);out=[]
 for _,x,y,x2,y2 in sorted(found,reverse=True):
  if used[max(0,y-1):min(nv,y2+1),max(0,x-1):min(nu,x2+1)].any():continue
  if len(out)>=(20 if H>35 else 12 if mode in ('R02','R04','R11','R13','R17','R22','R27','R31','R33','R34','R37','R40','R41','R47') else 8):break
  a=x/nu;b=y/nv;c=x2/nu;d=y2/nv
  q=guard[math.floor(b*ny):math.ceil(d*ny),math.floor(a*nx):math.ceil(c*nx)]
  assert q.all()
  used[y:y2,x:x2]=True
  # Discrete geometry, not a material or dimension variation. Tall lower outer arc subdivides in narrow pilaster rhythm;
  # gallery fascia uses two courses where the existing opaque span is tall enough.
  ww=(c-a)*L;hh=(d-b)*H
  if mode in ('R02','R05','R11','R13','R15','R17','R22','R26','R27','R31','R33','R34','R37','R40','R41','R47','R49') and ww>=1.85 and hh>=1.00:
   k=3 if mode in ('R02','R13','R17','R27','R31','R34','R37','R40','R47') and ww>=3.15 else 2;gap=.115/L
   for j in range(k):
    x0=a+(c-a)*j/k+(gap/2 if j else 0.);x1=a+(c-a)*(j+1)/k-(gap/2 if j<k-1 else 0.)
    out.append((x0,b,x1,d))
  elif mode in ('R03','R07','R12','R14','R16','R18','R20','R21','R23','R24','R25','R28','R32','R36','R39','R42','R45','R46','R48','R50','R51') and hh>=1.7 and ww>=1.25:
   gap=.105/H;mid=b+(d-b)*(.66 if mode in ('R03','R12','R14','R20','R24','R32','R39','R42','R48','R50') else .46 if mode in ('R16','R21','R25','R36','R45','R51') else .52)
   out.extend([(a,b,c,mid-gap/2),(a,mid+gap/2,c,d)])
  elif mode in ('R04','R06','R11','R19','R22','R27','R31','R33','R37','R40','R47') and hh>=3.0 and ww>=.85:
   # Crown has a small weather cap divided from the tall panel below.
   gap=.10/H;mid=b+(d-b)*.24
   out.extend([(a,b,c,mid-gap/2),(a,mid+gap/2,c,d)])
  else:out.append((a,b,c,d))
 return out
# Long continuous safe opaque service courses can be physically useful even when their width
# does not pass a generic pier rectangle threshold. Require >=1.1 m uninterrupted run,
# >=.24 m transverse width and >=.35 m², plus an additional 6cm guard distance
# outside the existing exact raw/clipped/nominal guard union (whose margins are unchanged).
def guarded_bands(mask,L,H,mode):
 ny,nx=mask.shape; guard=distance_transform_edt(~mask,sampling=(H/ny,L/nx))>.06
 nu=max(1,int(L/.14));nv=max(1,int(H/.14));safe=np.zeros((nv,nu),bool)
 for iy in range(1,nv-1):
  for ix in range(1,nu-1):
   safe[iy,ix]=bool(np.all(guard[math.floor(iy/nv*ny):math.ceil((iy+1)/nv*ny),math.floor(ix/nu*nx):math.ceil((ix+1)/nu*nx)]))
 found=[]
 for y in range(nv):
  line=safe[y].copy()
  for y2 in range(y+1,nv+1):
   if y2>y+1:line&=safe[y2-1]
   if not line.any():break
   p=np.flatnonzero(np.diff(np.r_[False,line,False]).astype(bool))
   for a,b in zip(p[::2],p[1::2]):
    width=(b-a)*L/nu;height=(y2-y)*H/nv
    if min(width,height)<.24 or width*height<.35 or max(width,height)<1.1:continue
    if max(width,height)<min(width,height)*2.5:continue
    weight=width*height*(1.6 if (width>height)==(mode in ('R15','R16','R17','R35','R38','R42','R45','R46','R48','R50','R51')) else .7)
    found.append((weight,a,y,b,y2))
 out=[];used=np.zeros_like(safe)
 for _,a,y,b,y2 in sorted(found,reverse=True):
  if used[max(0,y-1):min(nv,y2+1),max(0,a-1):min(nu,b+1)].any():continue
  if len(out)>=4:break
  used[y:y2,a:b]=True;out.append((a/nu,y/nv,b/nu,y2/nv))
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
 B=bytearray();J={'asset':{'version':'2.0','generator':'ND2 H23 Existing City source-fit'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':rec['design']}],'meshes':[{'primitives':[]}],'buffers':[],'bufferViews':[],'accessors':[],'materials':[{'name':'Source-masked CPU texture proxy','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'roughnessFactor':.88,'metallicFactor':0}}],'textures':[{'source':0,'sampler':0}],'samplers':[{'magFilter':9729,'minFilter':9729,'wrapS':33071,'wrapT':33071}],'images':[]}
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
  # A nominal aperture/bounce/fixture may intersect the face despite no source bay texel center.
  # Keep all continuous source address guard rectangles; empty color masks are harmless.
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
counts=collections.defaultdict(lambda:collections.Counter());faces=[]
for r in rows:
 i=r['id'];di=design_of(r);name,desc,depth,mode=DESIGN[di];C=corners(r);n=np.cross(C[1]-C[0],C[3]-C[0]);n/=np.linalg.norm(n);n*=1 if np.dot(n,r['normal'])>0 else -1
 r={**r,'normal':n.tolist()};stock,trial,lamp,mask,L,H,timg,hold,guardRects=bake(r,C,di)
 depth=min(depth,min(r['half'][0],r['half'][2])*.32)
 rect=[] if hold else pockets(mask,L,H,mode)
 if not hold and not rect and mode in ('R35','R38','R41','R42','R43','R44','R45','R46','R48','R49','R50','R51'):
  rect=guarded_bands(mask,L,H,mode)
  if rect:depth=min(depth,.105)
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
assert len(counts)<=len(DESIGN)
print('Geometry by design',{k:dict(v) for k,v in counts.items()},flush=True)
reps=[]
for name in [d[0] for d in DESIGN]:
 subset=[a for a in faces if a['design']==name and a['pockets']]
 if not subset:continue
 rep=max(subset,key=lambda a:sum((c-x)*(d-y)*a['areaM2'] for x,y,c,d in a['pockets']))
 path=P/(name+'.glb');reps.append({'file':path.name,'source':rep['source'],'design':name,**glb(rep,path)})
(P/'placements.json.gz').write_bytes(gzip.compress(json.dumps(faces,separators=(',',':')).encode(),compresslevel=9))
(P/'representatives.json').write_text(json.dumps(reps,indent=2)+'\n')
receipt=dict(source=data['receipt']['source'],uniqueDesigns=len(reps),GLBs=len(reps),sourceOwners=len(set(r['piece'] for r in rows)),sourceFaces=len(faces),sourceCameraFacingFaces=len(rows),workerMatchedFaces=len(workerfaces),actualGuardHoleAddresses=len(guardkeys),actualGuardFixtures=len(fixturekeys),walkBays=len(walkkeys),designs={k:dict(v) for k,v in counts.items()},**stats,stockOutwardTriangles=len(faces)*2,addedOutwardTriangles=sum(c['candidateTriangles'] for c in counts.values())-2*len(faces),collisionChanged=False,productionChanged=False,nearChanged=False,roofGeometryChanged=False,sourceMasks='Stock phase64–80 use phase-correct nominal aperture/bounce/washing/pipe/fixture rectangle union + exact current raw and clipped worker holes, projecting fixture bounds, balcony/walk bays and cut bands. Every pocket independently clear of every rectangle.',scope='Candidate existing far outward and camera-facing tangent replacement surfaces. Distinct exemplar GLBs, fitted face arrays supplied; no renderer integration or gameplay claim.')
(P/'fit-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2),flush=True)
material={k:receipt[k] for k in ['unionProtectedTexels','changedOpaqueTexels','opaqueSurfaceM2']}
material['technique']='Native stock-color coherent restrained opaque weathering and straight phase-correct courses, guard texels exactly stock; no new concrete tint or white ribbons. Guard texels exactly stock; no change to lamp texture.'
(P/'material-receipt.json').write_text(json.dumps(material,indent=2)+'\n')

