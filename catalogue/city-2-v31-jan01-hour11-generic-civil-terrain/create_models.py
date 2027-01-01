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

def launch():
 m=Mesh();L=10;W=4.2;drop=2.4;N=28;r=random.Random(80)
 for i in range(N):
  a=L*i/N;b=L*(i+1)/N-.006;m.slope(r.choice(['oak_weathered','oak_honey','oak_weathered']),a,b,-W/2,W/2,-drop*a/L,-drop*b/L,.12)
 for z in [-1.25,0,1.25]:m.rod('tar_sleeper',(-.5,.08,z),(0,.08,z),.12,4);m.rod('tar_sleeper',(0,.08,z),(L,-drop+.08,z),.12,4)
 for z in [-W/2,W/2]:m.rod('timber_shadow',(0,-.19,z),(L,-drop-.19,z),.17,6)
 for i in range(5):
  x=.7+i*2.05;y=-drop*x/L-.13;m.box('timber_shadow',(x-.12,y-.15,-W/2-.12),(x+.12,y+.02,W/2+.12));
  for z in [-W/2,W/2]:m.rod('old_iron',(x,y-.08,z),(x,y+.04,z),.11,6)
 return m

def arched_bridge():
 m=Mesh();L=18;W=4.4;H=2.7;N=24;stone=['granite_warm','quarry_sandstone','granite_warm','granite_damp']
 # Closed masonry arch with actual horizontal open water passage beneath, thick stone bridge deck above.
 for i in range(N):
  a=L*i/N;b=L*(i+1)/N;arch=lambda x:2.18*math.sqrt(max(0,1-((x-9)/5.8)**2)) if abs(x-9)<5.8 else 0
  A,B=arch(a),arch(b);lo=-W/2;hi=W/2
  for z,n in [(lo,[0,0,-1]),(hi,[0,0,1])]:m.quad(stone[i%4],[a,A,z],[b,B,z],[b,H-.22,z],[a,H-.22,z],n)
  m.quad('stone_shade',[a,A,lo],[a,A,hi],[b,B,hi],[b,B,lo],[0,-1,0]);m.quad('granite_warm',[a,H-.22,lo],[b,H-.22,lo],[b,H-.22,hi],[a,H-.22,hi],[0,1,0])
 for x,n in [(0,[-1,0,0]),(L,[1,0,0])]:m.quad('granite_damp',[x,0,-W/2],[x,0,W/2],[x,H-.22,W/2],[x,H-.22,-W/2],n)
 m.box('quarry_sandstone',(-.08,H-.22,-W/2-.13),(L+.08,H,W/2+.13))
 for z in [-2.05,2.05]:
  m.box('stone_shade',(0,H,z-.13),(L,H+.76,z+.13));m.box('quarry_sandstone',(-.04,H+.76,z-.18),(L+.04,H+.94,z+.18))
  for i in range(7):
   x=.24+(L-.48)*i/6;m.box('granite_warm',(x-.24,H,z-.21),(x+.24,H+.98,z+.21));m.box('quarry_sandstone',(x-.27,H+.98,z-.24),(x+.27,H+1.13,z+.24))
 for origin,sign in [(0,-1),(L,1)]:
  for i in range(12):
   x=origin+sign*i*.38;X=origin+sign*(i+1)*.38;a,b=sorted([x,X]);top=H-(i+1)*H/13;m.box('granite_damp',(a,0,-1.45),(b,top-.09,1.45));m.box('quarry_sandstone',(a-.012,top-.09,-1.48),(b+.012,top,1.48))
 return m

def river_landing():
 m=Mesh();W=6.4;N=10;run=.42;rise=.19;L=N*run
 for i in range(N):
  a=-run*(i+1);b=-run*i;y=-rise*(i+1);m.box('granite_damp',(a,y-.54,-W/2),(b,y-.10,W/2))
  for j in range(7):
   z=-W/2+W*j/7;Z=-W/2+W*(j+1)/7;m.box('quarry_sandstone'if i<3 else 'granite_warm',(a-.015,y-.10,z+.003),(b+.018,y,Z-.003))
 for z in [-W/2-.245,W/2+.245]:
  for i in range(5):
   a=-L+i*L/5;b=-L+(i+1)*L/5;top=-1.4+i*.42;m.box('granite_damp',(a,-2.45,z-.245),(b,top-.10,z+.245));m.box('quarry_sandstone',(a-.035,top-.10,z-.29),(b+.035,top,z+.29))
 # Wide masonry flushed approach landing and lower toe, a distinct conventional river access design.
 m.box('granite_warm',(0,-.25,-W/2-.30),(1.2,0,W/2+.30));m.box('granite_damp',(-L-.82,-2.45,-W/2-.14),(-L,-1.9,W/2+.14));return m

def wharf():
 m=Mesh();L=9.2;W=4.8;N=33;r=random.Random(12)
 for i in range(N):
  a=L*i/N;b=L*(i+1)/N-.009;m.box(r.choice(['oak_weathered','oak_honey','oak_weathered']),(a,-.085,-W/2),(b,0,W/2))
 for z in [-1.95,0,1.95]:m.box('timber_shadow',(-.12,-.35,z-.17),(L+.12,-.08,z+.17))
 for x in [.75,L/2,L-.75]:
  for z in [-1.92,1.92]:
   m.rod('oak_weathered',(x,-5.45,z),(x,-.22,z),.18,10);m.rod('old_iron',(x,-2.65,z),(x,-2.48,z),.21,8)
  m.rod('timber_shadow',(x,-.40,-1.92),(x,-2.6,1.92),.12,4);m.rod('timber_shadow',(x,-.40,1.92),(x,-2.6,-1.92),.12,4)
 for z in [-1.92,1.92]:
  for x,X in [(.75,L/2),(L/2,L-.75)]:m.rod('timber_shadow',(x,-.36,z),(X,-2.92,z),.13,4);m.rod('timber_shadow',(X,-.36,z),(x,-2.92,z),.13,4)
 return m

def rock_atlas():
 W,H=12.,24.;w,h=256,512;y,x=np.mgrid[0:h,0:w].astype(float);x=x/w*W;y=y/h*H;n1=noise(x,y,.18,28);n2=noise(x,y,.65,75);n3=noise(x,y,2.5,62);n4=noise(x,y,10,41);n5=noise(x,y,27,92)
 phase=(y+.21*x+.83*np.sin(x*.37+y*.19)+.67*np.sin(y*.34)+.31*(n2-.5))/.87;f=phase-np.floor(phase);near=np.minimum(f,1-f);bed=.5+.5*np.cos(2*np.pi*(f-.3));seam=(1-smooth(.014,.135,near))*(.42+.58*n2);crack=(1-smooth(.02,.1,np.abs(np.sin(x*.81+y*.27+2*n2))))*smooth(.53,.78,n1);runoff=smooth(.49,.82,noise(x,y,.38,96,stretch=.2))*n2;region=smooth(.18,.8,.52+.33*np.sin(y*.215+x*.313)+.22*(n1-.5));mix=lambda a,b,t:np.asarray(a)*(1-t[...,None])+np.asarray(b)*t[...,None]
 base=mix([.27,.34,.31],[.58,.40,.24],region);base=mix(base,[.48,.46,.38],smooth(.5,.78,bed)*.35);base=mix(base,[.32,.35,.19],smooth(.6,.86,n2)*n3*.22);r=.83+.21*n2+.12*(n3-.5)+.12*(n4-.5)+.065*(n5-.5);base=base*r[...,None]*(1-.43*seam[...,None])*(1-.45*crack[...,None])*(1-.24*runoff[...,None]);height=.027*(bed-.5)-.016*seam-.022*crack+.012*(n3-.5)+.006*(n4-.5)+.003*(n5-.5);dy,dx=np.gradient(height,H/(h-1),W/(w-1));normal=np.stack([-dx*1.6,-dy*1.6,np.ones_like(dx)],axis=-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True);return png(base),png(normal*.5+.5)

def weathered_rock():
 m=Mesh();W,H=12.,24.;N,M=26,54;texture,normal=rock_atlas();COL['veined_rock']={'base':texture,'normal':normal,'rough':.93,'metal':0.,'wrap':33071};grid=[]
 for j in range(M+1):
  row=[]
  for i in range(N+1):
   x=W*i/N;y=H*j/M;edge=.2*math.sin(x*.81)+.15*math.sin(x*2.3);y+=edge*(j/M)**7;layer=(y+.21*x+.83*math.sin(x*.37+y*.19)+.67*math.sin(y*.34))/.87;f=layer-math.floor(layer);ridge=.5+.5*math.cos(2*math.pi*(f-.28));z=.38+.51*ridge+.23*max(0,.5+.5*math.sin(x*.55+y*.13))+.11*math.sin(x*2.17+y*.52);row.append([x,y,z])
  grid.append(row)
 for j in range(M):
  for i in range(N):m.quad('veined_rock',grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i],[0,0,1],[[i/N,j/M],[(i+1)/N,j/M],[(i+1)/N,(j+1)/M],[i/N,(j+1)/M]])
 back=-.15
 for i in range(N):
  for j,n in [(0,[0,-1,0]),(M,[0,1,0])]:a,b=grid[j][i],grid[j][i+1];m.quad('granite_warm',a,b,[b[0],b[1],back],[a[0],a[1],back],n)
 for j in range(M):
  for i,n in [(0,[-1,0,0]),(N,[1,0,0])]:a,b=grid[j][i],grid[j+1][i];m.quad('stone_shade',a,[a[0],a[1],back],[b[0],b[1],back],b,n)
 for i in range(N):a,b=grid[M][i],grid[M][i+1];x,X=a[0],b[0];m.quad('stone_shade',[x,0,back],[x,a[1],back],[X,b[1],back],[X,0,back],[0,0,-1])
 return m
MODELS=[('timber-marine-ramp',launch),('masonry-arched-footbridge',arched_bridge),('granite-river-landing',river_landing),('cross-braced-timber-wharf',wharf),('weathered-stratified-rock-module',weathered_rock)]
if __name__=='__main__':
 records=[]
 for name,fn in MODELS:r=fn().exporter(name);records.append(r);print(r,flush=True)
 (OUT.parent/'manifest.json').write_text(json.dumps({'format':'glTF 2.0 binary','category':'Standalone environment art','units':'metres','models':records,'designCount':len(records),'triangleTotal':sum(x['triangles']for x in records),'bytes':sum(x['bytes']for x in records)},indent=2)+'\n')
