"""Five independent, freely authored major civil market, waterfront and gorge architecture art families.
Standalone conventional local metre coordinates. No project data, source geometry, identity, or placement."""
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
  if vc is None and (m.startswith(('quay_','gorge_','sheet_','porcelain_','pipe_','canvas_','market_floor','old_market','oiled_market'))):
   x,y,z=p.T;macro=(.5+.5*np.sin(.21*x+.17*z+.035*y))*(.5+.5*np.sin(.15*x-.26*z+.08*y+.9));run=(.5+.5*np.sin(.48*x+.31*z+.045*y))* (.5+.5*np.sin(.16*x+.12*z+.21*y));patina=np.exp(-np.maximum(y,0)/6.0)
   if m.startswith(('quay_','gorge_','market_floor')):
    colors=np.array([.99-.12*macro-.075*run-.065*patina,.99-.10*macro-.069*run-.040*patina,.98-.17*macro-.088*run-.10*patina]).T
   elif m.startswith(('sheet_','pipe_')):
    colors=np.array([.99-.055*macro-.105*run,.99-.12*macro-.135*run,.98-.18*macro-.18*run]).T
   elif m.startswith('canvas_'):colors=np.array([.99-.11*macro,.98-.085*macro,.97-.13*macro]).T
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
  n=max(4,math.ceil(n*.70))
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

def market_sector():
 m=Mesh();Y=.49;A0=-73;A1=66
 # Thick stone arc floor with continuous inner/outer corridors and real ring edge.
 sector_plate(m,'masonry_old',10.0,25.1,A0,A1,Y-.12,.72,34)
 sector_plate(m,'market_floor_sandstone',10.1,25.0,A0,A1,Y,.15,36)
 sector_plate(m,'quay_old_limestone',10.1,13.35,A0,A1,Y+.035,.10,36)
 sector_plate(m,'quay_old_limestone',22.4,24.96,A0,A1,Y+.025,.11,36)
 sector_plate(m,'porcelain_cream',13.22,13.36,A0,A1,Y+.045,.046,36)
 sector_plate(m,'porcelain_oxide_red',22.22,22.40,A0,A1,Y+.055,.05,36)
 # A real outer ridge with low iron guard rather than a solid perimeter block.
 rail_arc(m,'painted_iron_teal',24.65,A0+2,A1-2,Y+.035,25,1.06)
 rail_arc(m,'blackened_iron',10.40,A0+2,A1-2,Y+.045,23,1.04)
 # Broad five tiled radial market walls; clay base, two true shelves and continuous hardwood cap.
 for i,a in enumerate([-63,-36,-9,18,45]):
  r0,r1=15.1,21.5
  radial_line(m,'quay_floodstone',r0-.12,r1+.12,a,Y,Y+.22,1.08)
  radial_line(m,'quay_pale_grout',r0,r1,a,Y+.18,Y+1.46,.81)
  radial_line(m,'porcelain_teal'if i%3!=1 else'porcelain_green',r0-.015,r1+.015,a,Y+.23,Y+1.27,.89)
  # Explicit tile sill and red lintel ribbon; same continuous structural core.
  radial_line(m,'porcelain_oxide_red',r0-.02,r1+.02,a,Y+1.27,Y+1.40,.96)
  radial_line(m,'porcelain_cream',r0-.02,r1+.02,a,Y+1.40,Y+1.48,.93)
  radial_line(m,'oiled_market_coping',r0-.21,r1+.21,a,Y+1.48,Y+1.61,1.04)
  # Independent tall shade wing integrated into the radial divider spine.
  # Posts are above the solid divider/counter rather than obstructing the aisles.
  P=polar(r0+.36,a,Y);Q=polar(r1-.36,a,Y);axis=norm(Q-P);sideaxis=np.array([-axis[2],0,axis[0]])
  for r in [r0+.34,r1-.34]:
   c=polar(r,a,Y+1.61);m.rod('old_market_wood',c,c+np.array([0,2.75,0]),.125,10)
   for sign in [-1,1]:beam(m,'oiled_market_coping',c+np.array([0,2.66,0]),c+sideaxis*sign*1.55+np.array([0,1.94,0]),.13,.16)
  beam(m,'oiled_market_coping',P+np.array([0,4.33,0]),Q+np.array([0,4.33,0]),.15,.19)
  for sign in [-1,1]:
   side0=sideaxis*sign
   for q in range(6):
    ra=r0-.18+q*(r1-r0+.36)/6;rb=r0-.18+(q+1)*(r1-r0+.36)/6
    x=np.linspace(0,1.90,9);yy=Y+4.32-.91*x/1.90-.17*np.sin(np.pi*x/1.90)
    A=[list(polar(ra,a,yt)+side0*t)for t,yt in zip(x,yy)];B=[list(polar(rb,a,yt)+side0*t)for t,yt in zip(x,yy)]
    roofmat=['canvas_crimson','canvas_petrol','canvas_ochre','canvas_petrol','canvas_crimson'][i].replace(' ','')
    panel_strip(m,'canvas_worn_cream'if q==3 else roofmat,A+B,thick=.040)
   beam(m,'old_market_wood',polar(r0-.18,a,Y+3.40)+side0*1.90,polar(r1+.18,a,Y+3.40)+side0*1.90,.105,.137)
  # Real open storage shelf under a shallow side counter at each broad wall spine.
  for side in [-1,1]:
   p=polar(r0+.48,a,Y+.80);q=polar(r1-.48,a,Y+.80);u=norm(q-p);v=np.array([-u[2],0,u[0]])
   oriented_plate(m,'old_market_wood',p+v*.63*side,q+v*.63*side,.45,.13)
   for r in [r0+.54,(r0+r1)*.5,r1-.54]:
    z=polar(r,a,Y)+v*.80*side
    m.rod('painted_iron_teal',z,z+np.array([0,.78,0]),.085,8)
   # Large architectural end pilaster stones articulate each tile block, no signs/props.
  for r in [r0+.18,r1-.18]:
   x,y,z=polar(r,a,Y);m.box('quay_old_limestone',[x-.20,Y,z-.20],[x+.20,Y+.29,z+.20])
 # Supporting masonry piers beneath sector at regular structural nodes, low underside spans.
 for a in [-58,-24,10,44]:
  for r in [11.4,23.8]:
   x,y,z=polar(r,a,Y);footing(m,'quay_floodstone',x,z,1.65,1.65,-3.2,-2.54,.84);footing(m,'quay_old_limestone',x,z,1.28,1.28,-2.56,Y-.60,.90)
 return m

def covered_bridge():
 m=Mesh();Y=5.95;L=17.4;W=4.7
 deck_rect(m,'masonry_old',0,0,Y-.13,2*W,2*L,.76);deck_rect(m,'quay_old_limestone',0,0,Y,2*W,2*L,.18)
 # Central weathered timber runner and side stone cargo waiting aprons; all three ends genuinely open.
 for j in range(35):
  z0=-L+.25+j*.985;z1=min(L-.15,z0+.953);m.box('oiled_market_coping'if j%5==0 else'old_market_wood',[-1.77,Y+.005,z0],[1.77,Y+.055,z1])
 for x in [-4.20,4.20]:
  m.box('porcelain_teal',[x-.10,Y+.005,-L+.20],[x+.10,Y+.085,L-.2])
  edge_rail(m,[[x,Y+.085,z]for z in np.linspace(-L+.40,L-.40,23)],'blackened_iron',1.13)
 for z in [-13.9,-6.9,0,6.9,13.9]:
  for x in [-3.93,3.93]:
   pier(m,x,z,-.04,Y-.70,1.65,1.8,'quay_old_limestone')
  beam(m,'dark_steel',[-4.35,Y-.72,z],[4.35,Y-.72,z],.34,.59)
  for x in [-3.92,3.92]:
   beam(m,'painted_iron_teal',[x,-.04+3.0,z],[x,Y-.70,z+2.2],.22,.31)
 for x in [-3.92,3.92]:
  for a,b in zip([-15.7,-9.0,-2.3,4.4,11.1],[-9.0,-2.3,4.4,11.1,15.7]):beam(m,'dark_steel',[x,Y-.70,a],[x,Y-.70,b],.35,.60)
 # Tall timber side posts, true open roof portals and projecting roof brace.
 for z in [-15.9,-10.6,-5.3,0,5.3,10.6,15.9]:
  for x in [-4.18,4.18]:
   m.box('quay_floodstone',[x-.23,Y,z-.23],[x+.23,Y+.22,z+.23]);m.box('old_market_wood',[x-.16,Y+.22,z-.16],[x+.16,Y+4.15,z+.16])
   beam(m,'old_market_wood',[x,Y+3.08,z],[x-math.copysign(.92,x),Y+4.04,z],.19,.25)
  beam(m,'oiled_market_coping',[-4.25,Y+4.06,z],[4.25,Y+4.06,z],.22,.31)
  beam(m,'old_market_wood',[-4.8,Y+4.23,z],[0,Y+5.20,z],.15,.22)
  beam(m,'old_market_wood',[0,Y+5.20,z],[4.8,Y+4.23,z],.15,.22)
 for x,yt in [(-4.67,Y+4.28),(0,Y+5.31),(4.67,Y+4.28)]:
  beam(m,'oiled_market_coping',[x,yt,-16.8],[x,yt,16.8],.16,.20)
 # Three substantial independent roof assemblies with actual small ventilation intervals.
 # Outer deep red oxide color and aging green panels; closed corrugation surfaces.
 def hard_roof(z0,z1,seed):
  for side in [-1,1]:
   for j in range(13):
    x0=j*4.92/13;x1=(j+1)*4.92/13;rs=np.linspace(x0,x1,5);lift=.035*np.cos(2*np.pi*np.linspace(0,1,5)*2)
    p=[[side*x,Y+5.34-(1.01/4.92)*x+v,z0]for x,v in zip(rs,lift)]
    q=[[side*x,Y+5.34-(1.01/4.92)*x+v,z1]for x,v in zip(rs,lift)]
    ma=['sheet_rust_red','sheet_weathered_ochre','sheet_dark_teal','sheet_worn_zinc'][(j+seed+side)%4] if j in [4,8,11] else('sheet_rust_red'if seed==1 else'sheet_aged_copper')
    panel_strip(m,ma,p+q,thick=.09)
   beam(m,'gorge_rust_seam',[side*4.96,Y+4.31,z0],[side*4.96,Y+4.31,z1],.105,.125)
  beam(m,'sheet_rust_red',[0,Y+5.35,z0],[0,Y+5.35,z1],.17,.15)
 hard_roof(-16.75,-6.35,1);hard_roof(6.35,16.75,2)
 # Central weathered canvas, shallow volumetric sag and contrasting alternating cloth strips.
 for j in range(10):
  z0=-5.65+j*1.13;z1=z0+1.13
  for side in [-1,1]:
   rs=np.linspace(0,4.88,11);h=Y+5.28-1.05*rs/4.88-.19*np.sin(np.pi*rs/4.88)
   p=[[side*x,yy,z0]for x,yy in zip(rs,h)];q=[[side*x,yy,z1]for x,yy in zip(rs,h)]
   panel_strip(m,'canvas_crimson'if (j%4)!=2 else'canvas_ochre',p+q,thick=.035)
   beam(m,'old_market_wood',[side*4.90,Y+4.18,z0],[side*4.90,Y+4.18,z1],.09,.12)
 return m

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

def quay_apron():
 m=Mesh();Y=.78;W=17.0;Z=9.55
 # Real retained service floor, broad lower dock platform and transverse shallow risers.
 deck_rect(m,'quay_floodstone',0,0,Y-.06,34.2,19.1,1.25);deck_rect(m,'market_floor_sandstone',0,0,Y,34.2,19.1,.14)
 st=Y-3*.087;deck_rect(m,'quay_green_watermark',0,11.8025,st,34.2,2.345,.52)
 for i in range(3):deck_rect(m,'quay_old_limestone',0,9.73+i*.36,Y-(i+1)*.087,34.2,.36,.17)
 # Large back row of continuous vault façade with actual true arch openings, timber vaulted working gallery ceiling.
 centers=[-12,-4,4,12];sy=2.86;ri=3.05;ro=3.60;z0=-4.95;z1=-3.95;top=7.62
 # Shift the standalone vault wall by y=.78 without duplicating any game geometry.
 M=Mesh();continuous_arch_wall(M,centers,sy,ri,ro,z0,z1,top,-16.95,16.95,'quay_old_limestone')
 for ma,vals in M.parts.items():
  for row in vals:row[1]+=Y
  m.parts.setdefault(ma,[]).extend(vals)
 for z in [-9.0,-4.45]:
  for x in [-16,-8,0,8,16]:
   # Rear timber structural ceiling, genuine clear service passage below.
   if z==-9.0:pier(m,x,z,Y,Y+7.36,1.10,1.22,'quay_oxide_brick')
 for x in np.linspace(-16.5,16.5,18):
  beam(m,'old_market_wood',[x,Y+7.35,-9.25],[x,Y+7.35,-3.76],.16,.26)
 for z in np.linspace(-9.35,-3.78,21):
  m.box('old_market_wood',[-16.95,Y+7.39,z-.13],[16.95,Y+7.55,z+.12])
 m.box('quay_old_limestone',[-17.0,Y+7.62,-9.55],[17.0,Y+7.84,-3.82]);m.box('quay_pale_grout',[-17.15,Y+7.50,-4.10],[17.15,Y+7.66,-3.62]);m.box('quay_old_limestone',[-17.08,Y+7.72,-4.18],[17.08,Y+7.91,-3.50])
 # Opaque segmented awnings on the open work apron, weathered distinct canvas.
 for i,c in enumerate([-12,-4,4,12]):
  col=['canvas_crimson','canvas_petrol','canvas_ochre','canvas_crimson'][i].replace(' ','')
  for x in [c-3.6,c+3.6]:
   m.rod('blackened_iron',[x,Y,-.20],[x,Y+3.04,-.20],.115,8)
   beam(m,'old_market_wood',[x,Y+3.00,-.20],[x,Y+3.54,-3.8],.16,.17)
  # cloth drapes across width with a continuous real thin closed panel.
  for q in range(8):
   x0=c-3.58+q*.895;x1=x0+.895;z=np.linspace(-3.8,.05,8);y=Y+3.53-.52*(z+3.8)/3.85-.19*np.sin(np.pi*(z+3.8)/3.85)
   A=[[x0,yy,zz]for yy,zz in zip(y,z)];B=[[x1,yy,zz]for yy,zz in zip(y,z)];panel_strip(m,col if q%4!=3 else'canvas_worn_cream',A+B,thick=.038)
  beam(m,'old_market_wood',[c-3.65,Y+3.02,.08],[c+3.65,Y+3.02,.08],.135,.17)
 # Integrated large waterfront work/net-handling rails. Actual sparse crossed mesh fibers, not alpha images.
 for k,c in enumerate([-12.0,0,12.0]):
  a,b=c-3.05,c+3.05;z=7.30;lo=Y+.42;hi=Y+3.28
  for x in [a,b]:
   m.box('quay_green_watermark',[x-.28,Y,z-.33],[x+.28,Y+.28,z+.33]);m.rod('old_market_wood',[x,Y+.23,z],[x,hi+.22,z],.12,10)
  for y in [lo,hi]:beam(m,'oiled_market_coping',[a,y,z],[b,y,z],.10,.12)
  h=hi-lo;w=b-a;step=.52;N=math.ceil((w+h)/step)
  for direction in [-1,1]:
   for i in range(-math.ceil(h/step),math.ceil(w/step)+1):
    xo=a+i*step
    # x = xo + direction*(y-lo), crop analytically to actual frame.
    ya,yb=lo,hi
    if direction==1:ya=max(ya,lo+a-xo);yb=min(yb,lo+b-xo)
    else:ya=max(ya,lo+xo-b);yb=min(yb,lo+xo-a)
    if yb-ya>.035:m.rod('net_sunbleached_fibre'if k%2==0 else'net_tarred_fibre',[xo+direction*(ya-lo),ya,z+direction*.018],[xo+direction*(yb-lo),yb,z+direction*.018],.018,5)
 # Low dock edge with clear interval stairs and no blocking outer guard.
 for x in [-15,-7.5,7.5,15]:
  beam(m,'old_market_wood',[x,st-.08,12.62],[x,st+1.25,12.62],.24,.27)
 return m

def pipe_shell(m,ma,path,r,inner=None,n=16):
 # Genuine closed annular material shell with OPEN internal bore at both ends.
 n=max(10,math.ceil(n*.70));P=np.array(path,float);inner=inner or r*.72;assert len(P)>=2 and r>inner>0.0
 dirs=[]
 for i,p in enumerate(P):
  if not i:d=P[1]-p
  elif i==len(P)-1:d=p-P[i-1]
  else:d=norm(P[i]-P[i-1])+norm(P[i+1]-P[i])
  dirs.append(norm(d))
 O=[];I=[]
 for p,d in zip(P,dirs):
  ref=np.array([0,0,1.0]);ref=np.array([0,1.,0])if abs(d@ref)>.96 else ref
  u=norm(np.cross(d,ref));v=norm(np.cross(d,u));points=[math.cos(2*math.pi*k/n)*u+math.sin(2*math.pi*k/n)*v for k in range(n)]
  O.append([p+r*q for q in points]);I.append([p+inner*q for q in points])
 for idx in range(len(P)-1):
  for k in range(n):
   j=(k+1)%n;g=(O[idx][k]+O[idx][j]+O[idx+1][j]+O[idx+1][k])*.25-(P[idx]+P[idx+1])*.5
   m.quad(ma,O[idx][k],O[idx][j],O[idx+1][j],O[idx+1][k],g)
   m.quad(ma,I[idx][k],I[idx][j],I[idx+1][j],I[idx+1][k],-g)
 for k in range(n):
  j=(k+1)%n
  m.quad(ma,O[0][k],I[0][k],I[0][j],O[0][j],-dirs[0]);m.quad(ma,O[-1][k],I[-1][k],I[-1][j],O[-1][j],dirs[-1])

def round_flange(m,p,d,r,inner,ma='pipe_old_metal',n=16):
 p=np.array(p,float);d=norm(d);pipe_shell(m,ma,[p-d*.13,p+d*.13],r*1.30,inner,n)
 ref=np.array([0.,0,1])if abs(d[2])<.95 else np.array([0.,1,0]);u=norm(np.cross(d,ref));v=norm(np.cross(d,u))
 for k in range(6):
  a=2*math.pi*k/6;bolt(m,p+d*.15+r*1.18*(math.cos(a)*u+math.sin(a)*v),d,max(.05,r*.11))

def knee_curve(cx,y,z,direction,R):
 # Smooth ninety-degree geometry with uniform-radius bend; no duplicate endpoints.
 # Starts downward at (cx,y,z), finishes horizontal moving direction at y-R.
 t=np.linspace(0,math.pi/2,9)
 return [[cx+direction*R*(1-math.cos(a)),y-R*math.sin(a),z]for a in t]

def pipe_drop_network():
 m=Mesh();X=13.4;H=30.6
 # Massive old masonry side anchors and broad riveted iron carrier structure, spans real open gorge/service volume.
 for x in [-X,X]:
  m.box('gorge_wet_dark',[x-1.38,-.22,-2.65],[x+1.38,1.65,2.65]);m.box('gorge_stained_masonry',[x-1.05,1.62,-2.20],[x+1.05,H+1.24,2.20])
  for y in [7.5,15.1,22.4,H]:m.box('quay_old_limestone',[x-1.27,y-.37,-2.40],[x+1.27,y+.05,2.40])
 for y in [9.,18.0,28.9]:
  for z in [-1.75,1.75]:
   beam(m,'dark_steel',[-X+.8,y,z],[X-.8,y,z],.38,.56)
   for x in [-X+.8,X-.8]:beam(m,'gorge_rust_seam',[x,y-2.2,z],[x-math.copysign(2.0,x),y,z],.28,.32)
  for x in np.linspace(-12.35,12.35,8):
   beam(m,'painted_iron_teal',[x,y,-1.75],[x,y,1.75],.26,.33)
   for z in [-1.76,1.76]:
    for dx in [-.13,.13]:bolt(m,[x+dx,y+.30,z],[0,1,0],.09)
 # Six industrial downruns occupy separate lines with true open ends or wide sweep bends.
 pipes=[
  (-10.1,-.72,.68,2.25,'pipe_oxide_iron',None),
  (-6.7,.61,.48,8.1,'pipe_painted_verde',None),
  (-3.8,-.78,.79,4.5,'pipe_aged_grey',1),
  (3.5,.68,.56,6.0,'pipe_oxide_iron',-1),
  (7.1,-.71,.70,1.9,'pipe_painted_verde',None),
  (10.15,.68,.43,11.0,'pipe_old_metal',None)]
 for i,(x,z,r,end,col,turn) in enumerate(pipes):
  bore=r*.69;top=H+1.2
  if turn is None:path=[[x,top,z],[x,end,z]]
  else:
   R=1.80 if i==2 else 1.35
   path=[[x,top,z]]+knee_curve(x,end+R,z,turn,R)+[[x+turn*(R+1.40),end,z]]
  pipe_shell(m,col,path,r,bore,20)
  for y in np.arange(end+2.05,top-1.0,4.55):round_flange(m,[x,float(y),z],[0,1,0],r,bore,'pipe_old_metal',20)
  round_flange(m,path[0],[0,1,0],r,bore,'pipe_soot_dark',20)
  round_flange(m,path[-1],[0,1,0]if turn is None else[turn,0,0],r,bore,'gorge_rust_seam',20)
  # Visible connection collars and saddles fixed to carrier beams, never across another pipe bore.
  for y in [9.0,18.0,28.9]:
   if y<=end+1.9:continue
   c=[x,y+.18,z];round_flange(m,c,[0,1,0],r,bore,'dark_steel',20)
   for side in [-1,1]:
    q=[x+side*(r*1.18),y+.18,z];p=[x+side*(r+1.04),y+.1,math.copysign(1.75,z)]
    beam(m,'painted_iron_teal',q,p,.14,.17)
 # High auxiliary cross-runs in their own rear plane, no intersection with six downrun pipe bores.
 for j,(y,z,r,col) in enumerate([(13.4,3.45,.37,'pipe_oxide_iron'),(20.9,3.6,.52,'pipe_painted_verde'),(25.3,-3.6,.39,'pipe_aged_grey')]):
  p0=[-X-.32,y,z];p1=[X+.32,y,z];pipe_shell(m,col,[p0,p1],r,r*.65,16)
  for x in np.linspace(-12.0,12.0,6):
   round_flange(m,[x,y,z],[1,0,0],r,r*.65,'pipe_old_metal')
   beam(m,'dark_steel',[x,y,z-math.copysign(r*.93,z)],[x,y,math.copysign(1.75,z)],.12,.16)
 return m

def contoured_screen():
 m=Mesh();Y=.48;X=12.9;base=21.7;height=6.6;door=1.56;doorH=3.25
 top=lambda x:base+height*math.sqrt(max(0,1-(x/X)**2))
 # Closed independent concrete foundation split for genuine service pass-through.
 for a,b in [(-X-.4,-door),(door,X+.4)]:
  m.box('gorge_wet_dark',[a,Y-.48,-.85],[b,Y+.37,.82]);m.box('gorge_stained_masonry',[a,Y+.34,-.85],[b,Y+1.42,.79])
 deck_rect(m,'quay_old_limestone',0,0,Y,2*(X+.38),3.8,.44)
 # Single profiled wall substrate, with exact clear central doorway. Every column joins, genuinely closed faces.
 N=48;grid=sorted(set(list(np.linspace(-X,X,N+1))+[-door,door]))
 # Horizontal lower step profile splits at both portals; intentional aperture stays open.
 for x0,x1 in zip(grid[:-1],grid[1:]):
  ylo=Y+doorH if x0>=-door-1e-9 and x1<=door+1e-9 else Y+.95
  y0,y1=top(x0),top(x1);poly=[[x0,ylo],[x1,ylo],[x1,y1],[x0,y0]]
  # closed plate behind sheet face, slightly recessed so no coplanar overlap with metal patch skin.
  extruded_polygon(m,'pipe_soot_dark',poly,-.13,.27)
 # Individual solid corrugated sheets following arch contour, vertical seam overlaps visually.
 # Color families are correlated into broad aged swaths rather than a high-frequency random checker.
 columns=sorted(set(list(np.linspace(-X,X,14))+[-door,door]));rng=np.random.default_rng(32123)
 for j,(a,b) in enumerate(zip(columns[:-1],columns[1:])):
  low=Y+doorH+.02 if a>=-door-1e-9 and b<=door+1e-9 else Y+1.07
  n=max(5,math.ceil((b-a)/.19));xs=np.linspace(a,b,n+1)
  # Continuous corrugation across entire wall, actual geometry, no fake stripe-only normal.
  zf=-.39+.047*np.cos((xs+X)*2*math.pi/.49)
  breaks=list(np.arange(low,base-1.2,4.22));breaks.append(base-1.12);breaks=sorted(set(breaks))
  for i,y0 in enumerate(breaks):
   hi=breaks[i+1]+.05 if i+1<len(breaks)else math.inf
   low0=y0-(.02 if i else 0);ys=np.minimum([top(x)-.045 for x in xs],hi)
   # Top arch contour occurs only in the top stock plate strip; skip degenerate triangles.
   assert np.all(ys>low0)
   group=int((a+X)//4.4);ma=('sheet_rust_red'if group in [0,1,4]else'sheet_aged_copper'if group in [2,3]else'sheet_weathered_ochre')
   if (i+j)%11==0:ma='sheet_worn_zinc'
   elif i==0:ma='sheet_dark_teal'if group in [2,3]else'sheet_rust_red'
   # Front and rear surfaces, sides and lower/top cap; each panel closed while continuous backing holds true screen solidity.
   A=np.array([[x,low0,z]for x,z in zip(xs,zf)]);B=np.array([[x,y,z]for x,y,z in zip(xs,ys,zf)]);dz=np.array([0,0,.07])
   # keep overlapping row faces separated by real offsets rather than exact same plane.
   shift=np.array([0,0,-i*.013]);A+=shift;B+=shift
   for k in range(n):
    m.quad(ma,A[k],A[k+1],B[k+1],B[k],[0,0,-1]);m.quad(ma,A[k]+dz,B[k]+dz,B[k+1]+dz,A[k+1]+dz,[0,0,1])
    m.quad(ma,A[k],A[k]+dz,A[k+1]+dz,A[k+1],[0,-1,0]);m.quad(ma,B[k],B[k+1],B[k+1]+dz,B[k]+dz,[0,1,0])
   for k,g in [(0,[-1,0,0]),(n,[1,0,0])]:m.quad(ma,A[k],B[k],B[k]+dz,A[k]+dz,g)
 # Exposed oxide-red front ribs and real attachment channels, no false windows.
 for x in [-12.75,-8.50,-4.25,4.25,8.5,12.75]:
  y0=Y+1.05;y1=top(x)-.12
  m.box('gorge_rust_seam',[x-.09,y0,-.59],[x+.09,y1,-.44])
  for yy in np.arange(y0+.6,y1-.20,3.6):
   for dx in [-.035,.035]:bolt(m,[x+dx,yy,-.60],[0,0,-1],.046)
 for y in [Y+4.1,Y+10.6,Y+17.1,Y+21.0]:
  beam(m,'gorge_rust_seam',[-X+.05,y,-.56],[X-.05,y,-.56],.14,.18)
 # Clear maintenance portal frame exactly bounds genuine doorway sides and overhead.
 for x in [-door-.14,door+.14]:
  m.box('pipe_old_metal',[x-.12,Y,-.76],[x+.12,Y+doorH+.14,.52])
 beam(m,'pipe_old_metal',[-door-.24,Y+doorH+.18,-.56],[door+.24,Y+doorH+.18,-.56],.24,.32)
 # Independent rear load frame: broad weathered trusses and buttress supports.
 for x in [-12.35,-8.25,-4.13,4.13,8.25,12.35]:
  m.box('dark_steel',[x-.26,Y+.1,.37],[x+.26,top(x)-.08,.82])
  for y in [Y+4.2,Y+11.0,Y+17.8]:
   beam(m,'dark_steel',[x,y,.62],[x,y-4.0,3.4],.24,.33)
 for y in [Y+4.2,Y+10.7,Y+17.2]:
  beam(m,'painted_iron_teal',[-12.45,y,.66],[12.45,y,.66],.27,.40)
  for a,b in [(-12.35,-8.25),(-8.25,-4.13),(4.13,8.25),(8.25,12.35)]:
   if y>Y+16.9:continue
   beam(m,'painted_iron_teal',[a,y,.72],[b,y+6.5,.72],.15,.21)
   beam(m,'painted_iron_teal',[b,y,.79],[a,y+6.5,.79],.15,.21)
 # The original generic short rear knees now terminate on a real secondary
 # structural frame at the true brace-end plane, not suspended in open space.
 # Rear upright columns occupy only the two dense exterior banks, outside the service portal.
 rear=[-12.35,-8.25,-4.13,4.13,8.25,12.35]
 for x in rear:
  footing(m,'gorge_wet_dark',x,3.40,1.34,1.72,Y-.40,Y+.31,.82)
  m.box('dark_steel',[x-.21,Y+.30,3.18],[x+.21,Y+14.26,3.62])
  m.box('gorge_rust_seam',[x-.25,Y+14.17,3.12],[x+.25,Y+14.38,3.68])
 for bank in [rear[:3],rear[3:]]:
  for y in [Y+.32,Y+7.0,Y+13.8]:
   beam(m,'painted_iron_teal',[bank[0],y,3.40],[bank[-1],y,3.40],.22,.28)
  for a,b in zip(bank[:-1],bank[1:]):
   for y0,y1 in [(Y+.32,Y+7.0),(Y+7.0,Y+13.8)]:
    beam(m,'dark_steel',[a,y0,3.39],[b,y1,3.39],.13,.20)
    beam(m,'dark_steel',[b,y0,3.41],[a,y1,3.41],.13,.20)
 # Continuous profiled contour edge thin metal frame using actual arc outline.
 A=[np.array([x,top(x),-.48])for x in np.linspace(-X,X,41)]
 for a,b in zip(A[:-1],A[1:]):beam(m,'pipe_old_metal',a,b,.135,.18)
 return m

if __name__=='__main__':
 models=[('radial-tiled-ring-market-divider-sector',market_sector),('covered-porters-cargo-bridge',covered_bridge),('flood-stained-working-quay-vault-apron',quay_apron),('gorge-mouth-industrial-pipe-drop-network',pipe_drop_network),('arch-contoured-corrugated-end-screen',contoured_screen)];out=[]
 for name,f in models:
  row=f().export(name+'-far-lod');out.append(row);print(row,flush=True)
 M={'scope':'Five lower-detail standalone generic FAR variants of existing independent civil art families, no new distinct families. Standard closed embedded PBR GLBs; true visual openings and static architectural detail. No source-game data, source geometry, exact fit, placement, mechanical/structural/hydraulic simulation or game integration.','distinctDesignFamilies':0,'variantFamilies':len(out),'triangles':sum(x['triangles']for x in out),'bytes':sum(x['bytes']for x in out),'models':out};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independent source-neutral periodic seeded textures, exact repeated tile edge check.','materials':QA},indent=2)+'\n')
