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

# Independently authored historical timber/stone cliffside kit. Generic local metre conventions, 
# not a surveyed site, game fixture export, or source-matched assembly.
for a in [('cedar_vermilion',[.57,.18,.095],'wood',.79),('painted_black',[.16,.20,.18],'wood',.87),('oxidized_teal',[.25,.40,.40],'iron',.83,.28),('galvanized_ash',[.46,.45,.38],'iron',.79,.46),('ferric_sheet',[.48,.246,.14],'iron',.84,.31),('limestone_ochre',[.61,.49,.34],'stone',.92),('paper_ivory',[.92,.76,.49],'stone',.8),('linen_coral',[.80,.30,.12],'stone',.9),('matte_binding',[.24,.20,.14],'wood',.93),('aged_rope',[.63,.49,.30],'wood',.95)]:material(*a)

def beam(m,mat,a,b,w,h=None,bevel=.025):
 a=np.asarray(a,float);b=np.asarray(b,float);d=b-a;d/=np.linalg.norm(d);e=np.cross(d,[0,1,0]);e=e if np.linalg.norm(e)>1e-5 else np.cross(d,[1,0,0]);e/=np.linalg.norm(e);f=np.cross(d,e);W=w/2;H=(w if h is None else h)/2;c=min(bevel,W*.22,H*.22)
 R=[(W-c,H),(W,H-c),(W,-H+c),(W-c,-H),(-W+c,-H),(-W,-H+c),(-W,H-c),(-W+c,H)];A=[a+x*e+y*f for x,y in R];B=[b+x*e+y*f for x,y in R]
 for i in range(8):j=(i+1)%8;v=(A[i]+A[j])*.5-a;m.quad(mat,A[i],A[j],B[j],B[i],v);m.tri(mat,a,A[i],A[j],-d);m.tri(mat,b,B[i],B[j],d)

def bolt(m,center,d,r=.055,depth=.055,mat='old_iron'):
 q=np.array(center);v=np.array(d);m.rod(mat,q-v*depth*.45,q+v*depth*.55,r,6)

def strap(m,at,other,w=.16,h=.027,mat='old_iron'):
 beam(m,mat,at,other,w,h,.005)

def underside():
 m=Mesh();L=8.8;reach=5.6;spacing=2.2;railx=np.linspace(-L/2,L/2,5)
 # Cantilevered structure attached to a vertical earth/stone backing plane at z=-2.8; the feet are gravity compression wedges.
 for x in railx:
  m.box('granite_damp',(x-.27,-4.55,-2.82),(x+.27,-3.93,-2.20));beam(m,'timber_shadow',(x,-4.12,-2.42),(x,-.55,2.25),.37,.42,.035)
  beam(m,'oak_weathered',(x,-.36,-2.83),(x,-.36,2.89),.40,.53,.035);beam(m,'timber_shadow',(x,-.69,-2.56),(x,-3.05,-2.48),.30,.36,.028)
  for z in [-2.52,2.35]:
   m.box('old_iron',(x-.22,-.71,z-.20),(x+.22,-.64,z+.20));bolt(m,(x-.215,-.46,z),(-1,0,0));bolt(m,(x+.215,-.46,z),(1,0,0))
  for sg in [-1,1]:bolt(m,(x+sg*.2,-3.95,-2.41),(sg,0,0),.07)
 for z in [-2.57,-.55,1.35,2.67]:beam(m,'timber_shadow',(-L/2-.15,-.15,z),(L/2+.15,-.15,z),.24,.29)
 for i in range(28):
  a=-L/2+L*i/28;b=-L/2+L*(i+1)/28-.009;m.box(['oak_weathered','oak_honey','oak_weathered'][i%3],(a,-.10,-2.8),(b,0,2.8))
 for i in range(4):
  x=railx[i];X=railx[i+1];beam(m,'timber_shadow',(x,-.72,2.33),(X,-2.65,.02),.16,.19);beam(m,'timber_shadow',(x,-2.65,.02),(X,-.72,2.33),.16,.19)
 return m

def hoist():
 m=Mesh();W=3.6;H=4.7
 for x in [-1.5,1.5]:
  for z in [-1.5,1.5]:
   m.box('granite_damp',(x-.3,0,z-.3),(x+.3,.26,z+.3));beam(m,'timber_shadow',(x,.22,z),(x,H,z),.28,.31)
   for s in [-1,1]:bolt(m,(x+s*.148,H-.5,z),(s,0,0),.06)
 for y in [.72,2.5,H-.25]:
  for z in [-1.49,1.49]:beam(m,'oak_weathered',(-1.75,y,z),(1.75,y,z),.24,.29)
  for x in [-1.49,1.49]:beam(m,'oak_weathered',(x,y,-1.75),(x,y,1.75),.24,.29)
 for z in [-1.49,1.49]:
  beam(m,'timber_shadow',(-1.5,.6,z),(1.5,2.55,z),.16,.19);beam(m,'timber_shadow',(-1.5,2.55,z),(1.5,4.48,z),.16,.19)
 for x in [-1.49,1.49]:beam(m,'timber_shadow',(x,.6,-1.5),(x,4.48,1.5),.17,.19)
 for i in range(16):
  z=-W/2+i*W/16;m.box('oak_honey'if i%4==0 else 'oak_weathered',(-W/2,H-.13,z),(W/2,H,z+W/16-.009))
 for a,b in [((-1.75,H+1,-1.75),(-1.75,H+1,1.75)),((-1.75,H+1,1.75),(1.75,H+1,1.75)),((1.75,H+1,1.75),(1.75,H+1,-1.75))]:
  for u in np.linspace(0,1,6):q=np.array(a)*(1-u)+np.array(b)*u;beam(m,'oak_weathered',q-[0,1,0],q,.10,.11,.01)
  beam(m,'oak_weathered',a,b,.15,.175);beam(m,'oak_weathered',np.array(a)-[0,.55,0],np.array(b)-[0,.55,0],.10,.12)
 # load hoisting mast and wooden jib, real sheave and rope with iron hook silhouette
 mast=[1.3,H,0];beam(m,'timber_shadow',mast,[1.3,H+2.85,0],.26,.31);beam(m,'oak_honey',[.87,H+2.33,0],[4.10,H+2.78,0],.22,.28)
 beam(m,'timber_shadow',[1.3,H+1.35,0],[3.04,H+2.60,0],.15,.19);m.rod('aged_rope',[.99,H+2.42,0],[4.08,H+2.72,0],.025)
 m.rod('old_iron',[3.98,H+2.58,-.1],[3.98,H+2.58,.1],.18,16);m.rod('aged_rope',[4.08,H+2.59,0],[4.08,H+.60,0],.023);m.rod('old_iron',[4.08,H+.64,0],[4.08,H+.30,0],.038)
 for i in range(8):
  a=-math.pi/2+math.pi*1.55*i/8;b=-math.pi/2+math.pi*1.55*(i+1)/8;m.rod('old_iron',[4.21+.13*math.cos(a),H+.30+.13*math.sin(a),0],[4.21+.13*math.cos(b),H+.30+.13*math.sin(b),0],.037,8)
 return m

def portal():
 m=Mesh();W=3.9;clear=2.75;H=3.35
 # Dry masonry retaining jambs, lintel and inset timber support surrounding a completely open passage.
 for s in [-1,1]:
  x=s*(clear/2+.42)
  for k in range(9):
   y=k*.39;wide=.74-(k%3)*.035;m.box(['granite_damp','quarry_sandstone','limestone_ochre'][k%3],(x-wide/2,y,-.66),(x+wide/2,y+.382,.66))
  m.box('stone_shade',(x-.42,-.06,-.76),(x+.42,.13,.76))
  for z in [-.62,.60]:
   beam(m,'timber_shadow',(s*(clear/2+.16),.09,z),(s*(clear/2+.16),H+.02,z),.32,.34,.025)
   for y in [.19,H-.20]:m.box('old_iron',(s*(clear/2+.16)-.19,y-.05,z-.18),(s*(clear/2+.16)+.19,y+.05,z+.18));bolt(m,(s*(clear/2+.16),y,z+.192),(0,0,1))
 for z in [-.62,.60]:
  beam(m,'oak_weathered',(-W/2-.11,H,z),(W/2+.11,H,z),.41,.48,.038)
  for s in [-1,1]:beam(m,'timber_shadow',(s*(clear/2+.12),H-.66,z),(s*(clear/2-.41),H-.07,z),.22,.20,.02)
 for i in range(9):
  x=-W/2+i*W/9;m.box('quarry_sandstone',(x+.006,H+.29,-.69),(x+W/9-.006,H+.77,.69))
 m.box('limestone_ochre',(-W/2-.05,H+.77,-.70),(W/2+.05,H+.93,.70))
 for x in np.linspace(-W/2+.2,W/2-.2,5):bolt(m,(x,H+.04,.884),(0,0,1),.065)
 return m

def lantern(m,x,y,z,r=.20,height=.48,colour='paper_ivory'):
 R=[(0,.32),(.10,.75),(.25,.96),(.48,1),(.72,.96),(.91,.72),(1,.32)]
 rings=[];n=18
 for v,w in R:rings.append([np.array([x+r*w*math.cos(2*math.pi*i/n),y+height*v,z+r*w*math.sin(2*math.pi*i/n)])for i in range(n)])
 for k in range(len(R)-1):
  A,B=rings[k],rings[k+1]
  for i in range(n):
   j=(i+1)%n;m.quad(colour,A[i],A[j],B[j],B[i],[(A[i][0]+A[j][0])*.5-x,0,(A[i][2]+A[j][2])*.5-z],[(i/n,R[k][0]),(j/n,R[k][0]),(j/n,R[k+1][0]),(i/n,R[k+1][0])])
 for k,ring in enumerate([rings[0],rings[-1]]):
  for i in range(n):j=(i+1)%n;m.tri('matte_binding',[x,ring[i][1],z],ring[i],ring[j],[0,-1 if k==0 else 1,0]);m.rod('matte_binding',ring[i],ring[j],.012,4)
 for i in [0,4,9,13]:
  for k in range(len(R)-1):m.rod('matte_binding',rings[k][i],rings[k+1][i],.008,4)
 m.rod('old_iron',[x,y+height,z],[x,y+height+.17,z],.012,5)

def gate():
 m=Mesh();W=6.8;H=4.65
 for s in [-1,1]:
  x=s*W/2
  m.box('granite_damp',(x-.36,0,-.36),(x+.36,.32,.36));m.box('quarry_sandstone',(x-.30,.32,-.3),(x+.30,.56,.3));beam(m,'cedar_vermilion',(x,.52,0),(x,H,0),.36,.42,.04)
  for y in [.66,H-.43]:m.box('painted_black',(x-.2,y-.06,-.23),(x+.2,y+.06,.23))
  beam(m,'cedar_vermilion',(x,H-.80,0),(x-s*.78,H-.03,0),.18,.25,.02)
 beam(m,'cedar_vermilion',(-W/2-.75,H,0),(W/2+.75,H,0),.32,.60,.042);beam(m,'painted_black',(-W/2-1.0,H+.32,0),(W/2+1.0,H+.32,0),.15,.78,.03)
 for x in np.linspace(-W/2+.10,W/2-.10,9):bolt(m,(x,H,.340),(0,0,1),.055)
 m.rod('aged_rope',[-W/2,H-.2,0],[W/2,H-.2,0],.023,6)
 for i,x in enumerate(np.linspace(-W/2+.52,W/2-.52,7)):
  y=H-.91-.23*math.sin(math.pi*i/6);lantern(m,x,y,0,.24,.60,'linen_coral'if i%3==0 else 'paper_ivory')
  m.rod('aged_rope',[x,y+.77,0],[x,H-.2,0],.010,5)
 return m

def screen():
 m=Mesh();L=12.8;H=2.65;r=random.Random(761)
 for x in np.linspace(-L/2,L/2,8):
  m.box('granite_damp',(x-.16,-.09,-.17),(x+.16,.19,.18));beam(m,'timber_shadow',(x,.10,-.09),(x,H+.09,-.09),.135,.155,.022)
  for y in [.50,2.06]:bolt(m,(x,y,.03),(0,0,1),.045)
 for y in [.41,1.78]:beam(m,'oak_weathered',(-L/2,y,-.22),(L/2,y,-.22),.17,.17,.015)
 x=-L/2+.09;j=0;colors=['galvanized_ash','oxidized_teal','ferric_sheet','oak_weathered','painted_black']
 while x<L/2-.08:
  span=min(r.uniform(.71,1.21),L/2-.07-x);h=r.uniform(2.05,2.53);z=.02+r.uniform(-.035,.035);kind=colors[j%5]
  if j%5<3:
   n=max(6,int(span/.115));dx=span/n
   for k in range(n):
    xx=x+k*dx;A=np.array([xx,.14,z+.035*((k%2)*2-1)]);B=np.array([xx+dx,.16,z+.035*(((k+1)%2)*2-1)]);C=B+[0,h-.18,0];D=A+[0,h-.14,0];m.quad(kind,A,B,C,D,[0,0,1]);m.quad(kind,D,C,B,A,[0,0,-1])
   for k in range(2):y=.40+k*1.35;strap(m,[x+.02,y,z+.055],[x+span-.02,y,z+.055],.045,.025,kind)
  else:
   n=max(4,int(span/.17))
   for k in range(n):
    a=x+k*span/n;b=x+(k+1)*span/n-.006;m.box(kind if k%3 else 'oak_honey',(a,.08,z-.05),(b,h,z+.04))
   beam(m,'timber_shadow',(x+.05,.33,z+.06),(x+span-.05,h-.26,z+.06),.075,.085,.008)
  for xx in [x+.035,x+span-.035]:
   for y in [.46,min(h-.2,1.75)]:bolt(m,(xx,y,z+.075),(0,0,1),.034,.035)
  x+=span+.025;j+=1
 return m

models=[('cantilever-cliff-walkway-underframe',underside),('timber-lookout-cargo-hoist',hoist),('masonry-timber-passage-surround',portal),('heritage-lantern-street-arch',gate),('reclaimed-timber-sheet-site-screen',screen)]
rows=[fn().exporter(name)for name,fn in models]
report={'format':'GLB/glTF2 local metres','status':'independently authored generic environmental art; not site-fitted or integrated','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
