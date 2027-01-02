"""Independent local-metre architectural sculpture. No original game assets,
coordinates, identities, floorplan or geometry dependencies. Deterministic GLB."""
import math, random, struct, json, io, hashlib, os
from pathlib import Path
from collections import defaultdict
import numpy as np
from PIL import Image, ImageFilter

BASE=Path(__file__).resolve().parent
OUT=BASE/'models';OUT.mkdir(exist_ok=True)
# Authored weathered materials. Colors deliberately neither fluorescent nor gray.
# base tuples are sRGB converted to glTF linear settings below.
PALETTE={
 'lime':((.76,.67,.50),'plaster',0,.86),'ochre':((.67,.49,.28),'plaster',0,.83),
 'jade':((.29,.47,.43),'plaster',0,.75),'oxblood':((.45,.23,.17),'brick',0,.87),
 'clay':((.66,.36,.25),'brick',0,.84),'sage':((.49,.56,.43),'plaster',0,.86),
 'blue':((.30,.43,.51),'plaster',0,.83),'cream':((.82,.75,.61),'plaster',0,.78),
 'mineral':((.52,.48,.40),'stone',0,.9),'darkstone':((.28,.30,.28),'stone',0,.91),
 'tile':((.43,.53,.47),'ceramic',0,.74),'enamel':((.70,.77,.71),'ceramic',0,.65),
 'redtile':((.57,.27,.17),'ceramic',0,.8),'tin':((.23,.32,.35),'tin',.48,.7),
 'greentin':((.25,.37,.32),'tin',.45,.75),'rust':((.51,.27,.14),'tin',.57,.76),
 'blackiron':((.11,.17,.16),'tin',.58,.66),'copper':((.61,.33,.18),'tin',.67,.63),
 'wood':((.49,.34,.21),'wood',0,.78),'darkwood':((.25,.17,.12),'wood',0,.84),
 'ivorywood':((.73,.65,.43),'wood',0,.75),'cloth':((.58,.29,.16),'cloth',0,.88),
 'clothblue':((.26,.39,.43),'cloth',0,.87),'glass':((.12,.26,.29),'glass',.25,.28),
 'warmglass':((.31,.39,.33),'glass',.18,.36),'void':((.075,.09,.095),'flat',0,.9),
 'graydoor':((.33,.36,.32),'tin',.2,.8),'lamp':((.87,.75,.45),'flat',0,.55)
}
TEXKINDS=sorted({a[1] for a in PALETTE.values()})
# Seamless periodic procedural texture fields with coherent weathering rather than
# high contrast noisy scratches. Meter-based UVs at all scales.
def texture(kind,n=192):
 rng=np.random.default_rng(13029+TEXKINDS.index(kind)*391)
 yy,xx=np.indices((n,n));u=xx/n;v=yy/n
 def periodic(freq,amp):
  return amp*(np.sin((u*freq+v*freq*.0)*2*np.pi)+np.cos((v*freq+u*freq*.0)*2*np.pi))/2
 def field(scale):
  a=rng.random((scale,scale));im=Image.fromarray((a*255).astype('uint8'))
  # mirror edges seamless by periodic Fourier field instead
  im=None
  q=np.zeros((n,n))
  for k in range(1,scale+1):
   a=rng.uniform(0,math.tau);b=rng.uniform(0,math.tau);kx=int(rng.integers(1,max(2,scale+1)));ky=int(rng.integers(0,max(2,scale+1)))
   q+=(np.cos(math.tau*(kx*u+ky*v)+a)+np.sin(math.tau*(ky*u-kx*v)+b))/(2*scale)
  return q
 dust=field(4)*.20+field(13)*.10+rng.normal(0,.014,(n,n))
 if kind=='flat': a=np.ones((n,n))*.91
 elif kind=='plaster':
  streak=field(4)*.13 + .04*np.cos(2*np.pi*(u*9+field(3)*.15))
  a=.84+dust+streak
 elif kind in ('brick','ceramic','stone'):
  count=12 if kind=='brick' else 6 if kind=='ceramic' else 4
  layer=np.floor(v*count);block=np.mod(u*(8 if kind=='brick' else 4)+layer*.5,1)
  horizontal=np.minimum(np.mod(v*count,1),1-np.mod(v*count,1))
  vertical=np.minimum(block,1-block)
  grout=(horizontal<.045)|(vertical<.04)
  a=np.where(grout,.57,.86)+dust+field(7)*.07
 elif kind=='tin':
  ridges=.07*np.cos(math.tau*u*16)+.025*np.cos(math.tau*u*32)
  a=.83+dust+ridges
 elif kind=='wood':
  a=.83+dust+.045*np.cos(math.tau*(u*20+field(4)*.4))-.14*(np.mod(u*6,1)<.028)
 elif kind=='cloth':
  a=.83+dust+.03*np.sin(math.tau*v*21)+.03*np.sin(math.tau*u*21)
 elif kind=='glass':
  a=.88+.03*field(5)-.12*np.maximum(0,np.sin(math.tau*(u+v))-.55)
 else:a=.83+dust
 # Pattern is neutral; physical paint color is material factor. No outside image.
 a=np.clip(a,.42,.98)
 arr=np.stack([a,np.clip(a*.995,0,1),np.clip(a*.982,0,1)],axis=-1)
 # Smooth explicit image seam over only the outer four samples, retaining the
 # underlying periodic authored pattern. JPEG decode remains near identical.
 for k in range(4):
  weight=(4-k)/4; avg=(arr[:,k]+arr[:,-1-k])*.5;arr[:,k]=arr[:,k]*(1-weight)+avg*weight;arr[:,-1-k]=arr[:,-1-k]*(1-weight)+avg*weight
 for k in range(4):
  weight=(4-k)/4;avg=(arr[k]+arr[-1-k])*.5;arr[k]=arr[k]*(1-weight)+avg*weight;arr[-1-k]=arr[-1-k]*(1-weight)+avg*weight
 b=io.BytesIO();Image.fromarray((arr*255+.5).astype('uint8')).save(b,format='JPEG',quality=91,subsampling=0,optimize=True)
 return b.getvalue()

TEX={k:texture(k)for k in TEXKINDS}
def lin(c): return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
class Model:
 def __init__(self,name,seed):
  self.name=name;self.rng=random.Random(seed);self.parts=defaultdict(list);self.boxes=[];self.guards=[];self.components=0;self.faces=0;self.roofguards=[];self.componentDatums=[];self.matVertexCounts=defaultdict(int)
 def mesh(self,faces,mat,shade=1.,tag=''):
  # Each face ordered outward; UV projection in local metres, shared scale
  group=self.parts[mat];self.componentDatums.append(dict(material=mat,vertexStart=self.matVertexCounts[mat],faceSizes=[len(f)for f in faces],role=tag));self.matVertexCounts[mat]+=sum(len(f)for f in faces);scale={'plaster':.32,'brick':.55,'ceramic':.51,'stone':.33,'tin':.36,'wood':.45,'cloth':.65,'glass':.32,'flat':.25}[PALETTE[mat][1]]
  for pts in faces:
   p=np.asarray(pts,dtype=float);n=np.cross(p[1]-p[0],p[2]-p[0]);n=n/np.linalg.norm(n)
   # stable dominant planar mapping; orientation matches wall direction
   axis=int(np.argmax(np.abs(n)));axes=((2,1),(0,2),(0,1))[axis]
   uv=p[:,axes]*scale
   # broad vertical weathered color anchored by metres and component shading
   vert=np.clip(.91+.045*np.sin(p[:,1]*.36+.5)+.035*np.cos(p[:,0]*.27+p[:,2]*.15),.78,1.03)*shade
   rgb=np.column_stack([vert,np.minimum(1,vert*.992),np.minimum(1,vert*.975)])
   group.append((p,n,uv,rgb))
   self.faces+=len(pts)-2
  self.components+=1
 def box(self,x0,y0,z0,x1,y1,z1,mat,tag='',shade=None):
  a,b,c=sorted((float(x0),float(x1))),sorted((float(y0),float(y1))),sorted((float(z0),float(z1)))
  if min(a[1]-a[0],b[1]-b[0],c[1]-c[0])<=.002:raise ValueError((tag,a,b,c))
  x0,x1=a;y0,y1=b;z0,z1=c
  q=[(x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1),(x0,y1,z0),(x1,y1,z0),(x1,y1,z1),(x0,y1,z1)]
  faces=[[q[i] for i in f] for f in [(0,1,2,3),(4,7,6,5),(0,4,5,1),(3,2,6,7),(0,3,7,4),(1,5,6,2)]]
  self.mesh(faces,mat,self.rng.uniform(.91,1.035)if shade is None else shade,tag)
  self.boxes.append(dict(lo=[x0,y0,z0],hi=[x1,y1,z1],material=mat,tag=tag))
 def prism(self,x0,x1,z0,z1,y,h,mat,tag):
  # Two sloping faces + end triangles, solid closed gabled roof; broad ridge
  zc=(z0+z1)/2
  q=[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1),(x0,y+h,zc),(x1,y+h,zc)]
  fs=[(0,1,2,3),(0,4,5,1),(3,2,5,4),(0,3,4),(1,5,2)]
  self.mesh([[q[i]for i in f]for f in fs],mat,.95,tag)
 def slant(self,x0,x1,z0,z1,y,delta,mat,tag):
  # Sloped canopy as positive-volume solid, y higher at z1.
  t=.10;q=[(x0,y,z0),(x1,y,z0),(x1,y+delta,z1),(x0,y+delta,z1),(x0,y+t,z0),(x1,y+t,z0),(x1,y+delta+t,z1),(x0,y+delta+t,z1)]
  fs=[(0,1,2,3),(4,7,6,5),(0,4,5,1),(3,2,6,7),(0,3,7,4),(1,5,6,2)]
  self.mesh([[q[i] for i in f]for f in fs],mat,.98,tag)
 def wb(self,side,c,u0,y0,d0,u1,y1,d1,mat,tag='',shade=None):
  # u always increasing in world; d increases toward interior.
  if side=='front': a=(u0,y0,c+d0);b=(u1,y1,c+d1)
  if side=='rear': a=(u0,y0,c-d0);b=(u1,y1,c-d1)
  if side=='left': a=(c+d0,y0,u0);b=(c+d1,y1,u1)
  if side=='right': a=(c-d0,y0,u0);b=(c-d1,y1,u1)
  self.box(*a,*b,mat,tag,shade)
 def guard(self,side,c,u,y,depth,tag):self.guards.append(dict(side=side,plane=c,u=u,y=y,minimumDepth=depth,tag=tag))
 def window(self,side,c,a,b,bot,top,frame,kind='window',glass='glass',shutter=False):
  W=self.wb;mid=(a+b)*.5;w=b-a;h=top-bot
  # Dark back plane is meaningfully recessed behind a fully open masonry hole.
  W(side,c,a+.03,bot+.03,.29,b-.03,top-.03,.35,glass if kind!='door-dark'else'void','pane-'+kind)
  for lo,hi in [(a,a+.075),(b-.075,b)]:
   W(side,c,lo,bot+.002,.08,hi,top-.002,.315,frame,'window-frame')
  for lo,hi in [(bot,bot+.07),(top-.07,top)]:
   W(side,c,a+.075,lo,.08,b-.075,hi,.315,frame,'window-frame')
  if kind in ('shop','window','door'):
   W(side,c,mid-.033,bot+.07,.12,mid+.033,top-.07,.315,frame,'mullion')
   if kind=='shop':
    for ta,tb in ((a+.075,mid-.033),(mid+.033,b-.075)):W(side,c,ta,bot+h*.69-.035,.12,tb,bot+h*.69+.035,.315,frame,'shop-transom')
  if kind=='window':
   W(side,c,a-.105,bot-.115,-.16,b+.105,bot-.018,.055,'mineral','individual-sill')
   W(side,c,a-.07,top+.018,-.075,b+.07,top+.085,.04,'mineral','individual-head')
  if shutter:
   # asymmetric non-blocking, folded shutter pair adjacent to opening, fixed
   W(side,c,a-.24,bot+.07,-.065,a-.025,top-.07,.035,'greentin','folded-shutter')
  self.guard(side,c,a+w*.28,bot+h*.38,.18,kind)
 def wall(self,side,c,u0,u1,y0,h,n,paint,frame,ground=False,arc=False,skip=(),variant=0):
  # Segment the actual wall into closed solids around real openings.
  if side in ('left','right'):n=max(1,n)
  a0=u0+.025; a1=u1-.025
  b=(a1-a0)/n; floor=h
  # choose varied aperture widths, offset off center by authored deterministic cadence
  apert=[]
  for j in range(n):
   if j in skip:continue
   x=a0+b*(j+.5)
   kind='shop'if ground and (j+variant)%3!=0 else 'door'if ground else 'window'
   w=b*(.63 if ground else (.47+.045*((j+variant)%3)))
   bot=y0+(.14 if ground else .89+(j%2)*.05)
   top=y0+min(floor-.45,(2.13 if kind=='door'else 2.32 if ground else 2.20))
   if top-bot<.7:continue
   apert.append((x-w/2,x+w/2,bot,top,kind,j))
  # full masonry at lower/upper common floor bands, subdivide each cell.
  for j in range(n):
   L=a0+j*b;R=a0+(j+1)*b;op=next((a for a in apert if a[5]==j),None)
   if op is None:
    self.wb(side,c,L,y0,0,R,y0+h,.32,paint,'wall-blank')
    continue
   a,d,bot,top,kind,_=op
   # Continuous opaque piers and lintels: precise positive volumes, no coincident facing surfaces.
   self.wb(side,c,L,y0,0,a,y0+h,.32,paint,'wall-pier')
   self.wb(side,c,d,y0,0,R,y0+h,.32,paint,'wall-pier')
   self.wb(side,c,a,y0,0,d,bot,.32,paint,'wall-base')
   self.wb(side,c,a,top,0,d,y0+h,.32,paint,'wall-lintel')
   self.window(side,c,a,d,bot,top,frame,kind,glass='warmglass'if(j+variant)%5==0 else'glass',shutter=not ground and(j+variant)%4==2)
  # broad masonry floor course (not fake window pattern)
  self.wb(side,c,u0,y0+.022,-.065,u1,y0+.18,.03,'mineral','floor-shadow-course')
 def balcony(self,side,c,a,b,y,depth=.95,mat='blackiron'):
  W=self.wb
  W(side,c,a-.08,y-.19,-depth,b+.08,y+.03,.02,'mineral','balcony-floor')
  W(side,c,a,y+.90,-depth,b,y+.99,-depth+.08,mat,'balcony-toprail')
  W(side,c,a,y+.43,-depth,b,y+.48,-depth+.055,mat,'balcony-midrail')
  for j in range(max(3,int((b-a)/.44)+1)):
   x=a+(b-a)*j/(max(3,int((b-a)/.44)+1)-1)
   W(side,c,x-.025,y+.03,-depth,x+.025,y+.93,-depth+.055,mat,'balcony-upright')
  for x in (a,b):
   W(side,c,x-.035,y+.90,-depth,x+.035,y+.98,-.04,mat,'balcony-side-return')
   W(side,c,x-.06,y-.44,-depth+.08,x+.06,y-.18,-.02,'darkstone','balcony-bracket')
 def roof(self,x,z,w,d,y,kind,mat,variant):
  self.box(x-.055,y-.22,z-.15,x+w+.055,y+.02,z+d+.15,'mineral','roof-bearing-cornice')
  if kind=='gable':
   self.prism(x-.055,x+w+.055,z-.24,z+d+.24,y+.03, .78+.10*(variant%3),mat,'gable-roof')
   self.box(x-.060,y+.04,z-.30,x+w+.060,y+.18,z-.20,mat,'eave-band')
   self.box(x-.060,y+.04,z+d+.20,x+w+.060,y+.18,z+d+.30,mat,'eave-band')
  else:
   self.box(x-.05,y+.025,z-.05,x+w+.05,y+.15,z+d+.05,mat,'roof-cover')
   for z0,z1 in ((z-.06,z+.12),(z+d-.12,z+d+.06)):
    self.box(x-.05,y+.15,z0,x+w+.05,y+.67,z1,'mineral','parapet')
    self.box(x-.060,y+.67,z0-.03,x+w+.060,y+.77,z1+.03,mat,'parapet-cap')
   for x0,x1 in ((x-.06,x+.12),(x+w-.12,x+w+.06)):
    self.box(x0,y+.15,z+.125,x1,y+.67,z+d-.125,'mineral','parapet-return')
   if kind in ('service','monitor'):
    a=x+w*.23;b=x+w*.58;z0=z+d*.37;z1=z+d*.71
    self.box(a,y+.15,z0,b,y+1.0,z1,'darkstone','roof-room')
    self.prism(a-.10,b+.10,z0-.1,z1+.1,y+1.0,.38,mat,'roof-room-cap')
    for j in range(3):
     u=a+(b-a)*(j+.5)/3;self.box(u-.13,y+.47,z0-.055,u+.13,y+.80,z0+.005,'blackiron','roof-room-louvre')
    if variant%2:
     self.box(x+w*.72,y+.16,z+d*.53,x+w*.85,y+1.19,z+d*.79,'rust','roof-vent-tower')
     self.box(x+w*.68,y+1.18,z+d*.50,x+w*.88,y+1.34,z+d*.82,mat,'roof-vent-cap')
 def block(self,x,z,w,d,y,n,paint,roofmat,variant=0,ground=False,balconies=True,roofkind='gable',rearpaint=None,frontgallery=False,left_exposed=True,right_exposed=True):
  # one independent occupied building local envelope; all views explicitly formed
  H=2.85;self.box(x-.045,y-.22,z-.12,x+w+.045,y,z+d+.12,'darkstone','ground-bearing-plinth')
  nf=max(2,round(w/2.4));ns=max(1,round(d/2.55));rearpaint=rearpaint or paint
  for k in range(n):
   yy=y+k*H
   if k:
    self.box(x+.035,yy-.16,z+.035,x+w-.035,yy-.02,z+d-.035,'darkstone','interstorey-bearing-slab')
   # front and rear independent physical articulation
   self.wall('front',z,x,x+w,yy,H,nf,paint,'darkwood'if variant%3==0 else'blackiron',ground and k==0,variant=variant+k)
   self.wall('rear',z+d,x,x+w,yy,H,nf,rearpaint,'blackiron',False,variant=variant+2*k+1)
   self.wall('left',x,z+.34,z+d-.34,yy,H,ns,rearpaint,'darkwood',False,skip=()if left_exposed is True or (left_exposed is not False and yy+.76>left_exposed) else tuple(range(ns)),variant=variant+k)
   self.wall('right',x+w,z+.34,z+d-.34,yy,H,ns,paint,'blackiron',False,skip=()if right_exposed is True or (right_exposed is not False and yy+.76>right_exposed) else tuple(range(ns)),variant=variant+k+2)
   if balconies and k>=1:
    # balconies are broad meaningful relief, staggered rather than every cell
    if (k+variant)%3!=0:
     a=x+w*(.12 if(k+variant)%2 else.48);b=min(x+w-.18,a+w*.40)
     self.balcony('front',z,a,b,yy+.69,depth=.92,mat='greentin')
    if (k+variant)%2==0:
     a=x+w*.12;b=x+w*.58;self.balcony('rear',z+d,a,b,yy+.64,depth=.78,mat='blackiron')
   if k==0 and ground:
    for j in range(nf):
     a=x+j*w/nf+.16;b=x+(j+1)*w/nf-.12
     if (j+variant)%2:
      self.slant(a,b,z-1.04,z+.04,yy+2.40,.22,'cloth'if variant%2==0 else'clothblue','shop-awning')
     else:self.box(a,yy+2.40,z-.42,b,yy+2.52,z+.03,'wood','shop-hood')
  # Four continuous corner masonry quoins close true wall intersections.
  # Their offset planes provide structural side/rear definition without coplanar fighting.
  for qx in ((x-.022,x+.355),(x+w-.355,x+w+.022)):
   for qz in ((z-.022,z+.372),(z+d-.372,z+d+.022)):
    self.box(qx[0],y-.012,qz[0],qx[1],y+n*H-.028,qz[1],rearpaint if variant%2 else paint,'continuous-structural-corner-quoin')
  self.roof(x,z,w,d,y+n*H,roofkind,roofmat,variant)
  # visible rainwater downpipe situated safely at side corner; one full-height feature
  px=x+w-.18; self.box(px-.055,y+.21,z+d+.08,px+.055,y+n*H-.07,z+d+.19,'rust'if variant%2==0 else'blackiron','rear-rainwater-downpipe')
 def roofmonitor(self,x,z,y,w,d):
  self.box(x,y,z,x+w,y+.9,z+d,'tin','monitor-structural-body')
  self.box(x+.10,y+.22,z-.04,x+w-.10,y+.74,z+.01,'void','monitor-louvre-dark-rear')
  for k in range(1,9):
   xx=x+w*k/9;self.box(xx-.035,y+.18,z-.10,xx+.035,y+.79,z+.035,'copper','monitor-vane')
  self.prism(x-.12,x+w+.12,z-.15,z+d+.15,y+.90,.28,'greentin','monitor-hood')
 def export(self):
  # One indexed mesh, one primitive per material. Component topology is retained
  # in generated shells, material batching avoids thousands of draw calls.
  raw=bytearray();bv=[];acc=[]
  def append(b,target=None):
   while len(raw)%4:raw.append(0)
   ix=len(bv);v={'buffer':0,'byteOffset':len(raw),'byteLength':len(b)}
   if target:v['target']=target
   bv.append(v);raw.extend(b);return ix
  def ac(arr,typ,ct,target=34962,ext=False,normalized=False):
   arr=np.asarray(arr);i=len(acc);v={'bufferView':append(arr.tobytes(order='C'),target),'componentType':ct,'count':len(arr),'type':typ}
   if normalized:v['normalized']=True
   if ext:v['min']=arr.min(axis=0).tolist();v['max']=arr.max(axis=0).tolist()
   acc.append(v);return i
  images=[];textures=[]
  for kind in TEXKINDS:
   images.append({'bufferView':append(TEX[kind]),'mimeType':'image/jpeg','name':'original-procedural-'+kind})
   textures.append({'source':len(images)-1,'sampler':0})
  mats=[];prims=[];gbounds=[]
  for mat,faces in sorted(self.parts.items()):
   color,kind,metal,rough=PALETTE[mat]
   mats.append({'name':mat,'pbrMetallicRoughness':{'baseColorFactor':[lin(c)for c in color]+[1.], 'baseColorTexture':{'index':TEXKINDS.index(kind)},'metallicFactor':metal,'roughnessFactor':rough},'doubleSided':False})
   p=[];n=[];t=[];col=[];ix=[]
   for pts,norm,uv,rgb in faces:
    offset=len(p);p.extend(pts);n.extend([norm]*len(pts));t.extend(uv);col.extend(np.clip(rgb,.55,1))
    for k in range(1,len(pts)-1):ix.extend((offset,offset+k,offset+k+1))
   p=np.array(p,dtype='<f4');gbounds.append(p)
   a={'POSITION':ac(p,'VEC3',5126,ext=True),'NORMAL':ac(np.array(n,dtype='<f4'),'VEC3',5126),'TEXCOORD_0':ac(np.array(t,dtype='<f4'),'VEC2',5126),'COLOR_0':ac(np.round(np.array(col)*255).astype('u1'),'VEC3',5121,normalized=True)}
   it='<u2'if len(p)<65536 else'<u4';ia=ac(np.array(ix,dtype=it),'SCALAR',5123 if it=='<u2' else 5125,34963)
   prims.append({'attributes':a,'indices':ia,'material':len(mats)-1,'mode':4})
  g={'asset':{'version':'2.0','generator':'Independent complete facade design bank 1'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':self.name}],'meshes':[{'name':self.name,'primitives':prims}],'materials':mats,'images':images,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'bufferViews':bv,'accessors':acc,'buffers':[{'byteLength':len(raw)}]}
  jb=json.dumps(g,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4)
  raw+=b'\0'*((-len(raw))%4)
  p=OUT/(self.name+'.glb');blob=struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(raw))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(raw),b'BIN\0')+raw;p.write_bytes(blob)
  bounds=np.concatenate(gbounds)
  return dict(file=p.name,bytes=len(blob),sha256=hashlib.sha256(blob).hexdigest(),triangles=self.faces,components=self.components,materialCount=len(mats),bounds=[bounds.min(0).tolist(),bounds.max(0).tolist()],guards=self.guards,boxes=self.boxes,componentDatums=self.componentDatums)
def hatless():
 m=Model('stepped-gorge-side-dwellings-with-rooftop-walks',12301)
 # Independently shaped terrace steps, actual rear windows and side return volumes.
 x=0
 for i,(w,d,n,y,color,roof)in enumerate([(6.4,5.6,2,0,'clay','greentin'),(7.1,6.1,3,.66,'lime','rust'),(5.6,5.5,4,1.32,'jade','tin'),(6.3,6.5,4,2.40,'ochre','greentin')]):
  z=(i%2)*.46; m.block(x,z,w,d,y,n,color,roof,i,False,True,'service'if i%2 else'flat',rearpaint=('lime','jade','clay','sage')[i],left_exposed=(True,6.48,10.,13.5)[i],right_exposed=(10.,13.5,14.6,True)[i])
  x+=w+.14
 # visual material-bearing steps independent of route upon roofs
 for i in range(5):
  m.box(.0+i*.7,-.15,.0-1.5-i*.015,.7+i*.7,.12+i*.11,-.27,'mineral','terrace-static-bearing')
 return m
def switches():
 m=Model('stacked-radio-dwellings-and-service-front-return-bank',4313)
 for i,(x,z,w,d,n,y,c,r) in enumerate([(0,.2,7.2,5.9,4,0,'blue','greentin'),(7.35,.0,6.4,6.9,5,.3,'ochre','tin'),(13.90,.60,5.8,5.95,3,0,'jade','rust')]):
  m.block(x,z,w,d,y,n,c,r,i+1,True,True,'service',rearpaint=('sage','cream','blue')[i],left_exposed=(True,12.18,15.32)[i],right_exposed=(15.32,9.33,True)[i])
 # industrial broad horizontal service trim, roof monitor bank independent of original.
 m.roofmonitor(11.48,1.55,14.70,1.74,1.68)
 return m
def winding():
 m=Model('four-tier-copper-workshop-court-and-recessed-gallery-envelope',6168)
 # Main block, not repeated residences: gallery front is set back from continuous
 # metal exterior floor edges and dark truss legs.
 x=0;z=2.05;w=20.8;d=5.7;n=4;H=3.08
 m.box(-.18,-.28,0,w+.18,0,z+d+.2,'darkstone','plinth')
 for k in range(n):
  y=k*H;c='blue'if k%2 else 'jade'
  m.wall('front',z,x,x+w,y,H,7,c,'blackiron',ground=True,variant=k)
  m.wall('rear',z+d,x,x+w,y,H,7,'enamel'if k%2 else'sage','blackiron',variant=k+1)
  m.wall('left',x,z+.34,z+d-.34,y,H,2,c,'copper',False,variant=k)
  m.wall('right',x+w,z+.34,z+d-.34,y,H,2,'blue','blackiron',False,variant=k+1)
  m.box(x-.13,y-.16,.10,x+w+.13,y+.035,z+d-.05,'darkstone','gallery-slab')
  m.box(x-.17,y+.04,.02,x+w+.17,y+.22,.20,'rust','gallery-edge')
  for j in range(8):
   a=x+w*j/7
   m.box(a-.12,y+.04,.20,a+.12,y+H-.26,.43,'blackiron','continuous-structural-column')
  if k:
   m.balcony('front',.20,x+.14,x+w-.14,y+.12,depth=.16,mat='copper')
  # wide continuous dark fascia below each next floor, strong storey contrast
  m.box(x-.10,y+H-.26,.20,x+w+.10,y+H-.08,.40,'rust','continuous-upper-fascia')
 for qx in ((x-.020,x+.355),(x+w-.355,x+w+.020)):
  for qz in ((z-.020,z+.375),(z+d-.375,z+d+.020)):
   m.box(qx[0],-.012,qz[0],qx[1],n*H-.028,qz[1],'blue','continuous-workshop-corner-quoin')
 m.roof(x,.07,w,d+z-.07,n*H,'flat','tin',3)
 for a,span in [(2.3,3.0),(8.4,3.9),(15.2,2.6)]:m.roofmonitor(a,3.05,n*H+.15,span,1.8)
 return m
def turnout():
 m=Model('staggered-railside-bakery-and-upper-home-frontage',1907)
 for i,(x,z,w,d,n,y,c,r) in enumerate([(0,.1,6.0,6.2,3,0,'ochre','redtile'),(6.15,.3,6.8,5.4,2,0,'clay','greentin'),(13.10,0.,5.7,6.65,4,0,'lime','tin'),(18.95,.5,4.9,5.8,2,.17,'sage','rust')]):
  m.block(x,z,w,d,y,n,c,r,i+4,True,True,'gable'if i!=2 else'service',rearpaint=('clay','ochre','sage','lime')[i],left_exposed=(True,9.55,6.80,12.18)[i],right_exposed=(6.8,12.18,6.95,True)[i])
  if i in (0,2):
   m.box(x+w*.70,y+n*2.85+.27,z+d*.58,x+w*.81,y+n*2.85+1.47,z+d*.75,'oxblood','roof-flue')
   m.box(x+w*.68,y+n*2.85+1.47,z+d*.55,x+w*.83,y+n*2.85+1.60,z+d*.78,'darkstone','flue-cap')
 return m
def doorstock():
 m=Model('two-tier-hanging-craft-facade-gallery-and-return-wings',4277)
 x=0;z=1.55
 # Two wings, deep cantilever gallery, varied pitched roofs, lower rear walls.
 for i,(x0,w,d,n,y,c,r)in enumerate([(0,7.4,5.3,3,0,'jade','greentin'),(7.57,6.6,5.8,2,.16,'lime','rust'),(14.33,7.8,5.4,3,.25,'oxblood','tin')]):
  m.block(x0,z+(i%2)*.35,w,d,y,n,c,r,i+2,True,False,'service'if i==0 else'gable',rearpaint=('sage','clay','blue')[i],left_exposed=(True,9.33,6.98)[i],right_exposed=(6.98,9.80,True)[i])
  for k in range(1,n):
   yy=y+k*2.85
   # source-neutral gallery remains physically supported with clear front aperture.
   zz=z+(i%2)*.35
   m.box(x0-.1,yy-.14,zz-1.20,x0+w+.1,yy+.05,zz+.02,'wood','hanging-gallery-deck')
   m.balcony('front',zz-1.14,x0+.12,x0+w-.12,yy+.08,depth=.15,mat='greentin')
   for j in range(3):
    a=x0+(j+.20)*(w-.20)/3
    m.box(a-.07,yy-1.18,zz-.03,a+.07,yy-.15,zz+.17,'darkwood','gallery-bearing-side-post')
    m.box(a-.075,yy-.50,zz-1.11,a+.075,yy-.14,zz-.04,'mineral','gallery-corbel')
 return m
if __name__=='__main__':
 rows=[]
 for fn in (hatless,switches,winding,turnout,doorstock):
  m=fn();r=m.export();rows.append(r);print(r['file'],r['triangles'],r['bytes'],flush=True)
 (BASE/'component-and-aperture-datums.json').write_text(json.dumps(rows,separators=(',',':'))+'\n')
 # concise public inventory separate from per-component diagnostic.
 (BASE/'model-inventory.json').write_text(json.dumps([{k:v for k,v in r.items()if k not in('boxes','guards','componentDatums')}for r in rows],indent=2)+'\n')
