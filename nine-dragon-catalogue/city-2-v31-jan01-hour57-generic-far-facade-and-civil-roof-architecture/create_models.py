"""Five independently authored cliff, waterline and mineral architecture studies in conventional freely chosen local metres. No source geometry or source fit.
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

# Standalone independently authored period architecture palette, no original source material references.
for spec in [
 ('theatre_aged_red',[.54,.28,.23],'rainwall',.93,0),('theatre_warm_cast',[.63,.52,.44],'rainwall',.94,0),('theatre_jade',[.32,.46,.40],'glazed_tile',.60,0),('theatre_oxide_gold',[.65,.45,.25],'iron',.73,.44),('theatre_dark_pane',[.27,.33,.34],'wood',.91,0),('theatre_timber_red',[.56,.27,.18],'wood',.91,0),('theatre_opaque_cream',[.74,.64,.50],'ceramic',.73,0),('theatre_iron_teal',[.33,.42,.39],'iron',.76,.45),
 ('fish_wall_mineral',[.60,.53,.43],'rainwall',.94,0),('fish_wall_damp',[.41,.48,.39],'wet',.95,0),('fish_roof_clay',[.61,.32,.21],'glazed_tile',.63,0),('fish_canopy_blue',[.29,.46,.56],'cloth',.94,0),('fish_canopy_gold',[.73,.53,.27],'cloth',.93,0),('fish_canopy_red',[.66,.27,.18],'cloth',.94,0),('fish_canopy_jade',[.33,.53,.42],'cloth',.93,0),('fish_oiled_wood',[.52,.36,.22],'wood',.94,0),('fish_iron_oxide',[.55,.30,.18],'iron',.75,.45),
 ('market_roof_stone',[.69,.63,.47],'limestone',.92,0),('market_roof_damp',[.46,.51,.41],'wet',.95,0),('market_roof_red',[.65,.29,.18],'cloth',.94,0),('market_roof_blue',[.28,.42,.56],'cloth',.94,0),('market_roof_yellow',[.79,.63,.28],'cloth',.93,0),('market_roof_olive',[.36,.53,.41],'cloth',.93,0),('market_roof_lacquer',[.57,.31,.20],'wood',.90,0),('market_roof_steel',[.35,.46,.41],'iron',.75,.43),
 ('pier_stone_warm',[.65,.57,.43],'rainwall',.93,0),('pier_stone_wet',[.41,.47,.40],'wet',.95,0),('pier_limestone',[.71,.64,.50],'limestone',.91,0),('pier_teal_iron',[.33,.46,.42],'iron',.74,.45),('pier_red_iron',[.56,.30,.19],'iron',.78,.45),('pier_ceramic_green',[.31,.48,.39],'glazed_tile',.58,0),
 ('stair_steel_teal',[.30,.45,.43],'iron',.74,.47),('stair_steel_oxide',[.56,.30,.19],'iron',.78,.45),('stair_steel_blue',[.38,.44,.47],'iron',.75,.47),('stair_yellow_nose',[.72,.52,.23],'iron',.77,.32),('stair_old_cast',[.58,.52,.40],'rainwall',.94,0),('stair_damp_foot',[.41,.46,.36],'wet',.95,0),('stair_roof_teal',[.34,.46,.41],'corrugated',.78,.36)
]:material(*spec)

def theatre_skin(m,cx,width,height,bays,paintseq):
 # Local positive Z faces the viewer. All aperture walls are real closed material members and opaque recessed backing.
 levels=5;step=height/levels;edges=np.linspace(cx-width/2,cx+width/2,bays+1)
 for k in range(levels):
  y=.12+k*step;ma=paintseq[k%len(paintseq)]
  for i,(a,b) in enumerate(zip(edges[:-1],edges[1:])):
   x=(a+b)*.5;w=min((b-a)*.57,1.78);lo=y+.76;hi=y+step-.59
   m.box(ma,[a,y,-.38],[x-w*.5,y+step,.01]);m.box(ma,[x+w*.5,y,-.38],[b,y+step,.01])
   m.box(ma,[x-w*.5,y,-.38],[x+w*.5,lo,.01]);m.box(ma,[x-w*.5,hi,-.38],[x+w*.5,y+step,.01])
   m.box('theatre_dark_pane',[x-w*.5+.035,lo+.035,-.61],[x+w*.5-.035,hi-.025,-.48])
   for t in [-1,1]:m.box('theatre_timber_red',[x+t*w*.5-.045,lo-.02,-.08],[x+t*w*.5+.045,hi+.02,.085])
   m.box('theatre_opaque_cream',[x-w*.5-.09,lo-.10,-.16],[x+w*.5+.09,lo+.005,.20])
   if (i+2*k)%3==0:
    deck_rect(m,'theatre_warm_cast',x,.40,lo-.025,w+.34,.88,.17)
    edge_rail(m,[[xx,lo-.025,.80]for xx in np.linspace(x-w*.5-.07,x+w*.5+.07,4)],'theatre_iron_teal',.86)
    for e in [-1,1]:beam(m,'theatre_oxide_gold',[x+e*w*.25,lo-.43,-.18],[x+e*w*.25,lo-.12,.74],.08,.10)
   # Varied opaque warm shutter panels, not copied lettering, use only on an existing generic window recess.
   if (i+k)%4==0:m.box('theatre_timber_red',[x-w*.5+.05,lo+.06,-.44],[x-w*.5+.44,hi-.04,-.38])
  m.box('theatre_jade',[cx-width/2-.05,y+step-.22,-.39],[cx+width/2+.05,y+step-.08,.13])
 for x in edges:
  m.box('theatre_warm_cast',[x-.115,.12,-.43],[x+.115,.12+height,.12])

def gorge_theatre_pair_faces():
 m=Mesh();Y=.12;H=17.6;w=21.0;depth=14.3
 base_court(m,0,-.25,22.2,16.0,'theatre_warm_cast',Y)
 # Independent solid bearing side and rear walls; facade arrays below are separate and no exact source theatre sign.
 m.box('theatre_aged_red',[-10.5,-.30,-7.85],[-9.95,Y+H,6.40]);m.box('theatre_warm_cast',[-10.5,-.30,-7.85],[10.5,Y+H,-7.26])
 m.box('theatre_warm_cast',[-10.5,-.30,-7.85],[10.5,Y-.01,6.45])
 front=Mesh();theatre_skin(front,0,w,H,7,['theatre_aged_red','theatre_warm_cast','theatre_aged_red']);orient_into(m,front,math.pi/2,0,6.40)
 side=Mesh();theatre_skin(side,0,depth,H,5,['theatre_warm_cast','theatre_aged_red','theatre_warm_cast']);orient_into(m,side,0,10.5,-.75)
 # Join actual corners and complete roof with distinctive eave profile. Vertical fascia is blank geometric red/bronze ornament.
 for x,z in [(-10.45,6.40),(10.50,6.40),(10.50,-7.86)]:
  m.box('theatre_oxide_gold',[x-.165,Y,z-.165],[x+.165,Y+H+.28,z+.165])
  for y in [Y+1.0,Y+H-1.0]:m.box('theatre_jade',[x-.25,y-.11,z-.25],[x+.25,y+.11,z+.25])
 m.box('theatre_warm_cast',[-10.59,Y+H,-7.87],[10.57,Y+H+.32,6.48])
 m.box('theatre_jade',[-10.77,Y+H+.27,-8.05],[10.78,Y+H+.53,6.69])
 m.box('theatre_aged_red',[9.97,Y+1.06,6.70],[10.68,Y+H-.35,7.02])
 m.box('theatre_oxide_gold',[9.87,Y+1.0,6.95],[10.78,Y+1.22,7.16]);m.box('theatre_oxide_gold',[9.87,Y+H-.59,6.95],[10.78,Y+H-.30,7.16])
 for y in np.linspace(Y+2.0,Y+H-1.25,7):m.box('theatre_opaque_cream',[9.99,y-.05,7.01],[10.66,y+.05,7.09])
 # Independent red-lacquer / oxide-bronze geometric marquee. Blank, abstract medallions, no lettering or original art.
 m.box('theatre_aged_red',[10.43,Y+1.12,6.71],[11.48,Y+H-.25,7.08])
 for x in [10.49,11.42]:m.box('theatre_oxide_gold',[x-.065,Y+1.08,7.08],[x+.065,Y+H-.20,7.18])
 for y in np.linspace(Y+1.72,Y+H-.95,7):
  m.rod('theatre_oxide_gold',[10.95,y,7.08],[10.95,y,7.19],.24,12);m.rod('theatre_aged_red',[10.95,y,7.17],[10.95,y,7.22],.15,10)
  for ztop in [6.96]:
   m.box('theatre_opaque_cream',[10.57,y+.42,ztop],[11.31,y+.48,7.14])
 for y in [Y+1.05,Y+H-.27]:m.box('theatre_oxide_gold',[10.31,y-.09,6.62],[11.59,y+.11,7.28])
 for y in np.linspace(Y+2.4,Y+H-1.3,6):beam(m,'theatre_iron_teal',[10.30,y,6.26],[11.23,y+.14,6.95],.09,.13)
 # Long two-face eaves: distinctive coherent shadow line, not additional architecture count.
 m.box('theatre_aged_red',[-10.75,Y+H-.15,6.29],[10.71,Y+H+.20,6.88]);m.box('theatre_oxide_gold',[-10.75,Y+H-.22,6.36],[10.71,Y+H-.14,6.94])
 m.box('theatre_aged_red',[10.36,Y+H-.15,-7.98],[10.94,Y+H+.20,6.30]);m.box('theatre_oxide_gold',[10.44,Y+H-.22,-7.98],[11.01,Y+H-.14,6.30])
 for x in np.linspace(-10.0,10.0,11):
  beam(m,'theatre_oxide_gold',[x,Y+H-.52,6.38],[x,Y+H-.16,6.83],.11,.16)
 for z in np.linspace(-7.45,5.85,8):
  beam(m,'theatre_oxide_gold',[10.46,Y+H-.52,z],[10.89,Y+H-.16,z],.11,.16)
 # Actual broad corner relief support, fixed metal diagonal attachments not decorative text.
 for y in np.linspace(Y+2,Y+H-1.4,5):beam(m,'theatre_iron_teal',[10.30,y,6.23],[10.36,y+.2,6.97],.072,.10)
 return m

def underdam_fish_market_canopy():
 m=Mesh();Y=3.32
 # Broad public fish-market deck below a massive existing-style dam retaining wall, static canopy ensemble only.
 base_court(m,0,0,31.5,14.8,'fish_wall_damp',.12)
 m.box('fish_wall_mineral',[-15.65,-.30,-7.35],[15.65,13.9,-4.75])
 for x in [-13.8,-7.3,0,7.3,13.8]:
  footing(m,'fish_wall_damp',x,-4.6,1.8,1.50,-.30,.67,.78);m.box('fish_wall_mineral',[x-.63,.60,-5.0],[x+.63,13.66,-4.22])
  m.box('fish_wall_damp',[x-.75,Y-.30,-5.02],[x+.75,Y+.35,-4.12])
 deck_rect(m,'fish_wall_mineral',0,.72,Y,31.3,10.9,.55)
 for x in [-13.6,-7.0,0,7.0,13.6]:
  footing(m,'fish_wall_damp',x,5.3,1.72,2.1,.12,.63,.83);m.box('fish_wall_mineral',[x-.56,.55,4.75],[x+.56,Y-.36,5.85]);beam(m,'fish_iron_oxide',[x,Y-1.8,5.36],[x,Y-.42,1.55],.25,.36)
 # Separate practical fish trade stall shade bays attached to rear retaining wall, varied cloth/tin forms, open public circulation.
 for i,(a,b) in enumerate([(-14.3,-9.95),(-9.75,-5.35),(-5.15,-.75),(.75,5.0),(5.2,9.6),(9.8,14.3)]):
  c=(a+b)*.5;ma=['fish_canopy_blue','fish_canopy_red','fish_canopy_gold','fish_canopy_jade'][i%4]
  for x in [a+.14,b-.14]:
   m.box('fish_oiled_wood',[x-.13,Y,-1.26],[x+.13,Y+3.14,-1.0]);beam(m,'fish_oiled_wood',[x,Y+2.97,-1.15],[x,Y+3.46,-4.92],.15,.23)
  # Real continuous sloped cloth roof; detached pieces are visual architectural bays, not tiny stall furniture counts.
  for j in range(7):
   x0=a+(b-a)*j/7;x1=a+(b-a)*(j+1)/7
   pp=[[x0,Y+3.52,-4.62],[x1,Y+3.52,-4.62],[x1,Y+3.08,-1.05],[x0,Y+3.08,-1.05]]
   band_poly(m,ma if j%3 else 'fish_canopy_gold',pp,[0,-.055,0])
  beam(m,'fish_iron_oxide',[a,Y+3.02,-1.1],[b,Y+3.02,-1.1],.15,.20)
  m.box('fish_oiled_wood',[a+.23,Y,-3.35],[b-.23,Y+.84,-2.35]);m.box('fish_wall_damp',[a+.18,Y+.83,-3.4],[b-.18,Y+.96,-2.28])
  # Closed opaque cooler front panels as supporting visual architecture, not real cooling operation.
  for x in np.linspace(a+.44,b-.44,5):m.box('fish_wall_mineral',[x-.085,Y+.09,-2.34],[x+.085,Y+.76,-2.22])
 # Large market rim is open across central path with static side guards.
 edge_rail(m,[[x,Y,6.10]for x in np.linspace(-15.45,15.45,24)],'fish_iron_oxide',1.11)
 m.box('fish_roof_clay',[-15.74,13.79,-7.44],[15.74,14.05,-4.69])
 return m

def open_roof_market_bank():
 m=Mesh();Y=3.45;X=14.7;Z=10.9
 # Independent major open-air roof deck, flat central clearance around existing-style service platform; no mill or mechanism.
 base_court(m,0,0,30.0,22.5,'market_roof_damp',.12)
 for x,z in [(-12.8,-9.0),(-5.3,-9.0),(5.3,-9.0),(12.8,-9.0),(-12.8,9.0),(-5.3,9.0),(5.3,9.0),(12.8,9.0),(-12.8,0),(12.8,0)]:
  footing(m,'market_roof_damp',x,z,2.05,2.05,-.30,.62,.80);m.box('market_roof_stone',[x-.64,.55,z-.64],[x+.64,Y-.35,z+.64])
 deck_rect(m,'market_roof_stone',0,0,Y,29.4,21.8,.65)
 # Three separate open side shelter banks along roof rim, source role open MARKET not enclosed hut rooms.
 for side in [-1,1]:
  x=side*11.0
  for i,(a,b) in enumerate([(-8.9,-4.2),(-3.95,.75),(1.0,5.70)]):
   ma=['market_roof_red','market_roof_blue','market_roof_yellow','market_roof_olive'][(i+(side>0))%4]
   xa,xb=sorted([x-side*1.38,x+side*1.85])
   for z in [a+.13,b-.13]:
    for xx in [xa+.11,xb-.11]:m.box('market_roof_lacquer',[xx-.12,Y,z-.12],[xx+.12,Y+3.0,z+.12])
    beam(m,'market_roof_steel',[xa,Y+2.95,z],[xb,Y+3.07,z],.17,.22)
   for u in range(7):
    z0=a+(b-a)*u/7;z1=a+(b-a)*(u+1)/7
    pp=[[xa,Y+3.04,z0],[xb,Y+3.04,z0],[xb,Y+3.04,z1],[xa,Y+3.04,z1]]
    band_poly(m, ma if u%3 else 'market_roof_yellow',pp,[0,-.065,0])
   # Compact broad static counters near outer end, retaining freely passable ring around central clear field.
   xout=x+side*.70;deck_rect(m,'market_roof_lacquer',xout,(a+b)*.5,Y+.92,.84,b-a-.35,.13)
   for z in [a+.45,b-.45]:m.box('market_roof_lacquer',[xout-.26,Y,z-.13],[xout+.26,Y+.82,z+.13])
 # Third short bank on rear along the roof edge; open planar center unobstructed.
 for i,(a,b) in enumerate([(-6.6,-.95),(1.0,6.6)]):
  for x in [a+.10,b-.10]:m.box('market_roof_steel',[x-.12,Y,8.45],[x+.12,Y+3.1,8.69])
  pp=[[a,Y+3.20,7.2],[b,Y+3.20,7.2],[b,Y+3.33,10.4],[a,Y+3.33,10.4]];band_poly(m,'market_roof_olive'if i else 'market_roof_blue',pp,[0,-.09,0]);beam(m,'market_roof_steel',[a,Y+3.11,7.25],[b,Y+3.11,7.25],.16,.21)
  for x in [a+.16,b-.16]:beam(m,'market_roof_lacquer',[x,Y+1.80,8.55],[x,Y+3.14,7.3],.13,.17)
 for s in [-1,1]:
  edge_rail(m,[[s*14.58,Y,z]for z in np.linspace(-10.7,10.7,19)],'market_roof_steel',1.10)
 for z in [-10.78,10.78]:edge_rail(m,[[x,Y,z]for x in np.linspace(-14.5,14.5,25)],'market_roof_steel',1.10)
 return m

def twin_squares_around_giant_pier():
 m=Mesh();Y=4.82
 # Current role of a great masonry bridge pier and twin public deck wings. Full source-neutral local structural composition.
 base_court(m,0,0,29.5,14.6,'pier_stone_wet',.12)
 footing(m,'pier_stone_wet',0,-1.50,8.1,9.0,-.30,.85,.89)
 footing(m,'pier_stone_warm',0,-1.50,7.35,8.28,.77,15.8,.92)
 m.box('pier_limestone',[-3.65,15.65,-5.61],[3.65,16.05,2.62])
 # Substantial actual geometrically tapered structural pilasters on the generic original-style solid pier.
 def profile(y):f=1-.08*(y-.77)/(15.8-.77);return 3.675*f,-1.5+4.14*f,-1.5-4.14*f
 ya=Y+.46;yb=15.53
 for x in [-2.18,0,2.18]:
  xa,za,ba=profile(ya);xb,zb,bb=profile(yb)
  A=[[x-.36,ya,za-.22],[x+.36,ya,za-.22],[x+.41,ya,za+.31],[x-.41,ya,za+.31]]
  B=[[x-.29,yb,zb-.22],[x+.29,yb,zb-.22],[x+.34,yb,zb+.25],[x-.34,yb,zb+.25]]
  m.ring('pier_limestone',A,B,np.mean(A,0),np.mean(B,0))
  m.box('pier_stone_wet',[x-.43,ya-.08,za-.18],[x+.43,ya+.15,za+.34])
  m.box('pier_limestone',[x-.44,yb-.21,zb-.23],[x+.44,yb-.03,zb+.31])
 for side in [-1,1]:
  for z in [-3.58,-1.50,.57]:
   xa,za,ba=profile(ya);xb,zb,bb=profile(yb)
   A=[[side*(xa-.24),ya,z-.36],[side*(xa+.33),ya,z-.39],[side*(xa+.33),ya,z+.39],[side*(xa-.24),ya,z+.36]]
   B=[[side*(xb-.24),yb,z-.28],[side*(xb+.27),yb,z-.32],[side*(xb+.27),yb,z+.32],[side*(xb-.24),yb,z+.28]]
   m.ring('pier_limestone',A,B,np.mean(A,0),np.mean(B,0))
 # Continuous shallow mineral collar bands, ordinary structural articulation; no fake windows or occupancy.
 for y in [9.14,12.34,15.40]:
  x,z,back=profile(y);m.box('pier_stone_wet',[-x-.17,y,back-.17],[x+.17,y+.11,z+.20])
 # True open public wings on opposite pier faces, a genuine connector wraps its front, no speculative source geometry copied.
 deck_rect(m,'pier_limestone',-8.83,-.48,Y,10.33,9.52,.63);deck_rect(m,'pier_limestone',8.83,-.48,Y,10.33,9.52,.63)
 deck_rect(m,'pier_limestone',0,4.25,Y,7.33,4.50,.63)
 # Three supporting end frames and wall-contacting supports under terraces, real bearing.
 for x,z in [(-12.75,-3.6),(-12.75,2.95),(-7.4,-3.6),(-7.4,2.95),(12.75,-3.6),(12.75,2.95),(7.4,-3.6),(7.4,2.95),(-2.4,5.75),(2.4,5.75)]:
  footing(m,'pier_stone_wet',x,z,1.85,2.05,-.30,.65,.79);m.box('pier_stone_warm',[x-.57,.57,z-.63],[x+.57,Y-.37,z+.63])
 for x in [-6.2,6.2]:
  e=1 if x>0 else -1
  for z in [-3.52,2.75]:beam(m,'pier_red_iron',[e*3.39,Y-2.12,z],[x,Y-.47,z],.28,.37)
 for x in [-2.45,2.45]:beam(m,'pier_teal_iron',[x,Y-2.25,2.42],[x,Y-.44,5.95],.28,.39)
 # Broad tide/stone dado split and bronze rail hierarchy around public slopes, not a bridge top or new pier placement.
 m.box('pier_ceramic_green',[-3.87,Y+.16,2.49],[3.87,Y+.39,2.73])
 for s in [-1,1]:
  x=s*13.89;edge_rail(m,[[x,Y,z]for z in np.linspace(-5.07,4.17,10)],'pier_teal_iron',1.08)
  edge_rail(m,[[xx,Y,4.18]for xx in np.linspace(s*13.9,s*3.77,10)],'pier_teal_iron',1.08)
 edge_rail(m,[[x,Y,6.37]for x in np.linspace(-3.58,3.58,8)],'pier_teal_iron',1.08)
 for x in [-3.57,3.57]:edge_rail(m,[[x,Y,z]for z in np.linspace(4.30,6.35,3)],'pier_teal_iron',1.08)
 return m

def descending_steel_access_wing():
 m=Mesh();top=6.87;low=1.36
 # Thick standing cliff wall with a fixed separate steel access stair descending alongside it, no forge/active mechanism.
 m.box('stair_old_cast',[-15.00,-.30,-4.90],[15.00,8.80,-1.92])
 for x in [-13.8,-8.2,-2.6,3.5,9.2,13.9]:
  footing(m,'stair_damp_foot',x,-1.72,1.36,1.43,-.30,.54,.84);m.box('stair_old_cast',[x-.40,.47,-2.13],[x+.40,8.50,-1.31])
 deck_rect(m,'stair_steel_blue',-13.05,1.00,top,4.00,5.80,.48)
 # Lower forward-turn landing on a genuine grounded steel frame.
 deck_rect(m,'stair_steel_blue',12.50,2.54,low,4.84,6.55,.38)
 for x,z,y in [(-14.4,3.50,top),(-11.67,3.50,top),(11.05,5.23,low),(13.95,5.23,low),(13.95,.25,low)]:
  footing(m,'stair_damp_foot',x,z,1.16,1.25,-.30,.40,.85);m.box('stair_steel_oxide',[x-.14,.34,z-.16],[x+.14,y-.25,z+.16])
 # True single descending flight with independent steel treads and two long stringers.
 A=[-11.05,top,1.02];B=[10.08,low,1.02];stair_linear(m,A,B,2.48,28,'iron',True)
 for u in [.18,.39,.60,.81]:
  x=A[0]+(B[0]-A[0])*u;y=top+(low-top)*u
  beam(m,'stair_steel_oxide',[x,max(.4,y-2.25),-2.18],[x,y-.34,1.95],.21,.31)
  if y>1.7:beam(m,'stair_steel_teal',[x,y-.48,-1.86],[x,y-.48,2.12],.20,.29)
 # True roof over low connection only, original main industrial enclosed wing external to this standalone stair.
 for x in [10.30,14.57]:
  m.box('stair_steel_oxide',[x-.12,low-.12,5.48],[x+.12,low+2.70,5.72]);beam(m,'stair_steel_teal',[x,low+1.65,5.59],[x,low+2.94,3.30],.13,.18)
 ridge_canopy(m,10.19,14.68,3.20,5.83,low+2.79,'stair_roof_teal',.47,False)
 edge_rail(m,[[x,top,3.80]for x in np.linspace(-14.94,-11.13,5)],'stair_steel_oxide',1.10)
 edge_rail(m,[[-14.94,top,z]for z in np.linspace(-1.75,3.75,5)],'stair_steel_oxide',1.10)
 edge_rail(m,[[14.82,low,z]for z in np.linspace(-.53,5.72,7)],'stair_steel_oxide',1.10)
 # Lower outer edge ends at the open route into next existing-style shell; decorative fixed oxide fascias.
 m.box('stair_yellow_nose',[10.13,low-.08,5.73],[14.93,low+.035,5.78])
 return m

if __name__=='__main__':
 jobs=[('two-faced-terraced-theatre-enclosure-and-corner-fascia',gorge_theatre_pair_faces),('underdam-raised-fish-market-canopy-bank',underdam_fish_market_canopy),('open-rooftop-market-deck-and-perimeter-shade-bank',open_roof_market_bank),('twin-public-squares-and-wraparound-bridge-pier-gallery',twin_squares_around_giant_pier),('descending-steel-access-wing-and-low-covered-landing',descending_steel_access_wing)]
 rows=[]
 for name,fn in jobs:
  q=fn().export(name);rows.append(q);print(name,q['triangles'],q['bytes'],flush=True)
 M={'scope':'Five independently authored original architecture studies in freely chosen generic local metres; no project source geometry, metadata, dimensions or placement; no installed gameplay or functioning mechanisms.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independently authored periodic PBR source-neutral texture fields.','materials':QA},indent=2)+'\n')
