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

# Five entirely independent conventional hillside/stormwater/industrial civil art systems.
# No surveyed locations, source scene imports, source geometry, exact fit or collision claims.
for a in [('weathered_concrete',[.49,.46,.40],'stone',.94),('concrete_dark',[.34,.36,.34],'stone',.96),('cast_sandstone',[.54,.48,.36],'stone',.93),('rubble_mortar',[.32,.31,.26],'stone',.96),('wet_mineral',[.31,.36,.29],'stone',.95),('aged_brick',[.46,.31,.22],'stone',.93),('old_brick_shadow',[.34,.25,.19],'stone',.96),('garden_soil',[.28,.22,.15],'stone',.99),('green_leaf',[.31,.46,.18],'stone',.9),('green_leaf_shade',[.18,.31,.13],'stone',.92),('green_leaf_tip',[.47,.57,.25],'stone',.89),('rusted_metal',[.36,.25,.17],'iron',.86,.35),('painted_industrial',[.28,.37,.36],'iron',.78,.43),('metal_dark',[.18,.22,.21],'iron',.75,.58),('steel_brush',[.39,.41,.38],'iron',.72,.58),('net_wire',[.27,.28,.24],'iron',.84,.48),('rock_shade',[.37,.39,.35],'stone',.96),('rock_warm',[.48,.40,.30],'stone',.95)]:material(*a)
def custom_atlas(name,colour,height,rough=.92,metal=0):
 dy,dx=np.gradient(height);N=np.stack([-dx*5,-dy*5,np.ones_like(dx)],axis=-1);N/=np.linalg.norm(N,axis=-1,keepdims=True);COL[name]=dict(base=png(colour),normal=png(N*.5+.5),rough=rough,metal=metal,wrap=33071)
ny,nx=288,384;yy,xx=np.mgrid[0:ny,0:nx].astype(float);X=xx/(nx-1);Y=yy/(ny-1);rng=np.random.default_rng(301);grain=rng.normal(0,1,(ny,nx));b=noise(X,Y,4.2,81);m=noise(X,Y,15,92);f=noise(X,Y,44,120);v=noise(X,Y,18,21,.21)
# One authored continuous aged concrete roof atlas with water/weather path and visible mineral patina.
weather=smooth(.35,.78,b*.65+m*.35);edge=smooth(.42,.94,abs(Y-.50)*2);stain=smooth(.48,.82,v)*(.35+.65*edge);col=np.array([.51,.47,.39])[None,None,:]*(.81+.30*m+.15*f+.015*grain-.17*weather-.24*stain)[...,None];col=col*(1-.20*stain[...,None])+np.array([.31,.36,.30])[None,None,:]*.20*stain[...,None];custom_atlas('continuous-aged-gallery-roof',col,.12*(b-.5)+.055*(m-.5)+.024*(f-.5)-.025*stain,.94)
# Continuous stormwater runoff texture, no intermittent painted green blocks.
channel=smooth(.0,.8,1-abs(Y-.5)*2);runoff=smooth(.40,.76,noise(X,Y,18,64,2.7))*.45+channel*.48;runoff=np.clip(runoff,0,1);dry=np.array([.48,.43,.36]);wet=np.array([.27,.33,.28]);colour=(dry[None,None,:]*(1-runoff[...,None])+wet[None,None,:]*runoff[...,None])*(.82+.23*b+.12*f+.025*grain)[...,None];custom_atlas('continuous-open-chute-weathering',colour,.08*(m-.5)+.05*(f-.5)-.05*runoff,.94)
# Deep teal industrial paint with broad oxide streaks and actual rough relief.
oxide=smooth(.50,.82,v)*smooth(.16,.74,1-Y);wear=smooth(.38,.78,b)*smooth(.15,.76,m);base=np.array([.28,.39,.37]);rust=np.array([.48,.29,.13]);col=base[None,None,:]*(1-oxide[...,None]*.77)+rust[None,None,:]*oxide[...,None]*.77;col*= (.81+.24*m+.12*f+.13*wear+.014*grain)[...,None];custom_atlas('continuous-weathered-teal-casing',col,.035*(f-.5)+.04*(m-.5)+.035*oxide,.79,.43)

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
def gallery():
 m=Mesh();L=18.6;W=5.4;Y=4.8;r=random.Random(419)
 # Open-sided protective cliff-road gallery. Massive inclined capping sheds rockfall. Drive/walk route
 # remains genuinely open in the standalone model; all side posts/roof ribs are separate actual forms.
 m.box('concrete_dark',(-L/2,-.45,-W/2-.24),(L/2,0,-W/2+.32))
 for j,x in enumerate(np.linspace(-L/2+.43,L/2-.43,7)):
  m.box('weathered_concrete',(x-.38,0,-W/2-.27),(x+.38,.46,-W/2+.49));beam(m,'concrete_dark',(x,.42,-W/2+.10),(x,Y-.18,-W/2+.10),.47,.58,.041)
  m.box('cast_sandstone',(x-.40,Y-.48,-W/2-.29),(x+.40,Y-.06,-W/2+.48))
  m.box('concrete_dark',(x-.36,0,W/2-.45),(x+.36,.48,W/2+.28));beam(m,'weathered_concrete',(x,.35,W/2-.10),(x,Y+.68,W/2-.10),.55,.66,.045)
  m.box('weathered_concrete',(x-.43,Y+.38,W/2-.50),(x+.43,Y+.80,W/2+.34))
  beam(m,'concrete_dark',(x,Y-.22,-W/2-.15),(x,Y+.64,W/2+.13),.43,.55,.035)
  # Real knee braces below the cap, form a visible load path without blocking the opening.
  beam(m,'concrete_dark',(x,Y-.95,-W/2+.17),(x,Y-.25,-W/2+.94),.27,.34,.022)
  beam(m,'weathered_concrete',(x,Y-.15,W/2-.94),(x,Y+.55,W/2-.19),.27,.35,.024)
 # Heavy roof cap with stepped drainage slab modules and genuine side-wall openings.
 for j in range(12):
  a=-L/2+j*L/12;b=-L/2+(j+1)*L/12-.009
  # sloped roof top across Z, constructed in actual geometry, not a texture.
  q=[[a,Y,-W/2-.46],[b,Y,-W/2-.46],[b,Y+.86,W/2+.43],[a,Y+.86,W/2+.43]];t=[np.asarray(v)+[0,.35,0]for v in q];m.quad('continuous-aged-gallery-roof',*t,[0,1,0],[(float(v[0])/L+.5,(float(v[2])+W/2+.46)/(W+.89))for v in t]);m.quad('concrete_dark',*q,[0,-1,0])
  for k,n in enumerate([[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]]):i=(k+1)%4;m.quad('cast_sandstone',q[k],q[i],t[i],t[k],n)
 # Real raised cap drainage ribs crossing the roof pitch and an open side collection trough.
 for x in np.linspace(-L/2+.40,L/2-.40,7):
  beam(m,'cast_sandstone',(x,Y+.37,-W/2-.36),(x,Y+1.23,W/2+.36),.18,.19,.028)
 m.box('concrete_dark',(-L/2-.12,Y+.11,-W/2-.61),(L/2+.12,Y+.19,-W/2-.30))
 for z in [-W/2-.60,-W/2-.32]:m.box('weathered_concrete',(-L/2-.12,Y+.18,z-.036),(L/2+.12,Y+.31,z+.036))
 for x in [-L/2+.45,L/2-.45]:
  m.rod('rusted_metal',(x,Y+.11,-W/2-.47),(x,.22,-W/2-.47),.11,12);m.rod('rusted_metal',(x,.22,-W/2-.47),(x,.18,-W/2-.85),.11,12)
 for z,h in [(-W/2-.42,Y+.11),(W/2+.40,Y+.91)]:
  beam(m,'concrete_dark',(-L/2-.10,h,z),(L/2+.10,h,z),.31,.40,.04)
 for x in np.linspace(-L/2+1.1,L/2-1.1,8):
  m.box('rusted_metal',(x-.07,Y+.36,-W/2-.48),(x+.07,Y+.64,-W/2-.40));bolt(m,(x,Y+.44,-W/2-.5),(0,0,-1),.052)
 # Retain an open passage and visible rear wall head, rugged footing apron.
 for j in range(10):
  a=-L/2+j*L/10;b=-L/2+(j+1)*L/10-.018;m.box('cast_sandstone',(a,-.14,W/2-.17),(b,.05,W/2+.40))
 return m

def spillway():
 m=Mesh();W=4.8;L=15.2;N=12;run=L/N;rise=.46
 # Dry open stepped overflow channel, actual flow path between large training walls. Optional water
 # surface is intentionally not included; no fake fluid plane or operational claim.
 for i in range(N):
  x=i*run;X=(i+1)*run;y=-i*rise;mat='weathered_concrete'
  m.box('concrete_dark',(x,y-.45,-W/2),(X,y-.11,W/2));m.box(mat,(x-.012,y-.11,-W/2),(X-.009,y-.003,W/2));P=[[x-.012,y,-W/2],[X-.009,y,-W/2],[X-.009,y,W/2],[x-.012,y,W/2]];m.quad('continuous-open-chute-weathering',*P,[0,1,0],[(min(1,max(0,q[0]/L)),q[2]/W+.5)for q in P])
  # Fine actual worn joint/rounded lip profile with pale specular wet stone nose.
  beam(m,'cast_sandstone',(X-.035,y-.052,-W/2+.08),(X-.035,y-.052,W/2-.08),.13,.13,.018)
  for s in [-1,1]:
   z=s*(W/2+.23);lo=min(z-.24,z+.24);hi=max(z-.24,z+.24);m.box('concrete_dark',(x,y-.48,lo),(X,y+.62,hi))
   m.box('weathered_concrete',(x+.01,y+.62,lo-.045),(X-.012,y+.80,hi+.045))
   if i%3==0:
    # true broad wing buttress outside flow bed; no hidden obstacles across channel.
    a=x+.24;b=x+.78;zz=s*(W/2+.55);z0,z1=sorted([zz,zz+s*.73]);m.box('cast_sandstone',(a,y-.46,z0),(b,y+.12,z1))
 for s in [-1,1]:
  z=s*(W/2+.22);m.box('weathered_concrete',(-1.2,-.3,z-.24),(0,.85,z+.24));m.box('cast_sandstone',(-1.25,.85,z-.28),(.02,1.04,z+.28))
 m.box('wet_mineral',(-1.2,-.23,-W/2),(0,0,W/2));y=-(N-1)*rise
 m.box('concrete_dark',(L,y-.55,-W/2-.24),(L+2.6,y-.28,W/2+.24));m.box('wet_mineral',(L,y-.28,-W/2),(L+2.6,y,W/2))
 # separate actual overflow grate, transverse bars near outlet only, opening between them remains.
 for x in [L+.40,L+.70,L+1.0,L+1.3,L+1.6,L+1.9]:m.rod('rusted_metal',(x,y+.045,-W/2),(x,y+.045,W/2),.035,6)
 return m

def leaf(m,mat,a,d,w,r):
 a=np.array(a,float);d=np.array(d,float);d/=np.linalg.norm(d);l=r.uniform(.19,.36);tip=a+d*l;v=np.cross(d,[0,1,0]);
 if np.linalg.norm(v)<1e-5:v=np.cross(d,[1,0,0])
 v/=np.linalg.norm(v);mid=a+d*l*.48;edge0=mid-v*w;edge1=mid+v*w;crest=mid+[0,.035,0];N=np.cross(edge0-a,tip-a);N=N/np.linalg.norm(N)
 # Genuinely thin folded leaf, opaque both sides, stable glTF normals.
 for A,B,C in [(a,edge0,crest),(edge0,tip,crest),(tip,edge1,crest),(edge1,a,crest)]:
  n=np.cross(B-A,C-A);n/=np.linalg.norm(n);m.tri(mat,A,B,C,n);m.tri(mat,A,C,B,-n)
def shrub(m,x,y,z,r,scale=1.):
 height=r.uniform(.22,.48)*scale;m.rod('oak_weathered',(x,y,z),(x,y+height,z),.018*scale,4)
 for k in range(11):
  angle=r.random()*2*math.pi;d=np.array([math.cos(angle),r.uniform(.28,.83),math.sin(angle)]);a=np.array([x,y+height*r.uniform(.25,.8),z]);leaf(m,r.choice(['green_leaf','green_leaf','green_leaf_shade','green_leaf_tip']),a,d,.067*scale,r)
def terrace_garden():
 m=Mesh();r=random.Random(297);L=13.8;D=9.1;tiers=3;depth=D/tiers
 # Actual large tiered edible-garden/tea cultivation geometry, structural terrace beds with
 # planting pockets, earthen top, irrigation ditch and walking/service strips.
 for t in range(tiers):
  y=t*.89;z=-t*depth;face=z;rear=z-depth
  m.box('rubble_mortar',(-L/2,y-.54,rear),(L/2,y,face))
  for i in range(17):
   x=-L/2+i*L/17;X=-L/2+(i+1)*L/17-.014
   for k in range(2):
    mat=r.choice(['aged_brick','cast_sandstone','rubble_mortar']);m.box(mat,(x+.014,y-.52+k*.235,face-.28),(X,y-.52+k*.235+.225,face+.055))
   m.box('cast_sandstone',(x+.006,y-.06,face-.31),(X,y+.09,face+.12))
  for j in range(3):
   z0=rear+.35+j*.74;z1=z0+.51
   m.box('garden_soil',(-L/2+.30,y+.005,z0),(L/2-.30,y+.075,z1))
   for x in np.linspace(-L/2+.58,L/2-.58,18):
    xx=x+r.uniform(-.09,.09);zz=z0+.24+r.uniform(-.08,.08);shrub(m,xx,y+.09,zz,r,.94)
  # Exposed stone edge channels and service path, with real trough walls.
  z0=face-.44
  m.box('wet_mineral',(-L/2+.12,y-.035,z0-.12),(L/2-.12,y+.02,z0+.12))
  for zz in [z0-.16,z0+.16]:m.box('cast_sandstone',(-L/2+.10,y+.008,zz-.044),(L/2-.10,y+.14,zz+.044))
  for j in range(15):
   x=-L/2+j*L/15;m.box('weathered_concrete',(x+.012,y+.01,rear+.035),(x+L/15-.01,y+.09,rear+.28))
 # Independent short side risers between existing-to-design terraces, no source route claim.
 for s in [-1,1]:
  x=s*(L/2-.17)
  for t in range(tiers):
   z=-t*depth;y=t*.89
   m.box('cast_sandstone',(x-.23,y-.54,z-depth),(x+.23,y+.09,z+.13))
 return m

def annulus(m,mat,c,r,R,axis,depth,n=24):
 c=np.asarray(c,float);d=np.asarray(axis,float);d/=np.linalg.norm(d);v=np.cross(d,[0,1,0]);v=v if np.linalg.norm(v)>1e-5 else np.cross(d,[1,0,0]);v/=np.linalg.norm(v);w=np.cross(d,v);A=[];B=[]
 for i in range(n):
  a=2*math.pi*i/n;u=np.cos(a)*v+np.sin(a)*w;A.append((c-r*u,c-R*u));B.append((c+d*depth-r*u,c+d*depth-R*u))
 for i in range(n):
  j=(i+1)%n;a,b=A[i],A[j];x,y=B[i],B[j];rad=(a[1]+b[1])*.5-c
  m.quad(mat,a[1],b[1],y[1],x[1],rad);m.quad(mat,b[0],a[0],x[0],y[0],-rad);m.quad(mat,a[0],b[0],b[1],a[1],-d);m.quad(mat,x[0],x[1],y[1],y[0],d)
def duct_bend(m,mat,centers,r,n=16):
 A=[];cs=[np.array(c,float)for c in centers]
 for i,c in enumerate(cs):
  d=cs[min(i+1,len(cs)-1)]-cs[max(i-1,0)];d/=np.linalg.norm(d);v=np.cross(d,[1,0,0]);v=v if np.linalg.norm(v)>1e-5 else np.cross(d,[0,1,0]);v/=np.linalg.norm(v);w=np.cross(d,v);A.append([c+r*(math.cos(2*math.pi*j/n)*v+math.sin(2*math.pi*j/n)*w)for j in range(n)])
 for i in range(len(A)-1):
  for j in range(n):
   k=(j+1)%n;m.quad(mat,A[i][j],A[i][k],A[i+1][k],A[i+1][j],(A[i][j]+A[i][k])*.5-cs[i])
 for i,d in [(0,cs[0]-cs[1]),(len(A)-1,cs[-1]-cs[-2])]:
  for j in range(n):m.tri(mat,cs[i],A[i][j],A[i][(j+1)%n],d)
def ventilation():
 m=Mesh()
 # Large passive art manifold: two actual round intake throats and static fan blades, rectangular
 # steel plenums and curved vertical ducts on an independent braced facade support system.
 for x in [-2.25,2.25]:
  m.box('concrete_dark',(x-1.70,-.10,-.46),(x+1.70,4.65,.17));m.box('painted_industrial',(x-1.66,.92,.12),(x+1.66,4.18,.665));m.quad('continuous-weathered-teal-casing',[x-1.66,.92,.67],[x+1.66,.92,.67],[x+1.66,4.18,.67],[x-1.66,4.18,.67],[0,0,1],[(0,0),(1,0),(1,1),(0,1)])
  for a in [x-1.55,x+1.55]:
   beam(m,'rusted_metal',(a,1.03,.682),(a,4.03,.682),.075,.065,.009)
   for y in [1.12,1.77,2.42,3.07,3.72]:bolt(m,(a,y,.728),(0,0,1),.047,.04)
  c=np.array([x,2.60,.78]);annulus(m,'metal_dark',c,1.22,1.52,[0,0,1],.36,32);annulus(m,'steel_brush',c+[0,0,.34],1.23,1.40,[0,0,1],.10,32)
  # Real recessed throat, dark closed back separated from static fan rotor.
  m.rod('metal_dark',c+[0,0,-.18],c+[0,0,-.10],1.22,32);m.rod('steel_brush',c+[0,0,.05],c+[0,0,.27],.24,20)

  for i in range(9):
   a=2*math.pi*i/9;center=c+[0,0,.10];L=[];R=[]
   for t in np.linspace(0,1,7):
    z=.065*t;rad=.23+.90*t;theta=a+.43*math.sin(t*math.pi*.58);e=np.array([math.cos(theta),math.sin(theta),0]);f=np.array([-math.sin(theta),math.cos(theta),0]);w=.055+.19*math.sin(math.pi*t)**.75+.035*t;station=center+rad*e+[0,0,z];L.append(station-w*f+[0,0,.055*t]);R.append(station+w*f-[0,0,.042*t])
   QL=[q+[0,0,.045]for q in L];QR=[q+[0,0,.045]for q in R]
   for j in range(6):
    m.quad('painted_industrial',L[j],L[j+1],R[j+1],R[j],[0,0,-1]);m.quad('steel_brush',QL[j],QR[j],QR[j+1],QL[j+1],[0,0,1]);m.quad('metal_dark',L[j],QL[j],QL[j+1],L[j+1],L[j]-R[j]);m.quad('metal_dark',R[j],R[j+1],QR[j+1],QR[j],R[j]-L[j])
   for j,n in [(0,-1),(6,1)]:m.quad('metal_dark',L[j],R[j],QR[j],QL[j],(L[6]+R[6]-L[0]-R[0])*n)
  # Protective actual concentric front ring bars preserve large opening and curved rotor silhouette.
  for rad in [.62,1.05]:
   for i in range(32):
    a=2*math.pi*i/32;b=2*math.pi*(i+1)/32;m.rod('metal_dark',c+[rad*math.cos(a),rad*math.sin(a),.42],c+[rad*math.cos(b),rad*math.sin(b),.42],.025,5)
  for i in range(6):
   a=2*math.pi*i/6;m.rod('metal_dark',c+[.31*math.cos(a),.31*math.sin(a),.42],c+[1.26*math.cos(a),1.26*math.sin(a),.42],.031,5)
  for i in range(12):
   a=2*math.pi*i/12;bolt(m,c+[1.32*math.cos(a),1.32*math.sin(a),.46],[0,0,1],.061)
  # Large connected curving duct route rises above plenum toward rock-mounted exhaust sleeve.
  duct_bend(m,'painted_industrial',[(x,4.0,.37),(x,4.55,.64),(x,5.20,.83),(x,5.92,.79),(x,6.56,.55),(x,7.01,-.02)],.62,18)
  for y in [4.65,5.7,6.62]:m.rod('rusted_metal',(x,y-.07,.78),(x,y+.07,.78),.68,18)
  for y in [.65,4.25]:
   beam(m,'rusted_metal',(x-1.62,y,-.39),(x-1.62,y,.58),.24,.30);beam(m,'rusted_metal',(x+1.62,y,-.39),(x+1.62,y,.58),.24,.30)
  for i in range(10):
   a=x-1.45+i*.322;m.box('metal_dark',(a,.16,.02),(a+.16,.86,.15))
 # Shared cross duct, large lower riser and visibly supported mount, no exact surveyed fit.
 m.box('painted_industrial',(-4.14,7.03,-.55),(4.14,8.08,.57))
 for x in np.linspace(-3.8,3.8,5):
  m.box('rusted_metal',(x-.09,6.99,-.59),(x+.09,8.12,.61));beam(m,'metal_dark',(x,7.16,-.53),(x,6.38,.68),.19,.22)
 for y in [.52,4.72]:
  beam(m,'rusted_metal',(-4.15,y,-.35),(4.15,y,-.35),.24,.30)
 return m

def rock_atlas():
 ny,nx=288,384;yy,xx=np.mgrid[0:ny,0:nx];x=xx/(nx-1);y=yy/(ny-1);rng=np.random.default_rng(91);n=noise(x,y,4.7,56);q=noise(x,y,14,91);f=noise(x,y,37,54);phase=y*7.4+.55*(n-.5)+.11*np.sin(x*14.8+y*.3);v=phase-np.floor(phase);seam=smooth(.01,.055,v)*(1-smooth(.12,.23,v));color=np.array([.42,.39,.31])[None,None,:]*(.72+.31*n+.18*q+.14*f-.25*seam)[...,None];wet=smooth(.48,.83,noise(x,y,17,11,.24))*smooth(.25,.72,n);color=color*(1-wet[...,None]*.42)+np.array([.25,.33,.20])[None,None,:]*wet[...,None]*.42;h=.18*(n-.5)+.06*(q-.5)+.035*(f-.5)-.05*seam;dy,dx=np.gradient(h);N=np.stack([-dx*5,-dy*5,np.ones_like(dx)],axis=-1);N/=np.linalg.norm(N,axis=-1,keepdims=True);COL['continuous-net-cliff-rock']=dict(base=png(color),normal=png(N*.5+.5),rough=.95,metal=0,wrap=33071)
rock_atlas()
def net():
 m=Mesh();L=14.2;H=9.;nx=34;ny=24
 # Continuous freely authored irregular sloped rock backplate. The visible open stabilization net
 # is modeled as real linked wire, not a painted net or alpha-cutout, with actual edge fixation.
 def zz(x,y):return -.50*y+.16*math.sin(x*.9+y*.79)+.13*math.sin(x*1.7-y*1.22)+.07*math.sin(x*3.8+y*2.7)
 def p(x,y,offset=0):return np.array([x,y,zz(x,y)+offset])
 for j in range(ny):
  a=j*H/ny;b=(j+1)*H/ny
  for i in range(nx):
   x=-L/2+L*i/nx;X=-L/2+L*(i+1)/nx;Q=[p(x,a),p(X,a),p(X,b),p(x,b)]
   uv=[(q[0]/L+.5,q[1]/H)for q in Q];m.quad('continuous-net-cliff-rock',*Q,[0,0,1],uv)
 # Closed backing and side lips suitable for standalone study.
 for i in range(nx):
  a=-L/2+i*L/nx;b=-L/2+(i+1)*L/nx
  for y,n in [(0,[0,-1,0]),(H,[0,1,0])]:m.quad('rock_shade',p(a,y),p(b,y),[b,y,-6],[a,y,-6],n)
 for x,n in [(-L/2,[-1,0,0]),(L/2,[1,0,0])]:
  for j in range(ny):
   a=j*H/ny;b=(j+1)*H/ny;m.quad('rock_shade',p(x,a),[x,a,-6],[x,b,-6],p(x,b),n)
 m.box('rock_shade',(-L/2,0,-6.2),(L/2,H,-6))
 # Tensile diamond-wire mesh in actual geometry: irregular source-free slope segments, visible true holes.
 ncol=15;nrow=12;grid=[]
 for j in range(nrow+1):
  y=H*j/nrow;row=[]
  for i in range(ncol+1):
   x=-L/2+.16+(L-.32)*(i+(j%2)*.42)/ncol;x=min(L/2-.16,x);row.append(p(x,y,.14))
  grid.append(row)
 for j in range(nrow):
  for i in range(ncol+1):
   a=grid[j][i]
   for k in [i,i-1 if j%2==0 else i+1]:
    if 0<=k<=ncol and np.linalg.norm(grid[j+1][k]-a)>.1:m.rod('net_wire',a,grid[j+1][k],.017,4)
 # Main edge ropes, periodically anchored to the actual free-form solid backplate.
 for side in [-1,1]:
  x=side*(L/2-.16)
  for j in range(nrow):m.rod('rusted_metal',p(x,H*j/nrow,.22),p(x,H*(j+1)/nrow,.22),.045,6)
 for y in [0,H]:
  for i in range(ncol):m.rod('rusted_metal',p(-L/2+.16+(L-.32)*i/ncol,y,.20),p(-L/2+.16+(L-.32)*(i+1)/ncol,y,.20),.046,6)
 for j in [0,4,8,12]:
  for i in [0,5,10,15]:
   q=grid[j][i];m.rod('steel_brush',q-[0,0,.16],q+[0,0,.02],.12,8);bolt(m,q+[0,0,.04],[0,0,1],.07)
 return m
models=[('cliff-road-rockfall-protection-gallery',gallery),('open-stepped-stormwater-spillway',spillway),('hillside-cultivation-irrigated-terraces',terrace_garden),('cliff-mounted-industrial-ventilation-manifold',ventilation),('tensioned-rockfall-stabilization-net',net)]
rows=[fn().exporter(name)for name,fn in models];M={'format':'GLB/glTF2 local metres','status':'independently authored generic civil landscape/environment art; not a surveyed site or integrated source replacement','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');print(json.dumps(M,indent=2))
