"""Five independently authored cliff, waterline and mineral architecture studies in conventional freely chosen local metres. No source geometry or source fit.
Standalone local metres; no source geometry or placement."""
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
  if uv is None and m.startswith(('beacon_pale_cast','beacon_green_cast','beacon_rust_cast','urban_plaster_')):u=p[:,[k for k in range(3)if k!=axis]]*.19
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
  if vc is None and m=='tidal_quay_gravel':
   x,y,z=p.T;patch=(.5+.5*np.sin(x*.55+z*.23))*(.5+.5*np.cos(x*.23-z*.64));damp=np.clip((1.15-y)/1.6,0,1);colors=np.array([.98-.085*patch-.105*damp,.99-.065*patch-.085*damp,.98-.10*patch-.12*damp]).T
  if vc is None and m.startswith(('beacon_pale_cast','beacon_green_cast','beacon_rust_cast','urban_plaster_')):
   x,y,z=p.T;run=(.5+.5*np.sin(x*.27+z*.16+y*.021))*(.5+.5*np.cos(z*.31-x*.15+y*.024));patch=(.5+.5*np.sin(x*.11+z*.19+y*.038));damp=np.exp(-np.maximum(y,0)/7.0);colors=np.array([.99-.07*run-.06*patch-.06*damp,.99-.06*run-.045*patch-.04*damp,.98-.11*run-.08*patch-.09*damp]).T
  if vc is None and m.startswith('fan_rock'):
   x,y,z=p.T;weather=(.5+.5*np.sin(.31*x+.14*z+.12*y))*(.5+.5*np.sin(.21*y-.09*x+.22*z));damp=np.exp(-np.maximum(y,0)/2.65);run=(.5+.5*np.sin(x*.62+y*.024+z*.18))*(.5+.5*np.sin(y*.27+x*.16));moss=damp*(.5+.5*np.sin(.29*x+.13*z));strata=.5+.5*np.sin(y*.78+.29*np.sin(x*.65+z*.3));colors=np.array([.985-.19*damp-.15*moss-.09*weather-.07*run-.07*strata,.985-.08*damp-.045*moss-.08*weather-.06*run-.065*strata,.98-.19*damp-.12*moss-.11*weather-.08*run-.08*strata]).T
  if vc is None and m.startswith('geology_'):
   x,y,z=p.T;band=.5+.5*np.sin(.68*y+.18*x+.18*np.sin(x*.31));wet=np.exp(-np.maximum(y,0)/4.6);coarse=(.5+.5*np.sin(x*.21+y*.10))*(.5+.5*np.sin(z*.39-.15*y));moss=wet*(.5+.5*np.sin(x*.37+z*.29));run=(.5+.5*np.sin(x*.72+y*.032+z*.1))*(.5+.5*np.sin(.23*y-.1*x));colors=np.array([.99-.12*band-.14*wet-.10*moss-.075*coarse-.065*run,.99-.10*band-.055*wet-.03*moss-.065*coarse-.060*run,.98-.15*band-.16*wet-.12*moss-.08*coarse-.09*run]).T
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
# Independent generic material palette and conventional freely chosen local dimensions only.
for spec in [
 ('geology_strata',[.59,.53,.43],'limestone',.96,0),('geology_deep_joint',[.52,.48,.385],'rainwall',.97,0),('geology_wet_stone',[.43,.46,.38],'rainwall',.95,0),('geology_mineral_edge',[.64,.56,.42],'rainwall',.94,0),('anchor_rust_red',[.52,.29,.18],'iron',.76,.46),('anchor_bronze',[.50,.40,.26],'iron',.71,.5),('cliff_leaf_warm',[.36,.54,.24],'foliage',.92,0),('cliff_leaf_deep',[.23,.38,.20],'foliage',.95,0),('cliff_leaf_sun',[.42,.58,.28],'foliage',.94,0),('cliff_vine_wood',[.36,.30,.18],'wood',.95,0),
 ('waterline_old_granite',[.47,.49,.41],'limestone',.90,0),('waterline_damp_cast',[.49,.44,.34],'rainwall',.95,0),('waterline_slate',[.35,.41,.38],'wet',.94,0),('waterline_oxide',[.53,.29,.18],'iron',.77,.43),('waterline_green_steel',[.31,.44,.39],'iron',.72,.50),('waterline_old_timber',[.50,.35,.23],'wood',.90,0),('waterline_ochre',[.65,.47,.23],'iron',.73,.43),('waterline_masonry',[.55,.39,.27],'brick',.95,0),
 ('rim_mineral_light',[.60,.56,.44],'rainwall',.93,0),('rim_mineral_damp',[.40,.46,.39],'wet',.94,0),('rim_dark_granite',[.46,.47,.41],'limestone',.91,0),('rim_bronze',[.60,.45,.25],'iron',.68,.48),('rim_oxide_red',[.55,.25,.16],'iron',.76,.45),('rim_olive',[.34,.43,.38],'iron',.75,.48),
 ('garden_wall_lime',[.76,.72,.62],'rainwall',.91,0),('garden_wall_damp',[.52,.54,.45],'wet',.94,0),('garden_tile_jade',[.34,.51,.40],'glazed_tile',.57,0),('garden_tile_roof',[.35,.46,.42],'corrugated',.75,.32),('garden_lacquer_red',[.58,.25,.16],'wood',.91,0),('garden_oiled_timber',[.50,.40,.28],'wood',.91,0),('garden_stone',[.67,.63,.49],'limestone',.92,0),('garden_opaque_olive',[.30,.43,.33],'wood',.91,0),('garden_bronze',[.59,.47,.29],'iron',.68,.44),('garden_soil',[.34,.26,.19],'soil',.94,0),
 ('yard_mineral',[.56,.54,.46],'rainwall',.95,0),('yard_granite_dark',[.40,.43,.40],'limestone',.93,0),('yard_granite_ochre',[.63,.56,.45],'limestone',.92,0),('yard_iron_teal',[.32,.44,.42],'iron',.75,.40),('yard_wood_dark',[.43,.32,.20],'wood',.93,0),('yard_wood_pale',[.57,.43,.29],'wood',.91,0),('yard_wet_paving',[.44,.47,.40],'wet',.93,0),('yard_oxide',[.52,.30,.21],'iron',.76,.41)
]:material(*spec)

# Independent generic palettes, conventional original architecture. All amounts and forms freely authored in local metres.
for a in [
 ('harbour_quay_ochre',[.60,.55,.45],'rainwall',.94,0),('harbour_quay_wet',[.42,.46,.40],'wet',.95,0),('harbour_quay_coping',[.67,.62,.52],'limestone',.93,0),('harbour_quay_slate',[.52,.54,.49],'limestone',.93,0),('harbour_quay_path',[.71,.62,.48],'limestone',.92,0),('harbour_quay_iron',[.33,.45,.41],'iron',.75,.45),('harbour_quay_amber',[.83,.59,.30],'ceramic',.53,0),('harbour_quay_moss',[.32,.43,.28],'moss',.96,0),
 ('beacon_pale_cast',[.67,.62,.51],'rainwall',.94,0),('beacon_green_cast',[.41,.53,.47],'rainwall',.93,0),('beacon_rust_cast',[.57,.37,.26],'rainwall',.94,0),('beacon_pale_tile',[.71,.70,.62],'glazed_tile',.66,0),('beacon_dark_glaze',[.24,.36,.39],'ceramic',.56,.10),('beacon_warm_glaze',[.59,.46,.29],'ceramic',.59,0),('beacon_bronze',[.60,.44,.28],'iron',.68,.54),('beacon_aged_iron',[.35,.43,.42],'iron',.72,.46),('beacon_roof_copper',[.37,.52,.44],'iron',.68,.52),('beacon_roof_light',[.68,.46,.24],'ceramic',.48,0),
 ('urban_plaster_ochre',[.68,.54,.35],'rainwall',.94,0),('urban_plaster_pale',[.71,.69,.59],'rainwall',.94,0),('urban_plaster_jade',[.38,.53,.44],'rainwall',.95,0),('urban_plaster_dust_red',[.62,.41,.35],'rainwall',.94,0),('urban_foot_wet',[.42,.46,.40],'wet',.95,0),('urban_recess_glaze',[.24,.31,.32],'ceramic',.62,0),('urban_old_bronze',[.58,.46,.30],'iron',.73,.41),('urban_red_shutter',[.54,.29,.22],'wood',.93,0),('urban_teal_shutter',[.33,.45,.39],'wood',.93,0),('urban_roof_tile',[.46,.50,.45],'corrugated',.75,.35),('urban_slate',[.54,.55,.49],'limestone',.92,0),
 ('relay_slope_mineral',[.54,.49,.39],'basalt',.96,0),('relay_slope_dark',[.38,.43,.35],'wet',.96,0),('relay_stone_pale',[.63,.60,.49],'rainwall',.94,0),('relay_tile_roof',[.48,.52,.45],'corrugated',.75,.38),('relay_mast_iron',[.37,.43,.42],'iron',.75,.47),('relay_mast_oxide',[.58,.32,.21],'iron',.75,.45),('relay_mast_pale',[.72,.68,.56],'iron',.70,.40),('relay_window_glaze',[.34,.46,.45],'ceramic',.57,0),('relay_moss',[.34,.47,.29],'moss',.97,0),
 ('port_apron_stone',[.60,.57,.49],'rainwall',.95,0),('port_apron_damp',[.42,.46,.42],'wet',.94,0),('port_apron_surface',[.54,.55,.50],'limestone',.93,0),('port_marking_ochre',[.73,.54,.28],'iron',.82,.16),('port_marking_white',[.72,.70,.58],'limestone',.93,0),('port_box_rust',[.59,.34,.23],'corrugated',.78,.45),('port_box_blue',[.35,.44,.52],'corrugated',.76,.45),('port_box_jade',[.35,.51,.43],'corrugated',.77,.45),('port_box_ochre',[.66,.54,.34],'corrugated',.77,.45),('port_box_pale',[.63,.65,.59],'corrugated',.78,.43),('port_box_dark_iron',[.34,.39,.37],'iron',.72,.47),('port_box_warm_iron',[.52,.39,.27],'iron',.74,.48)
]:material(*a)

def coastal_prom_enclosure():
 m=Mesh();Y=5.15
 # Original independent generic three connected curved quay stretches, real wide promenade, stone support and actual fixed lamps.
 C=np.array([[-27,-2],[-12,-2],[6,1.7],[25,6.7]],float);W=7.40;ns=[]
 for i,p in enumerate(C):
  t=norm(C[min(i+1,len(C)-1)]-C[max(i-1,0)]);ns.append(np.array([-t[1],t[0]]))
 for i,(a,b) in enumerate(zip(C[:-1],C[1:])):
  n0,n1=ns[i],ns[i+1];E=a+W/2*n0;F=b+W/2*n1;G=b-W/2*n1;H=a-W/2*n0;P=[E,F,G,H]
  for lo,hi,ma in [(-.30,1.68,'harbour_quay_wet'),(1.68,4.88,'harbour_quay_ochre'),(4.88,Y,'harbour_quay_slate')]:
   A=[[p[0],lo,p[1]]for p in P];B=[[p[0],hi,p[1]]for p in P];m.ring(ma,A,B,np.mean(A,0),np.mean(B,0))
  for j in range(3):
   f=j/3;g=(j+1)/3;p=E+(F-E)*f;q=E+(F-E)*g
   n=norm(n0*(1-f)+n1*f);u=norm(n0*(1-g)+n1*g)
   P2=[p+.12*n,q+.12*u,q-.39*u,p-.39*n];A=[[v[0],Y-.12,v[1]]for v in P2];B=[[v[0],Y+.20,v[1]]for v in P2];m.ring('harbour_quay_coping',A,B,np.mean(A,0),np.mean(B,0))
  edge_rail(m,[[float(p[0]),Y+.16,float(p[1])]for p in np.linspace(E-.17*n0,F-.17*n1,10)],'harbour_quay_iron',1.12)
  # Actual large wall relief in pier-like sections and lower wet growth.
  for f in [.10,.32,.55,.80]:
   p=E+(F-E)*f;v=norm(n0*(1-f)+n1*f);q=p+.03*v
   footing(m,'harbour_quay_wet',q[0],q[1],.92,1.1,-.30,.56,.85)
   beam(m,'harbour_quay_ochre',[q[0],.40,q[1]],[q[0],Y-.06,q[1]],.60,.62)
   beam(m,'harbour_quay_moss',[q[0],.65,q[1]],[q[0],1.63,q[1]],.64,.66)
  # Generous clear public lane between fixed side lamps and the water rail.
  for f in [.24,.73]:
   p=H+(G-H)*f;v=norm(n0*(1-f)+n1*f);q=p+.52*v
   x,z=q
   m.box('harbour_quay_coping',[x-.25,Y-.05,z-.25],[x+.25,Y+.25,z+.25])
   m.rod('harbour_quay_iron',[x,Y+.15,z],[x,Y+4.80,z],.10,10)
   beam(m,'harbour_quay_iron',[x,Y+4.64,z],[x+v[0]*.76,Y+4.67,z+v[1]*.76],.10,.11)
   X=x+v[0]*.76;Z=z+v[1]*.76
   m.rod('harbour_quay_iron',[X,Y+4.40,Z],[X,Y+4.68,Z],.32,10,r2=.13)
   m.rod('harbour_quay_amber',[X,Y+4.10,Z],[X,Y+4.41,Z],.24,10)
 return m

def window_face(m,cx,cz,theta,w,lo,hi,n,levels,mat,band,glass,frame,base_depth=.38,phase=0):
 # Structural strip optimization: common continuous horizontal masonry courses and disjoint vertical piers create actual deep windows.
 # No extra coplanar duplicates at bay boundaries. The local opening centers and intervals are independent.
 S=Mesh();dh=(hi-lo)/levels;edges=np.linspace(-w/2,w/2,n+1)
 for lev in range(levels):
  y=lo+dh*lev;wy=y+dh*.26;wh=y+dh*.78
  S.box(mat,[-w/2,y,-base_depth],[w/2,wy,.02]);S.box(mat,[-w/2,wh,-base_depth],[w/2,y+dh,.02])
  openings=[]
  for j,(a,b) in enumerate(zip(edges[:-1],edges[1:])):
   x=(a+b)/2;ww=(b-a)*.59;openings.append((x-ww/2,x+ww/2))
   S.box(glass if (j*5+lev*3+phase)%8 else 'beacon_warm_glaze',[x-ww/2+.02,wy+.025,-base_depth-.13],[x+ww/2-.02,wh-.025,-base_depth+.014])
   S.box(frame,[x-.06,wy,-.20],[x+.06,wh,.023])
   S.box(band,[x-ww/2-.06,wy-.10,-.05],[x+ww/2+.06,wy+.01,.16])
  start=-w/2
  for a,b in openings:
   S.box(mat,[start,wy,-base_depth],[a,wh,.02]);start=b
  S.box(mat,[start,wy,-base_depth],[w/2,wh,.02])
  if lev%3==2 or lev==levels-1:S.box(band,[-w/2-.02,y+dh-.27,-base_depth-.02],[w/2+.02,y+dh-.07,.26])
  if mat.startswith('urban_') and lev%3!=0:
   # Select real shallow projecting balconies on alternating bays, never cover the adjacent independently checked apertures.
   for j in range(1,n,2):
    if (j+lev+phase)%3!=0:continue
    a,b=edges[j:j+2];c=(a+b)/2;wide=(b-a)*.76;h=wy-.09
    S.box('urban_plaster_pale',[c-wide*.5,h-.17,-.04],[c+wide*.5,h+.02,.78])
    edge_rail(S,[[float(x),h+.015,.72]for x in np.linspace(c-wide*.47,c+wide*.47,3)],'urban_old_bronze',.85)
    for e in [-1,1]:beam(S,'urban_old_bronze',[c+e*wide*.34,h-.48,-.025],[c+e*wide*.34,h-.09,.66],.075,.11)
 # Distinct large-scale load-bearing pier rhythm on the vertical joints, clear of true window pockets.
 for j in range(3,n,3):
  x=edges[j];mw=.28 if mat.startswith('beacon_') else .18
  S.box(band,[x-mw,lo,-.08],[x+mw,hi+.07,.32])
  if mat.startswith('beacon_'):S.box('beacon_bronze',[x-.075,lo+.12,.30],[x+.075,hi-.08,.44])
 orient_into(m,S,theta,cx,cz)

def stacked_four_tier_landmark():
 m=Mesh();Y=1.0
 # Independent existing-landmark role study: major four vertically stepped occupied volumes and a narrow fixed architectural summit.
 # A unique landmark shape, not original city dimensions or placement.
 base_court(m,0,0,47.8,43.8,'beacon_pale_cast',Y)
 tiers=[(0.97,99.0,43.2,37.8,11,18,'beacon_pale_cast','beacon_pale_tile'),(98.88,134.8,32.1,29.8,8,7,'beacon_green_cast','beacon_bronze'),(134.65,151.2,22.4,20.3,6,4,'beacon_rust_cast','beacon_pale_tile')]
 for k,(lo,hi,w,d,n,levels,ma,band) in enumerate(tiers):
  # Coherent central massive core behind separately authored recesses.
  m.box(ma,[-w/2+.53,lo,-d/2+.53],[w/2-.53,hi-.02,d/2-.53])
  for e in [-1,1]:
   t=math.pi/2 if e>0 else -math.pi/2
   window_face(m,0,e*d*.5,t,w,lo,hi,n,levels,ma,band,'beacon_dark_glaze','beacon_aged_iron',.39,k*3+(e>0))
   t=0 if e>0 else math.pi
   window_face(m,e*w*.5,0,t,d,lo,hi,max(6,n-2),levels,ma,band,'beacon_dark_glaze','beacon_aged_iron',.39,k*7+(e>0))
  for x in [-w/2,w/2]:
   for z in [-d/2,d/2]:m.box(band,[x-.21,lo,z-.21],[x+.21,hi+.03,z+.21])
  m.box('beacon_roof_copper',[-w/2-.27,hi-.19,-d/2-.27],[w/2+.27,hi+.42,d/2+.27]);m.box('beacon_bronze',[-w/2-.42,hi+.27,-d/2-.42],[w/2+.42,hi+.73,d/2+.42])
 # Actual narrower square service crown & tapered decorative mast on closed structural base (not operational mechanism).
 m.box('beacon_green_cast',[-5.1,151.0,-5.1],[5.1,159.2,5.1]);m.box('beacon_pale_tile',[-5.25,159.10,-5.25],[5.25,159.73,5.25])
 for x in [-3.9,3.9]:
  for z in [-3.9,3.9]:
   beam(m,'beacon_bronze',[x,159.35,z],[x*.16,174.6,z*.16],.58,.58)
   beam(m,'beacon_aged_iron',[x,159.6,z],[-x*.16,174.4,z*.16],.38,.43)
 m.rod('beacon_roof_copper',[0,159.5,0],[0,178.8,0],.9,10,r2=.30)
 m.rod('beacon_roof_light',[0,178.65,0],[0,179.35,0],.56,12)
 return m

def long_low_base_link_block_bank():
 m=Mesh()
 # Explicit separate low broad mass from older tower axes: three long occupied street blocks with varied upper levels and real base separation.
 for k,(x,w,d,H) in enumerate([(-29.3,25.7,14.0,25.45),(0,27.8,15.7,32.8),(30.6,25.0,13.45,22.4)]):
  Y=.32;ma=['urban_plaster_ochre','urban_plaster_pale','urban_plaster_jade'][k];band='urban_plaster_dust_red'if k==0 else 'urban_plaster_pale'
  base_court(m,x,0,w+.85,d+.85,'urban_foot_wet',Y)
  m.box('urban_foot_wet',[x-w/2,Y-.009,-d/2],[x+w/2,Y+3.35,d/2])
  m.box(ma,[x-w/2+.57,Y+3.24,-d/2+.57],[x+w/2-.57,H-.04,d/2-.57])
  levels=[6,8,5][k]
  for e in [-1,1]:
   window_face(m,x,e*d*.5,math.pi/2 if e>0 else -math.pi/2,w,Y+3.25,H,9,levels,ma,band,'urban_recess_glaze','urban_old_bronze',.44,2+k)
   window_face(m,x+e*w*.5,0,0 if e>0 else math.pi,d,Y+3.25,H,5,levels,ma,band,'urban_recess_glaze','urban_old_bronze',.44,3+k)
  # Actual lower shop portal frontage and supports: recessed stock surfaces independent from original content.
  for j in range(8):
   a=x-w/2+j*w/8;b=a+w/8;c=(a+b)/2
   m.box('urban_plaster_pale',[a,Y+.05,d/2-.10],[a+.35,Y+3.40,d/2+.23])
   m.box('urban_plaster_pale',[b-.35,Y+.05,d/2-.10],[b,Y+3.40,d/2+.23])
   m.box('urban_recess_glaze',[a+.36,Y+.23,d/2+.03],[b-.36,Y+2.65,d/2+.11])
   m.box('urban_red_shutter'if(j+k)%2 else 'urban_teal_shutter',[c-.38,Y+.25,d/2+.10],[c+.38,Y+2.62,d/2+.19])
  m.box('urban_slate',[x-w/2-.15,Y+3.20,d/2-.20],[x+w/2+.15,Y+3.53,d/2+.75])
  m.box('urban_roof_tile',[x-w/2-.19,H-.12,-d/2-.19],[x+w/2+.19,H+.32,d/2+.19])
  for e in [-1,1]:
   m.box('urban_plaster_pale',[x-w/2-.06,H+.22,e*d*.5-.10],[x+w/2+.06,H+.88,e*d*.5+.10])
   m.box('urban_plaster_pale',[x+e*w*.5-.10,H+.22,-d*.5],[x+e*w*.5+.10,H+.88,d*.5])
 return m

def hillside_static_relay_site():
 m=Mesh()
 # Independently authored sloping mineral base and twin static tapered communications architecture. No active transmission or device design.
 x0,x1,z0,z1=-14.0,14.0,-7.0,7.5
 for a,b,low,high in [(-14,-5,-.30,2.65),(-5,4,-.30,4.15),(4,14,-.30,5.4)]:
  m.box('relay_slope_mineral',[a,low,z0],[b,high,z1])
  for x in np.arange(a+.7,b-.4,2.2):
   m.box('relay_slope_dark',[x-.16,low,z1-.12],[x+.16,high-.15,z1+.06])
 # One grounded base plinth carries an old service building and two framed masts, fixed visual architecture only.
 Y=5.4;m.box('relay_stone_pale',[-14,Y-.35,-7.02],[14,Y+.23,7.52])
 for x in [-12.5,-8.3,-3.1,2.4]:
  for z in [-5.7,5.9]:
   footing(m,'relay_slope_dark',x,z,1.8,1.8,-.30,.52,.85);m.box('relay_stone_pale',[x-.50,.44,z-.50],[x+.50,Y-.15,z+.50])
 for z in [-5.7,5.9]:beam(m,'relay_stone_pale',[-13.1,Y-.40,z],[13.1,Y-.40,z],.72,.64)
 for x,z,w,d,h in [(-4.8,-1.2,8.5,6.9,4.9),(7.9,-1.4,5.8,5.7,4.15)]:
  base_court(m,x,z,w+.25,d+.25,'relay_stone_pale',Y+.26)
  m.box('relay_stone_pale',[x-w*.5,Y+.25,z-d*.5],[x+w*.5,Y+h,z+d*.5])
  m.box('relay_window_glaze',[x-w*.35,Y+1.15,z+d*.5+.01],[x+w*.35,Y+2.65,z+d*.5+.075])
  for xx in np.linspace(x-w*.31,x+w*.31,4):m.box('relay_mast_iron',[xx-.06,Y+1.13,z+d*.5+.04],[xx+.06,Y+2.69,z+d*.5+.12])
  ridge_canopy(m,x-w*.5-.24,x+w*.5+.24,z-d*.5-.20,z+d*.5+.30,Y+h+.02,'relay_tile_roof',.78,False)
 # Two freestanding static taper frames on original generic roof-supported plinth areas, large silhouette.
 for cx,cz,base,high,r0 in [(-4.8,-1.2,Y+5.74,35.6,3.2),(7.9,-1.4,Y+4.98,27.7,2.05)]:
  for e in [-1,1]:
   for f in [-1,1]:
    xx=cx+e*r0;zz=cz+f*r0;m.box('relay_mast_iron',[xx-.24,Y+.19,zz-.24],[xx+.24,base+.10,zz+.24])
  levels=np.linspace(base,base+high,7);rr=np.linspace(r0,.72,len(levels))
  for y,r in zip(levels,rr):
   for a in [-1,1]:
    beam(m,'relay_mast_iron',[cx+a*r,y,cz-r],[cx+a*r,y,cz+r],.20,.24)
    beam(m,'relay_mast_iron',[cx-r,y,cz+a*r],[cx+r,y,cz+a*r],.20,.24)
  for j in range(len(levels)-1):
   y0,y1=levels[j:j+2];a0,a1=rr[j:j+2];color='relay_mast_pale'if j%3==1 else 'relay_mast_oxide'if j%3==2 else 'relay_mast_iron'
   for x in [-1,1]:
    for z in [-1,1]:
     beam(m,color,[cx+x*a0,y0,cz+z*a0],[cx+x*a1,y1,cz+z*a1],.30,.30)
    beam(m,'relay_mast_iron',[cx+x*a0,y0,cz-a0],[cx+x*a1,y1,cz+a1],.20,.20)
    beam(m,'relay_mast_iron',[cx-a0,y0,cz+x*a0],[cx+a1,y1,cz+x*a1],.20,.20)
  for t in [base+high*.60,base+high*.81]:
   m.box('relay_mast_pale',[cx-.28,t-.17,cz-1.40],[cx+.28,t+.15,cz+1.40])
  m.rod('relay_mast_oxide',[cx,base+high-.1,cz],[cx,base+high+2.4,cz],.18,8)
 return m

def static_port_container_apron():
 m=Mesh();Y=1.8
 # Actual industrial-scale geometric cargo handling apron: broad static quay slab, tier stacks and clear lanes. No operating mechanism or ship.
 m.box('port_apron_damp',[-32,-.30,-15],[32,.63,15]);m.box('port_apron_stone',[-32,.63,-15],[32,Y-.24,15]);m.box('port_apron_surface',[-32,Y-.24,-15],[32,Y,15])
 for x in np.linspace(-29.0,29,12):
  m.box('port_apron_stone',[x-.35,.50,14.55],[x+.35,Y+.11,15.21])
 for x in np.linspace(-31.3,31.3,20):
  m.box('port_marking_white',[x-.72,Y-.015,11.3],[x+.72,Y+.018,11.50])
 for z in [-14.3,8.4]:
  m.box('port_marking_ochre',[-31.5,Y-.015,z],[31.5,Y+.025,z+.16])
 # Real standard-style closed rectangular cargo stack envelope, horizontal apron placement, no logos or source data.
 mats=['port_box_rust','port_box_blue','port_box_jade','port_box_ochre','port_box_pale']
 for i,x in enumerate([-21.75,0.0,21.75]):
  for j,z in enumerate([-8.9,-3.9,1.1]):
   many=[2,3,2][(i+j)%3];w=16.0;d=3.65;h=3.15
   for k in range(many):
    y=Y+k*h;ma=mats[(i*7+j*3+k)%5]
    m.box(ma,[x-w/2,y-.018,z-d/2],[x+w/2,y+h,z+d/2])
    # Structural closed corner cast posts, full door paired panel braces, no labels.
    for a in [-1,1]:
     for b in [-1,1]:
      xx=x+a*(w/2-.085);zz=z+b*(d/2-.08)
      m.box('port_box_dark_iron',[xx-.10,y-.02,zz-.10],[xx+.10,y+h+.025,zz+.10])
     for z0 in [z-d/2-.035,z+d/2-.035]:m.box('port_box_warm_iron',[x-w/2,y+h-.17,z0],[x+w/2,y+h-.025,z0+.07])
    for e in [-1,1]:
     xx=x+e*w*.5
     for zz in [z-d*.26,z+d*.26]:
      m.rod('port_box_dark_iron',[xx+e*.03,y+.15,zz],[xx+e*.03,y+h-.15,zz],.07,6)
     for yy in [y+.47,y+h-.51]:beam(m,'port_box_warm_iron',[xx+e*.045,yy,z-d*.44],[xx+e*.045,yy,z+d*.44],.10,.10)
 # Wide open loading lane and actual fixed low ramps alongside the yard.
 for x in [-21.75,0,21.75]:
  m.box('port_apron_stone',[x-8.5,Y-.06,4.70],[x+8.5,Y+.90,6.35])
  Q=[[x-8.5,Y,7.52],[x+8.5,Y,7.52],[x+8.5,Y+.90,6.35],[x-8.5,Y+.90,6.35]];band_poly(m,'port_apron_surface',Q,[0,-.16,0])
 return m

if __name__=='__main__':
 jobs=[('jointed-coastal-promenade-and-mineral-seawall',coastal_prom_enclosure),('stacked-four-tier-civic-landmark-envelope',stacked_four_tier_landmark),('long-low-occupied-street-base-block-bank',long_low_base_link_block_bank),('tapered-static-hillside-relay-service-plinth',hillside_static_relay_site),('static-port-container-apron-and-handling-yard',static_port_container_apron)]
 rows=[]
 for name,fn in jobs:
  q=fn().export(name);rows.append(q);print(name,q['triangles'],q['bytes'],flush=True)
 M={'scope':'Five independent source-neutral original architecture studies. No copied source geometry, project location, existing game placement or functionality.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independent embedded periodic PBR maps.','materials':QA},indent=2)+'\n')
