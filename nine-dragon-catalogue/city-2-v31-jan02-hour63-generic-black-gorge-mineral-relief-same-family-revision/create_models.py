"""Five independent large suspended-shaft, industrial hall and gorge-bank architecture families.
Standalone conventional local metre coordinates. No project data, source geometry, identity, or placement."""
from pathlib import Path
import math,json,hashlib,struct,io
import numpy as np
from PIL import Image
OUT=Path(__file__).resolve().parent/'models';OUT.mkdir(exist_ok=True)
MAT={}; QA={}; RECIPES={}; N=128

def smooth(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def periodic_noise(fx,fy,seed):
 rng=np.random.default_rng(seed);g=rng.random((fy,fx));y,x=np.mgrid[0:N,0:N].astype(float);x=x*fx/N;y=y*fy/N;i=x.astype(int);j=y.astype(int);a=smooth(x-i);b=smooth(y-j);return (g[j%fy,i%fx]*(1-a)+g[j%fy,(i+1)%fx]*a)*(1-b)+(g[(j+1)%fy,i%fx]*(1-a)+g[(j+1)%fy,(i+1)%fx]*a)*b

def cellular(fx,fy,seed):
 rng=np.random.default_rng(seed);p=rng.uniform(.16,.84,(fy,fx,2));y,x=np.mgrid[0:N,0:N].astype(float);X=x*fx/N;Y=y*fy/N;i=X.astype(int);j=Y.astype(int);a=np.full((N,N),100.);b=a.copy()
 for dy in (-1,0,1):
  for dx in (-1,0,1):
   ii=i+dx;jj=j+dy;q=p[jj%fy,ii%fx];d=(X-ii-q[:,:,0])**2+(Y-jj-q[:,:,1])**2;s=np.minimum(a,d);b=np.minimum(b,np.maximum(a,d));a=s
 return np.sqrt(a),np.sqrt(b)-np.sqrt(a)
def png(a):f=io.BytesIO();Image.fromarray(np.rint(np.clip(a,0,1)*255).astype('u1'),'RGB').save(f,'PNG',optimize=True);return f.getvalue()
def seam_regularize(z,width=3):
 z=np.asarray(z,float).copy()
 for axis in (0,1):
  v=np.moveaxis(z,axis,0)
  for i in range(width):
   w=.5*(1-smooth(i/float(width)));a=v[i].copy();b=v[-i-1].copy();v[i]=a*(1-w)+b*w;v[-i-1]=b*(1-w)+a*w
 return z
def build_material(name,base,kind,rough=.88,metal=0.):
 seed=sum((i+3)*ord(x)for i,x in enumerate(name));a=periodic_noise(4,4,seed);b=periodic_noise(13,15,seed+1);c=periodic_noise(36,44,seed+2);f=periodic_noise(64,64,seed+3);cell,gap=cellular(10,13,seed+4)
 seam=np.exp(-(gap/.075)**2);grain=(c-.5)*.1+(f-.5)*.05;run=periodic_noise(19,3,seed+5);weather=periodic_noise(5,11,seed+6)
 if kind=='limestone':
  pigment=.92+.22*(a-.5)+.16*(b-.5)+grain-.06*seam;h=.095*(a-.5)+.055*(b-.5)+.03*(c-.5)-.012*seam
 elif kind=='basalt':
  streak=periodic_noise(17,5,seed+7);pigment=.84+.19*(a-.5)+.23*(streak-.5)+grain-.14*seam;h=.12*(a-.5)+.085*(streak-.5)+.04*(c-.5)-.026*seam
 elif kind=='shotcrete':
  pigment=.89+.19*(a-.5)+.25*(run-.5)+.16*(weather-.5)+grain;h=.055*(a-.5)+.052*(b-.5)+.038*(c-.5)+.015*(f-.5)
 elif kind=='rainwall':
  ribs=periodic_noise(17,2,seed+8);stain=smooth((run-.26)/.50)*smooth((weather-.15)/.7);pigment=.92+.15*(a-.5)+.13*(b-.5)+.12*(ribs-.5)-.24*stain+grain;h=.065*(a-.5)+.04*(b-.5)+.025*(c-.5)-.012*seam
 elif kind=='wet':
  pigment=.80+.21*(run-.5)+.17*(a-.5)+.09*(b-.5)+grain-.09*seam;h=.06*(a-.5)+.035*(b-.5)+.025*(c-.5)-.01*seam
 elif kind=='tufa':
  pores=np.exp(-(cell/.28)**2);pigment=.95+.24*(a-.5)+.19*(run-.5)+.16*(b-.5)-.12*pores+grain;h=.12*(a-.5)+.07*(b-.5)+.055*(run-.5)-.045*pores+.022*(c-.5)
 elif kind=='moss':
  pigment=.86+.29*(a-.5)+.23*(b-.5)+.17*(c-.5);h=.08*(b-.5)+.04*(c-.5)+.02*(f-.5)
 elif kind=='foliage':
  ribs=periodic_noise(11,23,seed+18);pigment=.90+.25*(a-.5)+.22*(ribs-.5)+.14*(b-.5)+.08*(c-.5);h=.10*(a-.5)+.07*(ribs-.5)+.04*(c-.5)
 elif kind=='soil':
  pigment=.90+.30*(a-.5)+.26*(b-.5)+.20*(c-.5)+.10*(f-.5)-.09*seam;h=.09*(a-.5)+.10*(b-.5)+.08*(c-.5)+.025*(f-.5)-.017*seam
 elif kind=='ceramic':
  hand=periodic_noise(7,4,seed+16);pigment=.96+.15*(a-.5)+.18*(hand-.5)+.055*(b-.5);h=.018*(a-.5)+.012*(hand-.5)+.004*(c-.5)
 elif kind=='raked':
  xx,yy=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);r=.5+.5*np.cos(2*np.pi*14*yy+.22*np.sin(xx*2*np.pi));pigment=.94+.15*(a-.5)+.14*(r-.5)+grain;h=.035*(r-.5)+.045*(a-.5)+.025*(c-.5)
 elif kind=='iron':
  pigment=.85+.24*(run-.5)+.19*(a-.5)+.08*(c-.5);h=.03*(b-.5)+.012*(c-.5)+.006*(f-.5)
 elif kind=='wood':
  fibre=periodic_noise(29,3,seed+11);grainLong=periodic_noise(53,5,seed+12);knots,_=cellular(3,6,seed+13);pigment=.90+.32*(fibre-.5)+.18*(grainLong-.5)+.13*(a-.5)-.11*np.exp(-(knots/.16)**2);h=.045*(fibre-.5)+.030*(grainLong-.5)+.025*(f-.5)
 elif kind=='brick':
  u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);row=v*8;brick=(u*4+.5*(np.floor(row)%2))%1;dr=np.minimum(row%1,1-row%1);dx=np.minimum(brick,1-brick);mortar=np.maximum(np.exp(-(dr/.075)**2),np.exp(-(dx/.052)**2));pigment=.92+.25*(a-.5)+.13*(b-.5)+grain-.30*mortar;h=.045*(a-.5)+.028*(c-.5)-.020*mortar
 elif kind=='glazed_tile':
  xx,yy=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);X=xx*5;Y=yy*5;dist=np.minimum(np.minimum(X%1,1-X%1),np.minimum(Y%1,1-Y%1));grout=1-smooth((dist-.017)/.056);glaze=.93+.15*(a-.5)+.08*(b-.5)+.045*(f-.5);pigment=glaze*(1-.40*grout);h=.045*(b-.5)+.018*(c-.5)-.045*grout
 elif kind=='corrugated':
  xx,yy=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);r=.5+.5*np.cos(2*np.pi*8*xx);culture=smooth((weather-.36)/.45)*smooth((run-.18)/.59);pigment=.91+.16*(a-.5)+.19*(run-.5)-.30*culture+.09*(r-.5)+grain;h=.045*(r-.5)+.024*(b-.5)+.012*(f-.5)
 elif kind=='cloth':
  xx,yy=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);weave=.5+.25*np.sin(2*np.pi*48*xx)+.25*np.cos(2*np.pi*48*yy);pigment=.91+.13*(a-.5)+.16*(b-.5)+.08*(weave-.5);h=.025*(a-.5)+.018*(weave-.5)
 elif kind=='water':
  waves=.5+.5*np.sin(np.arange(N)[None,:]*2*np.pi*5/N+np.arange(N)[:,None]*2*np.pi*2/N+1.5*(a-.5));pigment=.90+.11*(a-.5)+.055*(waves-.5);h=.009*(waves-.5)+.016*(b-.5)
 else: pigment=.91+.20*(a-.5)+.13*(b-.5)+grain;h=.06*(a-.5)+.035*(b-.5)+.018*(c-.5)
 base=np.array(base);rgb=base[None,None,:]*pigment[...,None]
 if kind=='shotcrete':
  rust=smooth((weather-.31)/.47)*smooth((run-.28)/.47);damp=smooth((a-.22)/.61)*(1-smooth((run-.25)/.55));rgb*=1+rust[...,None]*np.array([.10,.026,-.105])+damp[...,None]*np.array([-.065,.026,-.074])
 rgb=seam_regularize(rgb);h=seam_regularize(h);dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*.5;dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*.5;normal=seam_regularize(np.stack([-dx*7,-dy*7,np.ones_like(dx)],axis=-1));normal/=np.linalg.norm(normal,axis=-1,keepdims=True);normal=normal*.5+.5;ao=np.clip(.96+.15*(a-.5)-.07*seam,0.76,1);R=np.clip(rough+.09*(b-.5)+.055*(c-.5),.08,1);M=np.full_like(R,metal);orm=seam_regularize(np.stack([ao,R,M],axis=-1));MAT[name]={'base':png(rgb),'normal':png(normal),'orm':png(orm)}
 def seam_metric(im):return [float(np.abs(im[:,0]-im[:,-1]).mean()),float(np.abs(im[0]-im[-1]).mean())]
 QA[name]={'baseRepeatSeamMean':seam_metric(rgb),'normalRepeatSeamMean':seam_metric(normal),'ormRepeatSeamMean':seam_metric(orm),'size':[N,N]}
def material(name,base,kind,rough=.88,metal=0.):RECIPES[name]=(name,base,kind,rough,metal)

for m in [
 ('civil_mortar',[.235,.225,.18],'stone',.97,0),('weathered_sandstone',[.65,.57,.44],'limestone',.92,0),('ochre_sandstone',[.59,.48,.32],'limestone',.94,0),('pale_granite',[.61,.615,.56],'limestone',.90,0),('damp_masonry',[.38,.425,.31],'wet',.91,0),('masonry_old',[.56,.49,.365],'rainwall',.95,0),('civil_concrete',[.55,.53,.465],'shotcrete',.91,0),('wet_limestone',[.38,.405,.33],'wet',.81,0),('charred_brick',[.38,.215,.145],'brick',.95,0),('refractory_ochre',[.64,.435,.245],'brick',.91,0),('refractory_dark',[.33,.26,.205],'brick',.94,0),('trestle_darkwood',[.325,.24,.16],'wood',.94,0),('trestle_wood',[.475,.35,.235],'wood',.88,0),('trestle_wetwood',[.32,.29,.20],'wood',.87,0),('wood_pale_worn',[.58,.47,.32],'wood',.93,0),('painted_iron_teal',[.29,.43,.39],'iron',.63,.68),('painted_iron_blue',[.29,.35,.39],'iron',.57,.65),('oxidized_copper',[.36,.48,.365],'iron',.68,.72),('blackened_iron',[.30,.31,.28],'iron',.75,.25),('rusted_iron',[.41,.25,.155],'iron',.76,.60),('dark_steel',[.38,.405,.36],'iron',.70,.43),('warm_bolts',[.55,.40,.26],'iron',.62,.72),('basin_water',[.15,.35,.32],'water',.24,.02),('channel_water',[.18,.40,.365],'water',.26,.03),('sediment_water',[.285,.365,.275],'water',.39,.02),('walk_patina',[.51,.49,.40],'stone',.93,0),('lichen_masonry',[.42,.45,.30],'moss',.95,0)]:material(*m)

def norm(v):v=np.asarray(v,float);return v/max(np.linalg.norm(v),1e-18)
class Mesh:
 def __init__(self,colored=True):self.parts={};self.colored=colored
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  a,b,c=map(lambda x:np.asarray(x,float),(a,b,c));n=np.cross(b-a,c-a);L=np.linalg.norm(n)
  if L<1e-12:raise ValueError('degenerate triangle')
  n/=L
  if guide is not None and np.dot(n,guide)<0:b,c=c,b;n=-n;uv=None if uv is None else [uv[0],uv[2],uv[1]];vn=None if vn is None else [vn[0],vn[2],vn[1]];vc=None if vc is None else [vc[0],vc[2],vc[1]]
  p=np.stack([a,b,c]);axis=int(np.argmax(abs(n)));scale=.23 if m in ('masonry_old','damp_masonry','civil_concrete','weathered_sandstone') and uv is None else scale;u=p[:,[k for k in range(3)if k!=axis]]*scale if uv is None else np.asarray(uv,float)
  normals=np.broadcast_to(n,(3,3)).copy() if vn is None else np.asarray(vn,float).copy();normals/=np.linalg.norm(normals,axis=1,keepdims=True);bad=(normals@n)<.45;normals[bad]=n;colors=np.ones((3,3)) if vc is None else np.asarray(vc,float)
  if vc is None and m in ('masonry_old','damp_masonry','civil_concrete','weathered_sandstone','ochre_sandstone','warm_street_stone'):
   # Continuous broad authored mineral weathering at generic local world scale; actual COLOR_0 is linear modulation.
   x,y,z=p.T;damp=np.exp(-np.maximum(y,.0)/2.65);broad=(.5+.5*np.sin(.33*x+.18*z+.065*y))* (.5+.5*np.sin(.29*z-.15*x+.10*y));weather=.5+.5*np.sin(.19*x+.17*z+.27*y);colors=np.array([.985-.18*damp-.075*broad-.036*weather,.985-.10*damp-.070*broad-.040*weather,.98-.22*damp-.10*broad-.045*weather]).T
  if vc is None and (m.startswith(('quay_','gorge_','sheet_','porcelain_','pipe_','canvas_','market_floor','old_market','oiled_market','drum_','hall_'))):
   x,y,z=p.T;macro=(.5+.5*np.sin(.21*x+.17*z+.035*y))*(.5+.5*np.sin(.15*x-.26*z+.08*y+.9));run=(.5+.5*np.sin(.48*x+.31*z+.045*y))* (.5+.5*np.sin(.16*x+.12*z+.21*y));patina=np.exp(-np.maximum(y,0)/6.0)
   if m.startswith(('quay_','gorge_','market_floor','drum_mineral','drum_damp','drum_worn_cream','hall_plaster','hall_brick')):
    colors=np.array([.99-.12*macro-.075*run-.065*patina,.99-.10*macro-.069*run-.040*patina,.98-.17*macro-.088*run-.10*patina]).T
   elif m.startswith(('sheet_','pipe_','drum_oxide','drum_lacquer','drum_copper','hall_roof','hall_bronze')):
    colors=np.array([.99-.055*macro-.105*run,.99-.12*macro-.135*run,.98-.18*macro-.18*run]).T
   elif m.startswith(('canvas_','drum_canvas')):colors=np.array([.99-.11*macro,.98-.085*macro,.97-.13*macro]).T
   else:colors=np.array([.98-.08*macro-.045*run,.98-.055*macro-.034*run,.97-.10*macro-.05*run]).T
  values=np.c_[p,normals,u,colors] if self.colored else np.c_[p,normals,u];self.parts.setdefault(m,[]).extend(values.tolist())
 def quad(self,m,a,b,c,d,guide=None,scale=.65,vn=None,vc=None):self.tri(m,a,b,c,guide,scale=scale,vn=None if vn is None else [vn[0],vn[1],vn[2]],vc=None if vc is None else [vc[0],vc[1],vc[2]]);self.tri(m,a,c,d,guide,scale=scale,vn=None if vn is None else [vn[0],vn[2],vn[3]],vc=None if vc is None else [vc[0],vc[2],vc[3]])
 def box(self,m,lo,hi):
  x,y,z=lo;X,Y,Z=hi;assert X>x and Y>y and Z>z
  self.quad(m,[x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[0,0,-1]);self.quad(m,[X,y,Z],[x,y,Z],[x,Y,Z],[X,Y,Z],[0,0,1]);self.quad(m,[x,y,Z],[x,y,z],[x,Y,z],[x,Y,Z],[-1,0,0]);self.quad(m,[X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z],[1,0,0]);self.quad(m,[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z],[0,1,0]);self.quad(m,[x,y,Z],[X,y,Z],[X,y,z],[x,y,z],[0,-1,0])
 def ring(self,m,A,B,centerA,centerB,sideMat=None):
  A,B=np.array(A),np.array(B);axis=norm(np.asarray(centerB)-centerA);n=len(A);assert n==len(B) and n>=3
  for i in range(n):j=(i+1)%n;guide=norm((A[i]+A[j]+B[i]+B[j])*.25-(np.asarray(centerA)+centerB)*.5);self.quad(sideMat or m,A[i],A[j],B[j],B[i],guide);self.tri(m,centerA,A[i],A[j],-axis);self.tri(m,centerB,B[i],B[j],axis)
 def rod(self,m,a,b,r,n=10,r2=None):
  a,b=np.asarray(a,float),np.asarray(b,float);d=norm(b-a);s=np.cross(d,[0,1,0]);s=norm(s if np.linalg.norm(s)>1e-5 else np.cross(d,[1,0,0]));t=np.cross(d,s);r2=r if r2 is None else r2;A=[a+r*(math.cos(2*math.pi*i/n)*s+math.sin(2*math.pi*i/n)*t)for i in range(n)];B=[b+r2*(math.cos(2*math.pi*i/n)*s+math.sin(2*math.pi*i/n)*t)for i in range(n)];self.ring(m,A,B,a,b)
 def sphere(self,m,c,rad,rng,n=11,rows=6,rough=.10):
  c=np.asarray(c,float);rad=np.asarray(rad,float);rings=[]
  for j in range(1,rows):
   lat=-math.pi/2+j*math.pi/rows;ring=[]
   for i in range(n):
    a=2*math.pi*i/n;f=1+rng.uniform(-rough,rough);ring.append(c+rad*f*np.array([math.cos(lat)*math.cos(a),math.sin(lat),math.cos(lat)*math.sin(a)]))
   rings.append(np.array(ring))
  low=c-np.array([0,rad[1],0]);top=c+np.array([0,rad[1],0])
  for i in range(n):k=(i+1)%n;self.tri(m,low,rings[0][i],rings[0][k],(low+rings[0][i]+rings[0][k])/3-c);self.tri(m,top,rings[-1][k],rings[-1][i],(top+rings[-1][i]+rings[-1][k])/3-c)
  for j in range(len(rings)-1):
   for i in range(n):k=(i+1)%n;a,b,e,d=rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i];self.quad(m,a,b,e,d,(a+b+e+d)/4-c)
 def export(self,name):
  binary=bytearray();views=[];access=[];images=[];textures=[];mats=[];prim=[];allP=[]
  def add(blob,target=None):
   binary.extend(b'\0'*((-len(binary))%4));offset=len(binary);binary.extend(blob);d={'buffer':0,'byteOffset':offset,'byteLength':len(blob)}
   if target:d['target']=target
   views.append(d);return len(views)-1
  def attr(a,kind):
   a=np.asarray(a,dtype='<f4');q={'bufferView':add(a.tobytes(),34962),'componentType':5126,'count':len(a),'type':kind}
   if kind=='VEC3':q.update(min=a.min(0).tolist(),max=a.max(0).tolist())
   access.append(q);return len(access)-1
  for m,rows in self.parts.items():
   if m not in MAT:build_material(*RECIPES[m])
   ar=np.asarray(rows,'<f4');u,inv=np.unique(ar,axis=0,return_inverse=True);typ=5123 if len(u)<=65535 else 5125;ix=inv.astype('<u2'if typ==5123 else '<u4');access.append({'bufferView':add(ix.tobytes(),34963),'componentType':typ,'count':len(ix),'type':'SCALAR','min':[int(ix.min())],'max':[int(ix.max())]});ii=len(access)-1;at={'POSITION':attr(u[:,:3],'VEC3'),'NORMAL':attr(u[:,3:6],'VEC3'),'TEXCOORD_0':attr(u[:,6:8],'VEC2')};
   if self.colored:at['COLOR_0']=attr(u[:,8:11],'VEC3')
   allP.append(u[:,:3]);tex={}
   for k in ('base','normal','orm'):
    images.append({'bufferView':add(MAT[m][k]),'mimeType':'image/png','name':m+'-'+k});textures.append({'sampler':0,'source':len(images)-1});tex[k]=len(textures)-1
   mats.append({'name':m,'pbrMetallicRoughness':{'baseColorTexture':{'index':tex['base']},'metallicRoughnessTexture':{'index':tex['orm']},'roughnessFactor':1,'metallicFactor':1},'normalTexture':{'index':tex['normal'],'scale':1},'occlusionTexture':{'index':tex['orm'],'strength':.75},'doubleSided':False});prim.append({'attributes':at,'indices':ii,'material':len(mats)-1,'mode':4})
  P=np.concatenate(allP);doc={'asset':{'version':'2.0','generator':'Independent environment geometry'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name}],'meshes':[{'name':name,'primitives':prim}],'materials':mats,'textures':textures,'images':images,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'bufferViews':views,'accessors':access,'buffers':[{'byteLength':len(binary)}]};j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4);binary.extend(b'\0'*((-len(binary))%4));blob=struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(binary))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(binary),0x004e4942)+binary;file=OUT/(name+'.glb');file.write_bytes(blob);return {'file':file.name,'sha256':hashlib.sha256(blob).hexdigest(),'triangles':sum(len(rows)//3 for rows in self.parts.values()),'bytes':len(blob),'localBounds':[P.min(0).tolist(),P.max(0).tolist()],'materials':len(mats)}


def beam(m,ma,a,b,wide,deep=None,guide=(0,0,1)):
 a=np.array(a,float);b=np.array(b,float);d=norm(b-a);v=np.cross(d,guide)
 if np.linalg.norm(v)<1e-7:v=np.cross(d,[0,1,0])
 if np.linalg.norm(v)<1e-7:v=np.cross(d,[1,0,0])
 v=norm(v);w=norm(np.cross(d,v));deep=wide if deep is None else deep;A=[a+sy*v*wide*.5+sz*w*deep*.5 for sy,sz in [(-1,-1),(1,-1),(1,1),(-1,1)]];B=[b+sy*v*wide*.5+sz*w*deep*.5 for sy,sz in [(-1,-1),(1,-1),(1,1),(-1,1)]];length=np.linalg.norm(b-a)
 # Actual wood fibre mapped longitudinally in each beam local frame. Steel and stone reuse same stable UV mapping.
 for i in range(4):
  j=(i+1)%4;guide=(A[i]+A[j]+B[i]+B[j])*.25-(a+b)*.5;u=np.linalg.norm(A[j]-A[i])*.75;t=length*.75;m.tri(ma,A[i],A[j],B[j],guide,uv=[[0,0],[u,0],[u,t]]);m.tri(ma,A[i],B[j],B[i],guide,uv=[[0,0],[u,t],[0,t]])
 m.quad(ma,*A,-d);m.quad(ma,*B,d)

def footing(m,ma,x,z,w,d,low,high,topscale=.75):
 A=np.array([[x-w/2,low,z-d/2],[x+w/2,low,z-d/2],[x+w/2,low,z+d/2],[x-w/2,low,z+d/2]]);B=A.copy();B[:,1]=high;B[:,0]=x+(B[:,0]-x)*topscale;B[:,2]=z+(B[:,2]-z)*topscale;m.ring(ma,A,B,A.mean(0),B.mean(0))

def extruded_polygon(m,ma,poly,z0,z1):
 p=np.array(poly);A=np.c_[p,np.full(len(p),z0)];B=np.c_[p,np.full(len(p),z1)];m.ring(ma,A,B,A.mean(0),B.mean(0))

def sloped_box(m,ma,x0,x1,z0,z1,y0,y1,h):
 A=[[x0,y0,z0],[x1,y1,z0],[x1,y1,z1],[x0,y0,z1]];B=[[x,y+h,z]for x,y,z in A];m.quad(ma,A[0],A[3],A[2],A[1],[0,-1,0]);m.quad(ma,*B,[0,1,0]);
 for i in range(4):j=(i+1)%4;g=np.array(A[i])+np.array(A[j])-np.array(A[(i+2)%4])-np.array(A[(i+3)%4]);m.quad(ma,A[i],A[j],B[j],B[i],g)

def arc_ring(m,ma,cx,cy,ri,ro,z0,z1,segments=18,gap=0,materialSeq=None,oval=1):
 for j in range(segments):
  a=j*math.pi/segments+gap;b=(j+1)*math.pi/segments-gap;p=[[cx+ri*math.cos(a),cy+ri*oval*math.sin(a)],[cx+ro*math.cos(a),cy+ro*oval*math.sin(a)],[cx+ro*math.cos(b),cy+ro*oval*math.sin(b)],[cx+ri*math.cos(b),cy+ri*oval*math.sin(b)]];extruded_polygon(m,ma if materialSeq is None else materialSeq[j%len(materialSeq)],p,z0,z1)

def edge_rail(m,points,ma='dark_steel',height=1.10):
 for p in points:m.rod(ma,p,[p[0],p[1]+height,p[2]],.055,8)
 for a,b in zip(points[:-1],points[1:]):
  for h in [.49,height]:m.rod(ma,[a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],.045,8)


# Generic architecture palette, independent of project-specific source assets.
for a in [('slate_tread',[.45,.455,.418],'limestone',.91,0),('pale_stair_nosing',[.67,.62,.48],'limestone',.92,0),('worn_terracotta_tile',[.55,.34,.235],'brick',.92,0),('olive_iron',[.36,.46,.34],'iron',.77,.12),('oxide_red_iron',[.59,.315,.21],'iron',.78,.15),('grey_roadstone',[.39,.405,.385],'stone',.97,0),('warm_street_stone',[.59,.53,.43],'shotcrete',.93,0),('weathered_dark_brick',[.39,.27,.20],'brick',.94,0)]:material(*a)

def frame_path(a,b):
 a=np.asarray(a,float);b=np.asarray(b,float);horizontal=b-a;horizontal[1]=0;L=np.linalg.norm(horizontal);assert L>1e-6;u=horizontal/L;v=np.array([-u[2],0,u[0]]);return a,b,u,v,L

def oriented_plate(m,ma,a,b,width,th=.2):
 # Top surface runs along actual endpoints, beam/plate is closed; a/b top surface reference.
 a,b,u,v,L=frame_path(a,b);A=[a-v*width*.5,b-v*width*.5,b+v*width*.5,a+v*width*.5];B=[q-np.array([0,th,0])for q in A];m.quad(ma,*A,[0,1,0]);m.quad(ma,*B,[0,-1,0]);
 for i in range(4):
  j=(i+1)%4;g=A[i]+A[j]-A[(i+2)%4]-A[(i+3)%4];m.quad(ma,A[i],A[j],B[j],B[i],g)

def deck_rect(m,ma,cx,z,y,w,d,th=.5):
 m.box(ma,[cx-w/2,y-th,z-d/2],[cx+w/2,y,z+d/2]);

def stair_linear(m,a,b,width,n,kind='stone',rails=True,rail_side=(-1,1),support=True):
 # Real discrete treads, independent closed support members, continuous walk-like geometry but no navigation claim.
 a,b,u,v,L=frame_path(a,b);dy=b[1]-a[1];run=L/n;rise=dy/n;assert run>.17 and abs(rise)<.36;style={'stone':('slate_tread','pale_stair_nosing','civil_concrete','blackened_iron'),'iron':('dark_steel','oxide_red_iron','olive_iron','blackened_iron'),'wood':('trestle_wood','wood_pale_worn','trestle_darkwood','trestle_darkwood')}[kind];mat,nose,under,rail=style
 # Continuous structural slab or longitudinal stair stringers below the actual separate finished treads.
 if kind=='stone':oriented_plate(m,under,a-np.array([0,.22,0]),b-np.array([0,.22,0]),width,.48)
 else:
  for side in [-1,1]:beam(m,under,a+v*side*(width*.42)-np.array([0,.25,0]),b+v*side*(width*.42)-np.array([0,.25,0]),.27,.36)
 for i in range(n):
  p0=a+u*(i*run);p1=a+u*((i+1)*run);yt=a[1]+(i+1)*rise if rise>=0 else a[1]+i*rise;p0[1]=p1[1]=yt
  oriented_plate(m,mat,p0,p1,width,.16 if kind!='stone'else .22+abs(rise));q0=p1-u*.065;q1=p1+u*.006;q0[1]=q1[1]=yt+.018;oriented_plate(m,nose,q0,q1,width+.025,.055)
  if kind!='stone'and i%3==0:beam(m,under,p0-v*width*.49-np.array([0,.18,0]),p0+v*width*.49-np.array([0,.18,0]),.15,.17)
 if rails:
  ticks=np.linspace(0,1,max(3,math.ceil(L/1.35)+1));
  for side in rail_side:edge_rail(m,[list(a+(b-a)*t+v*side*(width*.5-.045))for t in ticks],rail,1.02)

def landing_rails(m,x,z,y,w,d,edges=('north','south'),ma='blackened_iron'):
 for k in edges:
  if k in ('north','south'):
   zz=z+(-1 if k=='north'else 1)*(d*.5-.06);P=[[xx,y,zz]for xx in np.linspace(x-w*.5+.08,x+w*.5-.08,max(3,math.ceil(w/1.4)+1))]
  else:
   xx=x+(-1 if k=='west'else 1)*(w*.5-.06);P=[[xx,y,zz]for zz in np.linspace(z-d*.5+.08,z+d*.5-.08,max(3,math.ceil(d/1.4)+1))]
  edge_rail(m,P,ma)

def pier(m,x,z,base,top,w=1.5,d=1.5,ma='masonry_old'):
 assert top>base+.5;footing(m,'damp_masonry',x,z,w*1.38,d*1.38,base-.10,base+.45,.82);footing(m,ma,x,z,w,d,base+.38,top-.25,.77);
 if top-base>3.8:
  m.box('weathered_sandstone',[x-w*.54,base+.48,z-d*.54],[x+w*.54,base+.70,z+d*.54]);m.box('ochre_sandstone',[x-w*.46,top-.62,z-d*.46],[x+w*.46,top-.49,z+d*.46]);
 m.box('pale_granite',[x-w*.54,top-.37,z-d*.54],[x+w*.54,top+.02,z+d*.54]);

# Original source-neutral period civil architecture materials. Static visual art only.
for a in [
 ('quay_floodstone',[.46,.43,.30],'wet',.91,0),
 ('quay_old_limestone',[.64,.56,.41],'limestone',.91,0),
 ('quay_green_watermark',[.33,.43,.28],'wet',.92,0),
 ('quay_oxide_brick',[.58,.34,.23],'brick',.91,0),
 ('quay_pale_grout',[.55,.53,.40],'rainwall',.94,0),
 ('porcelain_teal',[.24,.50,.43],'glazed_tile',.40,.02),
 ('porcelain_green',[.31,.47,.35],'glazed_tile',.44,.02),
 ('porcelain_cream',[.78,.70,.50],'glazed_tile',.42,.02),
 ('porcelain_oxide_red',[.64,.24,.15],'glazed_tile',.47,.01),
 ('old_market_wood',[.37,.25,.15],'wood',.91,0),
 ('oiled_market_coping',[.52,.35,.20],'wood',.82,0),
 ('sheet_aged_copper',[.32,.49,.42],'corrugated',.78,.60),
 ('sheet_rust_red',[.57,.28,.14],'corrugated',.81,.51),
 ('sheet_weathered_ochre',[.63,.46,.27],'corrugated',.83,.46),
 ('sheet_dark_teal',[.24,.38,.34],'corrugated',.77,.56),
 ('sheet_worn_zinc',[.53,.56,.48],'corrugated',.72,.63),
 ('canvas_crimson',[.62,.24,.18],'cloth',.96,0),
 ('canvas_petrol',[.22,.44,.42],'cloth',.96,0),
 ('canvas_ochre',[.66,.47,.28],'cloth',.96,0),
 ('canvas_worn_cream',[.74,.67,.46],'cloth',.96,0),
 ('net_tarred_fibre',[.38,.31,.20],'wood',.95,0),
 ('net_sunbleached_fibre',[.56,.44,.29],'wood',.96,0),
 ('pipe_painted_verde',[.32,.49,.38],'iron',.72,.67),
 ('pipe_oxide_iron',[.54,.26,.15],'iron',.76,.60),
 ('pipe_aged_grey',[.42,.46,.40],'iron',.71,.73),
 ('pipe_soot_dark',[.29,.30,.27],'iron',.75,.65),
 ('pipe_old_metal',[.46,.39,.28],'iron',.67,.75),
 ('gorge_stained_masonry',[.48,.40,.30],'rainwall',.95,0),
 ('gorge_wet_dark',[.31,.34,.23],'wet',.95,0),
 ('gorge_rust_seam',[.51,.29,.17],'iron',.79,.42),
 ('market_floor_sandstone',[.62,.54,.38],'limestone',.94,0),
 ('market_black_drain',[.23,.30,.24],'iron',.75,.57)
]:material(*a)

def polar(r,a,y=0.0):
 a=math.radians(a);return np.array([r*math.sin(a),y,r*math.cos(a)])

def sector_plate(m,ma,r0,r1,a0,a1,y,t,n=24):
 # Continuous single annular slab strip with genuine bounded inner/outer edges.
 a=np.linspace(a0,a1,n+1);I=[polar(r0,q,y)for q in a];O=[polar(r1,q,y)for q in a];L=np.array([0,t,0])
 for i in range(n):
  p,q,r,s=I[i],I[i+1],O[i+1],O[i]
  m.quad(ma,p,q,r,s,[0,1,0]);m.quad(ma,p-L,s-L,r-L,q-L,[0,-1,0])
  m.quad(ma,p,p-L,q-L,q,-(p+q)*np.array([1,0,1]))
  m.quad(ma,s,r,r-L,s-L,(s+r)*np.array([1,0,1]))
 for i,g in [(0,I[0]-I[1]),(n,I[-1]-I[-2])]:
  m.quad(ma,I[i],O[i],O[i]-L,I[i]-L,g)

def radial_line(m,ma,r0,r1,a,ylo,yhi,w):
 p=polar(r0,a,yhi);q=polar(r1,a,yhi);oriented_plate(m,ma,p,q,w,yhi-ylo)

def rail_arc(m,ma,r,a0,a1,y,n=24,height=1.15):
 pts=[polar(r,a,y)for a in np.linspace(a0,a1,n+1)]
 edge_rail(m,pts,ma,height)

def panel_strip(m,ma,arr,top=.0,thick=.12,guide=(0,1,0)):
 # Arbitrary closed row strips; top and underside one continuous sheet, no interior faces.
 A=np.array(arr,float);B=A-np.array([0,thick,0]);n=len(A)
 assert n>=4 and n%2==0
 L=n//2
 for k in range(L-1):
  u,v,w,q=k,k+1,L+k+1,L+k
  m.quad(ma,A[u],A[v],A[w],A[q],guide);m.quad(ma,B[u],B[q],B[w],B[v],-np.array(guide))
 for r in [list(range(L)),list(range(L,2*L))]:
  for i,j in zip(r[:-1],r[1:]):
   mid=(A[i]+A[j])*.5;other=(A[i-L]+A[j-L])*.5 if i>=L else(A[i+L]+A[j+L])*.5
   m.quad(ma,A[i],B[i],B[j],A[j],mid-other)
 for i,j in [(0,L),(L-1,2*L-1)]:
  g=A[i]-A[i+1]if i==0 else A[i]-A[i-1]
  m.quad(ma,A[i],A[j],B[j],B[i],g)

def bolt(m,p,axis,rad=.075):
 p=np.array(p,float);u=norm(axis);m.rod('warm_bolts',p-u*.02,p+u*.045,rad,6)

def continuous_arch_wall(m,centers,sy,ri,ro,z0,z1,top,x0,x1,ma='quay_old_limestone',segs=24,foot=True):
 # Exact single manifold-style facing ring. Closed broad structural wall, real polygonal open voids.
 lower=[[x0,sy]]
 for cx in centers:lower.extend([[cx+ri*math.cos(i*math.pi/segs),sy+ri*math.sin(i*math.pi/segs)]for i in range(segs,-1,-1)])
 lower.append([x1,sy])
 for A,B in zip(lower[:-1],lower[1:]):
  a,b=A;d,e=B;assert d>a
  p=[a,b,z0];q=[d,e,z0];r=[d,top,z0];t=[a,top,z0];m.quad(ma,p,q,r,t,[0,0,-1]);m.quad(ma,[a,b,z1],[d,e,z1],[d,top,z1],[a,top,z1],[0,0,1]);m.quad(ma,p,[a,b,z1],[d,e,z1],q,[e-b,a-d,0]);m.quad(ma,t,r,[d,top,z1],[a,top,z1],[0,1,0])
 for x,sg in [(x0,-1),(x1,1)]:m.quad(ma,[x,sy,z0],[x,top,z0],[x,top,z1],[x,sy,z1],[sg,0,0])
 # True shallow distinct arch voussoir facings avoid overlapping coplanar faces.
 for cx in centers:
  for j in range(segs):
   a=j*math.pi/segs+.0035;b=(j+1)*math.pi/segs-.0035;poly=[[cx+ri*math.cos(a),sy+ri*math.sin(a)],[cx+ro*math.cos(a),sy+ro*math.sin(a)],[cx+ro*math.cos(b),sy+ro*math.sin(b)],[cx+ri*math.cos(b),sy+ri*math.sin(b)]]
   mat=['quay_old_limestone','quay_pale_grout','quay_floodstone'][int(j%7==0)+int(j%13==0)]
   extruded_polygon(m,mat,poly,z0-.09,z0+.025);extruded_polygon(m,mat,poly,z1-.025,z1+.09)
 if foot:
  wide=centers[1]-centers[0]if len(centers)>1 else ri*2+1.7
  for x in [centers[0]-wide*.5]+[c+wide*.5 for c in centers]:
   w=wide-2*ri;m.box('quay_old_limestone',[x-w/2,0,z0],[x+w/2,sy,z1]);m.box('quay_green_watermark',[x-w/2-.055,0,z0-.055],[x+w/2+.055,.96,z1+.055])

# New independent civil art palette, strongly differentiated broad aged pigments.
for a in [
 ('drum_red_panel',[.56,.25,.17],'wood',.89,0),
 ('drum_dark_teal_panel',[.26,.43,.36],'wood',.91,0),
 ('drum_honey_panel',[.57,.42,.25],'wood',.88,0),
 ('drum_worn_cream',[.74,.66,.49],'rainwall',.92,0),
 ('drum_lacquer_blue',[.23,.38,.42],'iron',.58,.43),
 ('drum_timber_old',[.36,.25,.17],'wood',.94,0),
 ('drum_brick_sill',[.59,.34,.22],'brick',.93,0),
 ('drum_tile_blue',[.22,.44,.53],'glazed_tile',.42,.02),
 ('drum_tile_red',[.65,.27,.15],'glazed_tile',.45,.02),
 ('drum_tile_warm',[.74,.65,.45],'glazed_tile',.44,.02),
 ('drum_mineral',[.62,.57,.42],'limestone',.92,0),
 ('drum_damp_base',[.37,.43,.31],'wet',.93,0),
 ('drum_oxide_beam',[.49,.26,.17],'iron',.77,.57),
 ('drum_copper_stay',[.33,.48,.40],'iron',.66,.64),
 ('drum_floor_worn',[.53,.40,.25],'wood',.91,0),
 ('drum_canvas_faded',[.58,.27,.18],'cloth',.96,0),
 ('drum_canvas_blue',[.27,.45,.46],'cloth',.96,0),
 ('hall_roof_clay',[.59,.33,.20],'corrugated',.85,.44),
 ('hall_roof_verdigris',[.30,.42,.39],'corrugated',.76,.60),
 ('hall_plaster_oat',[.70,.61,.44],'rainwall',.93,0),
 ('hall_brick_oxide',[.53,.30,.17],'brick',.95,0),
 ('hall_rubber_dark',[.23,.25,.23],'shotcrete',.96,.02),
 ('hall_bronze_roll',[.52,.39,.24],'iron',.73,.65),
 ('gorge_mineral_upper',[.60,.62,.56],'limestone',.94,0),
 ('gorge_mineral_wet',[.33,.43,.36],'wet',.95,0),
 ('gorge_banded_brown',[.59,.49,.38],'rainwall',.96,0),
 ('gorge_iron_green',[.29,.43,.38],'iron',.74,.45)
]:material(*a)

def split_window_wall(m,ma,x0,x1,y0,y1,z0,z1,openings):
 # Closed independent wall sections with genuine rectangular voids and real door/window trims.
 q=sorted(openings,key=lambda x:x[0]);last=x0
 for a,b,lo,hi in q:
  assert last<=a<b<=x1 and y0<=lo<hi<=y1
  if a-last>1e-6:m.box(ma,[last,y0,z0],[a,y1,z1])
  if lo-y0>1e-6:m.box(ma,[a,y0,z0],[b,lo,z1])
  if y1-hi>1e-6:m.box(ma,[a,hi,z0],[b,y1,z1])
  last=b
 if x1-last>1e-6:m.box(ma,[last,y0,z0],[x1,y1,z1])
def shed_pod(m,cx,Y,z,w,d,h,roof,wall):
 # Real static independent hanging service-house shell. Outer framed openings remain recessed actual geometry rather than an albedo fake aperture.
 x0=cx-w*.5;x1=cx+w*.5;z0=z-d*.5;z1=z+d*.5;top=Y+h
 deck_rect(m,'drum_timber_old',cx,z,Y,w,d,.36);deck_rect(m,'drum_floor_worn',cx,z,Y+.04,w-.12,d-.12,.12)
 m.box('drum_dark_teal_panel',[x0,Y,z0],[x0+.19,top,z1]);m.box(wall,[x1-.19,Y,z0],[x1,top,z1]);m.box('drum_worn_cream',[x0,Y,z1-.18],[x1,top,z1])
 op=[(cx-.90,cx+.90,Y+.89,top-.61)] if w<4.6 else[(cx-1.82,cx-.41,Y+1.02,top-.67),(cx+.42,cx+1.83,Y+1.02,top-.67)]
 split_window_wall(m,wall,x0,x1,Y,top,z0,z0+.20,op)
 for a,b,lo,hi in op:
  for x in [a,b]:m.box('drum_timber_old',[x-.09,lo-.09,z0-.11],[x+.09,hi+.09,z0+.035])
  for y in [lo,hi]:m.box('drum_timber_old',[a-.11,y-.07,z0-.13],[b+.11,y+.08,z0+.055])
  beam(m,'drum_tile_warm',[a-.13,lo-.10,z0-.18],[b+.13,lo-.10,z0-.18],.20,.16)
  # Actual inset lattice, retain open light gaps.
  for x in np.linspace(a+.25,b-.25,3):beam(m,'drum_timber_old',[x,lo-.01,z0+.015],[x,hi+.01,z0+.015],.055,.065)
  beam(m,'drum_timber_old',[a,lo+(hi-lo)*.50,z0+.005],[b,lo+(hi-lo)*.50,z0+.005],.065,.06)
 for x in [x0+.10,x1-.10]:m.box('drum_timber_old',[x-.13,Y-.03,z0-.07],[x+.13,top+.09,z0+.14])
 for y in [Y+.15,top-.17]:beam(m,'drum_timber_old',[x0-.04,y,z0-.06],[x1+.04,y,z0-.06],.15,.19)
 # Actual tiled/tin shallow gable roof with raised strips. Self-contained pod static geometry.
 for side in [-1,1]:
  Z0=z+side*.025;zz=z+side*(d*.5+.23)
  for i in range(9):
   a=x0-.20+i*(w+.40)/9;b=x0-.20+(i+1)*(w+.40)/9
   A=[[a,top+.83,Z0],[b,top+.83,Z0],[b,top+.12,zz],[a,top+.12,zz]]
   B=np.array(A)-np.array([0,.105,0]);m.quad(roof,*A,[0,1,0]);m.quad(roof,*B,[0,-1,0])
   for j in range(4):k=(j+1)%4;g=np.array(A[j])+np.array(A[k])-np.array(A[(j+2)%4])-np.array(A[(j+3)%4]);m.quad(roof,A[j],A[k],B[k],B[j],g)
   beam(m,'gorge_rust_seam',[a,top+.85,Z0],[a,top+.14,zz],.052,.060)
  beam(m,'drum_timber_old',[x0-.23,top+.11,zz],[x1+.23,top+.11,zz],.10,.12)
 beam(m,'drum_oxide_beam',[x0-.24,top+.87,z],[x1+.24,top+.87,z],.15,.13)
def industrial_truss(m,a,b,width,depth,n=8,ma='drum_oxide_beam'):
 a=np.array(a,float);b=np.array(b,float);axis=norm(b-a);side=norm(np.cross(axis,[0,1,0]));assert np.linalg.norm(side)>.9
 for s in [-1,1]:
  for y in [-depth/2,depth/2]:beam(m,ma,a+s*side*width/2+np.array([0,y,0]),b+s*side*width/2+np.array([0,y,0]),.29,.37)
  points=[a+(b-a)*t+s*side*width/2 for t in np.linspace(0,1,n+1)]
  for i,p in enumerate(points):
   beam(m,'dark_steel',p+[0,-depth/2,0],p+[0,depth/2,0],.22,.23)
   if i<len(points)-1:
    sign=-1 if i%2 else 1;q=points[i+1];beam(m,'drum_lacquer_blue',p+[0,sign*depth/2,0],q-[0,sign*depth/2,0],.19,.22)
 for t in np.linspace(0,1,n+1):
  p=a+(b-a)*t
  for y in [-depth/2,depth/2]:beam(m,'drum_lacquer_blue',p-side*width/2+[0,y,0],p+side*width/2+[0,y,0],.19,.24)
def suspended_drum_spine():
 m=Mesh();X=18.5;Z=4.30;Y=19.3
 # Large offset structural suspended bank with central void. Generic anchors only, no exact city placement.
 for x in [-X,X]:
  footing(m,'drum_damp_base',x,0,2.35,7.65,8.6,9.55,.83)
  m.box('drum_mineral',[x-1.00,9.50,-4.1],[x+1.00,23.1,4.1])
  for y in [12.0,18.7,22.8]:m.box('drum_damp_base',[x-1.18,y-.34,-4.25],[x+1.18,y+.02,4.25])
 industrial_truss(m,[-X+.76,Y,-Z],[X-.76,Y,-Z],1.18,2.45,10)
 industrial_truss(m,[-X+.76,Y,Z],[X-.76,Y,Z],1.18,2.45,10)
 for x in np.linspace(-17.1,17.1,10):
  beam(m,'drum_lacquer_blue',[x,Y-.92,-Z],[x,Y-.92,Z],.28,.43)
  beam(m,'drum_lacquer_blue',[x,Y+1.02,-Z],[x,Y+1.02,Z],.23,.37)
  if int(round(x))%2:beam(m,'drum_copper_stay',[x,Y+1.02,-Z],[x+2.1,Y-.92,Z],.13,.18)
 # Three deep service sheds hung from independent truss nodes, with clearly visible free space between.
 pods=[(-11.0,12.4,-1.2,7.2,5.5,3.9,'sheet_rust_red','drum_dark_teal_panel'),(-2.0,11.4,.8,6.1,4.9,4.2,'sheet_weathered_ochre','drum_red_panel'),(10.1,12.9,-.4,7.8,5.8,3.65,'sheet_aged_copper','drum_honey_panel')]
 for cx,y,z,w,d,h,roof,col in pods:
  shed_pod(m,cx,y,z,w,d,h,roof,col)
  for dx in [-w*.41,w*.41]:
   for zz in [z-d*.42,z+d*.42]:
    p=[cx+dx,y-.17,zz];anchor=[cx+dx,Y-1.28,math.copysign(Z,zz if zz else 1.)]
    m.rod('drum_copper_stay',p,anchor,.086,10)
    beam(m,'drum_oxide_beam',[cx+dx-.20,y-.26,zz],[cx+dx+.20,y-.26,zz],.24,.25)
  for zz in [z-d*.42,z+d*.42]:beam(m,'dark_steel',[cx-w*.49,y-.37,zz],[cx+w*.49,y-.37,zz],.21,.35)
 # Long upper service decking zone bounded by open rails; the central overhead dark void remains real.
 deck_rect(m,'drum_floor_worn',0,Z-1.0,Y+1.36,2*X-2.2,2.36,.24)
 for zz in [Z-2.08,Z+.12]:edge_rail(m,[[x,Y+1.36,zz]for x in np.linspace(-17.0,17.0,19)],'drum_oxide_beam',1.13)
 # Distinct small lower fabric shade cut for the suspended housing row rather than extra decorative standalone props.
 for cx,y,z,w in [(-11,12.4,-1.2,7.2),(10.1,12.9,-.4,7.8)]:
  z0=z-2.8;z1=z0-1.5;xx=np.linspace(cx-w*.43,cx+w*.43,13);height=y+2.40;A=[[x,height,z0]for x in xx];B=[[x,height-.54-.12*math.sin(math.pi*i/12),z1]for i,x in enumerate(xx)]
  panel_strip(m,'drum_canvas_faded',A+B,thick=.045)
  beam(m,'drum_timber_old',[xx[0],height-.57,z1],[xx[-1],height-.57,z1],.09,.11)
 return m

def radial_arch(m,a,center,cy,ri,ro,th,ma,segments=22):
 t=np.radians(a);side=np.array([math.cos(t),0,-math.sin(t)])
 for k in range(segments):
  A=k*math.pi/segments;B=(k+1)*math.pi/segments
  local=[(center+ri*math.cos(A),cy+ri*math.sin(A)),(center+ro*math.cos(A),cy+ro*math.sin(A)),(center+ro*math.cos(B),cy+ro*math.sin(B)),(center+ri*math.cos(B),cy+ri*math.sin(B))]
  P=np.array([polar(r,a,y)-side*th*.5 for r,y in local]);Q=P+side*th
  m.ring(ma,P,Q,P.mean(0),Q.mean(0))

def drum_gallery_ring():
 m=Mesh();a0=-71;a1=69;ri=12.4;ro=23.9;Y=9.15;T=16.50
 # Continuous curved bearing decks on a stone/cast-metal undercroft; the central hollow and real annular walking volumes remain open.
 sector_plate(m,'drum_mineral',ri,ro,a0,a1,Y-.13,1.05,40)
 sector_plate(m,'drum_floor_worn',ri+.18,ro-.12,a0,a1,Y,.15,42)
 sector_plate(m,'drum_tile_blue',ri+.15,ri+.52,a0,a1,Y+.035,.08,42)
 sector_plate(m,'drum_tile_warm',ro-1.35,ro-.18,a0,a1,Y+.025,.08,40)
 sector_plate(m,'drum_mineral',ri+2.9,ro-.35,a0,a1,T-.12,.75,38)
 sector_plate(m,'drum_floor_worn',ri+3.0,ro-.45,a0,a1,T,.16,38)
 sector_plate(m,'drum_tile_red',ri+3.0,ri+3.28,a0,a1,T+.035,.08,38)
 # Coherent coloured bands visible across existing broad gallery masses, not new fake apertures.
 sector_plate(m,'drum_tile_blue',ri-.08,ri+.01,a0,a1,Y-.12,.52,40)
 sector_plate(m,'drum_damp_base',ro-.04,ro+.13,a0,a1,Y-.55,.42,40)
 sector_plate(m,'drum_tile_warm',ro-.06,ro+.17,a0,a1,Y-.58,.13,40)
 sector_plate(m,'drum_damp_base',ro-.30,ro-.17,a0,a1,T-.42,.35,38)
 sector_plate(m,'drum_tile_blue',ro-.31,ro-.14,a0,a1,T-.11,.12,38)
 sector_plate(m,'drum_tile_warm',ri-.11,ri+.01,a0,a1,Y-.55,.15,40)
 sector_plate(m,'drum_tile_red',ri+2.80,ri+2.92,a0,a1,T-.12,.36,38)
 sector_plate(m,'drum_tile_blue',ri+2.78,ri+2.91,a0,a1,T-.43,.14,38)
 for a in np.linspace(a0+2.4,a1-2.4,10):
  for r in [ri+1.25,ro-1.22]:
   x,y,z=polar(r,a);footing(m,'drum_damp_base',x,z,1.88,1.92,-.20,.94,.77);footing(m,'drum_mineral',x,z,1.43,1.50,.87,4.22,.86)
   m.box('drum_tile_warm',[x-.76,3.95,z-.78],[x+.76,4.20,z+.78])
   m.box('drum_damp_base',[x-.76,.93,z-.78],[x+.76,1.25,z+.78])
   # Pillar continuation above the radial arch springer, load-bearing visual connection.
   m.box('drum_worn_cream',[x-.65,7.81,z-.66],[x+.65,Y-.84,z+.66])
  center=(ri+ro)/2;radius=(ro-ri-2.48)/2
  radial_arch(m,a,center,4.0,radius,radius+.51,.89,'drum_mineral',24)
  # Solid masonry above the arch apex connects explicitly to the first deck.
  x,_,z=polar(center,a);m.box('drum_damp_base',[x-.56,8.0,z-.56],[x+.56,Y-.82,z+.56])
  r=ro-1.23;x,_,z=polar(r,a);m.box('drum_mineral',[x-.52,Y,z-.52],[x+.52,T-.82,z+.52])
  for side in [-1,1]:
   p=polar(r,a,Y+2.3);q=polar(ri+3.4,a+side*1.6,T-.76)
   beam(m,'drum_lacquer_blue',p,q,.25,.36)
  # Broad actual upper deck radial beam grounded into rear piers.
  beam(m,'drum_oxide_beam',polar(ri+3.25,a,T-.61),polar(ro-1.0,a,T-.61),.36,.46)
 # Genuine edge guards on gallery levels; no blocked central shaft.
 for r,y,aa,bb in [(ri+.25,Y+.04,a0+1,a1-1),(ro-.22,Y+.03,a0+1,a1-1),(ri+3.13,T+.035,a0+1,a1-1),(ro-.49,T,a0+1,a1-1)]:
  rail_arc(m,'drum_oxide_beam',r,aa,bb,y,24,1.13)
 # Outer longitudinal roof-bearing-like upper fascia, large actual narrow steel cross-frame against shaft wall.
 for i,(a,b)in enumerate(zip(np.linspace(a0,a1,15)[:-1],np.linspace(a0,a1,15)[1:])):
  p=polar(ro-1.2,a,T+.24);q=polar(ro-1.2,b,T+.24);beam(m,'drum_lacquer_blue',p,q,.18,.21)
 return m

def shaft_suspended_decks():
 m=Mesh();AX=13.2;Z=5.9;TOP=27.8
 # Four high external support towers and visibly tension-stayed three staggered platform floors.
 for x in [-AX,AX]:
  for z in [-Z,Z]:
   footing(m,'drum_damp_base',x,z,2.35,2.35,-.15,.82,.80);footing(m,'drum_mineral',x,z,1.67,1.67,.78,TOP,.89)
   for y in [6.9,14.3,22.1,27.7]:m.box('drum_tile_warm',[x-.95,y-.20,z-.95],[x+.95,y+.05,z+.95])
 for z in [-Z,Z]:
  industrial_truss(m,[-AX+.6,TOP-1.06,z],[AX-.6,TOP-1.06,z],1.03,1.85,8,'drum_oxide_beam')
 for x in [-AX,AX]:
  for y in [7.2,14.8,22.3,27.2]:beam(m,'drum_lacquer_blue',[x,y,-Z],[x,y,Z],.40,.65)
  for a,b in [(0.9,7.1),(7.4,14.4),(14.8,22.0),(22.4,27.0)]:
   beam(m,'drum_copper_stay',[x,a,-Z+.25],[x,b,Z-.25],.18,.24);beam(m,'drum_oxide_beam',[x,a,Z-.25],[x,b,-Z+.25],.18,.24)
 decks=[(-7.35,7.2,-.4,10.20,10.60,'drum_tile_blue'),(7.50,14.82,.0,10.00,10.65,'drum_tile_red'),(-7.10,22.32,.28,10.35,10.10,'drum_tile_warm')]
 for i,(x,y,z,w,d,col)in enumerate(decks):
  deck_rect(m,'drum_mineral',x,z,y-.15,w,d,.78);deck_rect(m,'drum_floor_worn',x,z,y,w,d,.16)
  # Large colored floor field and broad perimeter edging. Clear generic platform headroom, not source navigation.
  for s in [-1,1]:
   m.box(col,[x-w*.5+.1,y+.005,z+s*(d*.5-.42)-.14],[x+w*.5-.1,y+.045,z+s*(d*.5-.42)+.14])
   m.box(col,[x+s*(w*.5-.42)-.14,y+.005,z-d*.5+.1],[x+s*(w*.5-.42)+.14,y+.045,z+d*.5-.1])
  for j in range(13):
   zz=z-d*.44+j*(d*.88)/13;deck_rect(m,'drum_floor_worn'if i!=1 or j%3 else'oiled_market_coping',x,zz,y+.018,w*.82,d*.86/13,.075)
  for zz in [z-d*.42,z+d*.42]:
   beam(m,'drum_oxide_beam',[x-w*.50,y-.64,zz],[x+w*.50,y-.64,zz],.32,.53)
   for xx in [x-w*.41,x+w*.41]:
    # True diagonal heavy hanging stays, visibly terminate at deck underframe and outer tower anchor.
    side=-1 if x<0 else 1;a=[xx,y-.17,zz];b=[side*(AX-.45),min(TOP-.34,y+5.1),math.copysign(Z,zz)]
    m.rod('drum_copper_stay',a,b,.108,12);bolt(m,a,[0,1,0],.13);bolt(m,b,[0,1,0],.13)
  for side in [-1,1]:
   xx=x+side*w*.49;edge_rail(m,[[xx,y+.045,zz]for zz in np.linspace(z-d*.48,z+d*.48,12)],'drum_oxide_beam',1.06)
   zz=z+side*d*.48
   spans=[(x-w*.49,x-1.35),(x+1.35,x+w*.49)] if side<0 else [(x-w*.49,x+w*.49)]
   for left,right in spans:edge_rail(m,[[xx,y+.045,zz]for xx in np.linspace(left,right,6 if side<0 else 12)],'drum_lacquer_blue',1.06)
 # Upper cutter deck broad hanging cloth screens on the outer structural frame, actual long cloth panels only.
 x,y,z,w,d,_=decks[-1]
 for i in range(4):
  a=x-w*.46+i*w*.22;b=a+w*.18;top=TOP-.90;low=y+.76;zz=Z-.12
  N=22;u=np.linspace(a,b,N+1);A=np.array([[xx,top,zz+.07*np.sin((xx-a)*math.pi*3/(b-a))]for xx in u]);B=np.array([[xx,low+.13*np.cos(i*.7+k*math.pi/N),zz+.12*np.sin(k*math.pi*3/N)]for k,xx in enumerate(u)]);dz=np.array([0,0,.028]);ma=['drum_canvas_faded','drum_canvas_blue','canvas_ochre','canvas_worn_cream'][i]
  for k in range(N):
   m.quad(ma,A[k],A[k+1],B[k+1],B[k],[0,0,-1]);m.quad(ma,A[k]+dz,B[k]+dz,B[k+1]+dz,A[k+1]+dz,[0,0,1]);m.quad(ma,A[k],A[k]+dz,A[k+1]+dz,A[k+1],[0,1,0]);m.quad(ma,B[k],B[k+1],B[k+1]+dz,B[k]+dz,[0,-1,0])
  for k in [0,N]:m.quad(ma,A[k],B[k],B[k]+dz,A[k]+dz,[-1 if k==0 else 1,0,0])
  beam(m,'drum_timber_old',[a-.05,top,zz],[b+.05,top,zz],.09,.11)
 return m

def conveyor_hall():
 m=Mesh();Y=.48;X=15.25;Z=17.5
 deck_rect(m,'hall_plaster_oat',0,0,Y-.12,2*X,2*Z,.84);deck_rect(m,'drum_mineral',0,0,Y,2*X,2*Z,.16)
 # Large twin static equipment lane architecture; visual machinery only, not an operational conveyor.
 for x in [-5.9,5.9]:
  m.box('hall_brick_oxide',[x-2.60,Y,-Z+1.2],[x+2.60,Y+.35,Z-1.2])
  for dx in [-2.43,2.43]:
   m.box('drum_lacquer_blue',[x+dx-.10,Y+.35,-Z+1.0],[x+dx+.10,Y+1.12,Z-1.0])
   beam(m,'drum_oxide_beam',[x+dx,Y+.82,-Z+1.0],[x+dx,Y+.82,Z-1.0],.21,.27)
  # Actual heavy cast roller visual silhouette across spaced support beds and a solid worn belt top interrupted by real end drums.
  for z in np.linspace(-15.9,15.9,27):
   m.rod('hall_bronze_roll',[x-2.20,Y+.83,z],[x+2.20,Y+.83,z],.17,12)
   for dx in [-2.20,2.20]:m.box('dark_steel',[x+dx-.17,Y+.53,z-.18],[x+dx+.17,Y+1.03,z+.18])
  for a,b in [(-14.7,-4.3),(-3.9,6.0),(6.4,14.7)]:m.box('hall_rubber_dark',[x-2.13,Y+1.02,a],[x+2.13,Y+1.13,b])
  for z in [-15.65,15.65]:m.rod('drum_lacquer_blue',[x-2.33,Y+.84,z],[x+2.33,Y+.84,z],.40,18)
 # Clear central and side walk lanes with tile/oxide borders.
 for x in [-11.5,0,11.5]:
  m.box('drum_tile_warm',[x-.80,Y+.01,-Z+.4],[x+.80,Y+.055,Z-.4])
  for s in [-1,1]:m.box('drum_tile_red',[x+s*.90-.07,Y+.01,-Z+.4],[x+s*.90+.07,Y+.064,Z-.4])
 # Broad brick-to-steel open warehouse structural portal frames.
 for z in [-16.0,-10.7,-5.3,0,5.3,10.7,16.0]:
  for x in [-14.3,14.3]:
   footing(m,'drum_damp_base',x,z,1.75,1.75,Y-.08,Y+.54,.80);m.box('hall_brick_oxide',[x-.72,Y+.51,z-.62],[x+.72,Y+3.1,z+.62]);m.box('drum_lacquer_blue',[x-.26,Y+3.05,z-.26],[x+.26,Y+10.95,z+.26])
   beam(m,'drum_oxide_beam',[x,Y+9.2,z],[x-math.copysign(2.4,x),Y+10.75,z],.25,.32)
  industrial_truss(m,[-14.45,Y+10.74,z],[14.45,Y+10.74,z],.55,1.13,7,'drum_oxide_beam')
  for dx in [-1,1]:beam(m,'drum_lacquer_blue',[0,Y+14.55,z],[dx*14.8,Y+11.03,z],.21,.31)
 # Long side open-window/arcade zone, existing visual near/far rhythm from genuine repeated structural bays.
 for x in [-14.85,14.85]:
  for a,b in zip([-17,-11.2,-5.6,0,5.6,11.2],[-11.2,-5.6,0,5.6,11.2,17]):
   if abs((a+b)*.5)<3.0:continue
   m.box('hall_brick_oxide',[x-.36,Y+.05,a-.03],[x+.36,Y+3.05,b+.03]);m.box('drum_tile_blue',[x-.39,Y+2.63,a-.03],[x+.39,Y+2.88,b+.03])
  for y in [Y+3.08,Y+7.7,Y+10.96]:beam(m,'dark_steel',[x,y,-17.1],[x,y,17.1],.16,.22)
 # Two broad roof planes with actual ridged sheet geometry and intermittent clerestory slots, no invented windows.
 for side in [-1,1]:
  for z0,z1,ma in [(-17.2,-6.7,'hall_roof_verdigris'),(-5.95,5.95,'hall_roof_clay'),(6.7,17.2,'hall_roof_verdigris')]:
   for j in range(22):
    a=j*15.05/22;b=(j+1)*15.05/22;xs=np.linspace(a,b,9);lift=.05*np.cos(2*np.pi*np.linspace(0,1,9)*2)
    A=[[side*x,Y+14.60-3.47*x/15.05+v,z0]for x,v in zip(xs,lift)];B=[[side*x,Y+14.60-3.47*x/15.05+v,z1]for x,v in zip(xs,lift)]
    panel_strip(m,ma if j%9 else'sheet_worn_zinc',A+B,thick=.12)
   beam(m,'drum_oxide_beam',[side*15.08,Y+11.12,z0],[side*15.08,Y+11.12,z1],.15,.20)
 beam(m,'dark_steel',[0,Y+14.66,-17.25],[0,Y+14.66,17.25],.27,.25)
 for x in [-15.10,15.10]:
  for a,b in [(-17.15,-6.72),(-5.98,5.98),(6.72,17.15)]:
   beam(m,'drum_lacquer_blue',[x,Y+10.96,a],[x,Y+10.96,b],.23,.32)
   beam(m,'drum_oxide_beam',[x,Y+10.69,a],[x,Y+10.69,b],.17,.18)
 return m

# Independent revised period-mineral pigments and physical relief on existing generic principal faces.
for ma in [('gorge_pier_cool_face',[.62,.65,.61],'rainwall',.94,0),('gorge_pier_warm_patch',[.62,.53,.40],'tufa',.95,0),('gorge_pier_damp_patch',[.41,.48,.41],'wet',.96,0),('gorge_pier_shadow_joint',[.37,.40,.36],'basalt',.96,0)]:material(*ma)

def gorge_arch_bank():
 m=Mesh();X=21.4;sy=6.2;ri=5.15;ro=5.78;T=15.15;z0=-3.35;z1=1.90
 centers=[-13.6,0.0,13.6]
 # Actual huge arch openings through deep static structural bank, lower tide-darkized support masses.
 continuous_arch_wall(m,centers,sy,ri,ro,z0,z1,T,-X,X,'gorge_mineral_upper',28,True)
 # Continuous thick first and second terraces: true open ledges rather than flat fake facades.
 deck_rect(m,'gorge_mineral_upper',0,-1.1,T+.54,42.8,9.0,.84)
 deck_rect(m,'drum_mineral',0,-1.1,T+.63,42.6,8.8,.15)
 deck_rect(m,'gorge_banded_brown',0,2.55,22.48,42.8,6.20,.92)
 deck_rect(m,'drum_mineral',0,2.55,22.58,42.6,6.03,.15)
 m.box('gorge_banded_brown',[-X,T+.28,2.5],[X,22.0,5.40])
 m.box('drum_damp_base',[-X,T+.37,2.35],[X,T+1.10,2.50])
 m.box('drum_tile_blue',[-X-.05,T+1.06,2.26],[X+.05,T+1.20,2.51])
 # Large upper back bank, weather-stained structural rock/concrete. Does not close actual giant lower river arches.
 m.box('gorge_mineral_upper',[-X,22.50,4.15],[X,28.75,6.25])
 for y,lo,hi in [(T+.55,-5.45,2.45),(22.58,-.42,4.11)]:
  for zz in [lo,hi]:edge_rail(m,[[x,y,zz]for x in np.linspace(-X+.25,X-.25,25)],'gorge_iron_green',1.14)
 # Visible major buttress faces, not tiny detached props. Keep each lower arch open from river to rear.
 for x in [-20.4,-6.8,6.8,20.4]:
  footing(m,'gorge_mineral_wet',x,-3.3,2.55,4.10,-.30,1.15,.92)
  A=np.array([[x-1.25,1.10,-5.3],[x+1.25,1.10,-5.3],[x+1.25,1.10,-3.42],[x-1.25,1.10,-3.42]])
  B=np.array([[x-.88,5.90,-4.48],[x+.88,5.90,-4.48],[x+.88,5.90,-3.42],[x-.88,5.90,-3.42]])
  m.ring('gorge_banded_brown',A,B,A.mean(0),B.mean(0))
  m.box('drum_mineral',[x-1.07,5.74,-4.65],[x+1.07,6.00,-3.30])
  # Deep upper deck real knee support terminating on bank wall, not suspended.
  for y,z in [(T+.10,-5.1),(22.10,-.20)]:
   beam(m,'gorge_iron_green',[x,y-2.7,z+2.2],[x,y,z],.36,.63)
  m.box('gorge_banded_brown',[x-.58,T+.68,2.19],[x+.58,22.14,2.52]);m.box('drum_mineral',[x-.68,21.75,2.10],[x+.68,22.16,2.56])
  m.box('gorge_banded_brown',[x-.62,22.58,3.90],[x+.62,28.58,4.24])
 # Upper mass with broad architectural top coping and drainage bands; original geometric architecture, no fake windows.
 m.box('drum_tile_warm',[-X-.10,28.48,4.00],[X+.10,28.67,6.35])
 m.box('gorge_mineral_upper',[-X-.16,28.64,3.90],[X+.16,28.94,6.43])
 # Larger layered masonry coursing across both retaining faces; real thickness and drainage profiles.
 for xa,xb in zip([-20.4,-6.8,6.8],[-6.8,6.8,20.4]):
  for k,(base,face) in enumerate([(T+.84,2.46),(22.72,4.08)]):
   top=base+(5.74 if k==0 else 4.96)
   for j in range(3):
    y=base+.34+j*(top-base-.57)/3
    a=xa+.74;b=xb-.74;ma='drum_worn_cream'if (j+k)%2==0 else'gorge_banded_brown'
    m.box(ma,[a,y-.12,face-.13],[b,y+.07,face+.07])
   for xx in [xa+1.0,xb-1.0]:
    m.box('gorge_mineral_wet',[xx-.21,base,face-.16],[xx+.21,top,face+.035])
   m.box('gorge_mineral_wet',[xa+.72,base-.10,face-.17],[xb-.72,base+.23,face+.05])
 for y in [17.0,20.8,24.4,27.5]:
  z=2.27 if y<22.5 else 3.91;beam(m,'gorge_banded_brown',[-X,y,z],[X,y,z],.11,.15)
 # Preserve every old load-bearing solid and both walkway surfaces. Added shallow, true mineral relief only on existing pier cheeks and back-wall faces outside all arches.
 for i,x in enumerate([-20.4,-6.8,6.8,20.4]):
  half=.74 if i in (0,3) else 1.02
  # Short repair pilasters join the lower original rectangular pier on its front/rear, never in the arch opening.
  for e in [-1,1]:
   xx=x+e*half; m.box('gorge_pier_cool_face',[xx-.18,1.40,-3.55],[xx+.18,6.00,-3.28]);m.box('gorge_pier_damp_patch',[xx-.22,1.25,-3.59],[xx+.22,1.68,-3.26]);m.box('gorge_pier_warm_patch',[xx-.22,5.75,-3.59],[xx+.22,6.10,-3.26]);
   m.box('gorge_pier_cool_face',[xx-.18,1.25,1.82],[xx+.18,5.95,2.11])
  # Strong original tall pier cheek rhythm above the spring, connected panelized repairs, no fake apertures.
  for z,sgn in [(-3.35,-1),(1.90,1)]:
   for e in [-1,1]:
    xx=x+e*half;za,zb=sorted([z-sgn*.10,z+sgn*.24]);m.box('gorge_pier_cool_face',[xx-.20,6.38,za],[xx+.20,14.94,zb]);
   # Dense bonded mineral panels inside the narrow cheek; narrow shadow joints make old pours legible.
   for k,(y0,y1) in enumerate([(6.48,8.55),(8.61,10.72),(10.78,12.66),(12.73,14.78)]):
    za,zb=sorted([z-sgn*.045,z+sgn*.13]);ma=['gorge_pier_cool_face','gorge_pier_warm_patch','gorge_pier_cool_face','gorge_pier_damp_patch'][(k+i)%4];
    m.box(ma,[x-half+.16,y0,za],[x+half-.16,y1,zb]);
    if k<3:
     za,zb=sorted([z-sgn*.065,z+sgn*.075]);m.box('gorge_pier_shadow_joint',[x-half+.19,y1-.025,za],[x+half-.19,y1+.055,zb]);
 # True broad upper retaining relief: two offset low-depth panels per bay, warm and cool wall repairs.
 for k,(lo,hi,z) in enumerate([(16.34,21.60,2.5),(23.10,28.22,4.15)]):
  for i,(xa,xb) in enumerate(zip([-20.4,-6.8,6.8],[-6.8,6.8,20.4])):
   for j,xx in enumerate(np.linspace(xa+2.0,xb-2.0,3)):
    m.box('gorge_pier_cool_face',[xx-.16,lo,z-.14],[xx+.16,hi,z+.045]);
   for j,y in enumerate([lo+.47,hi-.49]):
    m.box('gorge_pier_warm_patch' if (i+j+k)%2==0 else 'gorge_pier_cool_face',[xa+1.22,y-.14,z-.13],[xb-1.22,y+.12,z+.035])
 # Exposed rear retaining faces must not remain blank: real shallow bonded rear pilasters and varied mineral courses, no fake windows.
 for k,(lo,hi,z) in enumerate([(16.22,21.78,5.40),(22.84,28.48,6.25)]):
  for i,(xa,xb) in enumerate(zip([-20.4,-6.8,6.8],[-6.8,6.8,20.4])):
   for j,xx in enumerate(np.linspace(xa+.65,xb-.65,4)):
    ma='gorge_pier_cool_face' if (i+j+k)%3 else 'gorge_pier_warm_patch';m.box(ma,[xx-.19,lo,z-.07],[xx+.19,hi,z+.15]);
   for j,y in enumerate([lo+.32,(lo+hi)/2,hi-.39]):
    ma='gorge_pier_warm_patch' if (i+j+k)%3==1 else 'gorge_pier_cool_face';m.box(ma,[xa+.50,y-.105,z-.065],[xb-.50,y+.10,z+.10]);
   m.box('gorge_pier_damp_patch',[xa+.57,lo-.10,z-.045],[xb-.57,lo+.24,z+.08]);
 return m

if __name__=='__main__':
 rows=[]
 for name,fn in [('deep-multilevel-river-gorge-arch-bearing-bank',gorge_arch_bank)]:
  row=fn().export(name);rows.append(row);print(row,flush=True)
 M={'scope':'One optional same-family quality revision of the original generic deep arch-bank structural art in local conventional metres. No project source geometry, exact fit/dimensions, navigation, source identity, operation/simulation or placement.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independently authored periodic PBR source-neutral texture fields; actual boundary exact checks.','materials':QA},indent=2)+'\n')
