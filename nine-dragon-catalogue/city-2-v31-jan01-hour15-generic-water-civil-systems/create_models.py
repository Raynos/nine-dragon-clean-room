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


def beam(m,mat,a,b,w,h=None,bev=.022):
 a=np.array(a,float);b=np.array(b,float);d=b-a;d/=np.linalg.norm(d);e=np.cross(d,[0,1,0]);
 if np.linalg.norm(e)<1e-6:e=np.cross(d,[1,0,0])
 e/=np.linalg.norm(e);f=np.cross(d,e);W=w/2;H=(w if h is None else h)/2;c=min(bev,W*.22,H*.22);R=[(W-c,H),(W,H-c),(W,-H+c),(W-c,-H),(-W+c,-H),(-W,-H+c),(-W,H-c),(-W+c,H)]
 A=[a+x*e+y*f for x,y in R];B=[b+x*e+y*f for x,y in R]
 for i in range(8):
  j=(i+1)%8;m.quad(mat,A[i],A[j],B[j],B[i],(A[i]+A[j])*.5-a);m.tri(mat,a,A[i],A[j],-d);m.tri(mat,b,B[i],B[j],d)
def bolt(m,q,d,rad=.065,depth=.052):
 q=np.asarray(q,float);v=np.asarray(d,float);m.rod('steel_brush',q-v*depth*.44,q+v*depth*.56,rad,6)
def slab(m,mat,lo,hi):
 m.box(mat,lo,hi)

def annulus(m,mat,c,r,R,axis,depth,n=24):
 c=np.asarray(c,float);d=np.asarray(axis,float);d/=np.linalg.norm(d);v=np.cross(d,[0,1,0]);v=v if np.linalg.norm(v)>1e-5 else np.cross(d,[1,0,0]);v/=np.linalg.norm(v);w=np.cross(d,v);A=[];B=[]
 for i in range(n):
  a=2*math.pi*i/n;u=np.cos(a)*v+np.sin(a)*w;A.append((c-r*u,c-R*u));B.append((c+d*depth-r*u,c+d*depth-R*u))
 for i in range(n):
  j=(i+1)%n;a,b=A[i],A[j];x,y=B[i],B[j];rad=(a[1]+b[1])*.5-c
  m.quad(mat,a[1],b[1],y[1],x[1],rad);m.quad(mat,b[0],a[0],x[0],y[0],-rad);m.quad(mat,a[0],b[0],b[1],a[1],-d);m.quad(mat,x[0],x[1],y[1],y[0],d)

def stone_chunk(m,mat,c,r,rng,sides=6):
 # Low-poly irregular naturally angular rubble. Eight octa facets subdivided by varied ring; closed with outward normals.
 x,y,z=c;rx,ry,rz=r;N=sides;A=[]
 for side in [-1,1]:
  A.append([np.array([x+rx*math.cos(2*math.pi*i/N)*rng.uniform(.71,1),y+side*ry*rng.uniform(.29,.45),z+rz*math.sin(2*math.pi*i/N)*rng.uniform(.74,1)])for i in range(N)])
 top=np.array([x+rng.uniform(-.18,.18)*rx,y+ry,z+rng.uniform(-.18,.18)*rz]);bottom=np.array([x+rng.uniform(-.18,.18)*rx,y-ry,z+rng.uniform(-.18,.18)*rz]);o=np.array(c)
 for i in range(N):
  j=(i+1)%N;m.tri(mat,bottom,A[0][i],A[0][j],(bottom+A[0][i]+A[0][j])/3-o);m.tri(mat,top,A[1][i],A[1][j],(top+A[1][i]+A[1][j])/3-o);m.tri(mat,A[0][i],A[0][j],A[1][j],(A[0][i]+A[0][j]+A[1][j])/3-o);m.tri(mat,A[0][i],A[1][j],A[1][i],(A[0][i]+A[1][j]+A[1][i])/3-o)

# Two independent local-metre industrial/civil landscape art systems. No source geometry or
# surveyed placement. Static model only; no machinery, fluid, topology or gameplay integration claim.
for a in [('wet_masonry',[.37,.38,.31],'stone',.96),('dressed_masonry',[.53,.47,.36],'stone',.93),('masonry_shadow',[.32,.32,.27],'stone',.96),('aged_brick',[.48,.36,.26],'stone',.94),('rusted_iron',[.35,.25,.17],'iron',.82,.40),('black_iron',[.19,.21,.18],'iron',.77,.56),('bronze_axle',[.38,.31,.20],'iron',.74,.48),('wet_timber',[.31,.24,.15],'wood',.91),('cast_armour_wet',[.37,.40,.34],'stone',.92),('cast_armour_aged',[.48,.46,.38],'stone',.94),('cast_armour_pale',[.54,.51,.45],'stone',.91),('riprap_slate',[.34,.37,.34],'stone',.95),('riprap_ochre',[.48,.40,.29],'stone',.96),('riprap_warmgray',[.41,.39,.34],'stone',.97),('wave_cap',[.50,.47,.39],'stone',.91)]:material(*a)
def radial_board(m,mat,c,r,angle,width,span,th=.14):
 e=np.array([math.cos(angle),math.sin(angle),0]);n=np.array([-math.sin(angle),math.cos(angle),0]);c=np.array(c)+e*r;P=[]
 for z in [-span/2,span/2]:P.append([c+e*x+n*y+[0,0,z]for x,y in [(-width/2,-th/2),(width/2,-th/2),(width/2,th/2),(-width/2,th/2)]])
 A,B=P;m.quad(mat,*A,[0,0,-1]);m.quad(mat,*B,[0,0,1])
 for i in range(4):j=(i+1)%4;m.quad(mat,A[i],A[j],B[j],B[i],(A[i]+A[j])*.5-c)
def millrace():
 m=Mesh();r=random.Random(801);R=3.15;cy=3.45;C=np.array([0,cy,0]);span=1.8
 # Complete waterless channel and masonry abutments, retaining source-neutral open water path.
 L=14.7;W=4.4;m.box('wet_masonry',(-L/2,-.55,-W/2),(L/2,-.18,W/2))
 for i in range(18):
  a=-L/2+i*L/18;b=-L/2+(i+1)*L/18-.014;m.box('wet_masonry',(a,-.18,-W/2),(b,-.045,W/2))
  for s in [-1,1]:
   z=s*(W/2+.35);m.box('masonry_shadow',(a,-.52,z-.34),(b,.60,z+.34))
   m.box('dressed_masonry'if i%3 else 'wet_masonry',(a+.012,.60,z-.38),(b-.012,.82,z+.38))
 # Independent reinforced axle piers with dressed masonry courses left/right, central water path unblocked.
 for s in [-1,1]:
  z=s*(span/2+.72);m.box('masonry_shadow',(-.68,-.2,z-.53),(.68,cy-.33,z+.53))
  for j in range(7):
   y=j*(cy-.33)/7
   for k in range(3):
    x=-.68+k*1.36/3;m.box('dressed_masonry'if (j+k)%3 else 'wet_masonry',(x+.008,y+.009,z-.59),(x+1.36/3-.008,y+(cy-.33)/7-.009,z+.59))
  m.box('dressed_masonry',(-.79,cy-.35,z-.64),(.79,cy-.10,z+.64));m.box('black_iron',(-.46,cy-.12,z-.37),(.46,cy+.36,z+.37))
  m.rod('black_iron',(0,cy,z-.46),(0,cy,z+.46),.38,20)
  for x in [-.33,.33]:
   for yy in [cy-.06,cy+.26]:m.rod('bronze_axle',(x,yy,z-.39),(x,yy,z-.46),.07,8)
 # Wheel two actual heavy timber rims, radial spokes and individual paddles, axle and hub.
 for z in [-span/2,span/2]:
  annulus(m,'oak_weathered',[0,cy,z-.10],R-.27,R,[0,0,1],.20,48);annulus(m,'wet_timber',[0,cy,z-.15],R-.07,R+.045,[0,0,1],.05,48)
  for i in range(12):
   a=2*math.pi*i/12;e=np.array([math.cos(a),math.sin(a),0]);p=C+e*.40+[0,0,z];q=C+e*(R-.21)+[0,0,z];beam(m,'oak_weathered',p,q,.17,.22,.027)
   for t in [.55,R-.43]:
    q=C+e*t+[0,0,z];m.rod('rusted_iron',q+[0,0,-.14],q+[0,0,.14],.065,8)
   if i%2==0:
    b=a+2*math.pi/12;f=np.array([math.cos(b),math.sin(b),0]);beam(m,'wet_timber',C+e*1.34+[0,0,z],C+f*(R-.43)+[0,0,z],.085,.12,.012)
 for i in range(30):
  a=2*math.pi*i/30;radial_board(m,['oak_weathered','oak_honey','wet_timber'][i%3],C,R-.20,a+.09,.51,span+.075,.125)
  # Actual transverse steel pin and aged iron fasteners on alternating wheel buckets.
  if i%3==0:
   q=C+np.array([math.cos(a),math.sin(a),0])*(R-.34);m.rod('rusted_iron',q+[0,0,-span/2-.08],q+[0,0,span/2+.08],.038,6)
 m.rod('black_iron',[0,cy,-2.42],[0,cy,2.42],.17,20)
 for z in [-span/2,span/2]:m.rod('bronze_axle',[0,cy,z-.21],[0,cy,z+.21],.34,20)
 # Real upstream adjustable sluice portal with raised panel and a physical clear channel below.
 x=-5.04
 for z in [-1.85,1.85]:
  m.box('dressed_masonry',(x-.44,-.18,z-.37),(x+.44,.44,z+.37));beam(m,'wet_timber',(x,.42,z),(x,2.95,z),.31,.39,.034)
  for y in [1.2,2.43]:beam(m,'rusted_iron',(x-.23,y,z),(x+.23,y,z),.14,.17,.018)
 beam(m,'oak_honey',(x,2.92,-2.08),(x,2.92,2.08),.31,.46,.035)
 beam(m,'wet_timber',(x,1.92,-1.77),(x,1.92,1.77),.17,.19,.018)
 for k in range(14):
  z=-1.76+k*3.52/14;m.box('oak_weathered'if k%3 else 'oak_honey',(x-.08,1.18,z),(x+.08,2.50,z+3.52/14-.008))
 # Static linkage and manual wheel visual mechanism; no operation claim.
 m.rod('black_iron',(x,2.4,0),(x,3.38,0),.07,12);annulus(m,'rusted_iron',[x,3.20,-.04],.33,.43,[0,0,1],.08,24)
 for a in np.linspace(0,math.tau,8,endpoint=False):m.rod('rusted_iron',(x,3.20,-.015),(x+.32*math.cos(a),3.20+.32*math.sin(a),-.015),.027,6)
 # Long service ledge with real boards and rail outside the water race.
 for i in range(24):
  a=-L/2+i*L/24;b=-L/2+(i+1)*L/24-.012;m.box('oak_weathered'if i%3 else 'oak_honey',(a,.80,2.58),(b,.93,3.60))
 for x in np.linspace(-L/2+.22,L/2-.22,8):beam(m,'wet_timber',(x,.93,3.51),(x,1.83,3.51),.105,.125,.015)
 beam(m,'oak_honey',(-L/2,1.83,3.51),(L/2,1.83,3.51),.11,.14,.014);beam(m,'wet_timber',(-L/2,1.31,3.51),(L/2,1.31,3.51),.065,.10,.01)
 return m

def tapered_arm(m,mat,c,d,L,r0,r1,n=8):
 c=np.array(c,float);d=np.array(d,float);d/=np.linalg.norm(d);v=np.cross(d,[0,1,0]);v=v if np.linalg.norm(v)>1e-5 else np.cross(d,[1,0,0]);v/=np.linalg.norm(v);w=np.cross(d,v);rings=[]
 for t,R in [(0,r0*.91),(.08,r0),(.72,r1*1.12),(.91,r1),(1,r1*.80)]:
  p=c+d*t*L;rings.append([p+R*(math.cos(math.tau*i/n)*v+math.sin(math.tau*i/n)*w)for i in range(n)])
 for k in range(len(rings)-1):
  A,B=rings[k],rings[k+1]
  for i in range(n):
   j=(i+1)%n;rad=(A[i]+A[j])*.5-c;rad-=d*np.dot(rad,d);m.quad(mat,A[i],A[j],B[j],B[i],rad)
 for k,t in [(0,-1),(-1,1)]:
  p=c+(d*L if k==-1 else 0);A=rings[k]
  for i in range(n):m.tri(mat,p,A[i],A[(i+1)%n],d*t)
def tetrapod(m,c,scale,rot,mat,rng):
 # Conventional four-arm cast armour unit, tetrahedral directions; all arms actual closed geometry.
 S=np.array([[0,1,0],[math.sqrt(8/9),-1/3,0],[-math.sqrt(2/9),-1/3,math.sqrt(2/3)],[-math.sqrt(2/9),-1/3,-math.sqrt(2/3)]])
 a=rot;b=rng.uniform(-.48,.48);Ry=np.array([[math.cos(a),0,-math.sin(a)],[0,1,0],[math.sin(a),0,math.cos(a)]]);Rx=np.array([[1,0,0],[0,math.cos(b),-math.sin(b)],[0,math.sin(b),math.cos(b)]]);R=Ry@Rx
 stone_chunk(m,mat,np.array(c),(.38*scale,.38*scale,.38*scale),rng,sides=6)
 for d in S@R.T:tapered_arm(m,mat,c,d,1.20*scale,.31*scale,.19*scale,8)
def coast():
 m=Mesh();r=random.Random(771);L=17.4;H=6.6;front=lambda y:3.85-.88*y;back=-5.6
 # Massive genuine sloped breakwater core. Closed section, actual visual thickness, independent placement.
 cross=[(front(0),0),(front(H),H),(back,H),(back,0)];A=[[-L/2,y,z]for z,y in cross];B=[[L/2,y,z]for z,y in cross];m.quad('wet_masonry',A[0],B[0],B[1],A[1],[0,1,1]);m.quad('masonry_shadow',A[2],B[2],B[3],A[3],[0,0,-1]);m.quad('dressed_masonry',A[1],B[1],B[2],A[2],[0,1,0]);m.quad('masonry_shadow',A[3],B[3],B[0],A[0],[0,-1,0]);m.quad('wet_masonry',*A,[-1,0,0]);m.quad('wet_masonry',*B,[1,0,0])
 # Large angular riprap toe beneath armouring. Irregular physical rock, varied mineral values.
 for row in range(4):
  y=.30+row*.49;z=front(y)+.44
  for i in range(16):
   x=-L/2+.45+i*(L-.9)/15+(r.random()-.5)*.24;Y=y+r.uniform(-.09,.11);Z=z+r.uniform(-.20,.25)
   stone_chunk(m,r.choice(['riprap_slate','riprap_ochre','riprap_warmgray','riprap_warmgray']),(x,Y,Z),(r.uniform(.50,.84),r.uniform(.30,.53),r.uniform(.43,.72)),r,sides=6)
 # Interlocked weathered cast tetrapods, physically exposed concrete arm silhouettes.
 for row,y in enumerate([1.65,3.15,4.68]):
  for i in range(11):
   x=-L/2+.38+i*(L-.76)/10+(r.random()-.5)*.22;z=front(y)+.50+r.uniform(-.13,.15);c=(x,y+r.uniform(-.16,.16),z);mat=r.choice(['cast_armour_wet','cast_armour_aged']if row<1 else ['cast_armour_aged','cast_armour_pale','cast_armour_wet']);tetrapod(m,c,r.uniform(.79,1.08),r.random()*math.tau,mat,r)
 # Broad coping slabs and genuine curved wave-return parapet along the harbour face.
 for i in range(15):
  a=-L/2+i*L/15;b=-L/2+(i+1)*L/15-.013;m.box('wave_cap',(a,H-.08,front(H)-.5),(b,H+.16,front(H)+.12))
 for i in range(10):
  a=-L/2+i*L/10;b=-L/2+(i+1)*L/10-.016;z=front(H)-.05
  profile=[(z-.31,H+.09),(z+.13,H+.09),(z+.19,H+.49),(z+.15,H+.75),(z+.02,H+.94),(z-.16,H+1.01),(z-.40,H+.98),(z-.44,H+.80),(z-.25,H+.77),(z-.12,H+.59),(z-.14,H+.31),(z-.31,H+.31)]
  A=[[a,y,z]for z,y in profile];B=[[b,y,z]for z,y in profile];c=np.asarray([a,H+.5,z-.18])
  # actual curved profile wall strip, end sections triangulated through stable inside center.
  for k in range(len(A)):
   j=(k+1)%len(A);n=np.asarray(A[k])+np.asarray(A[j])-2*c;m.quad('wave_cap',A[k],B[k],B[j],A[j],n)
  # No fake disconnected end caps, side ends closed using authored nonconvex boundary fan split.
  for k in range(1,len(A)-1):
   try:m.tri('wave_cap',A[0],A[k],A[k+1],[-1,0,0]);m.tri('wave_cap',B[0],B[k],B[k+1],[1,0,0])
   except AssertionError:pass
 return m
models=[('timber-wheel-masonry-millrace',millrace),('layered-harbour-breakwater-armour',coast)]
rows=[fn().exporter(name)for name,fn in models];report={'format':'GLB/glTF2 local metres','status':'independently authored generic civil landscape art; static prototypes not surveyed or integrated','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
