"""Standalone civil/environment art experiments in local metres. All shapes, dimensions, colour and textures are newly designed here; no project imports, scene positions, identity tags or external models."""
from pathlib import Path
import math,json,hashlib,struct,io,random
import numpy as np
from PIL import Image
OUT=Path(__file__).parent/'models';OUT.mkdir(exist_ok=True)
COL={}
def smooth(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def noise(x,y,f,seed,stretch=1.):
 u=x*f;v=y*f*stretch;i=np.floor(u).astype(int);j=np.floor(v).astype(int);a=smooth(0,1,u-i);b=smooth(0,1,v-j)
 def h(p,q):z=np.sin((p+13.17*seed)*127.1+(q-7.42*seed)*311.7)*43758.5453;return z-np.floor(z)
 return (1-b)*((1-a)*h(i,j)+a*h(i+1,j))+b*((1-a)*h(i,j+1)+a*h(i+1,j+1))
def png(img):f=io.BytesIO();Image.fromarray(np.rint(np.clip(img,0,1)*255).astype('u1')).save(f,'PNG',optimize=True);return f.getvalue()
def material(name,base,kind,rough=.85,metal=0.):
 n=64;y,x=np.mgrid[0:n,0:n].astype(float)/n;r=np.random.default_rng(sum(map(ord,name))+412);grain=r.normal(0,1,(n,n));coarse=noise(x,y,10,89);fine=noise(x,y,29,94)
 if kind=='wood':
  broad=noise(x,y,18,45,.19);line=noise(x,y,58,66,.12);wear=noise(x,y,8,98);value=.91+.12*(broad-.5)+.13*(line-.5)+.07*(wear-.5)+.012*grain;height=.06*(broad-.5)+.045*(line-.5)+.004*grain
 elif kind=='iron':value=.90+.08*(coarse-.5)+.10*(fine-.5)+.014*grain;height=.022*(coarse-.5)+.008*grain
 else:value=.91+.17*(coarse-.5)+.11*(fine-.5)+.025*grain;height=.055*(coarse-.5)+.035*(fine-.5)+.006*grain
 albedo=np.asarray(base)[None,None,:]*value[...,None];dy,dx=np.gradient(height);normal=np.stack([-dx*1.8,-dy*1.8,np.ones_like(dx)],axis=-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True);COL[name]=dict(base=png(albedo),normal=png(normal*.5+.5),rough=rough,metal=metal,wrap=10497)
for a in [('oak_weathered',[.42,.30,.18],'wood',.85),('oak_honey',[.49,.34,.20],'wood',.89),('timber_shadow',[.29,.205,.12],'wood',.91),('tar_sleeper',[.19,.17,.13],'wood',.69),('old_iron',[.28,.23,.18],'iron',.73,.46),('aged_bronze',[.35,.31,.19],'iron',.72,.38),('quarry_sandstone',[.62,.56,.46],'stone',.91),('granite_warm',[.49,.44,.36],'stone',.92),('stone_shade',[.35,.34,.29],'stone',.95),('granite_damp',[.39,.40,.34],'stone',.94),('mortar_dark',[.28,.27,.23],'stone',.98)]:material(*a)
class Mesh:
 def __init__(self):self.parts={}
 def tri(self,m,a,b,c,guide,uv=None):
  a,b,c=[np.asarray(x,float)for x in(a,b,c)];v=np.cross(b-a,c-a);L=np.linalg.norm(v);assert L>1e-12;v/=L
  if np.dot(v,guide)<0:b,c=c,b;v=-v;uv=None if uv is None else [uv[0],uv[2],uv[1]]
  q=np.stack((a,b,c));axis=np.argmax(np.abs(v));st=q[:,[k for k in range(3)if k!=axis]]*1.4 if uv is None else np.asarray(uv,float);d=self.parts.setdefault(m,[]);d.extend(np.c_[q,np.broadcast_to(v,(3,3)),st].tolist())
 def quad(self,m,a,b,c,d,n,uv=None):self.tri(m,a,b,c,n,None if uv is None else [uv[0],uv[1],uv[2]]);self.tri(m,a,c,d,n,None if uv is None else [uv[0],uv[2],uv[3]])
 def box(self,m,lo,hi):
  x,y,z=lo;X,Y,Z=hi;assert X>x and Y>y and Z>z
  self.quad(m,[x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[0,0,-1]);self.quad(m,[X,y,Z],[x,y,Z],[x,Y,Z],[X,Y,Z],[0,0,1]);self.quad(m,[x,y,Z],[x,y,z],[x,Y,z],[x,Y,Z],[-1,0,0]);self.quad(m,[X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z],[1,0,0]);self.quad(m,[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z],[0,1,0]);self.quad(m,[x,y,Z],[X,y,Z],[X,y,z],[x,y,z],[0,-1,0])
 def slope(self,m,x,X,z,Z,y,Y,h):
  t=[[x,y,z],[X,Y,z],[X,Y,Z],[x,y,Z]];b=[[a,d-h,c]for a,d,c in t];self.quad(m,*t,[0,1,0]);self.quad(m,*b,[0,-1,0]);
  for i,n in enumerate(([0,0,-1],[1,0,0],[0,0,1],[-1,0,0])):j=(i+1)%4;self.quad(m,b[i],b[j],t[j],t[i],n)
 def rod(self,m,a,b,r,n=8):
  a,b=np.array(a,float),np.array(b,float);d=b-a;d/=np.linalg.norm(d);s=np.cross(d,[0,1,0]);
  if np.linalg.norm(s)<1e-5:s=np.cross(d,[1,0,0])
  s/=np.linalg.norm(s);t=np.cross(d,s);A=[a+r*(math.cos(2*math.pi*i/n)*s+math.sin(2*math.pi*i/n)*t)for i in range(n)];B=[b+(v-a)for v in A]
  for i in range(n):j=(i+1)%n;self.quad(m,A[i],A[j],B[j],B[i],(A[i]+A[j])*.5-a);self.tri(m,a,A[i],A[j],-d);self.tri(m,b,B[i],B[j],d)
 def exporter(self,name):
  bin=bytearray();views=[];access=[];images=[];textures=[];mats=[];prims=[];bounds=[]
  def add(blob,target=None):
   bin.extend(b'\0'*((-len(bin))%4));o=len(bin);bin.extend(blob);a={'buffer':0,'byteOffset':o,'byteLength':len(blob)};a.update({'target':target}if target else {});views.append(a);return len(views)-1
  def attr(a,ty):
   a=np.asarray(a,dtype='<f4');v={'bufferView':add(a.tobytes(),34962),'componentType':5126,'count':len(a),'type':ty};
   if ty=='VEC3':v.update(min=a.min(0).tolist(),max=a.max(0).tolist())
   access.append(v);return len(access)-1
  for name0,row in self.parts.items():
   p=np.asarray(row,'<f4');unique,inv=np.unique(p,axis=0,return_inverse=True);inds=np.asarray(inv,dtype='<u2'if len(unique)<65536 else '<u4');access.append({'bufferView':add(inds.tobytes(),34963),'componentType':5123 if inds.dtype.itemsize==2 else 5125,'type':'SCALAR','count':len(inds),'min':[int(inds.min())],'max':[int(inds.max())]});ii=len(access)-1;m=COL[name0];texs=[]
   for k in ['base','normal']:
    images.append({'bufferView':add(m[k]),'mimeType':'image/png'});textures.append({'source':len(images)-1,'sampler':int(m['wrap']==33071)});texs.append(len(textures)-1)
   mats.append({'name':name0,'pbrMetallicRoughness':{'baseColorTexture':{'index':texs[0]},'metallicFactor':m['metal'],'roughnessFactor':m['rough']},'normalTexture':{'index':texs[1],'scale':.8}});prims.append({'attributes':{'POSITION':attr(unique[:,:3],'VEC3'),'NORMAL':attr(unique[:,3:6],'VEC3'),'TEXCOORD_0':attr(unique[:,6:],'VEC2')},'indices':ii,'material':len(mats)-1,'mode':4});bounds.append(p[:,:3]);
  doc={'asset':{'version':'2.0','generator':'Standalone artisan civil environment objects'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name}],'meshes':[{'name':name,'primitives':prims}],'images':images,'textures':textures,'materials':mats,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497},{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}],'buffers':[{'byteLength':len(bin)}],'bufferViews':views,'accessors':access};j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4);bin.extend(b'\0'*((-len(bin))%4));raw=struct.pack('<III',0x46546c67,2,28+len(j)+len(bin))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(bin),0x004e4942)+bin;file=OUT/(name+'.glb');file.write_bytes(raw);B=np.concatenate(bounds);return dict(file=file.name,sha256=hashlib.sha256(raw).hexdigest(),triangles=sum(len(x)//3 for x in self.parts.values()),bytes=len(raw),localBounds=[B.min(0).tolist(),B.max(0).tolist()],materials=len(mats))

# Five independently designed, conventional civil-site wall systems in local metres. No source scene
# imports, surveyed dimensions, copied game geometry, placement/contact maps, or collision claims.
for a in [('rubble_ochre',[.50,.43,.34],'stone',.94),('rubble_gray',[.45,.43,.37],'stone',.94),('rubble_slate',[.37,.39,.36],'stone',.95),('rubble_pale',[.56,.50,.42],'stone',.94),('rubble_rust',[.42,.34,.26],'stone',.96),('weathered_concrete',[.46,.43,.36],'stone',.93),('concrete_wet',[.34,.36,.32],'stone',.95),('matte_soil',[.34,.27,.19],'stone',.97),('steel_zinc',[.42,.43,.40],'iron',.73,.46),('steel_wet',[.25,.29,.26],'iron',.88,.32),('steel_oxide',[.47,.29,.15],'iron',.88,.36),('steel_rusted',[.29,.20,.14],'iron',.94,.30),('dark_mesh_wire',[.26,.27,.24],'iron',.78,.58),('moss_muted',[.30,.34,.18],'stone',.99),('shale_warm',[.47,.33,.23],'stone',.94),('shale_cool',[.40,.44,.42],'stone',.95),('shale_lighter',[.56,.52,.40],'stone',.94)]:material(*a)

def custom_atlas(name,colour,height,rough,metal):
 dy,dx=np.gradient(height);n=np.stack([-dx*5,-dy*5,np.ones_like(dx)],axis=-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);COL[name]=dict(base=png(colour),normal=png(n*.5+.5),rough=rough,metal=metal,wrap=33071)
# Continuous art-authored physical rock/oxide maps. Same whole face atlas for all mesh cells, no
# per-triangle random material checkerboards; natural smooth mineral facies and weather paths.
ny,nx=288,384;yy,xx=np.mgrid[0:ny,0:nx].astype(float);X=xx/(nx-1);Y=yy/(ny-1)
r=np.random.default_rng(187);b=noise(X,Y,3.2,39);m0=noise(X,Y,12,215,.75);gr=noise(X,Y,42,97,1.6);run=noise(X,Y,20,68,.21);grain=r.normal(0,1,(ny,nx))
def M(a,b,t):return np.asarray(a)[None,None,:]*(1-t[...,None])+np.asarray(b)[None,None,:]*t[...,None]
facies=smooth(.18,.79,.38+.55*b+.16*(m0-.5));main=M([.43,.315,.235],[.39,.425,.41],facies)
warp=.84*(b-.5)+.22*(m0-.5)+.095*np.sin(X*15.3)+.065*np.sin(X*32.1+Y*4.7)
phase=Y*(8.2+.64*np.sin(X*4.1))+warp;v=phase-np.floor(phase);bed=smooth(.035,.13,v)*(1-smooth(.22,.40,v));cap=smooth(.54,.68,v)*(1-smooth(.79,.94,v));seam=smooth(.01,.055,v)*(1-smooth(.09,.16,v));pale=M([.60,.49,.36],[.50,.52,.44],facies)
col=main*(1-.22*bed[...,None])*(1-.15*seam[...,None]);col=col*(1-cap[...,None]*.42)+pale*cap[...,None]*.42
stain=smooth(.45,.83,run)*smooth(.32,.78,b);col*= (.83+.20*m0+.10*gr+.018*grain-.18*stain)[...,None];h=.23*(b-.5)+.075*(m0-.5)+.035*(gr-.5)-.07*seam+.035*cap
custom_atlas('continuous-rock-facies',col,h,.96,0)
# Steel: oxidized/wet lower sheet with varied streak height, no painted horizontal hard stripes.
b=noise(X,Y,5.2,109,.73);run=noise(X,Y,27,28,.16);fine=noise(X,Y,65,71);edge=.23+.14*(b-.5)+.12*(run-.5)
oxide=smooth(.02,.19,Y)*(1-smooth(edge,edge+.20,Y))+.24*smooth(.52,.87,run)*smooth(.12,.85,1-Y)
oxide=np.clip(oxide,0,.99);wet=1-smooth(.10+.04*b,.25+.045*b,Y);steel=M([.45,.44,.38],[.32,.38,.36],smooth(.18,.85,b));rust=M([.37,.22,.12],[.50,.33,.16],smooth(.25,.78,b));col=steel*(1-oxide[...,None])+rust*oxide[...,None];col=col*(1-wet[...,None]*.75)+np.array([.22,.25,.22])[None,None,:]*wet[...,None]*.75;col*= (.88+.12*fine+.022*grain)[...,None]
custom_atlas('continuous-steel-oxide',col,.05*(fine-.5)+.045*(run-.5)+.025*oxide,.83,.4)

def bevelblock(m,mat,lo,hi,be=.065,jitter=0.,rng=None):
 lo=np.asarray(lo,float);hi=np.asarray(hi,float);c=(lo+hi)/2;L=hi-lo;assert (L>0).all();rr=min(be,float(L.min())*.22);W,H,D=L*.5;A=[]
 # Full chamfered stone shell, actual faceted edges with slight dressed-rock variation.
 for y,scale in [(-H,.85),(-H+rr,1),(H-rr,1),(H,.84)]:
  w=max(.001,W-rr*(1-scale)*4);d=max(.001,D-rr*(1-scale)*4);r=min(rr,w*.48,d*.48)
  ring=[(-w+r,-d),(w-r,-d),(w,-d+r),(w,d-r),(w-r,d),(-w+r,d),(-w,d-r),(-w,-d+r)]
  A.append([c+[x,y,z] for x,z in ring])
 if jitter and rng:
  # Small plan variation; maintain exact authored bounding envelope.
  for k in [1,2]:
   for i,q in enumerate(A[k]):q[0]=max(lo[0],min(hi[0],q[0]+rng.uniform(-jitter,jitter)));q[2]=max(lo[2],min(hi[2],q[2]+rng.uniform(-jitter,jitter)))
 for k in range(3):
  for i in range(8):
   j=(i+1)%8;guide=(A[k][i]+A[k][j]+A[k+1][i]+A[k+1][j])*.25-c;m.quad(mat,A[k][i],A[k][j],A[k+1][j],A[k+1][i],guide)
 for k,n in [(0,[0,-1,0]),(3,[0,1,0])]:
  for i in range(8):m.tri(mat,np.array([c[0],A[k][i][1],c[2]]),A[k][i],A[k][(i+1)%8],n)

def stone_chunk(m,mat,c,r,rng,sides=6):
 # Low-poly irregular naturally angular rubble. Eight octa facets subdivided by varied ring; closed with outward normals.
 x,y,z=c;rx,ry,rz=r;N=sides;A=[]
 for side in [-1,1]:
  A.append([np.array([x+rx*math.cos(2*math.pi*i/N)*rng.uniform(.71,1),y+side*ry*rng.uniform(.29,.45),z+rz*math.sin(2*math.pi*i/N)*rng.uniform(.74,1)])for i in range(N)])
 top=np.array([x+rng.uniform(-.18,.18)*rx,y+ry,z+rng.uniform(-.18,.18)*rz]);bottom=np.array([x+rng.uniform(-.18,.18)*rx,y-ry,z+rng.uniform(-.18,.18)*rz]);o=np.array(c)
 for i in range(N):
  j=(i+1)%N;m.tri(mat,bottom,A[0][i],A[0][j],(bottom+A[0][i]+A[0][j])/3-o);m.tri(mat,top,A[1][i],A[1][j],(top+A[1][i]+A[1][j])/3-o);m.tri(mat,A[0][i],A[0][j],A[1][j],(A[0][i]+A[0][j]+A[1][j])/3-o);m.tri(mat,A[0][i],A[1][j],A[1][i],(A[0][i]+A[1][j]+A[1][i])/3-o)

def rubble_wall():
 m=Mesh();r=random.Random(27);L=14.8;course=.70;N=9;baseZ=0;d=2.55
 # Voluminous tapered mortar core plus broad two terrace setbacks, genuine cast stone geometry, not painted brick.
 for k in range(N):
  y=k*course;front=baseZ-.11*k-(.53 if k>=4 else 0)-(.50 if k>=7 else 0);end=-d-.035*k;mat='mortar_dark'
  m.box(mat,(-L/2,y,end),(L/2,y+course,front-.07))
  # Offset masonry coursing, irregular joints and varied mineral hues, no strictly periodic columns.
  x=-L/2;idx=0
  while x<L/2-.015:
   w=min(r.uniform(.72,1.43),L/2-x);h=course-r.uniform(.035,.075);depth=r.uniform(.39,.73);front2=front+r.uniform(-.035,.09)
   col=r.choices(['rubble_ochre','rubble_gray','rubble_slate','rubble_pale','rubble_rust'],[3,3,2,2,1])[0]
   bevelblock(m,col,(x+.013,y+.014,front2-depth),(x+w-.014,y+h,front2+.075),.057,.026,r);x+=w;idx+=1
  # Return corners: side wall material actually visible.
  for x in [-L/2,L/2]:
   for j in range(3):
    z=end+(front-end)*j/3;Z=end+(front-end)*(j+1)/3;m.box('rubble_gray' if j%2 else 'rubble_ochre',(x-.09,y+.025,z+.011),(x+.09,y+course-.030,Z-.011))
 for k in [3,6,8]:
  y=(k+1)*course;front=baseZ-.11*k-(.53 if k>=4 else 0)-(.50 if k>=7 else 0)
  for i in range(13):
   x=-L/2+(L/13)*i;bevelblock(m,'rubble_pale' if i%3 else 'rubble_ochre',(x+.01,y-.055,front-.72),(x+L/13-.01,y+.15,front+.19),.055,0,r)
 # Complete masonry retaining wall; no represented drainage apertures without cut geometry.
 return m

def gabion():
 m=Mesh();r=random.Random(719);count=6;cell=2.15;L=cell*count;H=1.56;D=1.26;colors=['rubble_ochre','rubble_gray','rubble_slate','rubble_pale','rubble_rust']
 # Three tier gravity stone cages with genuine wire lattice geometry and low-poly angular rubble.
 for tier in range(3):
  y=tier*H;front=-tier*.70;back=front-D
  for k in range(count):
   a=-L/2+k*cell+.016;b=a+cell-.032
   m.box('rubble_slate',(a+.08,y+.055,back+.08),(b-.08,y+H-.065,front-.19))
   for row in range(4):
    for col in range(5):
     x=a+(col+.5+(r.random()-.5)*.18 )*(b-a)/5;yy=y+(row+.5+(r.random()-.5)*.15 )*H/4;z=front-.18-r.uniform(0,.15)
     stone_chunk(m,r.choice(colors),(x,yy,z),(r.uniform(.16,.27),r.uniform(.135,.22),r.uniform(.16,.24)),r,sides=5)
   for row in range(2):
    for col in range(6):
     x=a+(col+.5)*(b-a)/6;z=back+(row+.5)*D/2;stone_chunk(m,r.choice(colors),(x,y+H-.13,z),(r.uniform(.14,.22),r.uniform(.08,.17),r.uniform(.18,.24)),r,sides=5)
   for z in [front+.025,back-.025]:
    for x in np.linspace(a,b,8):m.rod('dark_mesh_wire',(x,y,z),(x,y+H,z),.019,4)
    for v in np.linspace(y,y+H,6):m.rod('dark_mesh_wire',(a,v,z),(b,v,z),.019,4)
   for x in [a,b]:
    if (x==a and k==0) or (x==b and k==count-1):
     for z in np.linspace(back,front,5):m.rod('dark_mesh_wire',(x,y,z),(x,y+H,z),.018,4)
     for v in np.linspace(y,y+H,6):m.rod('dark_mesh_wire',(x,v,back),(x,v,front),.018,4)
    for z in [back,front]:m.rod('dark_mesh_wire',(x,y,z),(x,y+H,z),.036,6)
   for v in [y,y+H]:
    for z in [back,front]:m.rod('dark_mesh_wire',(a,v,z),(b,v,z),.040,6)
    for x in [a,b]:m.rod('dark_mesh_wire',(x,v,back),(x,v,front),.036,6)
   for x in np.linspace(a,b,8):m.rod('dark_mesh_wire',(x,y+H,back),(x,y+H,front),.016,4)
   for z in np.linspace(back,front,5):m.rod('dark_mesh_wire',(a,y+H,z),(b,y+H,z),.016,4)
 return m

def crib():
 m=Mesh();r=random.Random(391);L=13.6;D=2.1;H=5.25;n=6;spacing=L/8
 # Engineered open cell gravity crib: alternating precast headers/stretcher courses fill, with genuine
 # recessed loose stone and soil. Full depth open shadow cells, not painted slots.
 for k in range(n):
  y=k*H/n;step=-(k*.27);front=step;back=front-D
  for x in np.linspace(-L/2,L/2,9):
   m.box('concrete_wet' if k%2 else 'weathered_concrete',(x-.16,y,back),(x+.16,y+.30,front+.15))
   m.box('weathered_concrete',(x-.20,y+.30,front-.26),(x+.20,y+.46,front+.19))
  for j in range(8):
   x=-L/2+j*spacing;X=x+spacing
   m.box('weathered_concrete',(x+.02,y+.46,front-.28),(X-.02,y+.69,front+.14))
   m.box('concrete_wet',(x+.20,y+.03,back+.25),(X-.20,y+.43,front-.43))
   for z in [back+.45,front-.59]:
    for i in range(5):
     a=x+(i+.5)*spacing/5;stone_chunk(m,r.choice(['rubble_gray','rubble_ochre','rubble_slate','rubble_rust']),(a,y+.29,z),(.18,r.uniform(.12,.21),r.uniform(.14,.22)),r,sides=5)
   for a in [x+.17,X-.17]:
    m.box('stone_shade',(a-.045,y+.44,front-.31),(a+.045,y+.66,front-.28))
  for x in [-L/2,L/2]:m.box('concrete_wet',(x-.12,y+.46,back),(x+.12,y+.72,front+.15))
 for j in range(8):
  x=-L/2+j*spacing;m.box('quarry_sandstone',(x+.009,H-.21,-D-(n-1)*.27),(x+spacing-.009,H,-(n-1)*.27+.17))
 return m

def pilewall():
 m=Mesh();L=15.5;H=7.0;N=20;w=L/N
 # True interlocking Z-section folded sheet pile wall, alternating dark water line / oxide band.
 # Closed folded thickness returns and mechanically visible continuous top cap and horizontal walers.
 cells=[('steel_wet',0,1.25),('steel_rusted',1.25,2.05),('steel_oxide',2.05,3.55),('steel_zinc',3.55,6.6)]
 for i in range(N):
  x=-L/2+i*w;P=[(x,-.32),(x+w*.18,-.32),(x+w*.32,.25),(x+w*.71,.25),(x+w*.87,-.32),(x+w,-.32)]
  for mat,y,Y in cells:
   for j in range(len(P)-1):
    a,z=P[j];b,Z=P[j+1];n=np.array([z-Z,0,b-a]);n/=np.linalg.norm(n);A=np.array([a,y,z]);B=np.array([b,y,Z]);C=np.array([b,Y,Z]);D=np.array([a,Y,z]);back=[q-.044*n for q in [A,B,C,D]];uv=lambda qs:[(float(q[0])/L+.5,float(q[1])/6.6)for q in qs];m.quad('continuous-steel-oxide',A,B,C,D,n,uv([A,B,C,D]));m.quad('continuous-steel-oxide',*back,-n,uv(back))
    if j==0 or j==len(P)-2:
     E,F=(A,D)if j==0 else (B,C);G,Hh=(back[0],back[3])if j==0 else (back[1],back[2]);m.quad(mat,E,G,Hh,F,[-1 if j==0 else 1,0,0])
    if y==0:m.quad(mat,A,back[0],back[1],B,[0,-1,0])
    if Y==6.6:m.quad(mat,D,C,back[2],back[3],[0,1,0])
  m.rod('steel_rusted',(x,0,-.33),(x,6.62,-.33),.067,6)
 for y,mat in [(2.75,'steel_rusted'),(4.96,'steel_oxide')]:
  m.box(mat,(-L/2-.1,y-.13,.23),(L/2+.1,y+.13,.40))
  for x in np.linspace(-L/2+.45,L/2-.45,11):m.box('old_iron',(x-.12,y-.18,.39),(x+.12,y+.18,.47));m.rod('steel_zinc',(x,y,.45),(x,y,.53),.075,8)
 m.box('weathered_concrete',(-L/2-.24,6.57,-.53),(L/2+.24,6.91,.50));m.box('quarry_sandstone',(-L/2-.22,6.91,-.50),(L/2+.22,7.07,.48));return m

def rockterrace():
 m=Mesh();L=15.0;N=70;H=10.8;rows=[0,.6,1.5,2.45,3.35,4.30,5.18,5.85,6.72,7.45,8.45,9.44,10.8];rng=random.Random(612)
 # Broad stepped geological slope / civil bench, modeled as continuous closed irregular strata surface.
 # Deliberate weathering strata and physical bench ledges; no invented house holes.
 def base(y):return -.12*y-(.86 if y>3.9 else 0)-(.79 if y>7 else 0)
 verts=np.empty((len(rows),N+1,3));frontm=['shale_warm','shale_cool','rubble_slate','shale_lighter']
 for j,y in enumerate(rows):
  for i in range(N+1):
   x=-L/2+L*i/N;off=0 if j==0 or j==len(rows)-1 else .10*math.sin(x*.74+y*1.43)+.045*math.sin(x*2.2-y*.38);z=base(y)+.20*math.sin(x*.63+y*.76)+.105*math.sin(1.18*x-.38*y)+.07*math.sin(3.31*x+y*1.47)
   verts[j,i]=[x,y+off,z]
 for j in range(len(rows)-1):
  for i in range(N):
   a,b,c,d=verts[j,i],verts[j,i+1],verts[j+1,i+1],verts[j+1,i];uv=[(float(q[0])/L+.5,float(q[1])/H) for q in [a,b,c,d]]
   m.quad('continuous-rock-facies',a,b,c,d,[0,0,1],uv)
 # Back, underside, end and top closed with actual solid geological depth, not a camera card.
 back=-5.7
 for i in range(N):
  a,b=verts[0,i],verts[0,i+1];m.quad('rubble_slate',a,b,[b[0],0,back],[a[0],0,back],[0,-1,0])
  a,b=verts[-1,i],verts[-1,i+1];m.quad('rubble_pale',a,[a[0],H,back],[b[0],H,back],b,[0,1,0])
 for j in range(len(rows)-1):
  for i,n in [(0,[-1,0,0]),(N,[1,0,0])]:
   a,b=verts[j,i],verts[j+1,i];m.quad('shale_cool',a,[a[0],a[1],back],[b[0],b[1],back],b,n)
 m.box('rubble_slate',(-L/2,0,back-.12),(L/2,H,back))
 # Physical terrace aprons in two cut benches, outdoor runoff channels with stone weirs.
 for tier,(y,z) in enumerate([(4.26,-1.38),(7.38,-2.83)]):
  for i in range(18):
   a=-L/2+i*L/18;b=a+L/18-.013;m.box('rubble_pale'if i%4 else 'rubble_gray',(a,y-.14,z-.47),(b,y+.07,z+.55))
  for z0 in [z+.07,z+.43]:m.box('stone_shade',(-L/2,y+.05,z0-.07),(L/2,y+.21,z0+.07))
  for x in [-L/2+.15,L/2-.15]:m.box('weathered_concrete',(x-.14,y+.04,z-.06),(x+.14,y+.26,z+.53))
 for k in range(6):
  x=rng.uniform(-L/2+.6,L/2-.6);z=base(H)-rng.uniform(.30,.85);stone_chunk(m,'rubble_ochre'if k%3==0 else 'rubble_gray',(x,H+.085,z),(rng.uniform(.18,.38),rng.uniform(.10,.17),rng.uniform(.22,.33)),rng)
 return m

models=[('coursed-rubble-stepped-revetment',rubble_wall),('woven-stone-gabion-terrace',gabion),('precast-open-cell-crib-retaining',crib),('corrugated-interlock-river-revetment',pilewall),('cut-rock-drainage-berm-terrace',rockterrace)]
rows=[fn().exporter(name)for name,fn in models]
report={'format':'GLB/glTF2 local metres','status':'independently authored generic civil environment art; not a surveyed site or integrated replacement','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
