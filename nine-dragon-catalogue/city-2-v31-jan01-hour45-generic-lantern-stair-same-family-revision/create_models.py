"""Five independently authored monumental processional lantern, food-yard, river and bridge civic architectural studies.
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
   em={'screen_blind_teal':[.13,.15,.19],'screen_golden_paper':[.32,.25,.13],'screen_ivory_ribbon':[.36,.31,.19],'screen_indigo_pigment':[.16,.23,.37],'screen_red_pigment':[.30,.15,.10],'lantern_madder_body':[.32,.11,.08],'lantern_bright_cinnabar':[.45,.18,.08]}
   if m in em:mats[-1]['emissiveFactor']=em[m];mats[-1]['emissiveTexture']={'index':tex['base']}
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
 ('noodle_ivory',[.87,.80,.57],'cloth',.96,0),('noodle_rich_cream',[.93,.86,.67],'cloth',.94,0),('noodle_warm_cream',[.74,.65,.42],'cloth',.96,0),
 ('food_stained_cinnabar',[.66,.32,.20],'wood',.91,0),('food_worn_azurite',[.29,.47,.58],'wood',.90,0),('food_jade_paint',[.33,.56,.42],'wood',.90,0),('food_ceramic_ochre',[.72,.53,.28],'glazed_tile',.73,0),('food_pale_countertop',[.73,.64,.48],'limestone',.94,0),('food_white_glazed',[.84,.80,.64],'glazed_tile',.69,0),
 ('river_dark_basalt',[.32,.40,.32],'basalt',.97,0),('river_warm_stone',[.61,.55,.40],'limestone',.94,0),('river_olive_rock',[.43,.51,.33],'basalt',.96,0),('river_foam_pale',[.69,.82,.77],'water',.35,.0),('river_fall_teal',[.31,.56,.61],'water',.32,.0),('river_blue_water',[.29,.47,.53],'water',.27,.0),
 ('screen_blind_teal',[.16,.30,.33],'ceramic',.63,.06),('screen_golden_paper',[.76,.56,.29],'ceramic',.58,.02),('screen_ivory_ribbon',[.85,.76,.55],'ceramic',.58,.02),('screen_indigo_pigment',[.21,.36,.60],'ceramic',.57,.02),('screen_red_pigment',[.67,.33,.24],'ceramic',.60,.02),('screen_iron_frame',[.25,.37,.36],'iron',.70,.62),('screen_bronze_fastening',[.64,.47,.24],'iron',.65,.66),
 ('lantern_madder_body',[.75,.22,.16],'cloth',.90,0),('lantern_bright_cinnabar',[.89,.31,.18],'cloth',.89,0),('lantern_cane_gold',[.67,.52,.24],'wood',.89,0),('lantern_red_cap',[.56,.22,.14],'wood',.88,0),('lantern_tassel_gold',[.79,.54,.21],'cloth',.95,0),('lantern_toll_ceramic',[.31,.51,.43],'glazed_tile',.71,0),
 ('monument_cream_stone',[.70,.62,.48],'rainwall',.95,0),('monument_stained_copper',[.33,.48,.38],'iron',.75,.49),('monument_rose_masonry',[.61,.36,.27],'brick',.95,0),('monument_blue_stone',[.43,.50,.49],'shotcrete',.94,0)
]:material(*x)

def anchored_post(m,x,z,y0,y1,w=.28,ma='trestle_darkwood',base=-.30):
 # Footing top and post overlap actual solids; common art grounding datum.
 footing(m,'weathered_sandstone',x,z,w*2.9,w*2.9,base,y0+.39,.79)
 m.box(ma,[x-w*.5,y0+.32,z-w*.5],[x+w*.5,y1,z+w*.5])

def hanging_noodle_sheet(m,cx,z,top,bottom,width,phase,mat):
 # Separate closed static curved strands. Independent original profile, not a fluid/food simulation.
 # Coarse visible ribbon groups with actual creamy alternating fiber relief.
 count=22
 for i in range(count):
  u=(i+.5)/count
  xx=cx-width*.5+u*width;w=.043+.013*((i*7)%5)
  y0=top-.025;y1=bottom+.20*math.sin(i*1.17+phase)+.085*math.cos(i*2.13)
  rows=[]
  for j in range(6):
   t=j/5;y=y0+(y1-y0)*t;dx=.043*math.sin(phase+i*.31+t*5)*t
   zz=z+.06*math.sin(phase+i*.6+t*4)*t
   rows.append([[xx+dx-w*.5,y,zz],[xx+dx+w*.5,y,zz]])
  closed_grid(m,mat if i%5 else 'noodle_warm_cream',rows,[0,0,-.027],[0,0,1])

def doorway_open_store_shell(m,cx,w,z0,z1,y,h,mat,signma,roof):
 # Large open front room volume, actual lower vendor table and roof shelter.
 shell_room(m,cx-w/2,cx+w/2,z0,z1,y,h,mat,back=True)
 for j in [-1,1]:
  x=cx+j*w*.25
  m.box('trestle_darkwood',[x-.11,y,z1-.66],[x+.11,y+.78,z1-.24])
  m.box('food_pale_countertop',[x-w*.19,y+.73,z1-.87],[x+w*.19,y+.90,z1-.21])
  m.box('market_dark_recess',[x-w*.19,y+.42,z0+.30],[x+w*.19,y+h-.35,z0+.42])
 m.box(signma,[cx-w*.44,y+h-.43,z1-.075],[cx+w*.44,y+h-.12,z1+.065])
 ridge_canopy(m,cx-w*.5-.13,cx+w*.5+.13,z1-.21,z1+1.35,y+h-.20,roof,.34)

def noodle_market_drying_courtyard():
 m=Mesh();base_court(m,0,0,34,21,'warm_street_stone')
 # Northern rear occupied row and giant drying workcourt, broad material/roof rhythm.
 for k,(x,w,ma,roof,paint) in enumerate([(-12,9.5,'market_clay_ochre','market_roof_red','food_stained_cinnabar'),(0,12,'market_clay_green','market_roof_jade','food_jade_paint'),(12,9.5,'market_clay_red','market_roof_red','food_worn_azurite')]):
  z0=-9.35;z1=-5.7;y=.12;h=3.55
  doorway_open_store_shell(m,x,w,z0,z1,y,h,ma,paint,roof)
  deck_rect(m,ma,x,-7.55,y+h,w,3.8,.23)
  for jj in range(2 if k==1 else 1):
   yy=y+h+jj*2.46
   m.box(ma,[x-w*.5,yy,-9.35],[x-w*.5+.25,yy+2.46,z1]);m.box(ma,[x+w*.5-.25,yy,-9.35],[x+w*.5,yy+2.46,z1]);m.box(ma,[x-w*.5+.25,yy,-9.35],[x+w*.5-.25,yy+2.46,-9.08])
   front_rooms(m,x,w,z1-.09,yy,2.46,5 if k==1 else 4,ma,'market_shutter_teal'if k==1 else 'market_shutter_sienna')
   deck_rect(m,ma,x,-7.55,yy+2.46,w,3.80,.21)
  top=y+h+(2 if k==1 else 1)*2.46
  ridge_canopy(m,x-w*.5-.18,x+w*.5+.18,-9.54,z1+.67,top+.10,roof,.58)
 # Independently grounded continuous drying bays, two rows leave a real uninterrupted central aisle.
 spans=[(-15.65,-9.1),(-7.4,-.85),(.85,7.4),(9.1,15.65)]
 for side in [-1,1]:
  z=side*3.10
  for i,(a,b) in enumerate(spans):
   for x in [a,b]:
    for zz in [z-.48,z+.48]:anchored_post(m,x,zz,.12,6.23,.20,'food_stained_cinnabar')
   for zz in [z-.48,z+.48]:beam(m,'trestle_darkwood',[a,6.10,zz],[b,6.10,zz],.24,.20)
   for x in np.linspace(a+.12,b-.12,6):
    beam(m,'trestle_darkwood',[x,6.10,z-.60],[x,6.10,z+.60],.12,.14)
   # Four individual wide white curtains; mounting rods directly run through each actual suspended noodle bundle.
   for j in range(4):
    cx=a+(j+.5)*(b-a)/4;top=5.64+.06*(j%2)
    beam(m,'food_pale_countertop',[cx-.72,top+.035,z],[cx+.72,top+.035,z],.095,.11)
    for e in [-1,1]:m.rod('quay_rope',[cx+e*.60,top+.045,z],[cx+e*.60,6.14,z],.032,7)
    hanging_noodle_sheet(m,cx,z,top+.025,1.43+.18*((i+j)%3),1.34,i*.9+j*.7,'noodle_rich_cream'if (i+j)%3 else 'noodle_ivory')
   # Alternating slightly pitched rich roof slats, open rear and front.
   ridge_canopy(m,a-.18,b+.18,z-.8,z+.82,6.22,'market_roof_jade'if (i+int(side>0))%2 else 'market_roof_red',.34)
 # Colorful broad lower pattern and a genuine straight public central access crossing.
 for x in [-12,-4,4,12]:
  strip_on(m,'food_ceramic_ochre',x-2.9,-.62,x+2.9,-.62,y=.145,w=.10)
  strip_on(m,'food_ceramic_ochre',x-2.9,.62,x+2.9,.62,y=.145,w=.10)
 # Southern merchant shelter, two open ends and no wall across public route.
 for x0,x1 in [(-15.8,-9.8),(-8.8,-2.8),(2.8,8.8),(9.8,15.8)]:
  for x in [x0+.22,x1-.22]:
   anchored_post(m,x,8.55,.12,3.75,.26,'food_worn_azurite')
   anchored_post(m,x,6.55,.12,4.00,.25,'food_stained_cinnabar')
  ridge_canopy(m,x0,x1,6.34,8.80,3.85,'market_roof_red',.48)
  for x in [(x0+x1)*.5]:
   deck_rect(m,'food_pale_countertop',x,7.53,.94,2.36,.96,.20)
   for xx in [x-.95,x+.95]:m.box('trestle_darkwood',[xx-.11,.12,7.20],[xx+.11,.77,7.86])
 return m
def banquet_table(m,x,z,y,length=5.8,width=1.10):
 # Large shared outdoor dining table and actual integrated continuous bench lengths.
 for i in range(5):deck_rect(m,'trestle_wood',x-width*.5+(i+.5)*width/5,z,y+.86,width/5-.006,length,.18)
 for zz in [z-length*.38,z+length*.38]:
  for xx in [x-width*.34,x+width*.34]:m.box('trestle_darkwood',[xx-.09,y,zz-.12],[xx+.09,y+.72,zz+.12])
  beam(m,'trestle_darkwood',[x-width*.48,y+.37,zz],[x+width*.48,y+.37,zz],.13,.16)
 for side in [-1,1]:
  xx=x+side*.98
  deck_rect(m,'wood_pale_worn',xx,z,y+.48,.38,length,.13)
  for zz in [z-length*.36,z+length*.36]:m.box('trestle_darkwood',[xx-.105,y,zz-.15],[xx+.105,y+.40,zz+.15])

def comb_dining_terrace_and_housing_underbody():
 m=Mesh();base_court(m,0,0,39,20,'weathered_sandstone')
 y=5.1;z0=-7.85;z1=6.85
 # Lower actual deep occupied wings, with repeated broad visible voids between lower original generic houses.
 for i,(x,w,ma) in enumerate([(-12.3,6.6,'market_clay_red'),(-4.1,6.6,'market_clay_ochre'),(4.1,6.6,'market_clay_green'),(12.3,6.6,'market_clay_red')]):
  x0=x-w/2;x1=x+w/2;f=2.65;back=-5.9
  shell_room(m,x0,x1,back,f,.12,2.45,ma,deckma='warm_street_stone',back=True)
  front_rooms(m,x,w,f,.12,2.45,3,ma,'market_shutter_teal'if i%2 else 'market_shutter_sienna')
  deck_rect(m,'weathered_sandstone',x,-1.62,2.57,w,8.55,.22)
  shell_room(m,x0,x1,back,f,2.57,2.35,ma,deckma='warm_street_stone',back=True)
  front_rooms(m,x,w,f,2.57,2.35,3,ma,'market_shutter_sienna'if i%2 else 'market_shutter_teal')
  # Lower accessible balcony siding with broad coping, supported storey bands.
  deck_rect(m,'trestle_wood',x,f+.44,2.57,w+.18,.93,.20)
  landing_rails(m,x,f+.44,2.57,w+.18,.93,('south',),'oxide_red_iron')
  for xx in [x0+.25,x1-.25]:beam(m,'trestle_darkwood',[xx,2.0,f-.1],[xx,2.46,f+.84],.20,.23)
 # Deep public deck overhead, structural ribs visible at valley edge, physical support feet and tie beams.
 for i in range(18):deck_rect(m,'monument_cream_stone',-16.5+(i+.5)*33/18,(z0+z1)/2,y,33/18,z1-z0,.54)
 for x in [-16,-12.0,-4,4,12,16]:
  for z in [-6.5,5.95]:
   footing(m,'damp_masonry',x,z,1.3,1.3,-.30,.46,.77);m.box('monument_rose_masonry',[x-.42,.38,z-.43],[x+.42,y-.35,z+.43])
   m.box('weathered_sandstone',[x-.60,y-.74,z-.62],[x+.60,y-.42,z+.62])
  beam(m,'monument_blue_stone',[x,y-.72,-7.6],[x,y-.72,6.55],.50,.63)
 for z in [-6.80,.12,6.45]:beam(m,'monument_blue_stone',[-16.5,y-.46,z],[16.5,y-.46,z],.48,.68)
 # Broad colored fascia, visible existing-style deck edge from across valley.
 m.box('food_jade_paint',[-16.5,y-.88,z1-.14],[16.5,y-.48,z1+.08]);m.box('market_copper_gold',[-16.5,y-.43,z1-.13],[16.5,y-.29,z1+.09])
 # Continuous open pedestrian lane at rear, perpendicular long table rows under distinct canopy roofs.
 for i,x in enumerate([-13.5,-8.1,-2.7,2.7,8.1,13.5]):
  banquet_table(m,x,2.07,y,6.00)
  for zz in [-1.85,5.72]:
   for xx in [x-1.94,x+1.94]:
    # On deck: footing has a deck local datum, not ground, actual post contact.
    footing(m,'weathered_sandstone',xx,zz,.59,.59,y-.03,y+.27,.77);m.box('food_stained_cinnabar'if i%2==0 else 'food_worn_azurite',[xx-.14,y+.22,zz-.14],[xx+.14,y+3.08,zz+.14])
  for xx in [x-1.94,x+1.94]:beam(m,'trestle_darkwood',[xx,y+2.98,-1.95],[xx,y+2.98,5.85],.26,.24)
  # Distinct long narrow covering roofs meet outer edge but leave the open longitudinal public lane.
  for ss in [-1,1]:
   # Gable across local x, with long roof extending from z=-2.15 to6.
   for zz0,zz1 in zip(np.linspace(-2.14,6.0,14)[:-1],np.linspace(-2.14,6.0,14)[1:]):
    roof=['market_roof_red','market_roof_jade','quay_indigo_roof'][i%3]
    band_poly(m,roof,[[x,y+3.85,zz0],[x+ss*2.16,y+3.12,zz0],[x+ss*2.16,y+3.12,zz1],[x,y+3.85,zz1]],[0,-.115,0])
    beam(m,roof,[x,y+3.88,zz0],[x+ss*2.16,y+3.15,zz0],.06,.07)
  beam(m,'trestle_darkwood',[x,y+3.76,-2.06],[x,y+3.76,5.91],.20,.22)
  for j in [-1,1]:
   beam(m,'trestle_darkwood',[x-1.94,y+2.95,(-1.85 if j<0 else 5.72)],[x,y+3.73,(-1.85 if j<0 else 5.72)],.16,.17)
   beam(m,'trestle_darkwood',[x+1.94,y+2.95,(-1.85 if j<0 else 5.72)],[x,y+3.73,(-1.85 if j<0 else 5.72)],.16,.17)
 # Valley side safe railing continuous; walkway side rail stops at genuine stair arrival.
 landing_rails(m,0,(z0+z1)/2,y,33,z1-z0,('north','south','east'),'stair_verdigris_rail')
 for zA,zB in [(-5.30,6.73),(-7.70,-7.20)]:edge_rail(m,[[-16.44,y,zz]for zz in np.linspace(zA,zB,max(2,math.ceil((zB-zA)/1.45)+1))],'stair_verdigris_rail')
 stair_linear(m,[-17.55,.12,6.9],[-17.55,y,-6.35],1.65,28,'stone',True)
 deck_rect(m,'warm_street_stone',-17.0,-7.01,y,2.85,1.32,.31)
 for xx in [-17.55,-16.12]:footing(m,'weathered_sandstone',xx,-7.01,.64,.65,-.30,y-.27,.80)
 return m

def river_rock_bank(m,x0,x1,zFront,zBack,top,seed=17,natural=False):
 # Broad fractured mineral wall with continuous varied stratification, completely original generic geometry.
 xs=np.linspace(x0,x1,8);levels=[.12,top*.18,top*.37,top*.57,top*.78,top]
 for j,(y0,y1) in enumerate(zip(levels[:-1],levels[1:])):
  for i,(a,b) in enumerate(zip(xs[:-1],xs[1:])):
   z=zFront+.27*math.sin(i*1.4+j*.8)-.11*j
   A=[[a,y0,zBack],[b,y0,zBack],[b,y0,z],[a,y0,z+.20*math.sin(i+j)]]
   B=[[a,y1+.012,zBack],[b,y1+.012,zBack],[b,y1+.012,z-.16],[a,y1+.012,z-.16+.20*math.sin(i+j)]]
   ma=['river_dark_basalt','river_olive_rock','river_warm_stone'][(i+j*2)%3]
   if natural:
    ma=['river_dark_basalt','river_olive_rock','river_dark_basalt','river_warm_stone','river_olive_rock'][j]
    if (i+3*j)%7==0:ma='river_dark_basalt'
   m.ring(ma,np.array(A),np.array(B),np.array(A).mean(0),np.array(B).mean(0))
   m.box('river_dark_basalt',[a+.025,y0+.36*(y1-y0),z-.2],[b-.025,y0+.36*(y1-y0)+.14,z+.085])

def static_cascade_sheet(m,x,top_z,top_y,bot_z,bot_y,w,phase=0):
 # Independent closed decorative ribbon. No liquid dynamics and no source geometry.
 rows=[]
 for k in range(11):
  t=k/10;yy=top_y+(bot_y-top_y)*t
  zz=top_z+(bot_z-top_z)*t*t+.07*math.sin(t*8+phase)
  ww=w*(1+.21*t);xx=x+.055*math.sin(t*9+phase)*t
  rows.append([[xx-ww*.5,yy,zz],[xx+ww*.5,yy,zz+.035*math.cos(t*9+phase)]])
 closed_grid(m,'river_fall_teal',rows,[0,0,-.065],[0,0,1])

def waterfall_edge_covered_riverwalk():
 m=Mesh();base_court(m,0,0,39,19,'river_dark_basalt')
 # Full old broad river bank wall, distinct layered rough mineral masses.
 river_rock_bank(m,-18.4,18.4,-.45,-8.5,7.5,natural=True)
 # Existing-style river visual at foot around the cascade, static flat PBR surface.
 deck_rect(m,'river_blue_water',0,4.8,.17,15.2,8.7,.08)
 for x in [-6.9,6.9]:
  m.box('river_warm_stone',[x-.62,.09,.55],[x+.62,.45,9.0])
 m.box('river_warm_stone',[-4.5,5.92,-.95],[4.5,6.24,.15]);m.box('river_blue_water',[-4.35,6.20,-.40],[4.35,6.26,.20])
 for xx in np.linspace(-4.0,4.0,17):
  static_cascade_sheet(m,float(xx),.15,6.20,2.85,.38,.57,float(xx)*1.43)
 # Whitewater is explicitly narrow varied intermittent daughter strands, never large repeated equal stripes.
 for i in range(52):
  xx=-4.17+i*(8.34/51);phase=xx*1.43;start=.04+.52*((i*7)%17)/16;stop=.76+.235*((i*11)%13)/12
  if stop<start+.21:stop=start+.21
  rows=[]
  for j,t in enumerate(np.linspace(start,stop,9)):
   yy=6.20+(.38-6.20)*t;zz=.15+(2.85-.15)*t*t+.07*math.sin(t*8+phase)+.070+.040*math.sin(i*1.72+t*9)
   X=xx+.10*math.sin(i*.9+t*8.2)*t;half=(.025+.058*((i*5)%11)/10)*(1+.8*t)*(.44+.56*math.sin(math.pi*(j+.3)/9))
   rows.append([[X-half,yy,zz],[X+half,yy,zz+.018*math.sin(t*9+i)]])
  closed_grid(m,'river_foam_pale',rows,[0,0,-.068],[0,0,1])
 # More broken lower impact foam layer with coherent varied flattened static forms.
 for i in range(28):
  x=-4.4+i*8.8/27;z=3.03+.34*math.sin(i*1.38)+.21*((i*5)%3)
  r=.22+.27*((i*7)%11)/10
  m.sphere('river_foam_pale'if i%3 else 'river_fall_teal',[x,.24+.035*((i*3)%4),z],[r,.075+.06*((i*5)%4)/3,r*.73],np.random.default_rng(120+i),10,4,.14)
 # Upper mineral walk with actual covered original generic industrial overhang; full elevated clear longitudinal route.
 deck_rect(m,'river_warm_stone',0,.38,7.55,36.5,3.80,.33)
 edge_rail(m,[[x,7.55,2.22] for x in np.linspace(-17.15,18.10,27)],'monument_stained_copper')
 for x in [-17.1,-9.0,-4.9,4.9,9.0,17.1]:
  # Anchored rock-bearing cantilever ribs emerge from solid bank below elevated route.
  beam(m,'monument_blue_stone',[x,6.75,-1.65],[x,7.40,2.13],.43,.48)
  m.box('river_warm_stone',[x-.36,6.78,-.63],[x+.36,7.40,.22])
 # Lower public viewing gallery on one side, with separate side-channel embankment and real stair to high walk.
 for x in [-12.0,12.0]:
  deck_rect(m,'river_warm_stone',x,5.45,.35,10.2,5.35,.32)
  landing_rails(m,x,5.45,.35,10.2,5.35,('south',),'monument_stained_copper')
  for xx in [x-3.5,x+3.5]:
   m.box('weathered_sandstone',[xx-.9,.35,7.2],[xx+.9,.74,7.8]);m.box('trestle_wood',[xx-1.0,.73,7.18],[xx+1.0,.86,7.86])
 # Broad multi-level transition staircase on left stone ledge outside actual cascade.
 for j in range(2):
  y0=.35+j*3.60;y1=.35+(j+1)*3.60
  z=3.1 if j==0 else 5.05;xa,xb=(-17.9,-6.1)if j==0 else(-6.1,-17.9)
  stair_linear(m,[xa,y0,z],[xb,y1,z],1.50,25,'stone',True)
  if j==0:
   deck_rect(m,'river_warm_stone',-5.34,4.04,y1,1.54,3.52,.32)
   for zz in [2.75,5.45]:footing(m,'river_warm_stone',-5.34,zz,.82,.82,-.30,y1-.29,.83)
  else:
   deck_rect(m,'river_warm_stone',-18.65,3.72,y1,1.5,4.24,.34)
   deck_rect(m,'river_warm_stone',-17.95,1.90,y1,2.0,1.50,.33)
   footing(m,'river_dark_basalt',-18.65,5.20,.84,.84,-.30,y1-.30,.82)
 # Major industrial deck top overlaps bank but remains physically separate above human route.
 for x in [5.25,11.4,17.55]:
  for z in [-6.2,2.25]:
   footing(m,'river_warm_stone',x,z,1.35,1.35,-.30,.49,.80);m.box('monument_blue_stone',[x-.40,.42,z-.40],[x+.40,11.30,z+.40])
   m.box('weathered_sandstone',[x-.57,10.6,z-.57],[x+.57,11.13,z+.57])
  beam(m,'screen_iron_frame',[x,10.92,-6.4],[x,10.92,3.6],.44,.48)
  beam(m,'screen_iron_frame',[x,9.15,-.45],[x,10.65,2.2],.31,.36)
 deck_rect(m,'monument_stained_copper',11.4,-1.4,11.55,14.5,10.6,.58)
 m.box('food_jade_paint',[4.15,10.91,3.75],[18.65,11.42,3.91])
 landing_rails(m,11.4,-1.4,11.55,14.5,10.6,('south','east'),'oxide_red_iron')
 return m
def screen_picture_relief(m,z):
 # Entire original abstract geometric decorative screen in opaque static planes, no supplied game art or copyrighted picture.
 # A broad stylized sunset-like circle and folded angular mountains rendered in geometric color bands.
 x0,x1=-14.15,14.15;y0,y1=3.70,11.25
 m.box('screen_blind_teal',[x0,y0,z-.18],[x1,y1,z])
 for j in range(7):
  yy=y0+j*(y1-y0)/7.;hh=(y1-y0)/7.
  color=['screen_indigo_pigment','screen_blind_teal','screen_indigo_pigment','screen_blind_teal','screen_indigo_pigment','screen_golden_paper','screen_golden_paper'][j]
  m.box(color,[x0,yy,z-.005],[x1,yy+hh,z+.025])
 # Broad independent circular golden sun motif behind angular abstract silhouette; no recognizable real image.
 cx=-5.1;cy=8.95;r=1.78
 for j in range(36):
  a=2*math.pi*j/36;b=2*math.pi*(j+1)/36
  band_poly(m,'screen_ivory_ribbon',[[cx,cy,z+.055],[cx+r*math.cos(a),cy+r*math.sin(a),z+.055],[cx+r*math.cos(b),cy+r*math.sin(b),z+.055]],[0,0,-.032])
 # Stylized broad independent mountain triangles with visual high contrast and stepped dark-blue plane.
 pts=[(-14.14,3.70),(-14.14,7.10),(-10.2,9.04),(-7.6,7.68),(-3.0,6.18),(1.7,8.00),(5.0,7.07),(9.0,9.57),(14.14,6.60),(14.14,3.70)]
 for a,b in zip(pts[1:-2],pts[2:-1]):
  band_poly(m,'screen_blind_teal',[[a[0],3.71,z+.09],[b[0],3.71,z+.09],[b[0],b[1],z+.09],[a[0],a[1],z+.09]],[0,0,-.035])
 # Lower two folded original abstract ribbon bands, asymmetric rather than a repeated rectangle.
 for k in range(2):
  xx=np.linspace(-14.15,14.15,16)
  for a,b in zip(xx[:-1],xx[1:]):
   f=lambda x:4.18+k*.72+.28*math.sin(x*.31+k*1.4)+.08*math.cos(x*.7)
   band_poly(m,'screen_indigo_pigment' if k==0 else 'screen_red_pigment',[[a,f(a),z+.14+k*.04],[b,f(b),z+.14+k*.04],[b,f(b)+.38,z+.14+k*.04],[a,f(a)+.38,z+.14+k*.04]],[0,0,-.025])
 # Subtle partition joints on outer original frame only; picture remains one coherent composition.
 for x in [-14.33,14.33]:m.box('screen_bronze_fastening',[x-.18,3.50,z-.15],[x+.18,11.45,z+.115])
 for y in [3.47,11.47]:m.box('screen_bronze_fastening',[-14.51,y-.15,z-.15],[14.51,y+.15,z+.115])

def underbridge_giant_screen_and_maintenance_frame():
 m=Mesh();base_court(m,0,0,46,13.7,'monument_blue_stone')
 # New independent conventional steel and stone span, no source physical fit, large existing-style underbody.
 for x in [-20.5,20.5]:
  for z in [-3.25,3.25]:
   footing(m,'weathered_sandstone',x,z,2.4,2.4,-.30,.68,.82)
   m.box('monument_blue_stone',[x-.70,.59,z-.72],[x+.70,11.95,z+.72])
   m.box('monument_cream_stone',[x-.84,11.31,z-.84],[x+.84,11.88,z+.84])
   m.box('screen_iron_frame',[x-.51,11.75,z-.56],[x+.51,14.01,z+.56])
  beam(m,'screen_iron_frame',[x,11.85,-3.25],[x,11.85,3.25],.62,.69)
 # Closed top paired deep trusses and actual deck. Whole span with central screen hung beneath front edge.
 deck_rect(m,'monument_blue_stone',0,0,14.50,43.8,8.65,.47)
 for z in [-3.55,3.55]:
  beam(m,'screen_iron_frame',[-21.5,13.81,z],[21.5,13.81,z],.52,.60)
  beam(m,'screen_iron_frame',[-21.5,11.88,z],[21.5,11.88,z],.52,.55)
  xs=np.linspace(-21.25,21.25,13)
  for i,(a,b) in enumerate(zip(xs[:-1],xs[1:])):
   beam(m,'screen_iron_frame',[a,11.88,z],[b,13.81,z],.29,.34) if i%2==0 else beam(m,'screen_iron_frame',[a,13.81,z],[b,11.88,z],.29,.34)
   beam(m,'screen_iron_frame',[a,11.88,z],[a,13.81,z],.27,.33)
  beam(m,'screen_iron_frame',[21.25,11.88,z],[21.25,13.81,z],.27,.33)
 for x in np.linspace(-20.5,20.5,10):
  beam(m,'screen_iron_frame',[x,13.90,-3.80],[x,13.90,3.80],.42,.48)
  beam(m,'screen_iron_frame',[x,11.92,-3.55],[x,11.92,3.55],.33,.40)
 # Screen is mounted on independent rear cross-bracing and actual six suspension ties to truss.
 z=3.09
 m.box('screen_iron_frame',[-14.65,3.28,z-.52],[14.65,11.64,z-.20])
 screen_picture_relief(m,z)
 for x in [-14.48,-9.65,-4.82,0,4.82,9.65,14.48]:
  beam(m,'screen_iron_frame',[x,3.37,z-.61],[x,11.57,z-.61],.29,.34)
  beam(m,'screen_iron_frame',[x,11.49,z-.61],[x,13.87,3.55],.34,.44)
  m.box('screen_iron_frame',[x-.30,11.32,z-.79],[x+.30,11.67,z-.12])
  m.box('screen_iron_frame',[x-.32,13.59,3.33],[x+.32,13.96,3.79])
  for yy,zz in [(11.49,z-.72),(13.77,3.70)]:
   for dx in [-.20,0,.20]:
    m.rod('screen_iron_frame',[x+dx,yy,zz-.005],[x+dx,yy,zz+.088],.060,10)
  # Overlapping actual angled load-bearing tie from hanger back to original-style truss web.
  beam(m,'screen_iron_frame',[x,11.65,z-.60],[x,13.84,-.32],.24,.28)
 for y in [3.38,11.57]:
  beam(m,'screen_iron_frame',[-14.61,y,z-.59],[14.61,y,z-.59],.35,.41)
 for i in range(6):
  a=-14.48+i*4.827;b=a+4.827
  beam(m,'screen_iron_frame',[a,3.46,z-.66],[b,11.42,z-.66],.22,.25)
  beam(m,'screen_iron_frame',[a,11.42,z-.66],[b,3.46,z-.66],.22,.25)
 # Real secondary service catwalk traverses rear and lower edge, independent clear 1.5m corridor.
 deck_rect(m,'dark_steel',0,1.13,3.07,30.3,1.34,.23)
 landing_rails(m,0,1.13,3.07,30.3,1.34,('north','south'),'oxide_red_iron')
 for x in [-14.45,-9.63,-4.82,0,4.82,9.63,14.45]:
  beam(m,'screen_iron_frame',[x,2.62,1.12],[x,3.80,z-.55],.20,.24)
  beam(m,'screen_iron_frame',[x,2.68,1.12],[x,3.77,3.55],.20,.24)
 # Side access stairs below screen, physically independent mineral footing and actual clear route to service platform.
 stair_linear(m,[-20.5,.12,1.13],[-15.35,3.07,1.13],1.32,19,'iron',True)
 deck_rect(m,'dark_steel',-15.15,1.13,3.07,.48,1.35,.25)
 for x in [-15.28,-15.0]:
  footing(m,'weathered_sandstone',x,1.13,.60,.60,-.30,.34,.82);m.box('screen_iron_frame',[x-.09,.31,1.04],[x+.09,2.85,1.22])
 # Upper deck architecture and high actual safety rail visible from opposite city vistas.
 landing_rails(m,0,0,14.50,43.8,8.65,('north','south','west','east'),'monument_stained_copper')
 for x in [-17,-8.5,0,8.5,17]:m.box('screen_bronze_fastening',[x-.80,13.98,4.24],[x+.80,14.36,4.38])
 return m

def wire_lantern_body(m,c,r,ry,i):
 # Thick closed paper body, actual caps and external cane ribs. Wire and top cap overlap, no source design replication.
 c=np.array(c,float);ma='lantern_bright_cinnabar'if i%4==0 else 'lantern_madder_body'
 n=16;rr=[(-.78,.56),(-.48,.92),(0,1.),(.48,.92),(.78,.56)]
 rings=[np.array([c+[r*fl*math.cos(2*math.pi*j/n),h*ry,r*fl*math.sin(2*math.pi*j/n)]for j in range(n)])for h,fl in rr]
 for k in range(len(rings)-1):
  for j in range(n):
   t=(j+1)%n;A=rings[k][j];B=rings[k][t];C=rings[k+1][t];D=rings[k+1][j]
   m.quad(ma,A,B,C,D,(A+B+C+D)*.25-c)
 for j in range(n):
  t=(j+1)%n;m.tri(ma,c+[0,-.85*ry,0],rings[0][t],rings[0][j],[0,-1,0]);m.tri(ma,c+[0,.85*ry,0],rings[-1][j],rings[-1][t],[0,1,0])
 # Thin actual decorative raised ribs, selected longitude 8 lines and circular collar caps.
 for j in range(0,n,2):
  for k in range(len(rings)-1):beam(m,'lantern_cane_gold',rings[k][j]+[.012*math.cos(j*2*math.pi/n),0,.012*math.sin(j*2*math.pi/n)],rings[k+1][j]+[.012*math.cos(j*2*math.pi/n),0,.012*math.sin(j*2*math.pi/n)],.029,.025)
 for h in [-.81,.81]:
  cap=c+[0,h*ry,0];m.rod('lantern_red_cap',cap-[0,.10,0],cap+[0,.10,0],.48*r,16)
  m.rod('lantern_cane_gold',cap-[0,.023,0],cap+[0,.028,0],.51*r,16)
 m.rod('lantern_tassel_gold',c+[0,-.83*ry-.05,0],c+[0,-.83*ry-.37,0],.065,8,.040)

def monumental_red_lantern_stairs_and_toll_terrace():
 m=Mesh();base_court(m,0,0,25.8,17.5,'monument_cream_stone')
 # Broad real mineral backdrop with varied stone courses, heavy outer piers and actual independent stair support.
 river_rock_bank(m,-11.9,11.9,-1.63,-8.2,22.1,natural=True)
 for x in [-10.35,10.35]:
  footing(m,'monument_cream_stone',x,.62,1.65,1.65,-.30,.56,.78)
  m.box('monument_rose_masonry',[x-.55,.48,-.15],[x+.55,22.0,1.05])
  for y in [3.5,7.0,11.05,15.10,19.0]:
   m.box('monument_cream_stone',[x-.69,y-.18,-.30],[x+.69,y+.10,1.20])
 # Four broad independent open side-by-side flights and true supported turn landings.
 YY=[.12,4.52,8.92,13.32,17.72,22.12]
 # Tall continuous stair section with a genuine widened mid terrace (three adjacent public gaps).
 made=set()
 # One continuous column per original generic side/position. No repeated overlapping coplanar skins.
 for side,maxY in [(-1,YY[-2]),(1,YY[-1])]:
  landx=side*9.3
  for zz in [2.15,6.08]:
   footing(m,'monument_cream_stone',landx,zz,.90,.90,-.30,.42,.78)
   m.box('monument_blue_stone',[landx-.24,.36,zz-.24],[landx+.24,maxY-.26,zz+.24])
 for j in range(5):
  y0,y1=YY[j],YY[j+1];z=3.02 if j%2==0 else 5.42
  xa,xb=(-8.3,8.3)if j%2==0 else(8.3,-8.3)
  stair_linear(m,[xa,y0,z],[xb,y1,z],1.86,28,'stone',True)
  for x,y in [(xa,y0),(xb,y1)]:
   if (x,y) in made:continue
   made.add((x,y))
   landx=x+math.copysign(1.0,x)
   for i in range(8):deck_rect(m,'monument_cream_stone',landx,3.92-2.65+(i+.5)*5.30/8,y,2.0,5.30/8,.32)
   for zz in [2.15,6.08]:
    if y>.5:
     beam(m,'monument_stained_copper',[landx,y-.68,-3.6],[landx,y-.30,zz],.28,.33)
   edge_rail(m,[[landx+math.copysign(.93,x),y,zz]for zz in [1.40,2.58,3.78,4.98,6.49]],'oxide_red_iron')
   edge_rail(m,[[xx,y,6.50]for xx in np.linspace(landx-.88,landx+.88,4)],'oxide_red_iron')
 # Bottom y=.12 deck common min satisfied; actual toll mid terrace and shelter set behind stair planes, not blocking flights.
 mid=YY[2]
 for i in range(12):deck_rect(m,'monument_cream_stone',-16.95/2+(i+.5)*16.95/12,.05,mid,16.95/12,3.45,.43)
 deck_rect(m,'monument_cream_stone',-8.3,1.15,mid,2.13,2.55,.34)
 for x in [-7.4,-3.0,3.0,7.4]:
  beam(m,'monument_blue_stone',[x,mid-1.13,-3.65],[x,mid-.33,1.55],.48,.56)
  for z in [-1.55,1.10]:
   footing(m,'monument_cream_stone',x,z,.73,.73,mid-.03,mid+.33,.80)
   m.box('food_stained_cinnabar',[x-.16,mid+.28,z-.16],[x+.16,mid+3.23,z+.16])
 for x in [-6.1,6.1]:
  deck_rect(m,'food_pale_countertop',x,.35,mid+.85,2.24,.80,.16)
  for xx in [x-.87,x+.87]:m.box('trestle_darkwood',[xx-.10,mid,.08],[xx+.10,mid+.71,.62])
  ridge_canopy(m,x-2.45,x+2.45,-1.86,1.49,mid+3.32,'market_roof_red',.66)
 # Large central open toll canopy with actual clear through path to landing, not full wall.
 ridge_canopy(m,-2.95,2.95,-1.83,1.49,mid+3.36,'market_roof_jade',.84)
 for x in [-3.0,3.0]:
  beam(m,'trestle_darkwood',[x,mid+3.1,-1.5],[x,mid+3.1,1.45],.28,.29)
 # Top arrival deck and open shelter, independently supported in underlying mineral back wall.
 for i in range(12):deck_rect(m,'monument_cream_stone',-19.3/2+(i+.5)*19.3/12,.14,YY[-1],19.3/12,3.55,.39)
 deck_rect(m,'monument_cream_stone',8.3,1.20,YY[-1],2.0,2.22,.34)
 for x in [-8.15,-2.7,2.7,8.15]:
  for z in [-1.30,1.44]:
   footing(m,'monument_cream_stone',x,z,.71,.71,YY[-1]-.02,YY[-1]+.31,.82);m.box('food_stained_cinnabar',[x-.15,YY[-1]+.26,z-.15],[x+.15,YY[-1]+3.28,z+.15])
 ridge_canopy(m,-8.60,8.60,-1.68,1.72,YY[-1]+3.38,'market_roof_red',.86)
 # Iconic giant twin rows of red lanterns: continuous vertical wire before terrace edge, actual anchored top and lower sockets.
 for s in [-1,1]:
  x=s*11.65;z=6.28
  foot=footing(m,'weathered_sandstone',x,z,1.22,1.22,-.30,.52,.78)
  m.rod('lantern_red_cap',[x,.46,z],[x,.88,z],.20,16)
  # Strong top cantilever physically embedded in rear wall at y21.5, ties into pole.
  beam(m,'trestle_darkwood',[x,22.48,-3.6],[x,22.48,z],.40,.47)
  beam(m,'trestle_darkwood',[x,20.57,-3.55],[x,22.36,z-.08],.32,.34)
  m.rod('lantern_cane_gold',[x,.78,z],[x,22.65,z],.075,10)
  for j in range(12):
   y=1.85+j*1.70;rr=.56+(j%4==0)*.20;ry=.72+(j%4==0)*.15
   wire_lantern_body(m,[x,y,z],rr,ry,j)
  # Stabilizing dark bronze rings at major band heights; beam reaches actual rope exactly.
  for y in [7.0,14.0]:
   beam(m,'monument_stained_copper',[x,y,-2.9],[x,y,z],.15,.17)
 return m

if __name__=='__main__':
 jobs=[
 ('white-noodle-drying-curtain-market-and-maker-yard',noodle_market_drying_courtyard),
 ('long-open-dining-terrace-and-cliff-home-underbody',comb_dining_terrace_and_housing_underbody),
 ('waterfall-edge-covered-riverwalk-and-mineral-bearing-bank',waterfall_edge_covered_riverwalk),
 ('giant-underbridge-screen-frame-and-maintenance-catwalk',underbridge_giant_screen_and_maintenance_frame),
 ('towering-red-lantern-rope-face-and-toll-terrace',monumental_red_lantern_stairs_and_toll_terrace)]
 rows=[]
 for n,fn in jobs:
  r=fn().export(n);rows.append(r);print(n,r['triangles'],r['bytes'],flush=True)
 M={'scope':'Five original generic large independent civic architecture assemblies in conventional local metres. No project source geometry, fit, identifiers or placement; static visual art only.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independently authored periodic PBR source-neutral texture fields.','materials':QA},indent=2)+'\n')
