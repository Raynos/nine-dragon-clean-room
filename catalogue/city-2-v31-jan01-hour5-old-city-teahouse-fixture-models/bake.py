"""Original generic traditional tea-room fixture PBR models; no game source inputs."""
from pathlib import Path
import json,math,struct,hashlib,io,random
import numpy as np
from PIL import Image
B=Path(__file__).resolve().parent;OUT=B/'models';OUT.mkdir(exist_ok=True);RNG=np.random.default_rng(812)
N=256
def texture(kind,base):
 y,x=np.mgrid[0:N,0:N].astype(float);x/=N;y/=N;r=np.random.default_rng(sum(ord(c)for c in kind)+927);n=r.normal(0,1,(N,N));height=n*.025
 if kind=='wood':
  def field(w,h):
   g=(r.random((h,w))*255).astype('uint8');return np.asarray(Image.fromarray(g).resize((N,N),Image.Resampling.BICUBIC)).astype(float)/255
  warp=field(6,9);phase=x*18 + warp*.59+.17*np.sin(y*6+x*5)
  ring=np.power(.5+.5*np.sin(phase*2*np.pi),4);fiber=field(128,9)-.5;coarse=field(41,5)-.5;patina=field(8,11)
  height=.11*ring+.10*fiber+.07*coarse+.022*n
  value=.93-.095*ring+.105*fiber+.25*coarse+.105*(patina-.5)+.013*n
  # muted pores and sparse long abrasions, not evenly repeated stripes
  scratches=np.clip((field(110,3)-.86)*4,0,1)*np.clip((field(8,32)-.45)*1.8,0,1)
  value+=.11*scratches
 elif kind=='burlap':
  warp=np.sin(x*N*.31*2*np.pi);weft=np.sin(y*N*.31*2*np.pi);height=.18*warp+.17*weft+.06*warp*weft+.035*n;value=.85+.065*warp+.055*weft+.025*n
 elif kind=='paper':
  height=.018*n;value=.94+.018*n+.025*np.sin(x*12+y*13)
 elif kind=='enamel':
  spots=(np.sin(x*67+3*np.sin(y*13))+np.cos(y*71+x*19))>1.88;height=.018*n+spots*.12;value=.96+.018*n-spots*.21
 elif kind=='metal':
  height=.025*np.sin(x*1430)+.012*n;value=.94+.035*np.sin(x*1430)+.022*n
 elif kind=='rice':
  sx=np.sin(x*N*.27*2*np.pi);sy=np.sin(y*N*.21*2*np.pi);height=.15*sx*sy+.035*n;value=.9+.08*sx*sy+.025*n
 elif kind=='fruit':
  height=.025*np.sin(x*330)*np.cos(y*280)+.017*n;value=.97+.031*np.sin(x*330)*np.cos(y*280)+.018*n
 elif kind=='glass':
  height=.01*n;value=.98+.008*n
 else:
  height=.02*n;value=.95+.035*n
 rgb=np.clip(np.asarray(base)[None,None,:]*value[...,None],0,1);dy,dx=np.gradient(height);nx=-dx*1.5;ny=-dy*1.5;nn=np.stack([nx,ny,np.ones_like(nx)],axis=-1);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)
 def png(arr):
  f=io.BytesIO();Image.fromarray(np.clip(np.rint(arr*255),0,255).astype('u1')).save(f,format='PNG',optimize=True);return f.getvalue()
 return png(rgb),png(nn*.5+.5)
Mats={}
def mat(name,base,kind='paper',rough=.75,metal=0.,tex=True):
 Mats[name]={'base':base,'rough':rough,'metal':metal,'textures':texture(kind,base) if tex else None}

class Mesh:
 def __init__(self):self.parts={}
 def tri(self,m,a,b,c,normal=None,uv=None):
  a,b,c=map(lambda x:np.asarray(x,dtype=float),(a,b,c));n=np.cross(b-a,c-a);area=np.linalg.norm(n)
  if area<1e-10:return
  n/=area
  if normal is not None:
   desired=np.asarray(normal,dtype=float)
   if desired.ndim==1:
    if np.dot(n,desired)<0:b,c=c,b;n=-n
    norms=[n,n,n]
   else:
    if np.dot(n,desired.mean(axis=0))<0:b,c=c,b;desired=desired[[0,2,1]]
    norms=desired
  else:norms=[n,n,n]
  vs=np.stack([a,b,c])
  if uv is None:
   axis=int(np.argmax(np.abs(n)));uv=vs[:,[i for i in range(3)if i!=axis]]*np.array([1.7,1.7])
  else:uv=np.asarray(uv,dtype=float)
  q=self.parts.setdefault(m,[[],[],[]]);q[0].extend(vs.tolist());q[1].extend(np.asarray(norms).tolist());q[2].extend(uv.tolist())
 def quad(self,m,a,b,c,d,normal=None):self.tri(m,a,b,c,normal);self.tri(m,a,c,d,normal)
 def box(self,m,lo,hi,bevel=.018):
  lo=np.array(lo,dtype=float);hi=np.array(hi,dtype=float);assert np.all(hi>lo),(lo,hi)
  x0,y0,z0=lo;x1,y1,z1=hi;v=min(bevel,*((hi-lo)*.22))
  # Closed bevelled chamfered rectangular prism; top/bottom bevel ring and 8 vertical faces.
  def ring(y,be):
   b=max(v-be,1e-6);return np.array([(x0+be+b,y,z0+be),(x1-be-b,y,z0+be),(x1-be,y,z0+be+b),(x1-be,y,z1-be-b),(x1-be-b,y,z1-be),(x0+be+b,y,z1-be),(x0+be,y,z1-be-b),(x0+be,y,z0+be+b)])
  rr=[ring(y0,v*.62),ring(y0+v,0),ring(y1-v,0),ring(y1,v*.62)]
  for k in range(3):
   for j in range(8):
    a,b,c,d=rr[k][j],rr[k][(j+1)%8],rr[k+1][(j+1)%8],rr[k+1][j];ctr=(a+b+c+d)*.25;ex=ctr-(lo+hi)*.5
    self.quad(m,a,b,c,d,ex)
  self.triangulate_ring(m,rr[0],(0,-1,0));self.triangulate_ring(m,rr[-1],(0,1,0))
 def triangulate_ring(self,m,ring,n):
  ctr=ring.mean(axis=0)
  for j in range(len(ring)):self.tri(m,ctr,ring[j],ring[(j+1)%len(ring)],n)
 def lathe(self,m,x,z,profile,N=20,jitter=0,seed=0,ellipse=1.):
  rings=[];rr=random.Random(seed);phase=rr.random()*6.28
  for k,(y,r) in enumerate(profile):
   r=max(.0004,r);row=[]
   for j in range(N):
    a=2*math.pi*j/N;vv=r*(1+jitter*(.6*math.sin(a*5+phase+k*.6)+.4*math.sin(a*8-phase+k*.5)))
    row.append(np.array([x+vv*math.cos(a),y,z+vv*ellipse*math.sin(a)]))
   rings.append(np.array(row))
  for k in range(len(rings)-1):
   r0,r1=rings[k:k+2];dy=profile[k+1][0]-profile[k][0];dr=profile[k+1][1]-profile[k][1];height=profile[-1][0]-profile[0][0]
   for j in range(N):
    j2=(j+1)%N;a,b,c,d=r0[j],r0[j2],r1[j2],r1[j]
    theta=math.pi*2*(j+.5)/N;nn=np.array([math.cos(theta)*dy,-dr,math.sin(theta)*dy]);nn=nn/max(1e-9,np.linalg.norm(nn))
    # Correct analytic radial profile normal per vertex; flat caps remain independent.
    def radial(vertex,center_y):
     radial=np.array([(vertex[0]-x),0,(vertex[2]-z)/max(ellipse,.01)**2]);radial/=max(np.linalg.norm(radial),1e-9);n=radial*dy+np.array([0,-dr,0]);return n/max(np.linalg.norm(n),1e-9)
    na,nb,nc,nd=(radial(v,0)for v in [a,b,c,d]);self.tri(m,a,b,c,[na,nb,nc]);self.tri(m,a,c,d,[na,nc,nd])
  self.triangulate_ring(m,rings[0],(0,-1,0));self.triangulate_ring(m,rings[-1],(0,1,0))
 def blob(self,m,x,y,z,rx,ry,rz,seed=0,N=12):
  # Organic all-sides fruit/sack silhouette, subtle rib/lenticular variation.
  prof=[(y+ry*math.cos(math.pi*(1-k/7)), max(.001,rx*math.sin(math.pi*k/7)))for k in range(8)]
  self.lathe(m,x,z,prof,N,.05,seed,rz/rx)
 def rod(self,m,a,b,r,N=12):
  a,b=np.array(a),np.array(b);v=b-a;L=np.linalg.norm(v);assert L>0;d=v/L;up=np.array([0,1,0]);t=np.cross(d,up)
  if np.linalg.norm(t)<.01:t=np.cross(d,np.array([1,0,0]))
  t=t/np.linalg.norm(t);s=np.cross(d,t);ring=lambda c:[c+r*(math.cos(2*math.pi*i/N)*t+math.sin(2*math.pi*i/N)*s)for i in range(N)]
  A,B=np.asarray(ring(a)),np.asarray(ring(b))
  for j in range(N):
   j2=(j+1)%N;self.quad(m,A[j],A[j2],B[j2],B[j],(A[j]+A[j2]+B[j]+B[j2])*.25-(a+b)*.5)
  self.triangulate_ring(m,A,-d);self.triangulate_ring(m,B,d)
 def export(self,file,desc):
  buf=bytearray();views=[];acc=[];materials=[];images=[];textures=[];mins=[];maxs=[];prims=[]
  def add(b,target=None):
   while len(buf)%4:buf.append(0)
   offset=len(buf);buf.extend(b);q={'buffer':0,'byteOffset':offset,'byteLength':len(b)}
   if target:q['target']=target
   views.append(q);return len(views)-1
  def arr(a,kind):
   a=np.asarray(a,dtype='<f4');k={'bufferView':add(a.tobytes(),34962),'componentType':5126,'count':len(a),'type':kind}
   if kind=='VEC3':k.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
   acc.append(k);return len(acc)-1
  for m,(P,Nm,UV) in self.parts.items():
   pa=np.array(P,dtype=np.float32);mins.append(pa.min(axis=0));maxs.append(pa.max(axis=0));mi=Mats[m];pbr={'baseColorFactor':[1,1,1,1] if mi['textures'] else list(mi['base'])+[1],'metallicFactor':mi['metal'],'roughnessFactor':mi['rough']};mm={'name':m,'pbrMetallicRoughness':pbr}
   if mi['textures']:
    for i,png in enumerate(mi['textures']):
     images.append({'bufferView':add(png),'mimeType':'image/png'});textures.append({'source':len(images)-1,'sampler':0})
     if i==0:pbr['baseColorTexture']={'index':len(textures)-1}
     else:mm['normalTexture']={'index':len(textures)-1,'scale':.58}
   materials.append(mm)
   V=np.concatenate((np.asarray(P,dtype='<f4'),np.asarray(Nm,dtype='<f4'),np.asarray(UV,dtype='<f4')),axis=1);unique,inverse=np.unique(V,axis=0,return_inverse=True)
   inds=np.asarray(inverse,dtype='<u2'if len(unique)<65536 else '<u4');acc.append({'bufferView':add(inds.tobytes(),34963),'componentType':5123 if inds.dtype.itemsize==2 else 5125,'count':len(inds),'type':'SCALAR','min':[int(inds.min())],'max':[int(inds.max())]});ii=len(acc)-1
   prims.append({'attributes':{'POSITION':arr(unique[:,:3],'VEC3'),'NORMAL':arr(unique[:,3:6],'VEC3'),'TEXCOORD_0':arr(unique[:,6:],'VEC2')},'indices':ii,'material':len(materials)-1,'mode':4})
  lo=np.min(mins,axis=0);hi=np.max(maxs,axis=0)
  d={'asset':{'version':'2.0','generator':'Original traditional tea-room furnishing kit'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':desc}],'meshes':[{'name':desc,'primitives':prims}],'materials':materials,'images':images,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'buffers':[{'byteLength':len(buf)}],'bufferViews':views,'accessors':acc}
  js=json.dumps(d,separators=(',',':')).encode();js+=b' '*((-len(js))%4);buf.extend(b'\0'*((-len(buf))%4));raw=struct.pack('<III',0x46546c67,2,12+8+len(js)+8+len(buf))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(buf),0x004e4942)+buf;file.write_bytes(raw)
  return dict(file=file.name,sha256=hashlib.sha256(raw).hexdigest(),triangles=sum(len(p[0])//3 for p in self.parts.values()),materials=len(materials),localBounds=[lo.tolist(),hi.tolist()],bytes=len(raw))

# New original generic fixture material palette. Warm aged wood, glossy porcelain,
# muted brass, lacquer, cream paper and woven silk. No source images.
mat('aged_elm',(.31,.19,.115),'wood',.64)
mat('worn_elm_top',(.42,.30,.19),'wood',.78)
mat('dark_lacquer',(.19,.095,.055),'wood',.56)
mat('deep_cavity',(.065,.042,.028),'paper',.86,0,False)
mat('jade_glaze',(.245,.42,.32),'glass',.25)
mat('cream_porcelain',(.74,.69,.58),'enamel',.27)
mat('blue_porcelain',(.19,.32,.47),'glass',.25)
mat('red_tea_tin',(.49,.15,.085),'enamel',.57,.18)
mat('green_tea_tin',(.20,.30,.15),'enamel',.55,.15)
mat('waxed_tea_tin',(.67,.49,.29),'metal',.46,.40)
mat('brass_knob',(.54,.40,.18),'metal',.48,.58)
mat('ink_label',(.21,.16,.105),'paper',.88)
mat('fiber_label',(.72,.62,.44),'paper',.88)
mat('silk_backing',(.44,.31,.18),'burlap',.9)
mat('scroll_wood',(.21,.12,.065),'wood',.63)
# Original ink-style mountainous landscape artwork, all analytic shapes/no image input.
def scroll_texture():
 from PIL import Image,ImageDraw,ImageFilter
 W,H=256,512; p=Image.new('RGB',(W,H),(214,198,167));d=ImageDraw.Draw(p)
 rng=random.Random(944)
 for _ in range(3500):
  x=rng.randrange(W);y=rng.randrange(H); shade=rng.randrange(-13,14); col=tuple(max(0,min(255,c+shade)) for c in (214,198,167));d.point((x,y),fill=col)
 # traditional restrained black ink wash, mountain peaks soften with distance
 for shift,base,color in [(0,190,(160,151,130)),(13,263,(128,125,110)),(-8,330,(99,104,92)),(7,398,(72,83,72))]:
  pts=[(0,H)]+[(x,base+26*math.sin((x+shift)/21)+15*math.sin((x+shift)/7.2)+12*math.sin((x+shift)/45)) for x in range(0,W+4,4)]+[(W,H)]
  d.polygon(pts,fill=color)
 # river mist breaks foreground
 d.polygon([(0,412),(55,397),(135,414),(207,393),(256,410),(256,438),(160,431),(50,445),(0,437)],fill=(183,174,148))
 # sparse pine ink strokes
 for x,y,h in [(35,443,72),(57,454,52),(201,420,62),(222,434,55)]:
  d.line((x,y,x+3,y-h),fill=(49,60,51),width=2)
  for k in range(6):
   py=y-h+k*h/7
   length=11+k*2
   d.line((x,py,x-length,py+6),fill=(61,72,60),width=2)
   d.line((x,py,x+length,py+5),fill=(61,72,60),width=2)
 # tiny non-letter red seal as a simple abstract stamp
 d.rectangle((211,455,232,477),outline=(141,63,48),width=2);d.rectangle((215,459,228,473),outline=(141,63,48),width=1)
 f=io.BytesIO();p.save(f,format='PNG',optimize=True)
 f2=io.BytesIO();Image.new('RGB',(W,H),(128,128,255)).save(f2,format='PNG',optimize=True)
 return f.getvalue(),f2.getvalue()
Mats['ink_landscape_paper']={'base':(.8,.72,.54),'rough':.91,'metal':0.,'textures':scroll_texture()}
def framed_panel(s,material,x0,y0,x1,y1,z,gap=.018,th=.018):
 s.box('dark_lacquer',[x0,y0,z-th],[x1,y1,z],.008)
 s.box(material,[x0+gap,y0+gap,z],[x1-gap,y1-gap,z+th*.40],.006)
 # carved abstract simple rectangular decorative rails; no false lettering
 for x in [x0+gap*1.36,x1-gap*1.36]:s.box('aged_elm',[x-.006,y0+gap,z+th*.40],[x+.006,y1-gap,z+th*.62],.003)
 for y in [y0+gap*1.36,y1-gap*1.36]:s.box('aged_elm',[x0+gap,y-.006,z+th*.40],[x1-gap,y+.006,z+th*.62],.003)
def service_counter():
 w,d,h=1.70,.55,1.02;s=Mesh()
 s.box('dark_lacquer',[-.83,.0,-.254],[.83,.085,.254],.010)
 s.box('aged_elm',[-.80,.085,-.247],[.80,.958,.224],.012)
 # four raised traditional joinery doors and small upper drawers, recessed feet
 for i in range(4):
  left=-.762+i*.384;right=left+.355
  framed_panel(s,'aged_elm',left,.18,right,.71,.232,.022,.025)
  s.rod('brass_knob',[right-.065,.43,.247],[right-.065,.43,.267],.021,16)
  s.box('dark_lacquer',[left,.753,.226],[right,.918,.249],.006)
  s.box('aged_elm',[left+.012,.765,.249],[right-.012,.907,.255],.004)
  s.rod('brass_knob',[left+.177,.838,.255],[left+.177,.838,.271],.016,14)
 # actual clear upper table remains at original 1.02m height, no duplicating existing tea accessories
 s.box('worn_elm_top',[-w/2,.954,-d/2],[w/2,h,d/2],.018)
 for y in [.10,.143,.925]:s.box('dark_lacquer',[-.818,y-.012,.217],[.818,y+.012,.247],.006)
 return s
def tea_shelf():
 w,d,h=2.3332,.36,2.10;s=Mesh()
 s.box('dark_lacquer',[-w/2,.0,-d/2],[w/2,.07,d/2],.008)
 s.box('aged_elm',[-w/2,.07,-.18],[w/2,2.046,-.146],.006)
 # 3 broad vertical bays, 5 shelves, stepped ornamental crown rail
 for k in range(4):
  x=-w/2+k*w/3;lo=x-.028 if k not in [0,3] else x if k==0 else x-.04; hi=x+.028 if k not in [0,3] else x+.04 if k==0 else x
  s.box('dark_lacquer',[lo,.07,-.146],[hi,2.055,.17],.007)
 for y in [.11,.49,.87,1.25,1.63,2.012]:
  s.box('worn_elm_top',[-w/2+.035,y,-.143],[w/2-.035,y+.035,.169],.006)
  s.box('dark_lacquer',[-w/2+.035,y,.144],[w/2-.035,y+.049,.178],.004)
 s.box('dark_lacquer',[-w/2,2.05,-d/2],[w/2,h,d/2],.011)
 rng=random.Random(722)
 # deliberately irregular object heights and material groupings; one shelf assembly, not counted as props
 pal=['cream_porcelain','jade_glaze','blue_porcelain','red_tea_tin','green_tea_tin','waxed_tea_tin']
 for k in range(5):
  y=[.15,.53,.91,1.29,1.67][k]
  for band in range(3):
   x0=-w/2+band*w/3+.08
   # 3 to 5 jars in a row, real cylinder silhouettes and shadow at shelf floor
   nums=3 if (band+k)%3==0 else 4
   for j in range(nums):
    x=x0+(j+.5)*((w/3-.15)/nums)+(rng.random()-.5)*.022
    z=.019+(rng.random()-.5)*.045
    r=.047+rng.random()*.019;H=.12+rng.random()*.081
    label=pal[(band+k+j//2)%len(pal)]
    if label.endswith('porcelain') or label=='jade_glaze':
     prof=[(y,.75*r),(y+.012,.86*r),(y+H*.28,r),(y+H*.68,r*.98),(y+H*.88,r*.64),(y+H,r*.61)]
     s.lathe(label,x,z,prof,18,.012,12+j)
     s.lathe('cream_porcelain',x,z,[(y+H,.73*r),(y+H+.013,.74*r),(y+H+.023,.32*r)],16)
    else:
     s.lathe(label,x,z,[(y,r*.90),(y+.007,r),(y+H-.006,r),(y+H,r*.96)],20)
     s.lathe('waxed_tea_tin',x,z,[(y+H,.99*r),(y+H+.01,1.02*r),(y+H+.014,.96*r)],20)
     s.box('fiber_label',[x-r*.47,y+H*.24,z+r*.87],[x+r*.47,y+H*.64,z+r*.96],.004)
     for row in range(3):
      yy=y+H*(.32+row*.05);s.box('ink_label',[x-r*.30,yy,z+r*.96],[x+r*.27,yy+.004,z+r*.985],.0008)
 return s
def table():
 w=.9;d=.898;h=.75;s=Mesh()
 s.box('worn_elm_top',[-w/2,.687,-d/2],[w/2,h,d/2],.026)
 # narrow plank seams without altering top walking/stand plane. Source tops remain completely clear.
 for x in [-.28,-.093,.093,.28]:s.box('dark_lacquer',[x-.001,.747,-.432],[x+.001,.749,.432],.0004)
 for x in [-.34,.34]:
  for z in [-.34,.34]:
   s.lathe('aged_elm',x,z,[(0,.045),(.045,.045),(.09,.037),(.18,.040),(.39,.032),(.59,.042),(.685,.057)],16)
 for z in [-.342,.342]:s.box('dark_lacquer',[-.372,.575,z-.024],[.372,.691,z+.024],.010)
 for x in [-.342,.342]:s.box('dark_lacquer',[x-.024,.575,-.372],[x+.024,.691,.372],.010)
 # trestle cross-members and joinery inside original bound
 for z in [-.342,.342]:s.box('aged_elm',[-.351,.15,z-.02],[.351,.193,z+.02],.009)
 for x in [-.342,.342]:s.box('aged_elm',[x-.020,.14,-.351],[x+.020,.184,.351],.009)
 return s
def stool():
 s=Mesh();w=.35;h=.45
 s.box('worn_elm_top',[-.175,.394,-.175],[.175,h,.175],.022)
 for x in [-.115,.115]:
  for z in [-.115,.115]:
   s.lathe('aged_elm',x,z,[(0,.032),(.055,.025),(.16,.021),(.27,.026),(.39,.039)],14)
 for z in [-.115,.115]:s.box('dark_lacquer',[-.14,.287,z-.016],[.14,.393,z+.016],.007)
 for x in [-.115,.115]:s.box('dark_lacquer',[x-.016,.287,-.14],[x+.016,.393,.14],.007)
 for z in [-.115,.115]:s.rod('aged_elm',[-.13,.136,z],[.13,.136,z],.016,10)
 for x in [-.115,.115]:s.rod('aged_elm',[x,.145,-.13],[x,.145,.13],.016,10)
 return s
def hanging_scroll():
 s=Mesh();w=.46;h=1.30;d=.06
 s.box('silk_backing',[-.214,.037,-.013],[.214,1.263,.002],.003)
 # single front plane in local normalized UV plus closed back/side slab
 s.box('fiber_label',[-.176,.118,.002],[.176,1.176,.009],.002)
 a=[-.176,.118,.0095];b=[.176,.118,.0095];c=[.176,1.176,.0095];e=[-.176,1.176,.0095]
 s.tri('ink_landscape_paper',a,b,c,[0,0,1],[[0,1],[1,1],[1,0]])
 s.tri('ink_landscape_paper',a,c,e,[0,0,1],[[0,1],[1,0],[0,0]])
 # true wood mounting pin and scroll roller, full declared width and axis +Z v.
 s.rod('scroll_wood',[-w/2,.030,0],[w/2,.030,0],.0175,16)
 s.rod('scroll_wood',[-w/2,1.27,0],[w/2,1.27,0],.0175,16)
 return s
def main():
 art=[('traditional-tea-serving-counter.glb','Traditional tea serving counter',service_counter),('ceramic-tea-storage-shelf.glb','Ceramic tea storage cabinet',tea_shelf),('aged-elm-square-table.glb','Old elm square tea table',table),('joinered-old-wood-tea-stool.glb','Joinered old wood tea stool',stool),('ink-landscape-hanging-scroll.glb','Original ink landscape hanging scroll',hanging_scroll)]
 dims=[(1.7,.55,1.02),(2.3332,.36,2.10),(.9,.9,.75),(.35,.35,.45),(.46,.06,1.3)]
 out=[]
 for (file,name,fn),(w,d,h) in zip(art,dims):
  s=fn();pf=OUT/file;r=s.export(pf,name);lo,hi=np.array(r['localBounds']); ex=np.array([w/2,h,d/2]); mn=np.array([-w/2,0,-d/2])
  assert np.all(lo>=mn-1e-5) and np.all(hi<=ex+1e-5),(file,lo,hi,mn,ex)
  r['nominalLocalDimensionsMetres']=[w,d,h];out.append(r)
  print(file,r['triangles'],r['bytes'],r['localBounds'])
 (B/'material-model-manifest.json').write_text(json.dumps({'scope':'Five original standard local tea room furnishing model families, no source placement or user data. Five distinct actual GLBs, repeated use not counted as unique. Source fit and gameplay separate.','models':out},indent=2)+'\n')
if __name__=='__main__':main()
