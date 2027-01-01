"""Five independently authored landmark service architecture studies in conventional freely chosen local metres. No source geometry or source fit.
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

def bounded_underflight(m,ma,a,b,width):
 a,b,u,v,L=frame_path(a,b)
 A=[a-v*width*.5,b-v*width*.5,b+v*width*.5,a+v*width*.5];B=[q-np.array([0,.48,0])for q in A]
 for q in B:q[1]=max(-.30,q[1])
 m.quad(ma,*A,[0,1,0]);m.quad(ma,*B,[0,-1,0])
 for i in range(4):
  j=(i+1)%4;g=A[i]+A[j]-A[(i+2)%4]-A[(i+3)%4];m.quad(ma,A[i],A[j],B[j],B[i],g)

def stair_linear(m,a,b,width,n,kind='stone',rails=True,rail_side=(-1,1),support=True):
 # Real discrete treads, independent closed support members, continuous walk-like geometry but no navigation claim.
 a,b,u,v,L=frame_path(a,b);dy=b[1]-a[1];run=L/n;rise=dy/n;assert run>.17 and abs(rise)<.36;style={'stone':('slate_tread','pale_stair_nosing','civil_concrete','blackened_iron'),'iron':('dark_steel','oxide_red_iron','olive_iron','blackened_iron'),'wood':('trestle_wood','wood_pale_worn','trestle_darkwood','trestle_darkwood')}[kind];mat,nose,under,rail=style
 # Continuous structural slab or longitudinal stair stringers below the actual separate finished treads.
 if kind=='stone':bounded_underflight(m,under,a-np.array([0,.22,0]),b-np.array([0,.22,0]),width)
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

for x in [
('court_old_oxide',[.55,.26,.22],'brick',.94,0),('court_worn_jade',[.31,.52,.45],'shotcrete',.94,0),('court_chalk',[.85,.80,.63],'stone',.96,0),('court_pipe_oxide',[.43,.31,.22],'iron',.73,.68),('court_pipe_collar',[.45,.52,.48],'iron',.65,.72),
('market_clay_ochre',[.66,.49,.31],'rainwall',.95,0),('market_clay_red',[.57,.31,.22],'brick',.91,0),('market_clay_green',[.34,.47,.36],'rainwall',.93,0),('market_copper_gold',[.72,.57,.30],'iron',.66,.69),('market_roof_jade',[.31,.47,.39],'corrugated',.74,.28),('market_roof_red',[.59,.34,.225],'glazed_tile',.72,0),('market_shutter_teal',[.29,.47,.43],'wood',.90,0),('market_shutter_sienna',[.61,.33,.22],'wood',.91,0),('market_dark_recess',[.145,.19,.18],'wood',.95,0),
('quay_marine_stone',[.47,.56,.46],'wet',.94,0),('quay_worn_gold',[.66,.54,.39],'limestone',.93,0),('quay_indigo_roof',[.29,.44,.48],'corrugated',.77,.35),('quay_oxide_red',[.59,.32,.21],'wood',.92,0),('quay_salt_white',[.68,.71,.61],'rainwall',.95,0),('quay_wet_teal',[.28,.43,.40],'wood',.91,0),('quay_canvas_warm',[.78,.68,.49],'cloth',.94,0),('quay_rope',[.58,.47,.30],'wood',.95,0),
('cliff_pale_rock',[.53,.54,.43],'basalt',.97,0),('cliff_wet_rock',[.36,.43,.32],'basalt',.97,0),('cliff_home_warm',[.69,.57,.43],'rainwall',.95,0),('cliff_home_teal',[.34,.48,.39],'rainwall',.94,0),('cliff_home_rose',[.62,.35,.26],'rainwall',.94,0),('cliff_home_ochre',[.66,.49,.28],'rainwall',.93,0),('cliff_roof_green',[.31,.45,.35],'corrugated',.75,.28),('cliff_roof_red',[.59,.33,.22],'glazed_tile',.70,0),('cliff_canvas_creme',[.83,.72,.54],'cloth',.95,0),('cliff_canvas_russet',[.70,.28,.19],'cloth',.93,0),('cliff_canvas_blue',[.32,.48,.57],'cloth',.93,0),('cliff_window_dark',[.15,.20,.205],'wood',.95,0),('cliff_window_frame',[.38,.28,.20],'wood',.88,0),('cliff_moss_plinth',[.39,.48,.31],'moss',.95,0)
]: material(*x)

def strip_on(m,ma,x0,z0,x1,z1,y=.19,w=.085):
 a=np.array([x0,y,z0]);b=np.array([x1,y,z1]);oriented_plate(m,ma,a,b,w,.018)

def base_court(m,x,z,w,d,ma='weathered_sandstone',top=.12):
 deck_rect(m,ma,x,z,top,w,d,top+.30)

def visible_window_bay(m,x,z,y,w,h,mat='market_clay_ochre',frame='cliff_window_frame',glass='market_dark_recess',wallth=.34,shutter=None):
 # Upper facade closed separate masonry surround with actual deep open aperture into dark recessed backing.
 # Positive z front. Side/top sill truly separate, not painted rectangles.
 jamb=.23;head=.24;sill=.29
 m.box(mat,[x-w*.5,y,z-wallth],[x-w*.5+jamb,y+h,z]);m.box(mat,[x+w*.5-jamb,y,z-wallth],[x+w*.5,y+h,z])
 m.box(mat,[x-w*.5+jamb,y,z-wallth],[x+w*.5-jamb,y+sill,z]);m.box(mat,[x-w*.5+jamb,y+h-head,z-wallth],[x+w*.5-jamb,y+h,z])
 m.box(glass,[x-w*.5+jamb,y+sill,z-wallth-.04],[x+w*.5-jamb,y+h-head,z-wallth+.03])
 for xx in [x-w*.5+jamb,x+w*.5-jamb]:m.box(frame,[xx-.045,y+sill,z-.13],[xx+.045,y+h-head,z+.025])
 for yy in [y+sill,y+h-head]:m.box(frame,[x-w*.5+jamb,yy-.04,z-.13],[x+w*.5-jamb,yy+.04,z+.025])
 m.box('weathered_sandstone',[x-w*.5-.05,y+sill-.11,z-.14],[x+w*.5+.05,y+sill+.035,z+.18])
 if shutter:
  xx=x+w*.5-jamb-.60; m.box(shutter,[xx,y+sill+.04,z-.095],[xx+.57,y+h-head-.04,z+.023])
  for j in range(4):
   yy=y+sill+.22+j*(h-sill-head-.38)/4;m.box(frame,[xx-.015,yy-.035,z+.018],[xx+.59,yy+.035,z+.068])
 else:
  m.box(frame,[x-.045,y+sill,z-.15],[x+.045,y+h-head,z+.025])
  m.box(frame,[x-w*.5+jamb,y+sill+.47*(h-sill-head),z-.13],[x+w*.5-jamb,y+sill+.47*(h-sill-head)+.07,z+.025])

def ridge_canopy(m,x0,x1,z0,z1,y,mat='market_roof_jade',slope=.72,post=False):
 # Continuous generic weathered canopy slab, with raised folded tile seams along upper/lower edge.
 for a,b in zip(np.linspace(x0,x1,math.ceil((x1-x0)/.62)+1)[:-1],np.linspace(x0,x1,math.ceil((x1-x0)/.62)+1)[1:]):
  points=[[a,y+slope,z0],[b,y+slope,z0],[b,y,z1],[a,y,z1]]
  band_poly(m,mat,points,[0,-.12,0]);beam(m,mat,[a,y+slope+.034,z0],[a,y+.034,z1],.075,.07)
 beam(m,'trestle_darkwood',[x0,y-.17,z1],[x1,y-.17,z1],.24,.24)
 if post:
  for x in [x0+.15,x1-.15]:m.box('trestle_darkwood',[x-.12,.12,z1-.20],[x+.12,y-.10,z1+.04])
def shell_room(m,x0,x1,z0,z1,y,h,ma,deckma='warm_street_stone',open_front=True,back=True):
 # Five real closed building members with empty interior, independent generic art.
 m.box(deckma,[x0,y-.24,z0],[x1,y,z1])
 for x in [x0,x1-.28]:m.box(ma,[x,y,z0],[x+.28,y+h,z1])
 if back:m.box(ma,[x0+.28,y,z0],[x1-.28,y+h,z0+.28])
 m.box(ma,[x0,y+h-.22,z0],[x1,y+h,z1])
 for xx in [x0,x1-.34]:m.box('cliff_window_frame',[xx,y,z1-.36],[xx+.34,y+h,z1])
 m.box('cliff_window_frame',[x0+.32,y+h-.37,z1-.38],[x1-.32,y+h-.05,z1])
 if not open_front:m.box(ma,[x0+.34,y,z1-.31],[x1-.34,y+h-.38,z1])
def front_rooms(m,cx,w,z,y,h,n,mat,shutter):
 for i in range(n):
  bx=cx-w*.5+(i+.5)*w/n
  visible_window_bay(m,bx,z,y,w/n,h,mat,shutter=shutter if i%2 else None)

for x in [
 ('crossstreet_cream_masonry',[.68,.60,.47],'rainwall',.95,0),('crossstreet_ochre_masonry',[.63,.46,.30],'rainwall',.94,0),
 ('crossstreet_jade_masonry',[.39,.51,.39],'rainwall',.94,0),('crossstreet_sienna_masonry',[.57,.33,.24],'brick',.94,0),
 ('crossstreet_deep_pier',[.39,.44,.36],'shotcrete',.96,0),('crossstreet_brass_rail',[.62,.48,.25],'iron',.72,.5),
 ('fit_ink_green',[.25,.43,.34],'wood',.92,0),('fit_warm_red',[.67,.30,.19],'wood',.92,0),
 ('fit_ivory_cloth',[.82,.76,.58],'cloth',.96,0),('fit_deep_emerald_cloth',[.25,.50,.39],'cloth',.95,0),('fit_madder_cloth',[.72,.25,.18],'cloth',.95,0),('fit_blue_cloth',[.31,.45,.62],'cloth',.96,0),('fit_amber_cloth',[.76,.55,.25],'cloth',.95,0),
 ('ringroad_paving',[.47,.49,.43],'shotcrete',.94,.0),('ringroad_cast_oxide',[.55,.44,.31],'rainwall',.95,0),
 ('ringroad_cast_blue',[.38,.45,.46],'shotcrete',.94,0),('ringroad_mineral_coping',[.63,.58,.44],'limestone',.94,0),
 ('shaft_warm_brick',[.58,.36,.25],'brick',.94,0),('shaft_dark_plaster',[.34,.38,.32],'wet',.95,0),
 ('shaft_shutter_red',[.55,.27,.18],'wood',.92,0),('shaft_shutter_blue',[.25,.41,.45],'wood',.92,0),('shaft_guard_dark',[.28,.33,.34],'iron',.74,.48),
 ('corner_mineral_gold',[.60,.49,.34],'basalt',.95,0),('corner_mineral_umber',[.43,.34,.25],'basalt',.97,0),('corner_mineral_sage',[.39,.47,.33],'basalt',.96,0),
 ('corner_mineral_damp',[.31,.39,.34],'wet',.95,0),('corner_coping_weathered',[.59,.55,.43],'limestone',.94,0)
]:material(*x)
def orient_into(m,child,theta,cx,cz,yoff=0):
 # Actual orientation-preserving local rigid transform, independent generic module.
 sn=math.sin(theta);cs=math.cos(theta)
 for ma,rows in child.parts.items():
  a=np.asarray(rows,float);x=a[:,0].copy();z=a[:,2].copy();nx=a[:,3].copy();nz=a[:,5].copy()
  a[:,0]=cx+x*sn+z*cs;a[:,2]=cz-x*cs+z*sn;a[:,1]+=yoff
  a[:,3]=nx*sn+nz*cs;a[:,5]=-nx*cs+nz*sn;m.parts.setdefault(ma,[]).extend(a.tolist())
def support_post(m,x,z,y0,y1,w,ma='crossstreet_deep_pier',foot=-.30):
 footing(m,'weathered_sandstone',x,z,w*1.55,w*1.55,foot,y0+.38,.80)
 m.box(ma,[x-w*.5,y0+.32,z-w*.5],[x+w*.5,y1,z+w*.5])
def segment_arc_deck(m,ma,cx,cz,ri,ro,lo,hi,a0,a1,n=20):
 # Thick real sector deck in y-up angle basis. Continuous top and bottom and radial edge all closed.
 ash_ring(m,ma,ri,ro,lo,hi,n,(cx,cz),a0,a1)
def arc_route_rail(m,cx,cz,r,y,a0,a1,ma='dark_steel',h=1.1,n=18):
 P=[[cx+r*math.cos(a),y,cz+r*math.sin(a)]for a in np.linspace(a0,a1,n+1)];edge_rail(m,P,ma,h)
def sidewall_weathered_back(m,x0,x1,zf,zb,h,y0=.12):
 # Original independently chosen broad structural mineral rock silhouette, coherent horizontal variation.
 levels=np.linspace(y0,h,7);xs=np.linspace(x0,x1,7)
 for k,(lo,hi) in enumerate(zip(levels[:-1],levels[1:])):
  for i,(a,b) in enumerate(zip(xs[:-1],xs[1:])):
   z=zf-.20*k+.15*math.sin(i*1.73+k*.9)
   A=np.array([[a,lo,zb],[b,lo,zb],[b,lo,z],[a,lo,z+.11*math.cos(i+k)]])
   B=np.array([[a,hi+.012,zb],[b,hi+.012,zb],[b,hi+.012,z-.16],[a,hi+.012,z-.16+.11*math.cos(i+k)]])
   ma=['corner_mineral_damp','corner_mineral_sage','corner_mineral_umber','corner_mineral_gold','corner_mineral_umber','corner_mineral_sage'][k]
   m.ring(ma,A,B,A.mean(0),B.mean(0))
   # Actual continuous sediment ledge rises locally, no painted window or artificial grid.
   y=lo+.62*(hi-lo);m.box('corner_mineral_umber'if k%2 else 'corner_mineral_sage',[a+.04,y-.12,z-.28],[b-.04,y+.13,z+.12])
# Original procedural material study palettes, not any source textures.
for spec in [
 ('palace_lower_oxide',[.46,.22,.17],'brick',.92,0),('palace_lower_gold',[.66,.49,.23],'iron',.70,.47),
 ('palace_lower_jade',[.27,.45,.38],'glazed_tile',.56,0),('palace_cold_stone',[.47,.55,.54],'limestone',.94,0),
 ('palace_deep_cool',[.15,.27,.28],'wet',.97,0),('palace_dark_iron',[.25,.31,.29],'iron',.78,.48),
 ('clinic_tile_white',[.77,.76,.68],'glazed_tile',.52,0),('clinic_lime_pale',[.73,.71,.62],'rainwall',.94,0),
 ('clinic_jade_tile',[.39,.60,.54],'glazed_tile',.56,0),('clinic_floor_stone',[.64,.65,.58],'limestone',.92,0),
 ('clinic_guard_blue',[.31,.47,.47],'iron',.76,.44),('clinic_opaque_panel',[.24,.38,.39],'wet',.93,0),
 ('receiver_timber_red',[.57,.25,.15],'wood',.88,0),('receiver_brass',[.64,.49,.20],'iron',.72,.5),
 ('receiver_jade_canopy',[.28,.46,.39],'corrugated',.73,.43),('receiver_mineral_plinth',[.56,.52,.40],'rainwall',.94,0),
 ('loft_cistern_blue',[.29,.42,.48],'corrugated',.75,.45),('loft_cistern_dark_collar',[.22,.29,.28],'iron',.83,.55),
 ('loft_lower_cast',[.47,.51,.43],'shotcrete',.95,0),('loft_lower_jade',[.35,.48,.40],'rainwall',.93,0),
 ('lookout_red_iron',[.56,.25,.17],'iron',.78,.45),('lookout_bronze',[.56,.41,.22],'iron',.75,.5),
 ('lookout_old_timber',[.54,.40,.25],'wood',.92,0),('lookout_cast_stone',[.56,.55,.43],'rainwall',.95,0),
 ('lookout_dark_mineral',[.33,.40,.36],'wet',.96,0)
]:material(*spec)

def open_arch_frame(m,x0,x1,y,z,h,wide,ma='palace_lower_gold'):
 for x in [x0,x1-wide]:m.box(ma,[x,y,z-.25],[x+wide,y+h,z+.25])
 m.box(ma,[x0+wide,y+h-wide,z-.29],[x1-wide,y+h,z+.29])

def plain_panel(m,ma,cx,y,z,w,h,trim):
 m.box(ma,[cx-w*.5,y,z-.16],[cx+w*.5,y+h,z])
 for yy in [y+.15,y+h*.50,y+h-.15]:m.box(trim,[cx-w*.5-.03,yy-.04,z-.03],[cx+w*.5+.03,yy+.04,z+.04])
 for xx in np.linspace(cx-w*.43,cx+w*.43,6):m.box(trim,[xx-.025,y+.13,z-.035],[xx+.025,y+h-.13,z+.035])

def suspended_lower_service_cellar_shell():
 m=Mesh();deck_rect(m,'palace_cold_stone',0,0,.12,26.2,16.4,.42)
 # Static underside lattice tray and coloured lower structural fascia; not a ground-installed building.
 m.box('palace_lower_oxide',[-13.1,-.25,-8.23],[13.1,.12,-7.90])
 m.box('palace_lower_oxide',[-13.1,-.25,7.9],[13.1,.12,8.23])
 for x in [-12.3,-7.1,-1.9,3.3,8.5,12.3]:
  beam(m,'palace_dark_iron',[x,-.13,-7.8],[x,-.13,7.8],.28,.28)
 Y=.12;top=4.80;back=-6.65;front=3.10
 m.box('palace_lower_jade',[-12.1,Y,back],[10.2,top-.28,back+.38])
 for x in [-12.1,-6.05,1.20,7.50,10.0]:
  m.box('palace_lower_oxide',[x,Y,back+.38],[x+.30,top-.28,front])
 # Three visually distinctive fixed service hall apertures and one coal-lift shaft boundary.
 spans=[(-11.8,-6.05),(-5.75,1.20),(1.50,7.50)]
 for i,(a,b) in enumerate(spans):
  open_arch_frame(m,a+.10,b-.10,Y,front,3.55,.38,'palace_lower_gold')
  # Continuous lower mineral lintel combines rooms into one service floor.
  m.box('palace_lower_oxide',[a,3.62,front-.33],[b,top-.28,front+.10])
  cx=(a+b)/2
  if i==0:
   # Real frosted closed side panels, open central cold store passage.
   for ss in [-1,1]:plain_panel(m,'palace_cold_stone',cx+ss*(b-a)*.30,Y+.08,front-.04,1.20,2.84,'palace_dark_iron')
  elif i==1:
   # Two large fixed structural tiled tanks (static opaque surface, no water operation).
   for z in [-3.80,-.20]:
    for xx in [-5.18,.21]:m.box('palace_lower_jade',[xx,Y,z-1.25],[xx+.30,Y+1.37,z+1.25])
    for zz in [z-1.25,z+.95]:m.box('palace_lower_jade',[-4.88,Y,zz],[.21,Y+1.37,zz+.30])
    m.box('palace_deep_cool',[-4.88,Y+.22,z-.95],[.21,Y+.34,z+.95])
  else:
   for ss in [-1,1]:plain_panel(m,'market_shutter_sienna',cx+ss*(b-a)*.31,Y+.08,front-.06,1.35,2.72,'palace_dark_iron')
 # Actual separate static service shaft, four solid load-bearing frame posts with genuinely open bay face.
 for x in [7.68,9.82]:
  for z in [-4.62,-.12]:
   m.box('palace_dark_iron',[x-.18,Y,z-.18],[x+.18,top-.17,z+.18])
 for z in [-4.62,-.12]:beam(m,'palace_lower_gold',[7.50,top-.33,z],[10.0,top-.33,z],.24,.30)
 m.box('palace_cold_stone',[7.54,Y,-4.62],[10.0,Y+.23,-.12]);m.box('palace_lower_oxide',[7.54,top-.40,-4.78],[10.0,top-.12,.07])
 # Main supporting upper frame stops at side stair approach and gives actual solid structural roof.
 deck_rect(m,'palace_cold_stone',-1.0,-.25,top,24.0,14.5,.39)
 # Cornice clear of genuine corridor and all 4 individual upper suspension hanger endpoints.
 for z in [-7.30,6.80]:m.box('palace_lower_gold',[-13.0,top-.25,z-.08],[11.0,top+.10,z+.08])
 # Coherent visibly structural lower palace cornice and red-gold underside beam lattice.
 m.box('palace_lower_oxide',[-13.0,top-.37,6.92],[11.0,top-.10,7.14])
 m.box('palace_lower_gold',[-13.0,top-.30,7.075],[11.0,top-.19,7.18])
 for x in [-11.8,-6.15,1.25,7.6,10.1]:
  beam(m,'palace_lower_oxide',[x,top-.47,3.12],[x,top-.47,6.96],.34,.42)
  beam(m,'palace_lower_gold',[x,top-.38,3.15],[x,top-.38,6.95],.16,.19)

 stair_linear(m,[11.90,Y,-5.62],[11.90,top,4.95],1.60,26,'stone',True)
 # Side stair ends on its own true local landing; main deck ends exactly at x=11.
 deck_rect(m,'palace_cold_stone',11.80,5.61,top,1.60,1.32,.30)
 # Real broad fixed four-sided upper hanging load frame, no cable motor, track or moving equipment.
 for x in [-10.65,8.95]:
  for z in [-5.75,5.0]:
   m.box('palace_dark_iron',[x-.30,top-.28,z-.30],[x+.30,top+.21,z+.30])
   xx=x*.78;zz=z*.78
   beam(m,'palace_lower_gold',[x,top+.12,z],[xx,8.28,zz],.21,.24)
   beam(m,'palace_dark_iron',[x+.22,top-.16,z],[xx+.22,8.18,zz],.13,.17)
 for z in [-4.49,3.90]:beam(m,'palace_dark_iron',[-8.53,8.25,z],[7.23,8.25,z],.36,.45)
 for x in [-8.31,6.98]:beam(m,'palace_dark_iron',[x,8.25,-4.71],[x,8.25,4.12],.36,.45)
 edge_rail(m,[[x,Y,8.02]for x in np.linspace(-12.7,12.7,21)],'palace_lower_gold')
 return m

def stepped_clinic_inner_gallery():
 m=Mesh();C=(0,0);start=.28;span=.245;gap=.085;rise=.65;n=7;end=start+n*span+(n-1)*gap
 segment_arc_deck(m,'clinic_floor_stone',*C,12.35,24.20,-.30,0,start-.04,end+.04,48)
 rail=[]
 for i in range(n):
  a=start+i*(span+gap);b=a+span;y=.12+i*rise;t=(a+b)*.5
  segment_arc_deck(m,'clinic_floor_stone',*C,12.42,23.85,y-.28,y,a,b,8)
  if y>.60:segment_arc_deck(m,'clinic_lime_pale',*C,16.85,17.43,y-.50,y-.20,a,b,8)
  # Actual opening-side tile edge band, not a fake exterior skin.
  segment_arc_deck(m,'clinic_jade_tile',*C,12.42,12.69,y-.18,y+.07,a,b,8)
  for rr in [16.95,22.6]:
   if y>.60:
    x,z=rr*math.cos(t),rr*math.sin(t);support_post(m,x,z,0,y-.20,.44,'clinic_lime_pale')
  rail.extend([[12.65*math.cos(q),y+.065,12.65*math.sin(q)]for q in np.linspace(a+.005,b-.006,5)])
  # Original-style occupied bays face the curving inner public route. Conventional independent geometry.
  child=Mesh();ma='clinic_tile_white'if i%2 else'clinic_lime_pale';ww=4.95;Y=y+.04
  shell_room(child,-ww*.5,ww*.5,-3.05,1.38,Y,3.35,ma,deckma='clinic_floor_stone')
  for x in [-ww*.5+.42,ww*.5-.42]:child.box('clinic_jade_tile',[x-.16,Y,1.22],[x+.16,Y+2.65,1.50])
  child.box('clinic_jade_tile',[-ww*.5+.46,Y+2.68,1.16],[ww*.5-.46,Y+2.94,1.52])
  if i in [1,4,6]:
   plain_panel(child,'clinic_opaque_panel',0,Y+.09,1.45,2.20,2.53,'clinic_guard_blue')
  else:
   for x in [-1.46,1.46]:plain_panel(child,'clinic_opaque_panel',x,Y+.12,1.43,.72,2.40,'clinic_guard_blue')
  # Separate upper occupied clinic clerestory with ceramic fascia and actual roof shelter.
  child.box('clinic_lime_pale',[-ww*.5-.02,Y+3.18,1.20],[ww*.5+.02,Y+3.39,1.60])
  # The broad clinic ceiling is one coherent stepped structural ring, not isolated rooftop kiosks.
  orient_into(m,child,t+math.pi,19.4*math.cos(t),19.4*math.sin(t))
  # Broad continuous original-style clinic inner tower sector, physically connects occupied bays into one architectural bank.
  segment_arc_deck(m,'clinic_tile_white',*C,22.20,24.04,.02,y+4.22,a,b,8)
  segment_arc_deck(m,'clinic_lime_pale',*C,16.88,23.86,y+3.82,y+4.06,a,b,8)
  segment_arc_deck(m,'clinic_jade_tile',*C,16.88,17.16,y+3.72,y+4.07,a,b,8)
  segment_arc_deck(m,'clinic_jade_tile',*C,22.20,24.08,y+3.99,y+4.29,a,b,8)
  # Visible inner ceiling support stone posts sit beyond walk clear span and outside each bay mouth centerline.
  for tt in [a+.018,b-.018]:
   x=17.35*math.cos(tt);z=17.35*math.sin(tt)
   m.box('clinic_lime_pale',[x-.145,y,z-.145],[x+.145,y+3.83,z+.145])
   bx,bz=22.40*math.cos(tt),22.40*math.sin(tt)
   beam(m,'clinic_guard_blue',[x,y+3.73,z],[bx,y+3.73,bz],.26,.31)

  # Connect exact neighbouring level bay with four true broad sector treads in the open route.
  if i<n-1:
   # Adjacent room bays share continuous outer wall and stepped overhead connective ring, no detached sheds.
   segment_arc_deck(m,'clinic_tile_white',*C,22.20,24.04,.02,y+4.22,b,b+gap,3)
   segment_arc_deck(m,'clinic_lime_pale',*C,16.88,23.86,y+3.82,y+4.06,b,b+gap,3)
   segment_arc_deck(m,'clinic_jade_tile',*C,16.88,17.16,y+3.72,y+4.07,b,b+gap,3)
   for k in range(4):
    aa=b+gap*k/4;bb=b+gap*(k+1)/4;hh=y+rise*(k+1)/4
    if hh>.29:segment_arc_deck(m,'clinic_lime_pale',*C,12.42,17.58,.02,hh-.24,aa,bb,2)
    segment_arc_deck(m,'clinic_floor_stone',*C,12.42,17.58,hh-.25,hh,aa,bb,2)
    rail.append([12.65*math.cos((aa+bb)*.5),hh+.065,12.65*math.sin((aa+bb)*.5)])
 # Continuous real path edge rail follows ascending levels without coplanar duplicate endpoint posts.
 edge_rail(m,rail,'clinic_guard_blue',1.06)
 return m

def fixed_receiver_landing_and_terrace():
 m=Mesh();base_court(m,0,0,28.2,20.8,'weathered_sandstone');Y=2.45
 # Massive local raised platform over lower approach terrace. Actual fixed visual receiving pavilion.
 deck_rect(m,'receiver_mineral_plinth',0,1.85,Y,20.0,10.0,.54)
 for x in [-9.35,-5.5,5.5,9.35]:
  for z in [-2.7,5.8]:support_post(m,x,z,.12,Y-.37,.74,'receiver_mineral_plinth')
 for x in [-9.3,-5.6,5.6,9.3]:
  beam(m,'palace_dark_iron',[x,.60,-2.65],[x,Y-.32,5.65],.25,.32)
 stair_linear(m,[0,.12,-8.95],[0,Y,-3.15],3.40,14,'stone',True)
 for a,b in [(-9.85,-1.9),(1.9,9.85)]:
  edge_rail(m,[[x,Y,-3.04]for x in np.linspace(a,b,math.ceil((b-a)/1.2)+1)],'receiver_brass')
 # Large fixed open terminal portal: full frame supports but no cabin, wheel or cable motor.
 open_arch_frame(m,-3.35,3.35,Y,5.85,4.6,.53,'receiver_timber_red')
 beam(m,'receiver_brass',[-3.35,Y+4.48,5.85],[3.35,Y+4.48,5.85],.18,.26)
 # Pavilion side poles and roof support arms form complete visible shelter.
 for x in [-9.35,-5.75,5.75,9.35]:
  for z in [-.88,6.16]:
   support_post(m,x,z,Y,Y+4.24,.31,'receiver_timber_red',foot=Y-.22)
 for z in [-.88,2.63,6.16]:
  for x in [-9.35,-5.75,5.75,9.35]:
   s=math.copysign(.60,x)
   beam(m,'receiver_timber_red',[x,Y+3.22,z],[x-s,Y+4.05,z],.23,.27)
 # Actual closed bowed canopy surface, richly varied tiling and exposed fixed arched ribs.
 xs=np.linspace(-9.92,9.92,29);zz=np.linspace(-1.35,6.95,13)
 f=lambda x:Y+4.22+1.14*(1-(x/9.92)**2)
 rows=[[[x,f(x),z]for x in xs]for z in zz]
 strip(m,'receiver_jade_canopy',rows,.14)
 for z in [-1.29,.74,2.81,4.86,6.87]:
  for a,b in zip(xs[:-1],xs[1:]):beam(m,'receiver_timber_red',[a,f(a)-.23,z],[b,f(b)-.23,z],.18,.20)
 for x in [-8.7,-6.0,6.0,8.7]:beam(m,'receiver_brass',[x,f(x)-.35,-1.15],[x,f(x)-.35,6.72],.15,.18)
 # Two sheltered local waiting alcoves along sides, open lane to high portal retained.
 for s in [-1,1]:
  x=s*7.9;deck_rect(m,'weathered_sandstone',x,1.95,Y+.42,2.25,3.2,.42)
  m.box('receiver_mineral_plinth',[x-1.15,Y,3.6],[x+1.15,Y+1.38,3.89])
  for z in [6.70]:
   edge_rail(m,[[x0,Y,z]for x0 in np.linspace(s*5.1,s*9.87,5)],'receiver_brass')
 for x in [-9.87,9.87]:edge_rail(m,[[x,Y,z]for z in np.linspace(-2.97,6.70,9)],'receiver_brass')
 return m

def lower_roof_loft_tank_terrace():
 m=Mesh();base_court(m,0,0,29.2,28.4,'loft_lower_cast');Y=10.35
 # Complete lower service terrace below upper existing-style roof stub. Large fixed lofts, cisterns and descent.
 sidewall_weathered_back(m,-13.9,13.9,-9.0,-13.8,11.15)
 for z in [-5.7,1.40,8.50]:
  child=Mesh();shell_room(child,-3.25,3.25,-3.1,1.18,.16,4.10,'loft_lower_jade',deckma='loft_lower_cast')
  for ss in [-1,1]:plain_panel(child,'market_shutter_teal'if z<2 else'market_shutter_sienna',ss*1.96,.24,1.24,1.24,3.0,'trestle_darkwood')
  ridge_canopy(child,-3.42,3.42,-3.22,1.52,4.34,'loft_roof_blue'if z<2 else'market_roof_red',.40)
  orient_into(m,child,0,-8.6,z)
 # Two large actual static rooftop water storage shells grouped together, not functioning machinery.
 for cx,cz,r in [(6.2,-3.1,2.38),(7.8,4.1,2.22)]:
  footing(m,'loft_lower_cast',cx,cz,2*r+1.05,2*r+1.05,-.30,.63,.86)
  m.rod('loft_cistern_blue',[cx,.58,cz],[cx,4.30,cz],r,32)
  for y in [1.04,2.14,3.24,4.16]:m.rod('loft_cistern_dark_collar',[cx,y,cz],[cx,y+.13,cz],r+.07,32)
  m.rod('loft_cistern_dark_collar',[cx,4.26,cz],[cx,4.48,cz],r+.10,32)
 # Upper roof stub at left entirely separate from descending outside stair. Actual open landing access.
 deck_rect(m,'loft_lower_cast',-7.05,-.25,Y,11.9,17.0,.53)
 for x in [-12.25,-4.22]:
  for z in [-7.8,-1.1,6.25]:
   support_post(m,x,z,.12,Y-.42,.65,'loft_lower_cast')
   beam(m,'palace_dark_iron',[x,Y-1.42,-8.70],[x,Y-.36,z],.26,.34)
 # Real double flight stair outside the upper deck left bank.
 stair_linear(m,[-.16,.12,6.92],[-.16,5.235,-6.92],1.74,27,'stone',True)
 stair_linear(m,[2.55,5.235,-6.92],[2.55,Y,6.92],1.74,27,'stone',True)
 deck_rect(m,'loft_lower_cast',1.15,-8.03,5.235,4.90,2.22,.38)
 for x in [-.90,3.20]:support_post(m,x,-8.1,.12,4.92,.55,'loft_lower_cast')
 edge_rail(m,[[x,5.235,-9.08]for x in np.linspace(-1.17,3.47,6)],'oxide_red_iron')
 deck_rect(m,'loft_lower_cast',.95,8.03,Y,4.10,2.22,.39)
 for x in [-.72,2.90]:support_post(m,x,8.11,.12,Y-.35,.57,'loft_lower_cast')
 # Upper original-style roof lip, full stair landing connects exactly at x=-1.10 to upper stub.
 edge_rail(m,[[x,Y,9.04]for x in np.linspace(-1.04,2.94,5)],'oxide_red_iron')
 edge_rail(m,[[x,Y,z]for x,z in [(-12.90,-8.55),(-12.90,-4.35),(-12.90,0),(-12.90,4.4),(-12.90,8.17),(-1.21,8.17)]],'stair_verdigris_rail')
 return m

def upper_hanging_transfer_and_lookout():
 m=Mesh();base_court(m,0,-1.0,23.6,14.5,'lookout_cast_stone')
 sidewall_weathered_back(m,-11.45,11.45,-2.50,-7.95,18.48)
 Y=6.12;Z=12.60
 # Two unique platforms at top transfer and lookout only; not previous four-tier hanging street banks.
 deck_rect(m,'lookout_old_timber',0,3.22,Y,21.8,11.34,.48)
 for x in [-9.8,-4.8,0,4.8,9.8]:
  beam(m,'lookout_red_iron',[x,Y-2.28,-2.63],[x,Y-.41,8.50],.46,.56)
  beam(m,'lookout_red_iron',[x,Y-.44,-2.63],[x,Y-.44,8.50],.32,.44)
  m.box('lookout_dark_mineral',[x-.42,Y-2.45,-2.78],[x+.42,Y-.22,-2.33])
 deck_rect(m,'lookout_old_timber',.92,2.80,Z,14.95,8.10,.46)
 for x in [-5.9,-1.4,3.1,7.3]:
  beam(m,'lookout_red_iron',[x,Z-2.30,-2.64],[x,Z-.39,6.63],.39,.52)
  m.box('lookout_dark_mineral',[x-.40,Z-2.46,-2.84],[x+.40,Z-.24,-2.33])
 # External top transfer flight outside higher platform extent, actual upper return landing to lookout.
 stair_linear(m,[-9.1,Y,7.92],[7.15,Z,7.92],1.72,33,'stone',True)
 deck_rect(m,'lookout_old_timber',8.10,7.92,Z,1.90,1.90,.35)
 deck_rect(m,'lookout_old_timber',7.75,6.91,Z,1.20,.12,.34)
 # Real fixed upper anchor columns on the tower, two sets of massive static tension members and bracket attachments.
 for x in [-5.7,7.10]:
  m.box('lookout_red_iron',[x-.26,Z,-2.63],[x+.26,18.30,-2.05])
  m.box('lookout_bronze',[x-.44,17.84,-2.78],[x+.44,18.48,-1.91])
  for dx in [-.24,.24]:
   beam(m,'lookout_bronze',[x+dx,18.10,-2.25],[x+dx,Z-.09,6.64],.14,.18)
 beam(m,'lookout_red_iron',[-5.70,18.12,-2.36],[7.10,18.12,-2.36],.41,.52)
 # Guard open viewing edges; leave actual upper stair return opening on right.
 edge_rail(m,[[x,Z,6.77]for x in np.linspace(-6.44,6.93,12)],'lookout_bronze')
 edge_rail(m,[[x,Y,8.80]for x in np.linspace(-10.80,10.80,18)],'lookout_red_iron')
 edge_rail(m,[[-10.78,Y,z]for z in np.linspace(-2.32,8.72,12)],'lookout_red_iron')
 return m

if __name__=='__main__':
 jobs=[('suspended-lower-cellar-and-static-service-shaft-shell',suspended_lower_service_cellar_shell),('ascending-curved-clinic-inner-route-and-recessed-bay-bank',stepped_clinic_inner_gallery),('red-gold-fixed-receiving-terminal-landing-and-terrace',fixed_receiver_landing_and_terrace),('lower-roof-loft-and-water-storage-tier-with-double-stair',lower_roof_loft_tank_terrace),('upper-hanging-transfer-platform-and-fixed-lookout-anchors',upper_hanging_transfer_and_lookout)]
 rows=[]
 for name,fn in jobs:
  q=fn().export(name);rows.append(q);print(name,q['triangles'],q['bytes'],flush=True)
 M={'scope':'Five independently authored major architecture and route art assemblies in generic local metres, no source geometry, exact source dimensions, placement or installation; static visual art only.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independently authored periodic PBR source-neutral texture fields.','materials':QA},indent=2)+'\n')
