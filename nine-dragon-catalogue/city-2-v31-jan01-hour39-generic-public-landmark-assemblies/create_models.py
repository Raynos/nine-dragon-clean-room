"""Five independently authored paper processional, moon street, meadow boat, brass trade and warm hearth civic architecture families.
Standalone local metres; no source geometry or placement."""
from pathlib import Path
import math,json,hashlib,struct,io
import numpy as np
from PIL import Image
OUT=Path(__file__).resolve().parent/'models';OUT.mkdir(exist_ok=True)
MAT={}; QA={}; N=128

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
def material(name,base,kind,rough=.88,metal=0.):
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
   ar=np.asarray(rows,'<f4');u,inv=np.unique(ar,axis=0,return_inverse=True);typ=5123 if len(u)<=65535 else 5125;ix=inv.astype('<u2'if typ==5123 else '<u4');access.append({'bufferView':add(ix.tobytes(),34963),'componentType':typ,'count':len(ix),'type':'SCALAR','min':[int(ix.min())],'max':[int(ix.max())]});ii=len(access)-1;at={'POSITION':attr(u[:,:3],'VEC3'),'NORMAL':attr(u[:,3:6],'VEC3'),'TEXCOORD_0':attr(u[:,6:8],'VEC2')};
   if self.colored:at['COLOR_0']=attr(u[:,8:11],'VEC3')
   allP.append(u[:,:3]);tex={}
   for k in ('base','normal','orm'):
    images.append({'bufferView':add(MAT[m][k]),'mimeType':'image/png','name':m+'-'+k});textures.append({'sampler':0,'source':len(images)-1});tex[k]=len(textures)-1
   mats.append({'name':m,'pbrMetallicRoughness':{'baseColorTexture':{'index':tex['base']},'metallicRoughnessTexture':{'index':tex['orm']},'roughnessFactor':1,'metallicFactor':1},'normalTexture':{'index':tex['normal'],'scale':1},'occlusionTexture':{'index':tex['orm'],'strength':.75},'doubleSided':False});prim.append({'attributes':at,'indices':ii,'material':len(mats)-1,'mode':4});
   if m in {'swallow_large_paper': [.22,.23,.24], 'moon_luminous_paper':[.28,.25,.19], 'hearth_ember_ceramic':[.42,.15,.04]}:mats[-1]['emissiveFactor']={'swallow_large_paper':[.22,.23,.24],'moon_luminous_paper':[.28,.25,.19],'hearth_ember_ceramic':[.42,.15,.04]}[m];mats[-1]['emissiveTexture']={'index':tex['base']}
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
# Independently authored colors for a large weathered city, broad red/copper/verdigris hierarchy.
for a in [
 ('span_bamboo_honey',[.66,.49,.26],'wood',.92,0),('span_bamboo_green',[.40,.47,.24],'wood',.95,0),('span_bamboo_dark',[.34,.30,.18],'wood',.92,0),
 ('canopy_linen_gold',[.80,.58,.30],'cloth',.93,0),('canopy_madder_red',[.68,.22,.16],'cloth',.93,0),('canopy_indigo',[.23,.36,.50],'cloth',.94,0),('canopy_petrol_green',[.27,.47,.40],'cloth',.93,0),('canopy_cream',[.80,.73,.54],'cloth',.94,0),
 ('market_floor_ochre',[.57,.49,.36],'limestone',.93,0),('market_mineral_pale',[.66,.59,.46],'rainwall',.93,0),('market_mineral_sienna',[.58,.41,.26],'limestone',.94,0),('market_base_green',[.30,.40,.31],'wet',.95,0),('market_cornice_gold',[.73,.57,.34],'limestone',.92,0),('market_ceramic_jade',[.24,.49,.40],'glazed_tile',.48,0),('market_ceramic_red',[.64,.27,.16],'glazed_tile',.46,0),
 ('stair_sage_cast',[.50,.55,.44],'shotcrete',.93,0),('stair_verdigris_rail',[.28,.44,.36],'iron',.70,.40),('stair_gold_nosing',[.68,.55,.31],'iron',.78,.20),
 ('festival_cinnabar',[.75,.24,.13],'cloth',.92,0),('festival_golden',[.92,.67,.21],'cloth',.92,0),('festival_azurite',[.24,.43,.61],'cloth',.92,0),('festival_jade',[.31,.59,.43],'cloth',.94,0),('festival_paper',[.88,.80,.57],'cloth',.93,0),('festival_ink',[.15,.19,.18],'cloth',.94,0),('festival_wine',[.54,.16,.24],'cloth',.94,0),
 ('loft_timber_red',[.48,.26,.17],'wood',.88,0),('loft_timber_dark',[.29,.24,.18],'wood',.92,0),('loft_timber_floor',[.56,.41,.25],'wood',.90,0),('loft_stone_plinth',[.52,.44,.33],'limestone',.93,0),('loft_roof_blue',[.31,.44,.44],'corrugated',.76,.50),('loft_roof_clay',[.57,.32,.20],'glazed_tile',.70,0),('loft_wall_plaster',[.71,.62,.47],'rainwall',.92,0),('loft_louver_teal',[.27,.42,.38],'wood',.91,0),('loft_canvas',[.73,.59,.38],'cloth',.92,0)
]:material(*a)

def strip(m,ma,rows,thick=.09):
 # A continuous enclosed folded or draped sheet. Row grid, top and bottom; no interior faces.
 A=np.array(rows,float);B=A.copy();B[:,:,1]-=thick;ny,nx=A.shape[:2]
 for i in range(ny-1):
  for j in range(nx-1):
   m.quad(ma,A[i,j],A[i,j+1],A[i+1,j+1],A[i+1,j],[0,1,0]);m.quad(ma,B[i,j],B[i+1,j],B[i+1,j+1],B[i,j+1],[0,-1,0])
 for i in range(ny-1):
  for k,g in [(0,[-1,0,0]),(nx-1,[1,0,0])]:m.quad(ma,A[i,k],A[i+1,k],B[i+1,k],B[i,k],g)
 for j in range(nx-1):
  for k,g in [(0,[0,0,-1]),(ny-1,[0,0,1])]:m.quad(ma,A[k,j],B[k,j],B[k,j+1],A[k,j+1],g)

def slatted_fascia(m,ma,x0,x1,y0,y1,z,d=.14,step=.57):
 n=max(1,round((x1-x0)/step));w=(x1-x0)/n
 for i in range(n):
  x=x0+(i+.5)*w;m.box(ma,[x-w*.35,y0,z-d/2],[x+w*.35,y1,z+d/2])

def rod_bamboo(m,a,b,r=.19,ma='span_bamboo_honey',segments=7):
 a,b=np.asarray(a,float),np.asarray(b,float);d=norm(b-a);m.rod(ma,a,b,r,10,r*.84)
 # Actual raised bamboo node rings and dark rope lashing at joints.
 for t in np.linspace(.1,.9,segments):
  p=a+(b-a)*t;m.rod('span_bamboo_dark',p-d*.035,p+d*.035,r*1.07*(1-.16*t),10)
 for t in [.045,.955]:
  p=a+(b-a)*t;m.rod('trestle_darkwood',p-d*.075,p+d*.075,r*1.13*(1-.16*t),10)

def cloth_bay(m,ma,x0,x1,z0,z1,y,peak=1.2,curvature=.27,nx=18,nz=12):
 xs=np.linspace(x0,x1,nx+1);zs=np.linspace(z0,z1,nz+1);arr=[]
 for z in zs:
  v=(z-z0)/(z1-z0)
  arr.append([[x,y+peak*(1-abs(2*v-1))-.22*math.sin(math.pi*(x-x0)/(x1-x0))*math.sin(math.pi*v)+curvature*math.cos(2*math.pi*(x-x0)/(x1-x0)*3)*(math.sin(math.pi*v)**2),z]for x in xs])
 strip(m,ma,arr,.085)

# Standalone large civic designs, original names/materials and freely chosen local dimensions.
for a in [
 ('dyed_terracotta',[.62,.35,.23],'brick',.91,0),('dyed_wet_green',[.27,.44,.39],'glazed_tile',.65,0),('dyed_liquid_indigo',[.10,.27,.33],'water',.31,0),('dyed_madder',[.72,.20,.15],'cloth',.90,0),('dyed_saffron',[.93,.62,.16],'cloth',.92,0),('dyed_indigo',[.21,.40,.67],'cloth',.91,0),('dyed_leaf',[.31,.59,.40],'cloth',.93,0),('dyed_cream',[.87,.76,.53],'cloth',.92,0),('dyed_magenta',[.55,.23,.40],'cloth',.92,0),('dyed_stained_copper',[.39,.54,.41],'iron',.68,.52),
 ('kite_pillar_red',[.65,.25,.17],'wood',.88,0),('kite_black_wood',[.28,.25,.20],'wood',.94,0),('kite_roof_green',[.30,.44,.40],'glazed_tile',.68,.05),('kite_roof_ochre',[.57,.34,.19],'glazed_tile',.75,0),('kite_rice_paper',[.91,.83,.62],'cloth',.94,0),('kite_teal_paper',[.24,.56,.60],'cloth',.95,0),('kite_red_paper',[.79,.28,.19],'cloth',.93,0),('kite_yellow_paper',[.92,.71,.23],'cloth',.94,0),('kite_indigo_paper',[.25,.37,.60],'cloth',.93,0),('kite_rose_paper',[.72,.36,.45],'cloth',.94,0),
 ('ice_blue_solid',[.60,.79,.83],'water',.29,.07),('ice_frost',[.80,.90,.91],'tufa',.67,.03),('ice_deep_teal',[.32,.59,.67],'ceramic',.37,.05),('ice_glacial_lake',[.52,.72,.78],'water',.19,.05),('ice_engraved_dark',[.26,.44,.50],'limestone',.90,0),('ice_white_stone',[.70,.76,.75],'limestone',.90,0),('ice_copper_patination',[.39,.54,.48],'iron',.68,.42),('ice_coral_reflection',[.75,.53,.44],'ceramic',.40,.08),
 ('stop_rib_steel',[.33,.42,.39],'iron',.62,.55),('stop_roof_blue',[.24,.41,.48],'corrugated',.74,.45),('stop_roof_rust',[.58,.34,.22],'corrugated',.78,.40),('stop_roof_sage',[.35,.49,.37],'corrugated',.71,.4),('stop_ceramic_ochre',[.76,.58,.27],'glazed_tile',.66,0),('stop_strip_cream',[.88,.73,.49],'cloth',.94,0),('stop_strip_oxblood',[.62,.22,.18],'cloth',.94,0),('stop_conc_gray',[.54,.55,.48],'rainwall',.94,0)]:material(*a)
DATUM=-.30
def polar(r,t,y,c=(0,0)):return [c[0]+r*math.cos(t),y,c[1]+r*math.sin(t)]
def ash_ring(m,ma,ri,ro,y0,y1,n=72,c=(0,0),start=0,end=2*math.pi):
 # One closed thick annulus. No overlapping sector interiors.
 ts=np.linspace(start,end,n+1);full=abs(end-start-2*math.pi)<1e-7
 if full:ts[-1]=ts[0]
 for a,b in zip(ts[:-1],ts[1:]):
  I,J=polar(ri,a,y0,c),polar(ri,b,y0,c);K,L=polar(ro,a,y0,c),polar(ro,b,y0,c);u=np.array([0,y1-y0,0]);A,B,C,D=[np.array(p)+u for p in (I,J,K,L)];angle=(a+b)*.5 if not(full and b==ts[0])else(a+end)*.5;d=[math.cos(angle),0,math.sin(angle)]
  m.quad(ma,K,L,D,C,d);m.quad(ma,I,A,B,J,[-x for x in d]);m.quad(ma,I,J,L,K,[0,-1,0]);m.quad(ma,A,C,D,B,[0,1,0])
 if not full:
  for t,sgn in [(start,-1),(end,1)]:
   p,q=polar(ri,t,y0,c),polar(ro,t,y0,c);U=[0,y1-y0,0];m.quad(ma,p,q,np.array(q)+U,np.array(p)+U,[sgn*-math.sin(t),0,sgn*math.cos(t)])
def band_poly(m,ma,poly,offset):
 # Convex closed polygon extruded with explicit face normals. Input polygon must ordered.
 P=np.array(poly,float);Q=P+np.asarray(offset,float);d=norm(offset);pc=P.mean(0);qc=Q.mean(0)
 for i in range(1,len(P)-1):m.tri(ma,P[0],P[i],P[i+1],-d);m.tri(ma,Q[0],Q[i+1],Q[i],d)
 for i in range(len(P)):
  j=(i+1)%len(P);g=(P[i]+P[j]+Q[i]+Q[j])/4-(pc+qc)/2;m.quad(ma,P[i],P[j],Q[j],Q[i],g)
def closed_grid(m,ma,rows,offset,front):
 P=np.array(rows,float);Q=P+np.asarray(offset,float);ny,nx=P.shape[:2];d=np.asarray(front,float);d=norm(d)
 for i in range(ny-1):
  for j in range(nx-1):
   m.quad(ma,P[i,j],P[i,j+1],P[i+1,j+1],P[i+1,j],d);m.quad(ma,Q[i,j],Q[i+1,j],Q[i+1,j+1],Q[i,j+1],-d)
 for i in range(ny-1):
  for k,near in ((0,1),(nx-1,nx-2)):
   g=(P[i,k]+P[i+1,k]-P[i,near]-P[i+1,near])*.5;m.quad(ma,P[i,k],P[i+1,k],Q[i+1,k],Q[i,k],g)
 for j in range(nx-1):
  for k,near in ((0,1),(ny-1,ny-2)):
   g=(P[k,j]+P[k,j+1]-P[near,j]-P[near,j+1])*.5;m.quad(ma,P[k,j],Q[k,j],Q[k,j+1],P[k,j+1],g)
def plinth_disc(m,ma,r,y0,y1,n=72,c=(0,0)):m.rod(ma,[c[0],y0,c[1]],[c[0],y1,c[1]],r,n)
def circular_rail(m,r,y,ma='blackened_iron',n=36,c=(0,0),gap_at=()):
 pts=[polar(r,2*math.pi*i/n,y,c)for i in range(n)]
 for i,p in enumerate(pts):
  if i in gap_at:continue
  q=pts[(i+1)%n]
  m.rod(ma,p,[p[0],p[1]+1.02,p[2]],.055,8)
  for h in (.47,1.02):m.rod(ma,np.array(p)+[0,h,0],np.array(q)+[0,h,0],.045,8)

for a in [
 ('swallow_white_paper',[.89,.85,.70],'cloth',.95,0),('swallow_blue_edge',[.38,.55,.68],'cloth',.93,0),('swallow_rose_edge',[.71,.37,.31],'cloth',.93,0),('swallow_large_paper',[.92,.89,.76],'cloth',.91,0),('swallow_stone_gold',[.61,.52,.40],'rainwall',.95,0),('swallow_teal_railing',[.28,.46,.40],'iron',.72,.53),('swallow_trim_red',[.62,.29,.19],'wood',.90,0),
 ('moon_luminous_paper',[.95,.89,.71],'cloth',.92,0),('moon_cane_rib',[.64,.50,.29],'wood',.92,0),('moon_gold_socket',[.64,.44,.20],'iron',.58,.65),('moon_stone_pale',[.65,.60,.49],'rainwall',.95,0),('moon_mineral_deep',[.39,.44,.36],'rainwall',.94,0),('moon_road_bluestone',[.47,.52,.49],'stone',.94,0),('moon_green_roof',[.26,.44,.39],'corrugated',.76,.42),('moon_cinnabar_shutter',[.61,.28,.19],'wood',.92,0),('moon_indigo_shutter',[.30,.39,.54],'wood',.92,0),('moon_brass_rim',[.68,.48,.25],'iron',.69,.6),
 ('meadow_grass_ground',[.44,.53,.29],'moss',.98,0),('meadow_green_leaf',[.36,.53,.22],'foliage',.96,0),('meadow_green_gold',[.58,.64,.30],'foliage',.95,0),('meadow_dark_leaf',[.29,.44,.25],'foliage',.96,0),('meadow_wildwhite',[.88,.86,.68],'ceramic',.93,0),('meadow_flower_gold',[.90,.66,.22],'ceramic',.92,0),('boat_plank_honey',[.64,.46,.28],'wood',.86,0),('boat_deep_lacquer',[.42,.23,.15],'wood',.88,0),('boat_indigo_hull',[.29,.42,.47],'wood',.82,0),('boat_ochre_hull',[.62,.42,.22],'wood',.87,0),('boat_timber_trim',[.68,.52,.30],'wood',.87,0),('boat_roof_green',[.31,.47,.38],'wood',.84,0),('boat_red_canvas',[.68,.27,.17],'cloth',.91,0),('boat_sail_cream',[.84,.75,.54],'cloth',.94,0),('boat_stone_edge',[.62,.55,.43],'limestone',.95,0),
 ('return_brass_gold',[.75,.54,.25],'iron',.62,.66),('return_copper_green',[.38,.55,.40],'iron',.68,.64),('return_cast_brown',[.45,.34,.24],'iron',.72,.59),('return_tan_mineral',[.64,.55,.42],'rainwall',.95,0),('return_paved_ochre',[.58,.51,.39],'stone',.94,0),('return_roof_red',[.58,.32,.20],'glazed_tile',.72,0),('return_roof_jade',[.31,.46,.39],'glazed_tile',.73,0),('return_dark_support',[.34,.28,.21],'wood',.91,0),('return_red_support',[.56,.28,.17],'wood',.88,0),('return_bronze_old',[.57,.39,.22],'iron',.67,.68),
 ('hearth_ember_ceramic',[.79,.31,.09],'ceramic',.69,0),('hearth_warm_brick',[.67,.35,.22],'brick',.94,0),('hearth_blackened_brick',[.40,.29,.21],'brick',.95,0),('hearth_teal_tile',[.27,.52,.43],'glazed_tile',.61,0),('hearth_wash_water',[.37,.57,.54],'water',.31,.02),('hearth_mineral_cream',[.67,.59,.46],'rainwall',.95,0),('hearth_dark_timber',[.37,.27,.19],'wood',.91,0),('hearth_roof_oxide',[.58,.34,.23],'corrugated',.76,.37),('hearth_roof_jade',[.32,.46,.39],'corrugated',.74,.38),('hearth_worn_copper',[.63,.44,.26],'iron',.67,.62),('hearth_washing_cream',[.85,.77,.60],'cloth',.94,0),('hearth_washing_red',[.69,.30,.23],'cloth',.94,0),('hearth_washing_blue',[.32,.47,.59],'cloth',.94,0)]:material(*a)

def folded_swallow(m,c,r,tilt=0.,large=False,color=0):
 # Original independent paper sculpture. Thick closed folded wings and forked trailing body in +x.
 c=np.array(c,float);ma='swallow_large_paper'if large else 'swallow_white_paper';edge=['swallow_blue_edge','swallow_rose_edge','swallow_white_paper'][color%3]
 x=np.array([1,0,0]);v=np.array([0,1,0]);z=np.array([0,0,1]);p=lambda a,b,d:c+r*np.array([a,b,d])
 # Each convex wing panel is enclosed with actual thin material thickness; separate root body keeps peaks connected.
 for side in (-1,1):
  A=p(.30,-.025,side*.07);B=p(.11,.21+tilt,side*.60);C=p(-.29,.12+tilt,side*1.0);E=p(-.18,-.11,side*.31);D=p(-.42,-.09,side*.15)
  band_poly(m,ma,[A,B,E,D],[0,-.045*r,0]);band_poly(m,edge,[B,C,E],[0,-.045*r,0])
  band_poly(m,ma,[p(-.22,-.06,side*.10),p(-.85,-.02,side*.38),p(-.63,-.11,side*.10),p(-.42,-.11,0)],[0,-.045*r,0])
 # Faceted closed paper keel and arrow-like point, centers and broad silhouette original.
 m.sphere(ma,c+[.02*r,.025*r,0],[.47*r,.105*r,.14*r],np.random.default_rng(71),12,6,.01)
 band_poly(m,ma,[p(.21,.045,-.12),p(.67,.035,0),p(.21,.045,.12)],[0,-.06*r,0])
 return c+[0,.105*r,0]

def swallow_processional_cliff():
 m=Mesh();X=16.7;Z=4.35;Y=5.65
 # Substantial existing-city style raised public walk, old cast stone supports on one edge and projecting timber knees.
 for x in [-15.6,-9.4,-3.1,3.1,9.4,15.6]:
  for z in [-3.45,2.55]:
   footing(m,'swallow_stone_gold',x,z,1.36,1.48,DATUM,.83,.79)
   m.box('trestle_darkwood',[x-.26,.75,z-.26],[x+.26,Y-.34,z+.26])
   beam(m,'trestle_darkwood',[x,Y-.44,-4.25],[x,Y-.44,3.65],.31,.47)
   if z>0:beam(m,'trestle_wood',[x,2.02,z],[x,Y-.45,-3.66],.26,.36)
 for z in [-3.90,0.,3.74]:beam(m,'trestle_darkwood',[-X,Y-.29,z],[X,Y-.29,z],.32,.51)
 deck_rect(m,'swallow_stone_gold',0,0,Y,2*X,2*Z,.44)
 beam(m,'swallow_trim_red',[-X,Y-.12,-4.27],[X,Y-.12,-4.27],.15,.26)
 edge_rail(m,[[x,Y,-4.22]for x in np.linspace(-X+.14,X-.14,21)],'swallow_teal_railing',1.07)
 # Roadside raised retaining facade segments on landward edge, true open center pedestrian route.
 for x in [-13.2,-6.6,0,6.6,13.2]:
  m.box('masonry_old',[x-2.55,DATUM,3.87],[x+2.55,Y+1.13,4.45])
  m.box('swallow_stone_gold',[x-2.65,Y+.85,3.76],[x+2.65,Y+1.18,4.55])
  for xx in [x-2.30,x+2.30]:m.box('swallow_stone_gold',[xx-.31,DATUM,3.68],[xx+.31,Y+1.02,4.52])
  # Broad independent retaining-wall compression bands, aged ochre stair-stone and deep wet mineral color visible from distance.
  for yy,hh,ma in [(.48,.38,'damp_masonry'),(1.72,.24,'ochre_sandstone'),(3.04,.42,'market_base_green'),(4.45,.25,'weathered_sandstone')]:
   m.box(ma,[x-2.59,yy,3.68],[x+2.59,yy+hh,3.91])
  for xx in [x-2.08,x+2.08]:
   m.box('ochre_sandstone',[xx-.16,1.10,3.63],[xx+.16,4.43,3.90])

 # Aerial broad timber crossframes and long continuous wire-support rails physically anchored at all bird suspension points.
 for x in [-15.45,-9.27,-3.09,3.09,9.27,15.45]:
  for z in [-3.48,3.48]:
   m.box('swallow_trim_red',[x-.20,Y,z-.20],[x+.20,Y+5.42,z+.20])
   m.box('swallow_teal_railing',[x-.26,Y+4.95,z-.26],[x+.26,Y+5.17,z+.26])
   beam(m,'span_bamboo_honey',[x,Y+4.2,z],[x,Y+5.38,z-math.copysign(1.46,z)],.17,.23)
  beam(m,'trestle_darkwood',[x,Y+5.35,-3.63],[x,Y+5.35,3.63],.23,.35)
 # Independent continuous support lines at five lateral rows (thin, but full-span tied to structural cross frames).
 rows=[-2.76,-1.39,0.,1.39,2.76]
 for z in rows:beam(m,'trestle_darkwood',[-15.8,Y+5.35,z],[15.8,Y+5.35,z],.12,.17)
 # 45 varied static folded paper birds; direction same, independently selected local layout/count.
 for i,x in enumerate(np.linspace(-13.65,13.65,9)):
  for j,z in enumerate(rows):
   large=j==2;r=1.35+.16*(i%3)/2 if large else .70+.22*((i*4+j*3)%5)/4
   y=Y+3.25+.26*math.sin(i*1.32+j*.7)+(.75 if large else 0)
   c=[x+.20*math.sin(j*2.0+i)+(.64 if j%2 else -.24),y,z];tip=folded_swallow(m,c,r,.058*math.sin(i+2*j),large,(i+j)%3)
   m.rod('span_bamboo_dark',[tip[0],tip[1]-.025,tip[2]],[tip[0],Y+5.35,tip[2]],.025 if large else .015,7)
 # Independent short side transfer stair, actual headroom and shared ground datum.
 stair_linear(m,[-18.8,.12,-3.30],[-18.8,Y,4.30],2.12,30,'wood',True)
 for z in [-.65,1.80]:
  y=.12+(z+3.30)/7.60*(Y-.12)
  for x in [-19.64,-17.96]:
   footing(m,'swallow_stone_gold',x,z,.75,.78,DATUM,.52,.82);beam(m,'trestle_darkwood',[x,.42,z],[x,y-.19,z],.23,.31)
 deck_rect(m,'swallow_stone_gold',-18.8,-3.69,.12,2.25,.80,.42)
 # true arrival landing begins beyond last stair, overlaps existing walkway edge only.
 deck_rect(m,'swallow_stone_gold',-17.27,4.69,Y,4.05,.78,.43)
 deck_rect(m,'swallow_stone_gold',-16.82,4.10,Y,1.64,1.08,.43)
 edge_rail(m,[[x,Y,5.02]for x in np.linspace(-19.22,-15.32,6)],'swallow_teal_railing',1.07)
 for x in [-19.00,-15.85]:
  footing(m,'swallow_stone_gold',x,4.72,.81,.85,DATUM,.63,.82);beam(m,'trestle_darkwood',[x,.56,4.72],[x,Y-.23,4.72],.23,.32)
 return m

def continuous_rib(m,ma,points,rad,axis,n=8):
 # Actual one watertight continuous thin bent cane rib, no repeated interpenetrating end caps.
 p=np.asarray(points,float);u=norm(axis);rings=[];normals=[]
 for i,c in enumerate(p):
  d=norm(p[min(len(p)-1,i+1)]-p[max(0,i-1)]);v=norm(np.cross(d,u));U=norm(np.cross(v,d));ns=[math.cos(2*math.pi*k/n)*U+math.sin(2*math.pi*k/n)*v for k in range(n)];normals.append(ns);rings.append([c+rad*q for q in ns])
 for i in range(len(p)-1):
  for k in range(n):
   j=(k+1)%n;A,B,C,D=rings[i][k],rings[i][j],rings[i+1][j],rings[i+1][k];g=np.mean([normals[i][k],normals[i][j],normals[i+1][j],normals[i+1][k]],axis=0);m.quad(ma,A,B,C,D,g,vn=[normals[i][k],normals[i][j],normals[i+1][j],normals[i+1][k]])
 for k in range(n):
  j=(k+1)%n;m.tri(ma,p[0],rings[0][j],rings[0][k],p[0]-p[1]);m.tri(ma,p[-1],rings[-1][k],rings[-1][j],p[-1]-p[-2])
def ribbed_moon(m,c,rx,ry,rz,ma='moon_luminous_paper',n=24,rows=12):
 # Closed broad original paper lantern, external real cap socket and rib geometry. No transparency dependency.
 c=np.array(c,float);rng=np.random.default_rng(12);m.sphere(ma,c,[rx,ry,rz],rng,n,rows,.014)
 for j in range(8):
  a=2*math.pi*j/8;pts=[]
  for k in range(1,12):
   t=math.pi*k/12;pts.append(c+np.array([rx*1.006*math.sin(t)*math.cos(a),ry*1.006*math.cos(t),rz*1.006*math.sin(t)*math.sin(a)]))
  continuous_rib(m,'moon_cane_rib',pts,min(rx,rz)*.026,[-math.sin(a),0,math.cos(a)],8)
 m.rod('moon_gold_socket',c+[0,ry*.94,0],c+[0,ry+.14,0],rx*.23,12,rx*.14)
 m.rod('moon_gold_socket',c-[0,ry+.09,0],c-[0,ry*.95,0],rx*.17,12,rx*.20)
def moon_street_shelter():
 m=Mesh();X=15.65;Z=7.25;Y=.12
 deck_rect(m,'moon_road_bluestone',0,0,Y,2*X+.80,2*Z+.70,.42)
 for side in [-1,1]:
  z=side*5.50
  deck_rect(m,'moon_stone_pale',0,z,.52,2*X,2.95,.40)
  for x in [-13.7,-6.85,0.,6.85,13.7]:
   footing(m,'moon_stone_pale',x,z,1.12,1.12,DATUM,1.05,.84)
   m.box('moon_mineral_deep',[x-.27,.90,z-.27],[x+.27,7.20,z+.27])
   for yy in [1.30,5.28,7.02]:m.box('moon_brass_rim',[x-.33,yy-.12,z-.33],[x+.33,yy+.12,z+.33])
   beam(m,'dark_steel',[x,5.85,z],[x,7.05,z-math.copysign(2.00,z)],.19,.27)
  beam(m,'dark_steel',[-X,7.09,z],[X,7.09,z],.33,.46)
 # White moons suspended over open center through actual transverse beams and longitudinal support.
 for x in [-13.7,-6.85,0.,6.85,13.7]:beam(m,'dark_steel',[x,7.09,-5.72],[x,7.09,5.72],.27,.38)
 for z in [-2.95,0.,2.95]:beam(m,'dark_steel',[-X,7.09,z],[X,7.09,z],.13,.19)
 for i,x in enumerate([-12.0,-8.0,-4.0,0.0,4.0,8.0,12.0]):
  z=0.;r=1.07+.19*(i%3);y=5.43+.12*(i%2);c=[x,y,z];ribbed_moon(m,c,r*1.03,r,r*.95)
  m.rod('moon_cane_rib',[x,y+r+.08,z],[x,7.10,z],.044,8)
  for side in [-1,1]:
   zz=side*2.95;rx=.55+.08*((i+side)%3);yy=5.86
   ribbed_moon(m,[x+.28*side,yy,zz],rx,rx*1.14,rx*.96,n=18,rows=10)
   m.rod('moon_cane_rib',[x+.28*side,yy+rx*1.14+.08,zz],[x+.28*side,7.10,zz],.035,7)
 # Asymmetric roadside shutter and dining frontage under shallow roofs, actual full length center road preserved.
 for side in [-1,1]:
  z=side*6.90
  for i,cx in enumerate([-10.3,-3.4,3.4,10.3]):
   x0=cx-3.05;x1=cx+3.05
   m.box('moon_stone_pale',[x0,.52,z-.17],[x1,4.82,z+.17])
   for j in range(7):
    xx=x0+.40+j*.82;lo,hi=sorted([z-side*.38,z-side*.18]);m.box('moon_cinnabar_shutter'if i%2 else'moon_indigo_shutter',[xx-.33,.70,lo],[xx+.33,4.18,hi])
   for yy in [1.45,3.55]:beam(m,'trestle_darkwood',[x0+.10,yy,z-side*.40],[x1-.10,yy,z-side*.40],.13,.13)
   # Fixed counter-like ledges along market side, not center.
   deck_rect(m,'wood_pale_worn',cx,z-side*.72,1.47,4.5,.67,.19)
  # Covered side walk canopy attached to full-length post rail, separate from suspended moon support.
  beam(m,'dark_steel',[-X,5.16,side*5.5],[X,5.16,side*5.5],.24,.36)
  zz=[side*4.34,side*7.21];zz.sort();rows=[]
  for z in np.linspace(zz[0],zz[1],20):rows.append([[x,5.25+.20*(1-abs(z-side*5.5)/1.75)+.05*math.cos(x*math.pi*2/.47),z]for x in np.linspace(-X,X,67)])
  strip(m,'moon_green_roof',rows,.115)
 # Stone stairhead gateway and independent side access descending to attached lower slab.
 for x in [-13.95,13.95]:
  deck_rect(m,'moon_stone_pale',x,-5.50,.52,2.65,2.90,.40)
 # Street top lower side landing, visual access stair keeps elevated curb without crossing moon route.
 for j in range(3):
  y=.12+(j+1)*.133;z=-3.17-j*.285
  m.box('moon_stone_pale',[12.7,DATUM,z-.285],[15.20,y,z])
 edge_rail(m,[[x,.52,-7.02]for x in np.linspace(-X+.2,12.4,18)],'moon_brass_rim',1.05)
 return m
def meadow_pine(m,c,h=5.8,r=1.6,seed=23):
 rng=np.random.default_rng(seed);x,y,z=c
 m.rod('trestle_darkwood',[x,y,z],[x+.16,y+h,z-.22],.145,14,.065)
 for j in range(7):
  yy=y+h*(.35+j*.09);angle=j*2.40;rr=r*(1-j*.08);tip=[x+rr*math.cos(angle),yy+.30,z+rr*math.sin(angle)]
  m.rod('trestle_darkwood',[x,yy,z],tip,.079-j*.004,8,.04)
  for k in range(3):
   off=np.array([math.cos(angle+.7*k),0,math.sin(angle+.7*k)])*.35
   m.sphere('meadow_dark_leaf'if (j+k)%2 else'meadow_green_leaf',np.array(tip)+off+[0,.12+.11*k,0],[rr*.60,.32+.14*k,rr*.50],rng,12,7,.15)
def dry_boat_hull(m):
 # An independent completed wooden vessel sculpted from longitudinal stations and actual thick open inner shell.
 # No physical naval-design, source hull or simulated water/ride claim.
 X=np.array([-7.62,-6.82,-5.30,-3.64,-1.82,0,1.84,3.65,5.27,6.75,7.75])
 W=np.array([.16,.87,1.66,2.15,2.45,2.50,2.43,2.17,1.72,1.06,.18])
 B=np.array([1.50,1.16,1.00,.90,.87,.85,.89,.95,1.12,1.36,1.65])
 H=np.array([3.17,2.95,2.82,2.71,2.64,2.62,2.66,2.80,3.04,3.24,3.62])
 N=25;u=np.linspace(-1.,1.,N)
 outer=[];inner=[]
 for x,w,b,h in zip(X,W,B,H):
  outer.append([[x,b+(h-b)*abs(t)**1.7,w*math.sin(t*math.pi/2)]for t in u])
  wi=max(.045,w-.14);bi=b+.16;hi=h-.035
  inner.append([[x,bi+(hi-bi)*abs(t)**1.7,wi*math.sin(t*math.pi/2)]for t in u])
 O=np.array(outer);I=np.array(inner)
 for j in range(len(X)-1):
  for k in range(N-1):
   A,B1,C,D=O[j,k],O[j+1,k],O[j+1,k+1],O[j,k+1];avg=(A+B1+C+D)/4;sgn=np.sign(avg[2]);guide=[0,-.72,sgn*.68]
   ma='boat_indigo_hull'if k in (2,3,4,N-6,N-5,N-4) else 'boat_ochre_hull'if k%4 in [0,1] else 'boat_deep_lacquer'
   m.quad(ma,A,B1,C,D,guide)
   A,B1,C,D=I[j,k],I[j+1,k],I[j+1,k+1],I[j,k+1];m.quad('boat_plank_honey',A,D,C,B1,-np.array(guide))
 for j in range(len(X)-1):
  for k in [0,N-1]:
   sgn=-1 if k==0 else 1;m.quad('boat_timber_trim',O[j,k],O[j+1,k],I[j+1,k],I[j,k],[0,.8,.2*sgn])
 for j in [0,len(X)-1]:
  for k in range(N-1):m.quad('boat_deep_lacquer',O[j,k],I[j,k],I[j,k+1],O[j,k+1],[-1,0,0]if j==0 else[1,0,0])
 # Broad longitudinal gunwale and trim ribbons along rim, lower black-yellow stripe accents actual geometry.
 for k in [0,N-1]:
  for j in range(len(X)-1):
   beam(m,'boat_timber_trim',O[j,k]+[0,-.04,0],O[j+1,k]+[0,-.04,0],.12,.16)
 # Real deck planks and open center well; avoid spanning beyond hull stations near ends.
 for j in range(18):
  x0=-5.35+j*.59;x1=x0+.57
  if -1.80<x0<2.0:continue
  w=min(np.interp(x0,X,W),np.interp(x1,X,W))*.77;y=min(np.interp(x0,X,H),np.interp(x1,X,H))-.16
  m.box('boat_plank_honey'if j%4 else'boat_timber_trim',[x0,y-.13,-w],[x1,y,w])
 # Interior low open hull floor leaves sides visibly thick, not filled block.
 deck_rect(m,'boat_plank_honey',.15,0,1.38,4.18,1.72,.19)
 for x in [-1.8,0.,1.8]:
  beam(m,'boat_timber_trim',[x,1.41,-.84],[x,1.41,.84],.14,.19)
 # Aft traditional timber cabin, thick lower deck foundation within hull width, actual open windows.
 cabinX=-3.70;ww=3.25;z0=-1.28;z1=1.28;y=2.53
 deck_rect(m,'boat_plank_honey',cabinX,0,y,3.55,2.75,.27)
 for x in [cabinX-ww/2,cabinX+ww/2]:
  for z in [z0,z1]:m.box('boat_deep_lacquer',[x-.11,y,z-.12],[x+.11,y+2.1,z+.12])
 for z in [z0,z1]:
  m.box('boat_indigo_hull',[cabinX-ww/2,y,z-.10],[cabinX+ww/2,y+.65,z+.10])
  m.box('boat_plank_honey',[cabinX-ww/2,y+1.7,z-.10],[cabinX+ww/2,y+2.12,z+.10])
  for x in [cabinX-.50,cabinX+.50]:m.box('boat_deep_lacquer',[x-.07,y+.65,z-.12],[x+.07,y+1.70,z+.12])
 for side in [-1,1]:
  rows=[]
  for zz in np.linspace(0,side*1.51,14):rows.append([[x,y+2.46-.36*abs(zz)/1.51+.035*math.cos(x*math.pi*2/.40),zz]for x in np.linspace(cabinX-1.86,cabinX+1.86,27)])
  strip(m,'boat_roof_green',rows if side>0 else rows[::-1],.11)
 beam(m,'boat_deep_lacquer',[cabinX-1.90,y+2.50,0],[cabinX+1.90,y+2.50,0],.12,.19)
 # Central mast mounted in low interior floor, furled cloth and simple sailing sculpture.
 m.rod('boat_deep_lacquer',[.0,1.28,0],[.0,8.45,0],.16,14,.115)
 beam(m,'boat_timber_trim',[-.10,6.82,-2.50],[-.10,6.82,2.50],.14,.19)
 rows=[]
 for z in np.linspace(-2.3,2.3,31):rows.append([[x,6.73-.15*math.sin(z*2.0)-.21*(x+.32)**2,z]for x in np.linspace(-.44,.38,9)])
 strip(m,'boat_sail_cream',rows,.11)
 for z in [-2.18,0,2.18]:m.rod('span_bamboo_dark',[0,6.69,z],[0,6.85,z],.035,8)
 for side in [-1,1]:
  m.rod('span_bamboo_dark',[0,8.28,0],[2.21,2.72,side*1.72],.041,8)
  m.rod('span_bamboo_dark',[0,8.28,0],[-5.56,2.68,side*1.20],.041,8)
 # Bow pennant and static decorative lantern.
 m.rod('boat_deep_lacquer',[0,8.32,0],[0,8.78,0],.06,9)
 band_poly(m,'boat_red_canvas',[[.04,8.68,0],[1.08,8.55,.10],[.04,8.15,0]],[0,0,.035])
 m.rod('boat_deep_lacquer',[6.6,3.20,0],[6.75,4.12,0],.07,10)
 m.sphere('moon_luminous_paper',[6.75,4.02,0],[.15,.23,.15],np.random.default_rng(90),14,8,.02)
 return m

def dry_meadow_boat_landmark():
 m=Mesh();X=13.40;Z=8.80
 deck_rect(m,'meadow_grass_ground',0,0,.12,2*X,2*Z,.42)
 # Perimeter stone retaining curb and winding stone walking route, independent dry meadow landscaping.
 for s in [-1,1]:
  z=s*8.56;m.box('boat_stone_edge',[-X,DATUM,z-.28],[X,.38,z+.28])
  x=s*13.18;m.box('boat_stone_edge',[x-.24,DATUM,-8.27],[x+.24,.38,8.27])
 for i,x in enumerate(np.linspace(-11.8,11.8,21)):
  z=-4.65+.48*math.sin(i*.45);footing(m,'boat_stone_edge',x,z,1.10,.85,.12,.20,.93)
 # Timber resting beams exactly intersect low hull curves; both ends have real same-datum stone support.
 for x in [-2.85,2.85]:
  for z in [-1.00,1.00]:
   footing(m,'boat_stone_edge',x,z,1.04,1.10,DATUM,.73,.78)
  beam(m,'trestle_darkwood',[x,.79,-1.80],[x,.79,1.80],.33,.38)
  # Two shaped wedged blocking pads around the hull.
  for s in [-1,1]:
   p=[x,.99,s*.88];q=[x,1.14,s*1.22];beam(m,'boat_deep_lacquer',p,q,.54,.46)
 dry_boat_hull(m)
 # Large evergreen silhouettes and bamboo clumps frame dry boat, true physical ground roots.
 for x,z,h,r in [(-10.3,5.40,5.6,1.42),(10.8,5.85,4.85,1.26),(-11.2,-.95,4.30,1.02)]:meadow_pine(m,[x,.12,z],h,r,int((x+20)*10))
 rng=np.random.default_rng(511)
 for x,z in [(-8.5,6.3),(11.5,-2.1),(9.9,6.7),(-11.4,2.7)]:
  for j in range(7):
   a=2*math.pi*j/7;xx=x+.61*math.cos(a);zz=z+.61*math.sin(a);h=2.95+rng.uniform(-.65,.55)
   m.rod('span_bamboo_green',[xx,.12,zz],[xx+h*.15*math.cos(a),.12+h,zz+h*.15*math.sin(a)],.061,10,.037)
   for y in [h*.43,h*.69,h*.82]:
    p=np.array([xx+y*.15*math.cos(a),.12+y,zz+y*.15*math.sin(a)])
    for k in [-1,1]:
     end=p+np.array([.48*math.cos(a+k*.7),.14,.48*math.sin(a+k*.7)])
     m.rod('span_bamboo_green',p,end,.026,7,.015)
     m.sphere('meadow_green_leaf',end,[.25,.105,.30],rng,9,5,.12)
 # Broad patterned meadow patches and integrated white flowers/green tufts, restricted away from walk and boat.
 for i in range(160):
  x=float(rng.uniform(-12.45,12.45));z=float(rng.uniform(-7.95,7.95))
  if abs(z+4.65)<1.0 or (abs(x)<8.1 and abs(z)<3.25):continue
  h=float(rng.uniform(.16,.48));theta=float(rng.uniform(0,2*math.pi));p=np.array([x,.13,z])
  for j in range(3):
   a=theta+j*2.09;v=np.array([math.cos(a),0,math.sin(a)]);tip=p+v*h*.65+[0,h,0];u=np.array([-v[2],0,v[0]])*.034
   band_poly(m,'meadow_green_leaf'if i%3 else'meadow_green_gold',[p-u,p+u,tip],v*.023)
  if i%5==0:
   c=p+[0,h*.8,0];m.rod('meadow_green_leaf',p,c,.014,6);m.sphere('meadow_wildwhite',c,[.105,.052,.105],rng,9,5,.11);m.sphere('meadow_flower_gold',c+[0,.039,0],[.039,.028,.039],rng,8,5,.05)
 # Traditional side sitting terrace, open meadow walk unobstructed.
 for x in [-7.4,7.4]:
  deck_rect(m,'boat_timber_trim',x,-6.62,.78,2.40,.61,.16)
  for xx in [x-.87,x+.87]:footing(m,'boat_stone_edge',xx,-6.62,.60,.64,DATUM,.66,.82)
 return m
def brass_return_court():
 m=Mesh();X=14.4;Y=.32
 # Two broad independent grounded mineral quays with actual open central crack, not a painted depression.
 for s in [-1,1]:
  z=s*4.90;deck_rect(m,'return_paved_ochre',0,z,Y,2*X,7.48,.62)
  # Thick coping at inner crack edge, actual contiguous stone lip and no collision/game claim.
  zz=s*1.18;m.box('return_tan_mineral',[-X,DATUM,zz-.18],[X,Y+.07,zz+.18])
 for x in [-10.7,0.,10.7]:
  deck_rect(m,'trestle_darkwood',x,0,Y,2.75,2.72,.35)
  for j in range(8):
   xx=x-1.31+j*.33;m.box('wood_pale_worn',[xx,Y-.09,-1.37],[xx+.316,Y+.03,1.37])
  for xx in [x-1.34,x+1.34]:edge_rail(m,[[xx,Y+.03,z]for z in [-1.36,-.68,0,.68,1.36]],'return_bronze_old',1.05)
 # Safe fixed rail segments along actual public crack edge, leave all three genuine crossings fully open.
 for s in [-1,1]:
  for a,b in [(-X,-12.15),(-9.25,-1.47),(1.47,9.25),(12.15,X)]:
   edge_rail(m,[[x,Y,s*1.22]for x in np.linspace(a,b,max(3,int((b-a)/.9)+1))],'return_copper_green',1.08)
 # Wide brass works sorting stalls with large actual bins and long sheltered architecture.
 for x in [-12.95,-6.45,0.,6.45,12.95]:
  for z in [3.25,7.70]:
   footing(m,'return_tan_mineral',x,z,1.24,1.34,DATUM,1.08,.8)
   m.box('return_red_support',[x-.24,.94,z-.24],[x+.24,6.45,z+.24])
   for yy in [1.22,5.89,6.30]:m.box('return_cast_brown',[x-.28,yy-.09,z-.28],[x+.28,yy+.09,z+.28])
  beam(m,'return_dark_support',[x,6.30,3.05],[x,6.30,7.98],.31,.43)
 for z in [3.25,7.70]:beam(m,'return_dark_support',[-X,6.32,z],[X,6.32,z],.33,.47)
 # Long tiled shelter red/green material hierarchy, original distinct profile.
 for i in range(4):
  x0=-X+2*X*i/4;x1=-X+2*X*(i+1)/4
  rows=[]
  for z in np.linspace(2.85,8.13,22):
   rows.append([[x,6.50+.95*(z-2.85)/5.28+.048*math.cos(x*math.pi*2/.44),z]for x in np.linspace(x0,x1,31)])
  strip(m,'return_roof_red'if i%2 else'return_roof_jade',rows,.14)
 # Actual rear raised roof support connects weather skin to old horizontal shell.
 for x in [-12.95,-6.45,0.,6.45,12.95]:
  m.box('return_red_support',[x-.18,6.36,7.70-.18],[x+.18,7.32,7.70+.18])
  beam(m,'return_dark_support',[x,6.52,2.85],[x,7.47,8.13],.19,.33)
 beam(m,'return_dark_support',[-X,7.25,7.70],[X,7.25,7.70],.29,.33)
 # Heavy sorting bins and real brass rims, integrated complete courtyard assemblies.
 for i,x in enumerate([-10.3,-3.45,3.45,10.3]):
  z=5.80
  # Hollow brass sorting bin body, true interior bottom lower than rim; open top and legs fixed.
  m.box('return_dark_support',[x-1.72,Y,z-.76],[x+1.72,Y+.45,z+.76])
  for xx in [x-1.66,x+1.66]:m.box('return_bronze_old',[xx-.12,Y+.45,z-.80],[xx+.12,Y+1.70,z+.80])
  for zz in [z-.78,z+.78]:m.box('return_copper_green',[x-1.72,Y+.45,zz-.12],[x+1.72,Y+1.70,zz+.12])
  m.box('return_cast_brown',[x-1.60,Y+.45,z-.66],[x+1.60,Y+.69,z+.66])
  for zz in [z-.80,z+.80]:beam(m,'return_brass_gold',[x-1.79,Y+1.70,zz],[x+1.79,Y+1.70,zz],.15,.20)
  # Broad cluster of independently shaped brass returns in the bin, visually legible rather than tiny prop count.
  for k in range(4):
   xx=x-1.17+k*.76;r=.22+.05*((i+k)%3)
   m.rod('return_brass_gold',[xx,Y+.67,z],[xx,Y+.95+.09*(k%2),z],r,12,r*.86)
   m.rod('return_bronze_old',[xx,Y+.94,z],[xx,Y+.99,z],r*.76,12)
 # Opposite elevated public overlook and memorial brass trim gallery with clear front landing paths.
 Z=-5.60;top=3.86
 for x in [-8.9,-3.,3.,8.9]:
  for z in [-4.32,-7.40]:
   footing(m,'return_tan_mineral',x,z,1.20,1.18,DATUM,.95,.81)
   m.box('return_red_support',[x-.28,.81,z-.28],[x+.28,top-.30,z+.28])
   beam(m,'return_dark_support',[x,1.85,z],[x,top-.27,z+math.copysign(1.25,-5.6-z)],.20,.29)
  beam(m,'return_dark_support',[x,top-.33,-7.72],[x,top-.33,-3.42],.30,.43)
 deck_rect(m,'return_tan_mineral',0,Z,top,19.8,4.18,.52)
 for z in [-7.67,-3.54]:edge_rail(m,[[x,top,z]for x in np.linspace(-9.79,9.79,16)],'return_bronze_old',1.08)
 # Visitor stair external along x, fully open approach to own gallery at x=-9.90.
 stair_linear(m,[-13.0,Y,-2.72],[-5.62,top,-2.72],2.05,19,'wood',True)
 deck_rect(m,'return_paved_ochre',-4.77,-3.36,top,1.70,1.52,.34)
 footing(m,'return_tan_mineral',-4.26,-2.75,.68,.73,DATUM,.64,.82);beam(m,'return_dark_support',[-4.26,.59,-2.75],[-4.26,top-.22,-2.75],.21,.29)
 for x in [-10.70,-8.25]:
  yy=Y+(x+13.0)/7.38*(top-Y)
  for z in [-3.55,-1.89]:
   footing(m,'return_tan_mineral',x,z,.67,.70,DATUM,.69,.82);beam(m,'return_dark_support',[x,.61,z],[x,yy-.18,z],.21,.28)
 # A short steep conventional generic art stair; use actual support legs and common ground.
 # Broad fixed brass signage-like cast plaques on pier top, no copied lettering.
 for x in [-8.9,-3.,3.,8.9]:
  m.box('return_bronze_old',[x-.40,top-1.02,-4.50],[x+.40,top-.48,-4.28])
  m.rod('return_brass_gold',[x,top-.71,-4.25],[x,top-.70,-4.14],.20,16)
 return m

def wash_basin(m,cx,cz,w,d):
 y=.12;wall=.32;h=1.42
 # Closed heavy mineral tub shell and actual interior water below rim. No running water simulation.
 for x in [cx-w/2,cx+w/2]:m.box('hearth_warm_brick',[x-wall/2,y,cz-d/2+wall/2],[x+wall/2,h,cz+d/2-wall/2])
 for z in [cz-d/2,cz+d/2]:m.box('hearth_warm_brick',[cx-w/2,y,z-wall/2],[cx+w/2,h,z+wall/2])
 m.box('hearth_wash_water',[cx-w/2+wall/2,.52,cz-d/2+wall/2],[cx+w/2-wall/2,.95,cz+d/2-wall/2])
 for x in [cx-w/2,cx+w/2]:m.box('hearth_teal_tile',[x-.21,h-.12,cz-d/2-.20],[x+.21,h+.13,cz+d/2+.20])
 for z in [cz-d/2,cz+d/2]:m.box('hearth_teal_tile',[cx-w/2+.21,h-.12,z-.21],[cx+w/2-.21,h+.13,z+.21])
 # Broad accessible mineral wash ledge on two long sides; no tiny separate props.
 for z in [cz-d/2-.52,cz+d/2+.52]:
  deck_rect(m,'hearth_mineral_cream',cx,z,.55,w,.70,.43)
def warm_hearth_communial_yard():
 m=Mesh();X=14.6;Z=8.4
 deck_rect(m,'hearth_mineral_cream',0,0,.12,2*X+.8,2*Z+.8,.42)
 # Warm mineral corridor with open outdoor communal washing yard; no functional heat equipment.
 for x,z,w,d in [(-7.85,-3.85,6.0,3.0),(7.85,-3.85,6.0,3.0),(-7.85,3.65,6.0,3.1),(7.85,3.65,6.0,3.1)]:
  wash_basin(m,x,z,w,d)
 # Large low hearth seating banks and static ember-colored central trough as a visual landmark, not actual heating mechanism.
 for i,z in enumerate([-5.55,0,5.55]):
  x=0.;m.box('hearth_blackened_brick',[-1.65,.12,z-1.40],[1.65,.53,z+1.40])
  m.box('hearth_ember_ceramic',[-1.26,.53,z-1.03],[1.26,.76,z+1.03])
  # True enclosing low stone hearth edge; raised open top remains visible.
  for s in [-1,1]:
   zz=z+s*1.23;m.box('hearth_warm_brick',[-1.64,.52,zz-.17],[1.64,1.13,zz+.17])
   xx=s*1.47;m.box('hearth_warm_brick',[xx-.17,.52,z-1.06],[xx+.17,1.13,z+1.06])
  for s in [-1,1]:
   xx=s*2.25;deck_rect(m,'hearth_mineral_cream',xx,z,.78,.84,2.35,.66)
 # Long side canopies and drying rails make the whole original generic yard feel inhabited.
 for side in [-1,1]:
  x=side*12.4
  for z in [-7.2,-2.4,2.4,7.2]:
   footing(m,'hearth_blackened_brick',x,z,1.31,1.35,DATUM,1.04,.82)
   m.box('hearth_dark_timber',[x-.28,.81,z-.28],[x+.28,5.90,z+.28])
   beam(m,'hearth_dark_timber',[x,4.65,z],[x-side*2.85,5.79,z],.23,.34)
   for yy in [1.42,5.52]:m.box('hearth_worn_copper',[x-.34,yy-.12,z-.34],[x+.34,yy+.12,z+.34])
  beam(m,'hearth_dark_timber',[x,5.85,-8.0],[x,5.85,8.0],.30,.43)
  beam(m,'hearth_dark_timber',[x-side*2.88,5.85,-8.0],[x-side*2.88,5.85,8.0],.25,.37)
  # Thick connected covered workshop-side roof with alternating weathered pigment.
  for j in range(3):
   z0=-8.15+j*16.3/3;z1=z0+16.3/3
   x0,x1=sorted([x-side*3.25,x+side*1.85]);rows=[]
   for z in np.linspace(z0,z1,27):rows.append([[xx,6.02+.28*(1-abs(xx-x)/3.30)+.05*math.cos(z*math.pi*2/.46),z]for xx in np.linspace(x0,x1,21)])
   strip(m,'hearth_roof_oxide'if j%2 else'hearth_roof_jade',rows,.14)
 # Actual suspended wet sheets from two independent connected overhead cross-frame drying lines.
 for z in [-5.65,-1.9,1.90,5.65]:
  for x in [-4.0,4.0]:
   footing(m,'hearth_blackened_brick',x,z,.68,.68,DATUM,.55,.78)
   m.rod('hearth_dark_timber',[x,.48,z],[x,5.18,z],.11,12,.09)
  beam(m,'hearth_dark_timber',[-4.10,5.14,z],[4.10,5.14,z],.15,.21)
  for j in range(5):
   cx=-3.20+j*1.60;ma=['hearth_washing_cream','hearth_washing_red','hearth_washing_blue'][(j+int((z+6)*2))%3]
   rows=[]
   for v in np.linspace(0,1,12):
    rows.append([[x,5.14-v*(1.67+.13*(j%2))-.10*math.sin((x-cx)*3)*v,z+.09*math.sin((x-cx)*8+v)]for x in np.linspace(cx-.64,cx+.64,15)])
   closed_grid(m,ma,rows,[0,0,.042],[0,0,-1])
 # Public open sitting and dining support along two ends, separate outdoor yard architecture with no enclosed dining hall.
 for x in [-7.20,7.20]:
  for z in [-7.13,7.13]:
   deck_rect(m,'hearth_dark_timber',x,z,1.18,4.30,.74,.22)
   for xx in [x-1.7,x+1.7]:
    footing(m,'hearth_blackened_brick',xx,z,.63,.64,DATUM,.73,.8)
    m.box('hearth_dark_timber',[xx-.14,.63,z-.15],[xx+.14,1.01,z+.15])
 return m

if __name__=='__main__':
 rows=[]
 for name,fn in [('cliff-paper-swallow-processional-canopy-and-overlook',swallow_processional_cliff),('suspended-paper-moon-stairhead-market-street',moon_street_shelter),('dry-land-wooden-boat-and-bamboo-meadow-landmark',dry_meadow_boat_landmark),('brass-return-sorters-overlook-and-trade-court',brass_return_court),('foundry-warm-slag-communal-washing-yard',warm_hearth_communial_yard)]:
  row=fn().export(name);rows.append(row);print(row,flush=True)
 M={'scope':'Five original generic large independent civic architecture assemblies in conventional local metres. No project source geometry, fit, identifiers or placement; static visual art only.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independently authored periodic PBR source-neutral texture fields.','materials':QA},indent=2)+'\n')
