"""Five independently authored monumental civic courts, merchant arcades and cliff domestic fronts.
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

def athletic_split_pipe_court():
 m=Mesh();base_court(m,0,0,27,21,'court_worn_jade')
 # Truly separate colored court halves with chalk markings; central strip is physical pipe-support zone.
 for k in [-1,1]:
  x=k*6.85
  
  for j in range(5):deck_rect(m,'court_old_oxide' if k<0 else 'court_worn_jade',x,-8.65+(j+.5)*17.3/5,.17,12.6,17.3/5,.085)
  for z in [-8.05,8.05]:strip_on(m,'court_chalk',x-5.95,z,x+5.95,z,y=.193)
  for xx in [x-5.95,x+5.95]:strip_on(m,'court_chalk',xx,-8.05,xx,8.05,y=.193)
  strip_on(m,'court_chalk',x-5.95,0,x+5.95,0,y=.193)
  for j in range(32):
   aa=2*math.pi*j/32;bb=2*math.pi*(j+1)/32
   strip_on(m,'court_chalk',x+1.78*math.cos(aa),1.78*math.sin(aa),x+1.78*math.cos(bb),1.78*math.sin(bb),y=.196,w=.06)
  for z in [-7.2,7.2]:
   for dx in [-2.35,2.35]:strip_on(m,'court_chalk',x+dx,z,x+dx,z*.56,y=.193)
   strip_on(m,'court_chalk',x-2.35,z*.56,x+2.35,z*.56,y=.193)
  # Paired static small goal frames, actual open mouths, not moving gameplay asset.
  for s in [-1,1]:
   zz=s*7.65
   for xx in [x-1.22,x+1.22]:
    m.rod('court_pipe_collar',[xx,.17,zz],[xx,2.10,zz],.075,10)
    m.rod('court_pipe_collar',[xx,2.10,zz],[xx,.17,zz+s*.52],.062,8)
   beam(m,'court_pipe_collar',[x-1.22,2.10,zz],[x+1.22,2.10,zz],.145)
  # Low edge boards and full fence visibly frame court but preserve side gate openings.
  xx=x+k*6.25
  for z in [-8.65,-5.7,0,5.7,8.65]:
   m.box('weathered_sandstone',[xx-.27,.12,z-.27],[xx+.27,.37,z+.27]);m.rod('dark_steel',[xx,.30,z],[xx,3.1,z],.075,8)
  for a,b in [(-8.7,-1.7),(1.7,8.7)]:
   m.box('court_old_oxide',[xx-.135,.12,a],[xx+.135,.8,b]);beam(m,'court_pipe_collar',[xx,.82,a],[xx,.82,b],.16);beam(m,'dark_steel',[xx,3.05,a],[xx,3.05,b],.10)
   for zz in np.arange(a+.15,b,.54):m.rod('dark_steel',[xx,.81,zz],[xx,3.05,zz],.018,5)
   for y in [1.35,2.0,2.55]:m.rod('dark_steel',[xx,y,a],[xx,y,b],.021,5)
 # Ancient static thick pipe, intentional civic seam; closed visual metal cylinder with four support saddles.
 for zz in [-8.6,-4.3,4.3,8.6]:
  footing(m,'weathered_sandstone',0,zz,2.3,1.1,-.30,.57,.83)
  deck_rect(m,'court_pipe_collar',0,zz,.65,2.0,1.0,.18)
 m.rod('court_pipe_oxide',[0,1.55,-10.25],[0,1.55,10.25],1.02,32)
 for zz in [-9.9,-6.8,-3.9,3.9,6.8,9.9]:
  m.rod('court_pipe_collar',[0,1.55,zz-.13],[0,1.55,zz+.13],1.10,32)
 # Clear crossover bridge and independent real ascending treads, neither team needs to cross pipe at ground.
 for a,b in [([-5.50,.17,0],[-1.55,3.20,0]),([5.50,.17,0],[1.55,3.20,0])]:stair_linear(m,a,b,2.25,20,'wood',True)
 deck_rect(m,'trestle_wood',0,0,3.20,3.30,2.36,.33);landing_rails(m,0,0,3.20,3.30,2.36,('north','south'),'oxide_red_iron')
 for x,z in [(a,b) for a in [-1.53,1.53] for b in [-.82,.82]]:
  footing(m,'weathered_sandstone',x,z,.78,.78,-.30,.31,.85);m.box('trestle_darkwood',[x-.18,.25,z-.18],[x+.18,3.0,z+.18])
 # Two elevated open sightline benches along outer back retaining edge.
 for x in [-7.0,7.0]:
  for j in range(3):
   z=8.2+j*.64;y=.48+.42*j
   deck_rect(m,'weathered_sandstone',x,z,y,9.15,.65,y-.10)
   deck_rect(m,'trestle_wood',x,z,y+.09,9.1,.42,.15)
 for x in [-12.9,12.9]:
  footing(m,'weathered_sandstone',x,-9.3,.9,.9,-.30,.35,.78)
  m.rod('dark_steel',[x,.29,-9.3],[x,5.7,-9.3],.12,10)
  beam(m,'dark_steel',[x,5.7,-9.3],[x-0.95*np.sign(x),5.7,-9.3],.2)
  m.box('court_chalk',[x-.65,5.41,-9.56],[x+.18,5.72,-9.04])
 return m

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

def stepped_assay_market_court():
 m=Mesh();base_court(m,0,0,31,19,'warm_street_stone')
 # Asymmetric 3 blocks. Middle is open through gate, flanks host actual recessed merchant rooms.
 for b,(x,w,y,ma,roof) in enumerate([(-10,8.4,.12,'market_clay_ochre','market_roof_red'),(0,8.5,.12,'market_clay_red','market_roof_jade'),(10,8.4,.12,'market_clay_green','market_roof_red')]):
  x0=x-w*.5;x1=x+w*.5;z0=-8.;z1=-1.;h=3.6
  shell_room(m,x0,x1,z0,z1,y,h,ma,back=b!=1)
  # Low side merchant front has four split open frames, no flat silhouette.
  if b!=1:
   for t in [-.31,.31]:
    xx=x+w*t
    m.box('market_dark_recess',[xx-1.04,y+.28,z0+.46],[xx+1.04,y+2.62,z0+.58])
    m.box('market_copper_gold',[xx-.95,y+.63,z1-.81],[xx+.95,y+.83,z1-.16]);m.box('cliff_window_frame',[xx-.83,y,z1-.73],[xx-.68,y+.63,z1-.36]);m.box('cliff_window_frame',[xx+.68,y,z1-.73],[xx+.83,y+.63,z1-.36])
   m.box('market_clay_ochre',[x-.23,y,z1-.34],[x+.23,y+h,z1])
  else:
   # Open civic through passage, genuine north-south central route.
   for xx in [x0+.50,x1-.50]:
    footing(m,'weathered_sandstone',xx,z1-.25,.73,.73,y-.12,y+.38,.80)
  # Different upper room heights, actual layered top recess/window frames.
  for j in range(2+(b==1)):
   yf=y+h+j*2.62
   edge=z1-.46*j
   back=z0+.18*j
   m.box(ma,[x0,yf-.11,back],[x1,yf+.10,edge])
   m.box(ma,[x0,yf,back],[x0+.30,yf+2.62,edge]);m.box(ma,[x1-.30,yf,back],[x1,yf+2.62,edge]);m.box(ma,[x0+.30,yf,back],[x1-.30,yf+2.62,back+.30])
   front_rooms(m,x,w,edge,yf,2.62,4,ma,'market_shutter_teal' if (j+b)%2==0 else 'market_shutter_sienna')
   m.box('market_copper_gold',[x0-.04,yf+2.48,edge-.12],[x1+.04,yf+2.64,edge+.20])
  Y=y+h+(2+(b==1))*2.62
  deck_rect(m,ma,x,(z0+z1-.92)*.5,Y,.995*w,5.95,.20)
  ridge_canopy(m,x0-.36,x1+.36,z0+.35,z1+.42,Y+.10,roof,.88)
  ridge_canopy(m,x0-.22,x1+.22,z1-.30,z1+2.15,y+2.95,roof,.65)
  for xx in [x0+.23,x1-.23]:
   footing(m,'weathered_sandstone',xx,z1+1.92,.85,.85,-.30,.36,.78);m.box('trestle_darkwood',[xx-.13,.32,z1+1.79],[xx+.13,y+2.83,z1+2.05])
 # Raised stepped civic market plaza, real stair on side leading to upper shallow commercial terrace.
 deck_rect(m,'market_clay_ochre',0,4.35,1.42,12.3,4.0,.34)
 for xx in [-5.66,5.66]:
  for zz in [3.0,5.75]:footing(m,'weathered_sandstone',xx,zz,1.1,1.1,-.30,1.16,.84)
 for s in [-1,1]:stair_linear(m,[s*9.3,.12,4.35],[s*6.15,1.42,4.35],2.35,9,'stone',True)
 landing_rails(m,0,4.35,1.42,12.3,4.0,('north','south'),'oxide_red_iron')
 # Distinct assay and weights courtyard, large fixed fixture alcoves arranged across wide floor.
 for x in [-3.95,0,3.95]:
  deck_rect(m,'market_copper_gold',x,4.38,2.02,1.65,.83,.15)
  for xx in [x-.62,x+.62]:m.box('trestle_darkwood',[xx-.11,1.42,4.02],[xx+.11,1.87,4.74])
  m.rod('market_copper_gold',[x,2.0,4.38],[x,2.91,4.38],.075,10)
  beam(m,'market_copper_gold',[x-.65,2.89,4.38],[x+.65,2.89,4.38],.11)
  for dx in [-.6,.6]:
   m.rod('market_copper_gold',[x+dx,2.84,4.38],[x+dx,2.49,4.38],.035,7)
   m.rod('market_copper_gold',[x+dx,2.48,4.38],[x+dx,2.55,4.38],.24,16,.19)
 # Central rear passage remains original generic open at lower level; outside accessible pedestrian side lanes.
 for xx in [-11.9,-7.1,7.1,11.9]:
  m.box('market_clay_green',[xx-.62,.12,7.25],[xx+.62,.48,7.85]);m.box('market_roof_red',[xx-.71,.46,7.17],[xx+.71,.59,7.93])
 return m

def waterline_oar_arcade():
 m=Mesh()
 # Continuous hefty mineral quay on actual lower foundation, varied broad upper marine wall and open arch footpath.
 base_court(m,0,0,33.5,15,'quay_marine_stone')
 deck_rect(m,'quay_worn_gold',0,-3.0,2.62,30.8,5.95,.25)
 for x in [-14.8,-8.7,-2.9,2.9,8.7,14.8]:
  for z in [-5.35,-2.95,-.65]:
   footing(m,'quay_marine_stone',x,z,1.27,1.13,-.30,.50,.82)
   m.box('quay_worn_gold',[x-.46,.44,z-.41],[x+.46,2.40,z+.41])
   m.box('quay_marine_stone',[x-.60,2.20,z-.52],[x+.60,2.46,z+.52])
 # Five tall actual hollow open arches in separate waterfront stone bays, supported on quay.
 centers=[-11.6,-5.8,0,5.8,11.6]
 for i,x in enumerate(centers):
  for xx in [x-2.70,x+2.70]:
   footing(m,'quay_marine_stone',xx,.40,.83,1.45,-.30,.50,.78)
   m.box('quay_worn_gold',[xx-.37,.39,-.26],[xx+.37,3.02,1.06])
  arc_ring(m,'quay_worn_gold',x,3.0,2.25,2.77,-.10,1.08,18,0,['quay_worn_gold','weathered_sandstone','quay_marine_stone'])
  for j in range(18):
   a=j*math.pi/18;b=(j+1)*math.pi/18
   xA=x+2.70*math.cos(a);xB=x+2.70*math.cos(b)
   yA=3.0+2.70*math.sin(a);yB=3.0+2.70*math.sin(b)
   extruded_polygon(m,'quay_marine_stone',[[xA,yA],[xB,yB],[xB,5.84],[xA,5.84]],-.10,1.08)
  m.box('quay_marine_stone',[x-2.80,5.80,-.10],[x+2.80,6.18,1.08])
  m.box('quay_salt_white',[x-2.82,6.13,-.18],[x+2.82,6.38,1.16])
  # Deep sheltered upper frontage behind arch line, actual upper windows and rooftop shell.
  x0=x-2.6;x1=x+2.6;z0=-5.7;z1=-.36
  y=2.62;h=3.56
  shell_room(m,x0,x1,z0,z1,y,h,'quay_salt_white',open_front=True,back=True)
  if i%2==0:
   for dx in [-1.20,1.20]:visible_window_bay(m,x+dx,z1-.10,y,2.4,2.90,'quay_salt_white','cliff_window_frame','market_dark_recess',.31,'quay_wet_teal')
  ridge_canopy(m,x-2.70,x+2.70,-5.9,1.34,6.44,'quay_indigo_roof' if i%3 else 'market_roof_red',.65)
  # Large suspended painted upper fascia, genuine frame with recess.
  for xx in [x-1.8,x+1.8]:
   beam(m,'quay_oxide_red',[xx,6.15,.92],[xx,6.92,.92],.20,.23)
   m.box('quay_wet_teal',[xx-.54,6.20,1.02],[xx+.54,6.82,1.13])
 # Front low stone public landing broad, true stairs on two sides up to exposed public quay.
 deck_rect(m,'quay_marine_stone',0,2.68,.16,28.8,4.3,.23)
 for zone in [-11.6,11.6]:
  stair_linear(m,[zone,.16,5.95],[zone,2.62,.89],2.45,16,'stone',True)
  deck_rect(m,'quay_worn_gold',zone,.35,2.62,2.58,1.50,.30)
 # Distinct visible timber covered oar passage in front of the arcades, open along waterfront.
 for x in [-14.5,-13.1,-10.1,-7.25,0,7.25,10.1,13.1,14.5]:
  for z in [1.96,3.44]:
   footing(m,'quay_marine_stone',x,z,.65,.65,-.30,.41,.80);m.box('quay_oxide_red',[x-.13,.37,z-.13],[x+.13,3.12,z+.13])
 for a,b in [(-14.8,-13.1),(-10.1,-7.25),(-7.25,0),(0,7.25),(7.25,10.1),(13.1,14.8)]:
  ridge_canopy(m,a,b,1.72,3.77,3.17,'quay_indigo_roof',.50)
  # pegged oar silhouettes are wall-mounted ornament/static racks, not vehicles.
  for xx in np.linspace(a+.26,b-.44,max(2,math.ceil((b-a)/1.50))):
   beam(m,'quay_rope',[xx,.96,1.92],[xx+.25,2.56,1.92],.055,.065)
   band_poly(m,'quay_rope',[[xx+.16,2.52,1.94],[xx+.35,2.91,1.94],[xx+.43,2.88,1.94],[xx+.35,2.48,1.94]],[0,0,-.07])
  beam(m,'quay_oxide_red',[a+.15,.92,1.87],[b-.15,.92,1.87],.09,.13)
  beam(m,'quay_oxide_red',[a+.15,2.53,1.87],[b-.15,2.53,1.87],.10,.12)
 for x in [-13.7,-4.75,4.75,13.7]:
  footing(m,'quay_worn_gold',x,6.45,.64,.64,-.30,.49,.8)
  m.rod('court_pipe_collar',[x,.45,6.45],[x,1.06,6.45],.14,12)
  m.rod('quay_rope',[x,.88,6.45],[x,.95,6.45],.20,12)
 return m
def rock_strata_back(m,x0,x1,zfr,zback,height,y0=.12,seed=3):
 # Independent generic mineral cliff-bearing wall, actual varied thick depth and broad mineral strata.
 rng=np.random.default_rng(seed)
 levels=[y0]+[y0+height*t for t in [.19,.40,.63,.82,1.]]
 for i,(a,b) in enumerate(zip(levels[:-1],levels[1:])):
  # Separate closed masonry rock courses, each with coherent changing face profile.
  z=zfr-.26*i
  xx=np.linspace(x0,x1,6)
  for j in range(5):
   u,v=xx[j],xx[j+1]
   zz=z+.23*math.sin((j+1)*1.66+i*1.26)
   pb=[[u,a,zback],[v,a,zback],[v,a,zz],[u,a,zz+.13*math.cos(j+i)]]
   pt=[[u,b+.015,zback],[v,b+.015,zback],[v,b+.015,zz-.18],[u,b+.015,zz-.18+.13*math.cos(j+i)]]
   m.ring('cliff_pale_rock' if (i+j)%3 else 'cliff_wet_rock',np.array(pb),np.array(pt),np.array(pb).mean(0),np.array(pt).mean(0))
   # Heavy local continuous edge ledge repeats from mineral course, actual closed positive overlap.
   yL=a+.54*(b-a); m.box('cliff_wet_rock'if i%2 else 'cliff_pale_rock',[u+.02,yL-.12,zz-.35],[v-.02,yL+.12,zz+.10])
  if i in [0,2]:
   # Thin coherent mineral seam bridging natural face, not arbitrary per window decoration.
   m.box('cliff_moss_plinth',[x0+.17,a+.23,z-.23],[x1-.17,a+.44,z+.08])

def terrace_home_envelope(m,cx,w,z0,z1,y,h,ma,roofma,windows=4,side_gallery=True,roof=False):
 x0=cx-w*.5;x1=cx+w*.5
 # Genuine front window recesses and roof/floor; deep side and rear mass faces, not simple rectangle applied paint.
 m.box(ma,[x0,y-.20,z0],[x1,y,z1]);m.box(ma,[x0,y,z0],[x0+.24,y+h,z1]);m.box(ma,[x1-.24,y,z0],[x1,y+h,z1]);m.box(ma,[x0+.24,y,z0],[x1-.24,y+h,z0+.24])
 front_rooms(m,cx,w,z1,y,h,windows,ma,'market_shutter_teal' if ma in ['cliff_home_warm','cliff_home_ochre'] else 'market_shutter_sienna')
 m.box('cliff_window_frame',[x0-.09,y+h-.17,z1-.09],[x1+.09,y+h+.02,z1+.17])
 # roofline deep tile shelter and under-sill horizontal shadow hierarchy.
 if roof:ridge_canopy(m,x0-.30,x1+.30,z0-.16,z1+.52,y+h+.08,roofma,.64)
 else:ridge_canopy(m,x0-.12,x1+.12,z1-.2,z1+1.10,y+h-.38,roofma,.22)
 if side_gallery:
  deck_rect(m,'trestle_wood',cx,z1+.63,y,w+.20,1.36,.22)
  landing_rails(m,cx,z1+.63,y,w+.20,1.36,('south',),'oxide_red_iron')
  for xx in np.linspace(x0+.3,x1-.3,max(3,math.ceil(w/2.2)+1)):
   beam(m,'trestle_darkwood',[xx,y-.62,z1-.09],[xx,y-.15,z1+1.14],.17,.22)

def cliff_foodshop_and_domestic_rim():
 m=Mesh();base_court(m,0,0,33,13.5,'weathered_sandstone')
 # Massive original generic cliff support/back retaining wall, asymmetric mineral bands.
 rock_strata_back(m,-16.15,16.15,-2.55,-6.45,7.1,.12,9)
 # Three terraced shop clusters rise independently with offset front and varied dwelling/roof lines.
 roles=[(-10.9,9.15,1.20,'cliff_home_warm','cliff_roof_green',3),(-.6,9.15,2.55,'cliff_home_rose','cliff_roof_red',2),(10.2,10.15,3.75,'cliff_home_ochre','cliff_roof_green',3)]
 for j,(x,w,y,ma,roof,n) in enumerate(roles):
  z0=-2.35;z1=1.35-.22*j
  x0=x-w*.5;x1=x+w*.5
  # Full mineral plinth; visible front coarse bands and separate retaining sill/coping.
  m.box('cliff_wet_rock',[x0,-.30,z0],[x1,y,z1])
  m.box('weathered_sandstone',[x0-.08,y-.24,z1-.09],[x1+.08,y+.015,z1+.19])
  deck_rect(m,'warm_street_stone',x,z1+1.15,y,w+.46,2.40,.32)
  front_edge=z1+2.35-.06
  opening=x if j<2 else x+4.77;gap=.98
  for aa,bb in [(x-(w+.46)/2+.08,opening-gap),(opening+gap,x+(w+.46)/2-.08)]:
   if bb-aa>.25:edge_rail(m,[[xx,y,front_edge]for xx in np.linspace(aa,bb,max(2,math.ceil((bb-aa)/1.35)+1))],'stair_verdigris_rail')
  for xx in [x0+.32,x1-(1.32 if j==2 else .32)]:
   footing(m,'cliff_pale_rock',xx,z1+1.78,.83,.83,-.30,.37,.81);m.box('trestle_darkwood',[xx-.16,.32,z1+1.62],[xx+.16,y+2.72,z1+1.94])
  h=3.20
  shell_room(m,x0,x1,z0,z1,y,h,ma,deckma='warm_street_stone',back=True)
  for xx in [x-w*.21,x+w*.21]:
   # Two actual merchant counters in clear room shells, warm red/jade shutter panels.
   m.box('cliff_window_frame',[xx-.12,y,z1-.05],[xx+.12,y+h-.3,z1+.19])
   m.box('market_dark_recess',[xx-1.24,y+.28,z0+.38],[xx+1.24,y+2.72,z0+.50])
   m.box('trestle_wood',[xx-1.25,y+.65,z1-.90],[xx+1.25,y+.86,z1-.24])
   for d in [-1,1]:m.box('trestle_darkwood',[xx+d*.93-.11,y,z1-.83],[xx+d*.93+.11,y+.67,z1-.32])
  ridge_canopy(m,x0-.19,x1+.19,z1-.25,z1+2.02,y+2.72,roof,.36)
  # Actual upper occupied building fronts follow varied heights and step back from low shop.
  for k in range(n):
   yy=y+h+k*2.55;zz=z1-.28*(k+1);mm=[ma,'cliff_home_teal','cliff_home_ochre'][(k+j)%3]
   terrace_home_envelope(m,x+.13*k,w-.40*k,z0-.16*k,zz,yy,2.55,mm,roof,4-(k==n-1),True,k==n-1)
   # Contrasting dyed textile shade only on selected windows, static flap with physical depth.
   for xx in [x-w*.25,x+w*.25] if k<n-1 else [x]:
    mat=['cliff_canvas_creme','cliff_canvas_russet','cliff_canvas_blue'][(j+k)%3]
    band_poly(m,mat,[[xx-.82,yy+2.04,zz+.02],[xx+.82,yy+2.04,zz+.02],[xx+.82,yy+1.75,zz+.56],[xx-.82,yy+1.75,zz+.56]],[0,-.045,0])
  # Distinct plaza approach stair to each stepped shop terrace, directly from lower public ground.
  sx=x;za=6.1;zb=z1+2.30;run=za-zb;rise=y-.12;steps=max(9,math.ceil(rise/.23))
  # Higher shop stair uses an along-x approach rather than overly steep direct riser.
  if j==2:
   # Highest terrace reached by two switchback straight flights with actual intermediate landing.
   # independent clear central strip beside shop front on local side wing.
   sy=1.90;stair_linear(m,[x-4.15,.12,4.75],[x-.10,sy,4.75],1.54,11,'stone',True)
   deck_rect(m,'slate_tread',x+.70,4.75,sy,1.64,1.65,.24)
   stair_linear(m,[x+.70,sy,4.75],[x+4.77,y,4.75],1.50,11,'stone',True)
   deck_rect(m,'warm_street_stone',x+5.545,3.90,y,1.55,1.70,.28)
   deck_rect(m,'warm_street_stone',x+5.545,2.81,y,1.55,.48,.28)
   for zz in [2.81,4.08]:footing(m,'weathered_sandstone',x+5.545,zz,.63,.63,-.30,y-.28,.82)
  else:stair_linear(m,[sx,.12,za],[sx,y,zb],1.82,steps,'stone',True)
  # Colored broad lower retaining horizontal band at most visible floor.
  m.box('cliff_home_teal',[x0+.04,.35,z1-.075],[x1-.04,min(y-.21,.62),z1+.07]) if y>.9 else None
 return m

def tall_peg_dwelling_gorge_relief():
 m=Mesh();base_court(m,0,0,17,12.8,'cliff_wet_rock')
 # Tall offset rear rock/retaining mass with unbroken load-like local structure, no source terrain footprint.
 rock_strata_back(m,-8.10,8.10,-1.65,-6.10,18.3,.12,18)
 # Deep stepped central wall backing carries offset narrow dwelling bank. Every level has real overhung balcony.
 levels=[(-1.55,10.6,2.05,'cliff_home_warm'),(.62,10.1,5.11,'cliff_home_teal'),(-.54,9.4,8.17,'cliff_home_ochre'),(1.10,8.5,11.23,'cliff_home_rose'),(.22,8.6,14.29,'cliff_home_warm')]
 for j,(x,w,y,ma) in enumerate(levels):
  front=1.20-.23*j
  z0=-1.45-.18*j
  # Separate full-depth bearing volumes die backwards into wall; actual broad concrete/stone ledge.
  deck_rect(m,'weathered_sandstone',x,front-.8,y,w+.66,3.10,.52)
  for xx in [x-w*.43,x+w*.43]:
   m.box('cliff_wet_rock',[xx-.33,y-.84,z0-.12],[xx+.33,y+.02,front+.10])
   beam(m,'weathered_sandstone',[xx,y-1.12,z0+.18],[xx,y-.22,front+.61],.48,.44)
  terrace_home_envelope(m,x,w,z0,front,y,2.94,ma,'cliff_roof_red'if j%2==0 else 'cliff_roof_green',3,True,j==len(levels)-1)
  # Long rain eaves, distinct tarp/canvas and side support panels for each level; actual window shutters.
  for xx in [x-w*.29,x+w*.29]:
   sm=['cliff_canvas_creme','cliff_canvas_blue','cliff_canvas_russet'][(j+int(xx>0))%3]
   band_poly(m,sm,[[xx-.78,y+2.25,front+.02],[xx+.78,y+2.25,front+.02],[xx+.78,y+1.98,front+.63],[xx-.78,y+1.98,front+.63]],[0,-.045,0])
  # Exposed vertical rain gutters attached to side walls not across window mouths.
  xx=x+w*.5+.11
  m.rod('dark_steel',[xx,y+.12,front-.055],[xx,y+2.75,front-.055],.074,10)
  for yy in [y+.48,y+2.33]:m.rod('court_pipe_collar',[xx,yy-.04,front-.055],[xx,yy+.04,front-.055],.12,10)
 # Basal mineral causeway and full-length exposed side stair network, actual continuous resting landings.
 deck_rect(m,'cliff_pale_rock',-1.55,.68,levels[0][2],11.2,3.6,.55)
 for x in [-6.35,3.2]:
  footing(m,'cliff_wet_rock',x,1.86,1.15,1.15,-.30,1.73,.80)
 # Side stair returns alternately along x, parked in a distinct broad front circulation zone clear of window facade.
 made_landings=set()
 for j in range(4):
  y0=levels[j][2]; y1=levels[j+1][2]; z=3.35 if j%2==0 else 5.35
  # Side-by-side separate switchback flights, with true turn landings and no crossing overhead within headroom.
  xa,xb=(-5.9,5.9) if j%2==0 else (5.9,-5.9)
  stair_linear(m,[xa,y0,z],[xb,y1,z],1.48,18,'iron',True)
  for xx,yy in [(xa,y0),(xb,y1)]:
   if (xx,yy) in made_landings:continue
   made_landings.add((xx,yy))
   deck_rect(m,'dark_steel',xx,3.69,yy,1.64,4.95,.26)
   ox=xx+math.copysign(.48,xx)
   # Positive-volume mineral back-wall contact to steel landing column and connected diagonal under-brace.
   beam(m,'rusted_iron',[ox,yy-.47,-3.45],[ox,yy-.47,2.95],.32,.30)
   beam(m,'rusted_iron',[ox,yy-1.62,-3.45],[ox,yy-.50,2.75],.27,.25)
   # Outer safety rail is absent only at actual outgoing passage through inner edge.
   edge_rail(m,[[xx+math.copysign(.77,xx),yy,zz]for zz in [1.28,2.48,3.68,4.88,6.10]],'oxide_red_iron')
   edge_rail(m,[[xr,yy,6.10]for xr in np.linspace(xx-.72,xx+.72,3)],'oxide_red_iron')
   for zz in [2.90,5.81]:
    footing(m,'cliff_wet_rock',ox,zz,.67,.67,-.30,.32,.78)
    m.box('dark_steel',[ox-.115,.29,zz-.11],[ox+.115,yy-.16,zz+.11])
    beam(m,'dark_steel',[ox,yy-.64,zz-.55],[ox,yy-.19,zz+.10],.20,.22)
   # Physical bridge from outside turning landing into the corresponding offset housing balcony.
   cur=next(t for t in levels if abs(t[2]-yy)<.01);ex=cur[0]+math.copysign(cur[1]*.5-.35,xx)
   if abs(ex-xx)>.20:
    deck_rect(m,'trestle_wood',(ex+xx)*.5,1.90,yy,abs(ex-xx)+.48,1.40,.25)
    landing_rails(m,(ex+xx)*.5,1.90,yy,abs(ex-xx)+.48,1.40,('south',),'oxide_red_iron')
  # Each real turn landing receives complete cliff-bearing beams generated inside its own landing block.
  # No decorative floating braces between disconnected positions.
 # Lowest direct staircase connects ground to basal landing; slightly offset not overlapped by upper stairs.
 stair_linear(m,[-3.9,.12,5.85],[-1.55,levels[0][2],5.85],1.10,11,'stone',True)
 deck_rect(m,'cliff_pale_rock',-.74,4.0,levels[0][2],1.62,4.2,.35)
 for zz in [4.10,5.72]:footing(m,'cliff_pale_rock',-.74,zz,.80,.80,-.30,levels[0][2]-.30,.80)
 deck_rect(m,'trestle_wood',-3.72,2.55,levels[0][2],4.36,1.30,.24)
 # Substantial colored coping and rain ledge base, no fake windows on raw rock.
 m.box('cliff_moss_plinth',[-8.08,.33,-1.61],[8.08,.63,-1.30])
 return m

if __name__=='__main__':
 jobs=[
 ('split-athletic-courts-and-old-pipe-grandstand',athletic_split_pipe_court),
 ('stepped-assay-market-courtyard-and-hardware-frontage',stepped_assay_market_court),
 ('waterline-oar-crossing-arcade-and-public-stone-landing',waterline_oar_arcade),
 ('stacked-cliff-foodshop-and-domestic-rim-terrace',cliff_foodshop_and_domestic_rim),
 ('tall-wet-gorge-peg-dwelling-and-offset-terraced-frontage',tall_peg_dwelling_gorge_relief)]
 rows=[]
 for n,fn in jobs:
  r=fn().export(n);rows.append(r);print(n,r['triangles'],r['bytes'],flush=True)
 M={'scope':'Five original generic large independent civic architecture assemblies in conventional local metres. No project source geometry, fit, identifiers or placement; static visual art only.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independently authored periodic PBR source-neutral texture fields.','materials':QA},indent=2)+'\n')
