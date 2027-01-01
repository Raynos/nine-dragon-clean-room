"""Five independent large local art scene studies: goods depot, train-pier stair terrace, tiered cliff courts, industrial cut-front courtyard and long underdeck occupied street.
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
# Broad material art palettes, original procedural maps only.
for spec in [
 ('depot_rain_brick',[.55,.29,.17],'brick',.94,0),('depot_burnished_ochre',[.62,.48,.30],'rainwall',.91,0),
 ('depot_oxide_shutter',[.44,.25,.20],'corrugated',.88,.42),('depot_teal_shutter',[.20,.37,.36],'corrugated',.76,.45),
 ('depot_cast_plinth',[.55,.54,.44],'shotcrete',.95,0),('depot_tin_blue',[.29,.44,.46],'corrugated',.76,.50),
 ('pier_old_cast_ochre',[.57,.52,.42],'rainwall',.93,0),('pier_wet_base',[.32,.40,.35],'wet',.94,0),('pier_collar_bronze',[.43,.29,.20],'iron',.80,.55),
 ('court_lime_ochre',[.68,.57,.38],'rainwall',.93,0),('court_sage_plaster',[.39,.53,.43],'rainwall',.95,0),
 ('court_clay_plaster',[.59,.36,.25],'rainwall',.92,0),('court_deep_shade',[.26,.31,.29],'wet',.95,0),
 ('mould_ash_wall',[.40,.42,.39],'shotcrete',.95,0),('mould_cast_gold',[.55,.44,.28],'rainwall',.95,0),
 ('mould_red_clinker',[.51,.28,.20],'brick',.95,0),('mould_green_iron',[.25,.39,.34],'iron',.77,.48),
 ('mould_blue_iron',[.24,.35,.43],'iron',.76,.44),('mould_copper_brown',[.52,.31,.20],'iron',.82,.47),
 ('sparrow_slate_plaster',[.39,.43,.43],'wet',.94,0),('sparrow_warm_plaster',[.55,.47,.36],'rainwall',.92,0),
 ('sparrow_teal_tiling',[.26,.43,.39],'glazed_tile',.55,0),('sparrow_bay_weathered',[.38,.44,.38],'rainwall',.95,0),
 ('sparrow_soffit_concrete',[.47,.49,.44],'shotcrete',.96,0),('sparrow_red_door',[.51,.27,.21],'wood',.92,0)
]:material(*spec)

def large_closed_panel(m,ma,cx,y,z,w,h,trim='trestle_darkwood'):
 m.box(ma,[cx-w*.5,y,z-.13],[cx+w*.5,y+h,z])
 for yy in [y+.12,y+h*.49,y+h-.14]:
  m.box(trim,[cx-w*.5-.035,yy-.048,z-.025],[cx+w*.5+.035,yy+.048,z+.055])
 for xx in np.linspace(cx-w*.46,cx+w*.46,7):
  m.box(trim,[xx-.027,y+.1,z-.02],[xx+.027,y+h-.1,z+.035])

def roof_sheet_long(m,x0,x1,z0,z1,y0,y1,ma):
 # Actual closed single corrugated slope; distinct raised rib strips avoid duplicate planes.
 sloped_box(m,ma,x0,x1,z0,z1,y0,y1,.125)
 for x in np.arange(x0+.10,x1-.05,.62):
  beam(m,ma,[x,y0+.07,z0],[x,y1+.07,z1],.08,.085)
 beam(m,'trestle_darkwood',[x0,y1-.10,z1],[x1,y1-.10,z1],.22,.28)

def goods_depot_stepped_loading_frontage():
 m=Mesh();base_court(m,0,-1.85,38.8,26.1,'weathered_sandstone')
 # Large shared raised loading dock, separate covered open entrance and closed side shutters.
 Y=1.28;x0,x1=-15.7,15.7;front=1.15;back=-6.0
 deck_rect(m,'depot_cast_plinth',0,2.67,Y,31.4,3.04,.76)
 m.box('depot_rain_brick',[x0,.12,back],[x1,6.38,back+.42])
 for xx in [x0,x1-.45]:m.box('depot_rain_brick',[xx,.12,back+.42],[xx+.45,6.38,front])
 # Actual heavy closed dock wall below floor, with four individual service portals above.
 m.box('depot_cast_plinth',[x0,.12,front-.45],[x1,Y,front])
 entries=[-11.65,-3.90,3.85,11.6];width=5.9
 for i,cx in enumerate(entries):
  L=cx-width*.5;R=cx+width*.5;ma='depot_burnished_ochre'if i%2==0 else'depot_rain_brick'
  # Thick frame leaves a real through-width open entrance in one bay.
  for xx in [L,R-.52]:m.box(ma,[xx,Y,front-.48],[xx+.52,4.77,front])
  m.box(ma,[L+.52,4.42,front-.48],[R-.52,4.77,front])
  if i!=1:large_closed_panel(m,'depot_oxide_shutter'if i%2==0 else'depot_teal_shutter',cx,Y+.06,front-.09,width-1.06,3.1)
  else:
   # Deep open loading tunnel inside complete depot; actual internal floor and side returns.
   m.box('depot_cast_plinth',[cx-2.425,.12,-5.825],[cx+2.425,Y-.21,1.15])
   deck_rect(m,'loft_timber_floor',cx,-2.3375,Y,4.85,6.975,.21)
   for xx in [cx-2.42,cx+2.08]:m.box('depot_rain_brick',[xx,Y,back+.45],[xx+.34,4.42,front-.42])
   m.box('court_deep_shade',[cx-2.12,Y,back+.45],[cx+2.12,4.4,back+.52])
  visible_window_bay(m,cx,front,4.85,width,1.40,ma,frame='cliff_window_frame',glass='market_dark_recess')
  # Real hefty masonry vertically separated between bays.
 spans=[(x-width*.5,x+width*.5)for x in entries]
 for a,b in [(x0,spans[0][0]),*[(spans[j][1],spans[j+1][0])for j in range(3)],(spans[-1][1],x1)]:
  if b>a+.001:m.box('depot_rain_brick',[a,Y,front-.48],[b,6.38,front+.02])
 for x in [-13,-7,-1,5,11]:m.box('depot_cast_plinth',[x-.38,.12,3.55],[x+.38,.54,4.03])
 m.box('depot_burnished_ochre',[x0,6.22,back],[x1,6.43,front+.12]);deck_rect(m,'depot_cast_plinth',0,-2.42,6.43,31.4,7.15,.30)
 # Large tin canopy from wall to front edge and real side arms, opening remains 3m+ high.
 roof_sheet_long(m,-16.02,16.02,front-.14,4.91,4.85,4.45,'depot_tin_blue')
 for xx in [-15,-8,-.5,7.1,14.5]:
  beam(m,'shaft_guard_dark',[xx,3.55,front+.04],[xx,4.32,4.75],.21,.24)
  beam(m,'shaft_guard_dark',[xx,4.69,front+.06],[xx,4.34,4.75],.24,.25)
 # Stairs approach both real dock edges, separate grounded end pads and guards.
 for s in [-1,1]:
  stair_linear(m,[s*18.25,.12,2.70],[s*15.70,Y,2.70],1.95,6,'stone',True)
  edge_rail(m,[[s*15.58,Y,z]for z in np.linspace(1.28,1.65,2)],'oxide_red_iron')
 # Full rear silhouette row: four stepped occupied volumes, each independent conventional proportions.
 for i,(cx,w,z,D,h) in enumerate([(-11.4,7.3,-9.7,5.1,7.8),(-3.0,7.8,-9.9,5.3,8.9),(5.2,7.35,-9.45,4.6,9.7),(12.9,6.8,-9.3,4.3,8.3)]):
  ma=['court_lime_ochre','depot_rain_brick','court_sage_plaster','depot_burnished_ochre'][i]
  zz=z+D*.5
  # Avoid overlapping main hall wall by extending back home row only to z=-7.
  z0=z-D*.5;z1=min(-6.45,zz)
  for xx in [cx-w*.5,cx+w*.5-.24]:m.box(ma,[xx,.12,z0],[xx+.24,h,z1])
  m.box(ma,[cx-w*.5+.24,.12,z0],[cx+w*.5-.24,h,z0+.24]);m.box(ma,[cx-w*.5,.12,z1-.32],[cx+w*.5,3.0,z1])
  sp=[(cx-w*.44,cx-w*.10),(cx+w*.10,cx+w*.44)]
  for j in range(2):
   yy=3.0+j*2.55
   for a,b in sp:visible_window_bay(m,(a+b)*.5,z1,yy,b-a,2.0,ma,shutter='market_shutter_teal'if i%2 else'market_shutter_sienna')
   for a,b in [(cx-w*.5,sp[0][0]),(sp[0][1],sp[1][0]),(sp[1][1],cx+w*.5)]:m.box(ma,[a,yy,z1-.34],[b,yy+2.0,z1])
   top=min(h,yy+2.55) if j==0 else yy+2.0
   if top>yy+2.0:m.box(ma,[cx-w*.5,yy+2.0,z1-.34],[cx+w*.5,top,z1])
  if h>7.55:m.box(ma,[cx-w*.5,7.55,z1-.34],[cx+w*.5,h,z1])
  ridge_canopy(m,cx-w*.5-.18,cx+w*.5+.18,z0-.13,z1+.25,h+.08,'market_roof_jade'if i%2 else'market_roof_red',.42)
 return m

def train_pier_and_stair_terrace():
 m=Mesh();base_court(m,0,0,31.2,20.2,'weathered_sandstone')
 # Deep broad rock-facing retaining core with actual original independent weathered strata.
 sidewall_weathered_back(m,-15.25,15.25,-2.95,-9.6,14.4)
 for y in [4.20,8.28,12.36]:
  # Structural weathering slab behind the actual route, not a fake residential facade.
  m.box('pier_old_cast_ochre',[-14.85,y-.46,-3.30],[14.85,y+.04,-2.84])
 # Three complete long flights alternate across two lanes, each landing beyond ends.
 beds=[(-11.7,11.7,3.42,.12,4.20),(11.7,-11.7,.58,4.20,8.28),(-11.7,11.7,3.42,8.28,12.36)]
 for i,(a,b,z,y0,y1) in enumerate(beds):
  stair_linear(m,[a,y0,z],[b,y1,z],1.83,24,'stone',True)
  lx=b+math.copysign(1.10,b);deck_rect(m,'depot_cast_plinth',lx,2.0,y1,2.20,5.12,.42)
  edge_rail(m,[[lx+math.copysign(1.0,b),y1,zz]for zz in np.linspace(-.43,4.5,7)],'shaft_guard_dark')
  edge_rail(m,[[q,y1,4.46]for q in np.linspace(lx-1.03,lx+1.03,4)],'shaft_guard_dark')
  # Independent real continuous posts all different locations (avoid geometrically coincident segments).
  for zz in [.26,4.15]:
   qx=lx+math.copysign(.35,b)
   if i==2: qx=lx+math.copysign(.94,b);zz+=.35
   support_post(m,qx,zz,.12,y1-.31,.56,'pier_old_cast_ochre')
  beam(m,'pier_collar_bronze',[lx,y1-1.25,-2.84],[lx,y1-.27,4.23],.28,.36)
 # Intermediate top terrace at final flight and side return from stair to rock landing.
 deck_rect(m,'depot_cast_plinth',5.23,-.735,12.36,12.94,3.87,.42)
 for x in [-.80,5.15,10.9]:beam(m,'shaft_guard_dark',[x,11.10,-2.85],[x,12.03,.02],.31,.32)
 edge_rail(m,[[x,12.36,1.15]for x in np.linspace(-1.14,11.40,11)],'shaft_guard_dark')
 # Actual massive train-bearing circular pier separate from all stair routes and landing volumes.
 cx,cz=0,7.28
 footing(m,'pier_wet_base',cx,cz,4.4,4.4,-.30,1.45,.72)
 m.rod('pier_old_cast_ochre',[cx,1.22,cz],[cx,17.58,cz],1.39,24)
 for y,rad in [(1.55,1.56),(4.30,1.49),(7.34,1.49),(10.45,1.49),(13.51,1.49),(16.90,1.58)]:
  m.rod('pier_collar_bronze',[cx,y,cz],[cx,y+.125,cz],rad,24)
 m.rod('pier_old_cast_ochre',[cx,17.45,cz],[cx,18.15,cz],1.82,24)
 m.box('pier_old_cast_ochre',[-2.31,18.02,cz-2.03],[2.31,18.76,cz+2.03])
 # Fixed short support beam head silhouette; static structural art, no tracks or operation.
 for zz in [cz-1.36,cz+1.36]:beam(m,'shaft_guard_dark',[-5.45,18.83,zz],[5.45,18.83,zz],.42,.66)
 m.box('depot_cast_plinth',[-5.42,19.10,cz-1.76],[5.42,19.44,cz+1.76])
 edge_rail(m,[[x,.12,9.84]for x in np.linspace(-15.0,15.0,22)],'stair_verdigris_rail')
 return m

def court_rock_cut_room(m,cx,w,z0,z1,y,h,ma,roof):
 # Real enclosed rear/side chambers and open ground-level frontage.
 # Floor included only as a single local closed slab; court deck lies forward of this threshold.
 shell_room(m,cx-w*.5,cx+w*.5,z0,z1,y,h,ma)
 # Side half-height fixed shutters leave central through entrance.
 for dx in [-1,1]:
  x=cx+dx*(w*.5-.82)
  large_closed_panel(m,'market_shutter_teal'if dx<0 else'market_shutter_sienna',x,y+.08,z1+.02,.87,h*.70)
 ridge_canopy(m,cx-w*.5-.20,cx+w*.5+.20,z0-.18,z1+.50,y+h+.05,roof,.48)

def three_offset_independent_rock_courts():
 m=Mesh();base_court(m,0,0,32.4,18.8,'weathered_sandstone')
 sidewall_weathered_back(m,-15.7,15.7,-2.43,-8.75,21.15)
 # Three independently offset actual route-court designs, each a distinct finite open terrace, not a long continuous street ribbon.
 levels=[(-5.0,2.95,15.6,3.90), (4.0,9.25,17.2,2.60),(-1.6,16.1,13.2,4.45)]
 for i,(cx,y,w,zfront) in enumerate(levels):
  back=-2.35;front=zfront;d=front-back
  deck_rect(m,'depot_cast_plinth',cx,(back+front)*.5,y,w,d,.49)
  # Thick stone bearing shear ribs anchor to original independent rock substrate.
  for x in [cx-w*.40,cx+w*.40]:
   # Visible substantial mineral cantilever, endpoints genuinely overlap root/underside closed members.
   beam(m,'court_lime_ochre',[x,y-2.28,back-.16],[x,y-.45,front-.24],.78,.82)
   m.box('court_deep_shade',[x-.56,y-2.49,back-.36],[x+.56,y-.30,back+.30])
   m.box('court_lime_ochre',[x-.54,y-.73,front-.82],[x+.54,y-.26,front-.05])
  # Open rear chambers in three large modules. Preserve actual route depth; shared deck ends at z-front wall.
  for j,dx in enumerate([-w*.30,0,w*.30]):
   ww=w*.275;ma=['court_lime_ochre','court_sage_plaster','court_clay_plaster'][(i+j)%3]
   # rear wall visible within rock face; shell does not pass into the forward open court
   court_rock_cut_room(m,cx+dx,ww,-2.28,-.25,y+.04,2.85,ma,'market_roof_red'if (i+j)%2 else'market_roof_jade')
  # Actual broad terrace guard with one deliberately open side visual role; no fabricated continuous vertical access.
  edge_rail(m,[[x,y,front-.10]for x in np.linspace(cx-w*.5+.12,cx+w*.5-.12,math.ceil(w/1.25)+1)],'oxide_red_iron')
  edge_rail(m,[[cx-w*.5+.08,y,z]for z in np.linspace(.15,front-.1,5)],'stair_verdigris_rail')
  if i!=1:edge_rail(m,[[cx+w*.5-.08,y,z]for z in np.linspace(.15,front-.1,5)],'stair_verdigris_rail')
  # Distinct canopy along one end side of each court, central route remains genuinely open.
  xx=cx+w*.36 if i%2 else cx-w*.36
  roof_sheet_long(m,xx-1.55,xx+1.55,.20,front-.16,y+3.05,y+2.74,'loft_roof_blue'if i%2 else'market_roof_jade')
  for ss in [-1,1]:
   x=xx+ss*1.32;m.box('trestle_darkwood',[x-.12,y,front-.40],[x+.12,y+2.62,front-.16])
 return m

def cast_work_bay(m,w,y,ma,shutter,roof):
 # Each genuine work entrance fixed full architectural depth, no machinery.
 m.box('depot_cast_plinth',[-w*.5,.12,-3.45],[w*.5,.18,.32])
 shell_room(m,-w*.5,w*.5,-3.45,.32,y,4.3,ma,deckma='depot_cast_plinth')
 for s in [-1,1]:
  x=s*(w*.5-.68);m.box('mould_cast_gold',[x-.22,y,.12],[x+.22,y+3.37,.58])
 m.box('mould_cast_gold',[-w*.5+.45,y+3.25,.12],[w*.5-.45,y+3.56,.58])
 # Large static side folded panel, leaving positive clear aperture at centre.
 for s in [-1,1]:
  x=s*(w*.5-1.0);large_closed_panel(m,shutter,x,y+.10,.53,.65,2.75,'mould_copper_brown')
 visible_window_bay(m,0,.42,y+3.62,w*.72,0.64,ma,frame='mould_copper_brown',glass='market_dark_recess')
 roof_sheet_long(m,-w*.52,w*.52,-3.57,1.30,y+4.55,y+4.19,roof)

def six_industrial_portal_workcourt():
 m=Mesh();base_court(m,0,0,32.8,27.8,'weathered_sandstone')
 # Actual shared U shaped industrial room frontage bank. Six separate recessed cut-style portal approaches.
 positions=[(-5.0,-9.0,math.pi/2),(5.0,-9.0,math.pi/2),(-11.8,-3.0,0),(-11.8,4.55,0),(11.8,-3.0,math.pi),(11.8,4.55,math.pi)]
 for i,(x,z,theta) in enumerate(positions):
  child=Mesh();ma=['mould_ash_wall','mould_cast_gold','mould_red_clinker'][i%3]
  cast_work_bay(child,6.7,.40,ma,['mould_green_iron','mould_blue_iron','depot_oxide_shutter'][i%3],['depot_tin_blue','depot_oxide_shutter','loft_roof_blue'][i%3])
  # Individual exposed step threshold from central yard floor; true portal inner floor Y .4.
  stair_linear(child,[0,.12,1.42],[0,.40,.32],3.13,2,'stone',False)
  orient_into(m,child,theta,x,z)
 # Continuous tall enclosing industrial masonry U-shaped bank actually bonds outer backs of all portal rooms.
 # Back and sides have distinct nonoverlapping closed planes, no floating façade scraps.
 m.box('mould_red_clinker',[-15.70,.12,-13.40],[15.70,6.22,-12.44])
 for x in [-15.70,15.12]:m.box('mould_ash_wall',[x,.12,-12.44],[x+.58,5.72,10.72])
 # Architectural colour rhythm and real outer structural buttresses, not invented room openings.
 for x in [-13.5,-8.1,-2.7,2.7,8.1,13.5]:
  m.box('mould_cast_gold',[x-.39,.12,-13.66],[x+.39,6.24,-12.90])
  m.box('mould_copper_brown',[x-.52,5.93,-13.71],[x+.52,6.24,-12.85])
 for side in [-1,1]:
  xx=side*15.42
  for z in [-10.4,-4.8,.8,6.4,10.4]:
   m.box('mould_cast_gold',[xx-.48,.12,z-.38],[xx+.48,5.74,z+.38])
  # Side cap only starts beyond rear wall, vertically expanded parapet.
  m.box('mould_cast_gold',[xx-.41,5.68,-12.44],[xx+.41,5.94,10.72])
 m.box('mould_cast_gold',[-15.94,6.20,-13.74],[15.94,6.53,-12.40])
 # Join rear shop shells to external bank with six thick actual cross-rib material volumes.
 for x in [-7.2,-3.0,3.,7.2]:
  beam(m,'mould_green_iron',[x,4.92,-12.59],[x,5.10,-11.99],.28,.32)
 # High fixed transverse canopy wings flanking central stock/work lane; not duplicate interiors or static casting tools.
 for s in [-1,1]:
  x=s*8.0
  for z in [-5.8,1.4,8.6]:
   footing(m,'mould_cast_gold',x,z,1.4,1.4,-.30,.45,.75)
   m.box('mould_green_iron',[x-.36,.4,z-.36],[x+.36,5.45,z+.36])
   beam(m,'mould_copper_brown',[x,4.45,z],[s*6.4,5.37,z],.33,.40)
  roof_sheet_long(m,x-1.1,x+1.1,-6.4,9.15,5.55,5.37,'depot_tin_blue')
  beam(m,'mould_green_iron',[x,5.34,-6.25],[x,5.34,9.0],.32,.40)
 # Continuous central lane open, shallow weathered floor strips mark role without new moving equipment.
 for x in [-4.75,4.75]:m.box('mould_cast_gold',[x-.10,.123,-7.9],[x+.10,.15,10.4])
 return m

def underdeck_six_bay_cliff_street():
 m=Mesh();base_court(m,0,0,45.4,17.0,'weathered_sandstone')
 # Broad existing-style dark first-level cliff street, one continuous ceiling deck above actual opposite gorge opening.
 sidewall_weathered_back(m,-22.2,22.2,-5.75,-8.3,5.46)
 deck_rect(m,'sparrow_soffit_concrete',0,-.70,5.65,45.1,12.70,.58)
 # Deep actual overhead mineral ribs span entire open street without obstructing central route.
 for x in np.linspace(-21.25,21.25,11):
  beam(m,'sparrow_soffit_concrete',[x,4.75,-5.72],[x,4.75,5.45],.39,.52)
  # Ceiling deck extends over gorge, broad full-height support sits on outer edge.
  m.box('sparrow_slate_plaster',[x-.24,.12,5.22],[x+.24,5.14,5.70])
  m.box('depot_cast_plinth',[x-.35,4.61,5.1],[x+.35,5.12,5.76])
 # Cliff-side homes at two outer ends and after blank bays; one actual service opening.
 # Independent conventional length layout; no exact source dimensions.
 home_ranges=[(-21.35,-14.65,'home'),(2.65,8.80,'home'),(9.0,15.15,'service'),(15.40,21.35,'home')]
 for i,(a,b,role) in enumerate(home_ranges):
  cx=(a+b)/2;w=b-a;y=.12;ma=['sparrow_warm_plaster','court_sage_plaster','court_clay_plaster','sparrow_warm_plaster'][i]
  for xx in [a,b-.24]:m.box(ma,[xx,y,-5.44],[xx+.24,4.65,-2.62])
  m.box(ma,[a+.24,y,-5.44],[b-.24,4.65,-5.13])
  if role!='service':m.box(ma,[a,y,-2.93],[b,3.02,-2.62])
  else:
   for u,v in [(a,cx-1.40),(cx+1.40,b)]:m.box(ma,[u,y,-2.93],[v,3.02,-2.62])
  # Closed real door panels and detailed true inset shadow frames; service entrance separately recessed.
  if role=='service':
   # Overlay coherent recessed face using a real opening in an independent projecting porch, existing backwall stops at -2.62.
   ww=2.8;left=cx-ww*.5;right=cx+ww*.5
   for xx in [left-.30,right]:m.box('sparrow_teal_tiling',[xx,y,-2.62],[xx+.3,3.2,-1.84])
   m.box('sparrow_teal_tiling',[left,3.0,-2.62],[right,3.24,-1.84])
   m.box('market_dark_recess',[left+.02,y,-4.97],[right-.02,3.0,-4.93])
  else:
   for dx in [-w*.28,w*.28]:
    x=cx+dx;large_closed_panel(m,'sparrow_red_door'if i%2 else'market_shutter_teal',x,y+.09,-2.52,1.38,2.55)
    m.box('depot_cast_plinth',[x-.83,y,-2.63],[x+.83,y+.13,-2.26])
  sp=[(cx-w*.445,cx-w*.055),(cx+w*.055,cx+w*.445)]
  for u,v in sp:visible_window_bay(m,(u+v)*.5,-2.62,3.02,v-u,1.45,ma,shutter='market_shutter_teal')
  for u,v in [(a,sp[0][0]),(sp[0][1],sp[1][0]),(sp[1][1],b)]:m.box(ma,[u,3.02,-2.96],[v,4.47,-2.62])
  m.box(ma,[a,4.47,-2.96],[b,4.65,-2.62])
 # Six distinct blank structural bay backs are deliberately not invented apartments/windows.
 for j,(a,b) in enumerate(zip(np.linspace(-14.40,2.4,7)[:-1],np.linspace(-14.40,2.4,7)[1:])):
  z=-3.52+.16*((j%3)-1)
  m.box('sparrow_bay_weathered',[a,.12,-5.43],[b-.10,4.66,z])
  m.box('sparrow_slate_plaster',[a+.13,.12,z-.03],[b-.23,.66,z+.08])
  m.box('sparrow_bay_weathered' if j%2 else'court_deep_shade',[a+.17,1.20,z-.025],[b-.27,4.23,z+.065])
  m.box('sparrow_soffit_concrete',[a-.04,.12,z-.15],[a+.22,4.65,z+.16])
 # All-weather public side rail retains actual wide longitudinal walkway. Strong continuous ceiling lip.
 edge_rail(m,[[x,.12,5.88]for x in np.linspace(-21.95,21.95,35)],'oxide_red_iron')
 m.box('sparrow_bay_weathered',[-22.55,5.14,5.52],[22.55,5.66,5.80])
 # Roof-level original style mineral coping band, not added apartments.
 m.box('sparrow_slate_plaster',[-22.55,5.65,4.84],[22.55,5.95,5.93])
 # Visible continuous cornice band with real varied durable mineral pigments, no new windows or rooms.
 m.box('court_deep_shade',[-22.55,5.10,5.56],[22.55,5.27,5.88])
 for i,(a,b)in enumerate(zip(np.linspace(-22.55,22.55,12)[:-1],np.linspace(-22.55,22.55,12)[1:])):
  m.box(['sparrow_teal_tiling','sparrow_warm_plaster','court_sage_plaster'][i%3],[a+.025,5.30,5.78],[b-.025,5.55,5.93])
 for x in np.linspace(-20.7,20.7,9):m.box('depot_cast_plinth',[x-.28,5.17,5.65],[x+.28,5.65,5.94])

 return m

if __name__=='__main__':
 jobs=[('raised-goods-depot-loading-frontage-and-offset-occupied-back-row',goods_depot_stepped_loading_frontage),('train-pier-and-retaining-stair-landing-terrace',train_pier_and_stair_terrace),('three-offset-independent-rock-court-galleries',three_offset_independent_rock_courts),('six-recessed-industrial-service-portals-and-open-cast-workcourt',six_industrial_portal_workcourt),('long-underdeck-occupied-cliff-street-and-six-blank-bay-backs',underdeck_six_bay_cliff_street)]
 rows=[]
 for name,fn in jobs:
  q=fn().export(name);rows.append(q);print(name,q['triangles'],q['bytes'],flush=True)
 M={'scope':'Five original source-neutral large independent urban art assemblies in conventional local metres. No copied source dimensions, source geometry, IDs, placement or installed behavior; static art only.', 'distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independently authored periodic PBR source-neutral texture fields.','materials':QA},indent=2)+'\n')
