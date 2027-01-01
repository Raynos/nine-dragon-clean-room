"""Five independently authored civic textile, kite, ice and covered transfer architecture families.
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

def radial_dye_court():
 m=Mesh();R=12.5;outer=10.5;ri=5.5;ro=6.6;W=10.25
 # Continuous whole court base, open aisle around an actual raised hollow dye bath.
 plinth_disc(m,'weathered_sandstone',R,DATUM,.12)
 ash_ring(m,'dyed_terracotta',ri,ro,.12,2.05,72)
 ash_ring(m,'dyed_wet_green',ri-.12,ro+.12,2.05,2.27,72)
 plinth_disc(m,'dyed_liquid_indigo',ri-.055,.12,1.36)
 # Monumental bonded wet mineral rim bands and vertical brick piers, not painted fake openings.
 for k in range(18):
  t=2*math.pi*k/18
  a,b=t-.073,t+.073
  ash_ring(m,'charred_brick',ro-.03,ro+.32,.12,1.65,3,start=a,end=b)
 for r,y in [(ro+.31,.25),(ro+.20,1.68),(ro+.05,1.96)]:ash_ring(m,'ochre_sandstone',r-.10,r+.08,y,y+.16,72)
 # Central mast and great structural radial drying crown, elevated cloth with open human-sized aisle.
 m.rod('dyed_stained_copper',[0,.12,0],[0,13.1,0],.57,20,.42)
 m.rod('masonry_old',[0,.12,0],[0,2.9,0],1.0,24,.68)
 m.rod('warm_bolts',[0,12.28,0],[0,13.0,0],.98,24,.65)
 ash_ring(m,'trestle_darkwood',8.72,9.17,11.92,12.40,72)
 ash_ring(m,'dyed_stained_copper',8.90,9.17,12.40,12.58,72)
 for k in range(8):
  t=2*math.pi*k/8
  x,z=outer*math.cos(t),outer*math.sin(t)
  footing(m,'masonry_old',x,z,1.25,1.35,DATUM,.75,.79)
  m.rod('trestle_timber' if 'trestle_timber' in MAT else 'trestle_darkwood',[x,.56,z],[x,11.53,z],.31,12,.26)
  beam(m,'trestle_wood',[x,10.60,z],polar(8.93,t,12.10),.44,.48)
  m.rod('dyed_stained_copper',[x,10.55,z],polar(8.93,t,11.98),.105,8)
 for k in range(16):
  t=2*math.pi*k/16
  beam(m,'trestle_wood',[0,12.4,0],polar(8.95,t,12.2),.40,.32)
  m.rod('dyed_stained_copper',[0,13.02,0],polar(8.95,t,12.4),.080,8)
 # Large colorful folded textile curtains hung IN the radial rim, with their top physically intersecting rails.
 pal=['dyed_madder','dyed_saffron','dyed_indigo','dyed_leaf','dyed_cream','dyed_magenta','dyed_indigo','dyed_madder']
 for k in range(16):
  t=2*math.pi*(k+.5)/16;rad=np.array([math.cos(t),0,math.sin(t)]);tan=np.array([-math.sin(t),0,math.cos(t)])
  h=5.25+1.00*math.sin(k*2.37)
  c=np.array(polar(8.89,t,12.0))
  arr=[]
  for v in np.linspace(0,1,13):
   row=[]
   for u in np.linspace(-1,1,17):
    yy=12.05-v*h-.19*(1-u*u)*math.sin(math.pi*v)
    wob=(.10+.22*v)*math.sin(u*math.pi*3.2+k*.45+v*.6)+.3*v*v*math.sin(k*1.2)
    p=c+tan*(u*1.40*(1-.09*v))+rad*wob;p[1]=yy;row.append(p)
   arr.append(row)
  closed_grid(m,pal[k%len(pal)],arr,-rad*.055,rad)
  m.rod('trestle_darkwood',c-tan*1.49+[0,.08,0],c+tan*1.49+[0,.08,0],.075,10)
 # Four real external work-steps to raised rim and low stone apron benches.
 for k in range(4):
  t=math.pi/4+k*math.pi/2
  for j in range(4):
   a=polar(8.0-j*.34,t,.12+(j+1)*.535);b=polar(7.64-j*.34,t,.12+(j+1)*.535);oriented_plate(m,'ochre_sandstone',a,b,1.65,(j+1)*.535)
 return m

def kite_frame(m,c,w,h,color,turn=0,style=0):
 # Original independent folded diamond/octagonal paper geometry on a real frame.
 c=np.array(c,float);u=np.array([math.cos(turn),0,math.sin(turn)]);v=np.array([0,1,0]);n=norm(np.cross(u,v))
 points=[c+v*h*.56,c+u*w*.26+v*h*.28,c+u*w*.50,c+u*w*.24-v*h*.23,c-v*h*.51,c-u*w*.24-v*h*.23,c-u*w*.50,c-u*w*.26+v*h*.28] if style%2 else [c+v*h*.56,c+u*w*.50,c-v*h*.51,c-u*w*.50]
 # True nonplanar paper panels, seam closed and no alpha texture.
 hub=c+n*.18
 for i,a in enumerate(points):
  b=points[(i+1)%len(points)];poly=[hub,a,b];band_poly(m,color if i%3 else 'kite_rice_paper',poly,-n*.045)
  m.rod('span_bamboo_honey',a,b,.045,8)
 for i in range(0,len(points),2):m.rod('span_bamboo_dark',hub,points[i],.035,8)
 if style%2==0:
  tail=points[len(points)//2]
  for i in range(7):
   p=tail-v*(.25+i*.27)+u*(.14*math.sin(i*.8));q=tail-v*(.46+i*.27)+u*(.14*math.sin((i+1)*.8))
   m.rod('span_bamboo_dark',tail if i==0 else last,p,.020,6)
   m.rod('span_bamboo_dark',p,q,.020,6);last=q
   band_poly(m,color,[p-u*.15,p+u*.15,q],-n*.026)

def fabrication_hall():
 m=Mesh();X=13.7;Z=9.4;Y=8.75
 deck_rect(m,'weathered_sandstone',0,0,.12,2*X+1.2,2*Z+1.2,.42)
 # Open colonnade, clear central street, attached eaves and raised lantern ridge.
 for x in [-12.2,-7.3,-2.4,2.4,7.3,12.2]:
  for z in [-7.9,7.9]:
   footing(m,'masonry_old',x,z,1.12,1.12,DATUM,.66,.82)
   m.box('kite_pillar_red',[x-.29,.5,z-.29],[x+.29,Y-.14,z+.29])
   for yy in [.94,Y-1.4,Y-.32]:m.box('kite_black_wood',[x-.35,yy-.12,z-.35],[x+.35,yy+.12,z+.35])
   beam(m,'kite_pillar_red',[x,Y-1.7,z],[x,Y-.20,z-math.copysign(1.65,z)],.25,.34)
   beam(m,'span_bamboo_honey',[x,Y-.20,z],[x+1.55,Y-.20,z],.17,.25)
 for z in [-8.0,8.0]:beam(m,'kite_black_wood',[-13.5,Y-.12,z],[13.5,Y-.12,z],.37,.48)
 for x in [-12.2,-7.3,-2.4,2.4,7.3,12.2]:
  beam(m,'kite_black_wood',[x,Y, -9.4],[x,Y,9.4],.35,.48)
  for side in [-1,1]:
   beam(m,'kite_pillar_red',[x,Y+.12,side*9.5],[x,Y+3.45,0],.27,.42)
   beam(m,'span_bamboo_honey',[x,Y+.2,side*4.4],[x,Y+2.30,side*4.4],.19,.26)
 # Corrugated tile roof kept visually dominant with asymmetrical rich pigment panels.
 for side in [-1,1]:
  arr=[]
  for z in np.linspace(0,side*10.3,31):
   arr.append([[x,Y+3.55-3.15*(abs(z)/10.3)**.84+.055*math.cos((x+14)*math.pi*2/.52),z]for x in np.linspace(-14.1,14.1,76)])
  # strip orientation expects row progression positive z; reverse for negative.
  strip(m,'kite_roof_green'if side<0 else'kite_roof_ochre',arr if side>0 else arr[::-1],.15)
  for x in np.linspace(-13.8,13.8,19):beam(m,'kite_pillar_red',[x,Y+.43,side*10.25],[x,Y+3.52,0],.08,.12)
 beam(m,'kite_black_wood',[-14.3,Y+3.62,0],[14.3,Y+3.62,0],.26,.48)
 # Continuous cross-house suspension beams, attached to six actual transverse tie beams.
 for z in [-5.52,4.55]:beam(m,'kite_black_wood',[-12.2,Y-.11,z],[12.2,Y-.11,z],.19,.25)
 # Giant suspended paper art, each genuinely distinct material/framing; lower clearance >2m.
 palette=['kite_teal_paper','kite_yellow_paper','kite_red_paper','kite_indigo_paper','kite_rose_paper']
 for i,x in enumerate([-10.2,-5.1,0,5.1,10.2]):
  h=3.5+.36*(i%2);c=[x,5.05,-5.52];kite_frame(m,c,4.15,h,palette[i],.08*(-1)**i,i%2)
  m.rod('span_bamboo_dark',[x,5.05+h*.56,-5.52],[x,Y-.13,-5.52],.026,8)
 for i,x in enumerate([-9.7,-3.3,3.3,9.7]):
  h=3.1;c=[x,5.85,4.55];kite_frame(m,c,3.8,h,palette[(i+2)%len(palette)],-.22,i%2)
  m.rod('span_bamboo_dark',[x,5.85+h*.56,4.55],[x,Y-.10,4.55],.026,8)
 # Two long work benches and assembly stock shelves fixed outside open axis.
 for x in [-10.2,-3.3,3.3,10.2]:
  for z in [-3.2,3.2]:
   deck_rect(m,'trestle_wood',x,z,1.15,4.5,1.30,.14)
   for xx in [x-1.87,x+1.87]:
    for zz in [z-.45,z+.45]:m.box('kite_black_wood',[xx-.14,.12,zz-.14],[xx+.14,1.06,zz+.14])
   for j in range(3):beam(m,'span_bamboo_honey',[x-1.8,1.18+j*.09,z-.36],[x+1.7,1.18+j*.09,z+.36],.045,.055)
 return m

def flying_deck():
 m=Mesh();X=11.8;Z=8.5;Y=6.4
 # Long open projecting court, cantilever legs, real stair connection, open launch crest.
 for x in [-10.6,-5.4,0.0,5.4,10.6]:
  for z in [-6.4,1.0]:
   footing(m,'masonry_old',x,z,1.48,1.60,DATUM,.75,.76)
   m.box('kite_pillar_red',[x-.26,.62,z-.31],[x+.26,Y-.43,z+.31])
   beam(m,'kite_black_wood',[x,Y-3.6,z],[x,Y-.45,z+3.8],.40,.51)
   beam(m,'kite_pillar_red',[x,Y-.51,-7.9],[x,Y-.51,8.5],.36,.58)
   if z<0:beam(m,'kite_black_wood',[x,1.25,z],[x,Y-.70,z+7.5],.31,.39)
 for z in [-7.95,-3.5,1.6,5.1,8.39]:beam(m,'kite_black_wood',[-X,Y-.35,z],[X,Y-.35,z],.39,.47)
 for i in range(48):
  x0=-X+i*(2*X/48);m.box('trestle_wood'if i%5 else'wood_pale_worn',[x0,Y-.23,-8.1],[x0+2*X/48-.012,Y,8.6])
 # Three ascending lateral drying gallery floors, open center launch width unblocked.
 for i in range(3):
  y=Y+.65+i*.65;z=3.0+i*1.65
  for side in [-1,1]:
   x=side*8.6;deck_rect(m,'trestle_wood',x,z,y,5.5,1.55,.25)
   for xx in [x-2.45,x+2.45]:
    for zz in [z-.62,z+.62]:m.box('kite_pillar_red',[xx-.14,Y-.13,zz-.14],[xx+.14,y-.17,zz+.14])
   for zz in [z+.55]:
    for xx in [x-2.40,x,x+2.4]:m.rod('span_bamboo_honey',[xx,y,zz],[xx,y+2.65,zz],.075,8)
    beam(m,'span_bamboo_honey',[x-2.5,y+2.63,zz],[x+2.5,y+2.63,zz],.10,.12)
    for k in range(3):
     cc=[x-1.65+k*1.65,y+1.54,zz+.03];kite_frame(m,cc,1.38,1.75,['kite_rice_paper','kite_yellow_paper','kite_teal_paper'][(k+i)%3],0,1)
     m.rod('span_bamboo_dark',[cc[0],cc[1]+.95,cc[2]],[cc[0],y+2.63,zz],.018,8)
 for side in [-1,1]:
  edge_rail(m,[[side*(X-.04),Y,z]for z in np.linspace(-7.9,8.55,10)],'kite_black_wood',1.08)
 edge_rail(m,[[x,Y,-8.03]for x in np.linspace(-X,X,18)],'kite_black_wood',1.08)
 # Low open safety parapet at projection edge; middle is clear launching lip behind this continuous guard.
 edge_rail(m,[[x,Y,8.55]for x in np.linspace(-X,X,15)],'kite_black_wood',1.08)
 # Genuine side stair from shared ground; landings separate from original source, independently dimensioned.
 stair_linear(m,[-14.3,.12,-7.4],[-14.3,Y,7.6],2.38,34,'wood',True)
 deck_rect(m,'masonry_old',-14.3,-7.78,.12,2.55,.8,.42)
 deck_rect(m,'trestle_wood',-12.47,7.65,Y,3.42,2.0,.31)
 for z in [-3.5,.8,5.6]:
  y=.12+(z+7.4)/15*(Y-.12)
  for x in [-15.23,-13.37]:
   footing(m,'masonry_old',x,z,.72,.80,DATUM,.41,.8)
   beam(m,'kite_black_wood',[x,.35,z],[x,y-.18,z],.22,.26)
 return m
def koi_sculpture(m):
 # An original arched leaping carp: curved analytic body spine, real fins and layered sculpted scales.
 rng=np.random.default_rng(71)
 n=80;sections=36
 # Nose at x=-4.3,y=9.2, descending body twisting toward right-side tail.
 def center(t):
  return np.array([-4.55+9.3*t,10.15+1.6*math.sin(math.pi*t)-4.55*t**1.52,.30+.54*math.sin(math.pi*1.7*t)])
 def axes(t):
  d=norm(center(min(1,t+.001))-center(max(0,t-.001)));s=norm(np.cross(d,[0,0,1]));v=norm(np.cross(s,d));return d,s,v
 def radii(t):
  width=.57+1.22*math.sin(math.pi*t)**.74;depth=.47+1.10*math.sin(math.pi*t)**.86
  factor=1-.58*max(0,(t-.69)/.31);return width*factor,depth*factor
 def point(t,a,extra=0):
  d,s,v=axes(t);r1,r2=radii(t);return center(t)+s*((r1+extra)*math.cos(a))+v*((r2+extra)*math.sin(a))
 rings=[[point(t,a) for a in np.linspace(0,2*math.pi,n,endpoint=False)] for t in np.linspace(0,1,sections+1)]
 for j in range(sections):
  t=(j+.5)/sections
  for i in range(n):
   k=(i+1)%n;A,B,C,D=rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i];g=(A+B+C+D)/4-center(t);a=2*math.pi*(i+.5)/n
   col='ice_blue_solid' if math.sin(a)<.05 else 'ice_frost'
   if .21<t<.79 and math.sin(a)<-.45 and math.sin(10*t+2*a)>.72:col='ice_coral_reflection'
   m.quad(col,A,B,C,D,g)
 for i in range(n):
  k=(i+1)%n;m.tri('ice_frost',center(0),rings[0][i],rings[0][k],-axes(0)[0]);m.tri('ice_deep_teal',center(1),rings[-1][k],rings[-1][i],axes(1)[0])
 # Real low relief overlapping-scale facets on visible flanks: broad clusters, ornamental sculpture.
 for j,t in enumerate(np.linspace(.15,.84,17)):
  for side in [-1,1]:
   for k,a0 in enumerate(np.linspace(.60,2.50,10)):
    a=side*a0+.043*(j%2)
    p=point(t,a,.027);d,s,v=axes(t);normal=norm(p-center(t));tangent=norm(np.cross(normal,d));L=.21;W=.20
    shape=[p-d*L,p+d*.08+tangent*W,p+d*L,p+d*.08-tangent*W]
    # convex four-sided raised frosted piece; closes under own offset.
    band_poly(m,'ice_frost'if (j+k)%5 else 'ice_blue_solid',shape,-normal*.05)
 # Long sculpted dorsal fin blade, pectoral fins broad shape and forked tail, visible true thickness.
 for a,b in [(.28,.69)]:
  pts=[point(a,0,.04),point(a+.07,0,.05)+[0,1.1,0],point(.43,0,.05)+[0,1.65,0],point(.56,0,.05)+[0,1.22,0],point(b,0,.04)]
  ctr=np.mean(pts,axis=0)
  for i in range(1,len(pts)-1):band_poly(m,'ice_deep_teal',[pts[0],pts[i],pts[i+1]],[0,0,.13])
 for s in [-1,1]:
  p=point(.26,s*math.pi/2,.03);d,_,_=axes(.25)
  # Convex sculpted inclined pectoral fin four rays attached at body shoulder.
  poly=[p,p+[.60,-.30,s*.68],p+[1.72,-1.40,s*2.05],p+[2.40,-.45,s*1.33],p+[.67,.30,s*.24]]
  for i in range(1,4):band_poly(m,'ice_blue_solid',[poly[0],poly[i],poly[i+1]],[0,.10,0])
  for q in poly[2:4]:m.rod('ice_frost',p,q,.052,8,.021)
  # Engraved eyes and gills, two true raised circles and a frost surround on each cheek.
  p=point(.065,s*math.pi/2,.04)+[.02,.13,0];m.sphere('ice_deep_teal',p,[.22,.215,.115],rng,14,7,.025);m.sphere('ice_frost',p+[-.04,.065,s*.073],[.085,.082,.047],rng,10,5,.025)
  # Recognizable carp barbels and sculpted cheek lip, attached to nose/cheek.
  lip=point(.012,s*1.24,.025);bar=[lip,lip+[-.32,-.19,s*.18],lip+[-.48,-.39,s*.37],lip+[-.36,-.72,s*.54]]
  for j in range(len(bar)-1):m.rod('ice_frost',bar[j],bar[j+1],.085-j*.018,9,.066-j*.018)
  for aa,bb in [(lip,lip+[-.16,-.13,s*.16]),(lip+[-.16,-.13,s*.16],lip+[-.02,-.30,s*.18])]:m.rod('ice_deep_teal',aa,bb,.040,8,.032)
  p0=point(.15,s*math.pi/2,.065);p1=point(.19,s*1.28,.07);p2=point(.16,s*.95,.07);m.rod('ice_deep_teal',p0,p1,.032,8);m.rod('ice_deep_teal',p1,p2,.032,8)
 root=center(1);a=root+[.9,.35,0]
 for sign in [-1,1]:
  P=[root,a,root+[2.35,sign*1.80,.16],root+[3.12,sign*2.3,.10],root+[2.12,sign*.29,-.02]]
  for i in range(1,4):band_poly(m,'ice_deep_teal'if i==2 else 'ice_blue_solid',[P[0],P[i],P[i+1]],[0,0,.12])
  for p in P[2:4]:m.rod('ice_frost',root,p,.047,8,.02)
 # Plinth attachment through actual sculpted cold splash columns beneath curved fish body.
 for t,w in [(.20,.72),(.43,.95),(.68,.78),(.87,.63)]:
  p=center(t);x,z=p[0],p[2];d,ss,v=axes(t);r1,r2=radii(t);inside=p-np.array([0,min(.50,r1*.35),0]);a=np.array([x,2.2,z]);b=inside
  # Broad irregular frozen wave swept from anchored island into actual body. A continuous core and faceted lobes, no floating straight poles.
  step=18;n=13;phase=3.7*t;centers=[];rings=[]
  for i in range(step+1):
   u=i/step;bow=math.sin(math.pi*u);c=a*(1-u)+b*u+np.array([.55*bow*math.sin(phase+u),0,1.02*bow*math.cos(phase+u)]);centers.append(c)
   rad=w*(1-.49*u)*(1+.16*math.sin(5*math.pi*u+phase)*bow)
   rings.append([c+np.array([rad*math.cos(aa)*(1+.18*math.sin(3*aa+phase)),0,rad*math.sin(aa)*(1+.13*math.cos(5*aa+phase))])for aa in np.linspace(0,2*math.pi,n,endpoint=False)])
  for i in range(step):
   for j in range(n):
    k=(j+1)%n;A,B,C,D=rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j];g=(np.array(A)+B+C+D)/4-(centers[i]+centers[i+1])/2;m.quad('ice_blue_solid'if (j%4) else'ice_frost',A,B,C,D,g)
  for j in range(n):
   k=(j+1)%n;m.tri('ice_frost',centers[0],rings[0][j],rings[0][k],[0,-1,0]);m.tri('ice_blue_solid',centers[-1],rings[-1][k],rings[-1][j],[0,1,0])
  for i in range(3):
   theta=i*2.094+x;d=np.array([math.cos(theta),0,math.sin(theta)]);base=a+d*w*.83;tip=a*(.28)+b*.72+d*w*.48+[0,-.24,0]
   mid=base*.53+tip*.47+d*.48;m.rod('ice_frost',base,mid,w*.27,9,w*.17);m.rod('ice_frost',mid,tip,w*.17,9,w*.05)
 # Original irregular crystal splash petals at base, broad silhouette with actual supporting roots.
 for k in range(8):
  aa=2*math.pi*k/8;r=2.5+.18*math.sin(k*2.4);d=np.array([math.cos(aa),0,math.sin(aa)]);base=d*r+[0,2.20,0];mid=d*(r+.18)+[0,2.90,0];tip=d*(r+.54)+[0,3.40+.65*math.sin(k*1.43)**2,0]
  m.rod('ice_blue_solid',base,mid,.38,7,.32);m.rod('ice_frost',mid,tip,.32,7,.045)
 return m

def winter_rink():
 m=Mesh();X=14.;Z=11.8
 # Whole freestanding winter court with actual open rink, polygon corner cuts, broad layered stone curb.
 deck_rect(m,'ice_engraved_dark',0,0,.12,2*X+.7,2*Z+.7,.42)
 def rinkbox(ma,x0,x1,z0,z1,y0,y1):m.box(ma,[x0,y0,z0],[x1,y1,z1])
 rinkbox('ice_glacial_lake',-12.15,12.15,-9.85,9.85,.12,.25)
 for s in [-1,1]:
  z0,z1=sorted([s*10.0,s*10.42]);rinkbox('ice_white_stone',-12.7,12.7,z0,z1,.12,.60)
  x0,x1=sorted([s*12.25,s*12.70]);rinkbox('ice_white_stone',x0,x1,-10.42,10.42,.12,.60)
  # Side seating and safety edge, center access gaps on near/front short runway.
  for x in [-9.3,-4.65,4.65,9.3]:
   zz=s*11.12;footing(m,'ice_engraved_dark',x,zz,2.62,.95,DATUM,.48,.86);deck_rect(m,'ice_white_stone',x,zz,.82,2.70,.75,.36)
 # Frost sculpture on actual layered central island set back; broad public skating circulation remains on sides/front.
 C=(0,3.40)
 plinth_disc(m,'ice_engraved_dark',5.75,DATUM,.60,72,C);plinth_disc(m,'ice_white_stone',5.10,.60,1.22,72,C);plinth_disc(m,'ice_deep_teal',4.60,1.22,1.86,72,C);plinth_disc(m,'ice_frost',4.15,1.86,2.30,72,C)
 S=koi_sculpture(Mesh())
 # Fish assembly scaled to fit own island while maintaining meaningful landmark silhouette.
 for ma,rows in S.parts.items():
  ar=np.asarray(rows,float);ar[:,:3]*=[.91,1,.94];ar[:,2]+=C[1];ar[:,3:6]=np.array([norm(q/[.91,1,.94])for q in ar[:,3:6]]);m.parts.setdefault(ma,[]).extend(ar.tolist())
 # Four fixed ice-inspired facet pylons make court recognizable from street; sit exactly on base.
 for x in [-12.0,12.0]:
  for z in [-9.4,9.4]:
   footing(m,'ice_engraved_dark',x,z,1.03,1.03,DATUM,.58,.80)
   m.rod('ice_blue_solid',[x,.53,z],[x,3.04,z],.39,6,.22)
   m.rod('ice_frost',[x,3.04,z],[x,3.55,z],.22,6,.025)
 return m

def comb_stop():
 m=Mesh();X=16.0;Z=9.3;Y=7.25
 # Large static covered transfer street, separate raised side platforms and open central lane.
 deck_rect(m,'stop_conc_gray',0,0,.12,2*X+.7,2*Z+.7,.42)
 for s in [-1,1]:
  z=s*6.25
  deck_rect(m,'weathered_sandstone',0,z,.94,31.8,5.36,.82)
  for j in range(6):
   x=-14.6+j*5.84
   footing(m,'masonry_old',x,z,1.26,1.25,DATUM,1.36,.78)
   m.box('stop_rib_steel',[x-.31,1.2,z-.31],[x+.31,Y+.1,z+.31])
   for yy in [1.42,5.60,Y-.20]:m.box('stop_ceramic_ochre',[x-.37,yy-.12,z-.37],[x+.37,yy+.12,z+.37])
   for zoff in [-2.8,2.8]:beam(m,'stop_rib_steel',[x,Y-1.75,z],[x,Y+.10,z+zoff],.25,.31)
  beam(m,'stop_rib_steel',[-X,Y,z],[X,Y,z],.39,.46)
  for x in [-12.7,0,12.7]:
   for j in range(4):
    a=[x,.12+(j+1)*.205,s*(3.25+(3-j)*.32)];b=[x,.12+(j+1)*.205,s*(3.25+(2-j)*.32)]
    # stairs rise toward actual platform edge from central lane.
    zz=s*(2.45+j*.30);m.box('ochre_sandstone',[x-1.15,.12,min(zz,zz+s*.34)],[x+1.15,.12+(j+1)*.205,max(zz,zz+s*.34)])
  # Bright continuous coping and market-side low stall counters off route.
  for j in range(5):
   x=-11.68+j*5.84
   deck_rect(m,'trestle_wood',x,s*8.12,2.12,4.5,.82,.26)
   for xx in [x-1.80,x+1.80]:m.box('kite_black_wood',[xx-.13,.94,s*8.12-.23],[xx+.13,1.95,s*8.12+.23])
   for k in range(3):deck_rect(m,'stop_ceramic_ochre',x-1.25+k*1.25,s*8.13,2.38,.76,.64,.27)
 # Each broad transverse comb roof tooth supported by own deep cross rib, separated by true daylight gaps.
 for i,x in enumerate(np.linspace(-14.6,14.6,6)):
  beam(m,'stop_rib_steel',[x,Y+.03,-8.85],[x,Y+.03,8.85],.40,.55)
  for side in [-1,1]:beam(m,'stop_rib_steel',[x,Y+.04,side*8.85],[x,Y+1.70,0],.28,.39)
  palette=['stop_roof_blue','stop_roof_sage','stop_roof_rust']
  arr=[]
  for z in np.linspace(-9.25,9.25,31):
   arr.append([[xx,Y+.45+1.45*(1-abs(z)/9.25)+.045*math.cos((xx-x)*2*math.pi/.47),z]for xx in np.linspace(x-2.3,x+2.3,31)])
  strip(m,palette[i%3],arr,.105)
  # True covered market shade behind each leading canopy roof edge, colored woven stripe alternation.
  for s in [-1,1]:
   x0=x-2.27;xx=x0
   for j in range(6):
    a=xx+j*.755;b=a+.75
    z0,z1=sorted([s*8.1,s*9.65]);cloth_bay(m,'stop_strip_cream'if (j+i)%2 else 'stop_strip_oxblood',a,b,z0,z1,5.08,.18,.08,nx=5,nz=5)
   beam(m,'stop_rib_steel',[x-2.32,5.09,s*9.52],[x+2.32,5.09,s*9.52],.10,.11)
   beam(m,'stop_rib_steel',[x-2.32,5.09,s*8.17],[x+2.32,5.09,s*8.17],.10,.11)
   # Full-depth steel bracket and diagonal gusset, real connection from the original standalone column to each awning.
   beam(m,'stop_rib_steel',[x,5.11,s*6.20],[x,5.08,s*9.52],.16,.24)
   beam(m,'stop_rib_steel',[x,4.18,s*6.25],[x,5.07,s*8.90],.13,.19)

   for dx in [-2.15,2.15]:beam(m,'stop_rib_steel',[x+dx,5.35,s*8.22],[x+dx,5.08,s*9.58],.10,.13)
 # Two elevated static rail-side stringers with open central gap: visual architecture, no railway game mechanics.
 for z in [-3.22,3.22]:
  beam(m,'stop_rib_steel',[-X,Y+1.98,z],[X,Y+1.98,z],.30,.37)
  for x in np.linspace(-14.6,14.6,6):beam(m,'stop_rib_steel',[x,Y+.05,z],[x,Y+1.94,z],.16,.21)
 return m

if __name__=='__main__':
 rows=[]
 for name,fn in [('radial-dyed-textile-wheel-and-brick-bath-court',radial_dye_court),('red-pillar-paper-kite-fabrication-hall',fabrication_hall),('projecting-kite-launch-deck-and-drying-terraces',flying_deck),('winter-rink-frost-carp-monument-court',winter_rink),('comb-roof-covered-market-transfer-stop',comb_stop)]:
  row=fn().export(name);rows.append(row);print(row,flush=True)
 M={'scope':'Five original generic large independent civic architecture assemblies in conventional local metres. No project source geometry, fit, identifiers or placement; static visual art only.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independently authored periodic PBR source-neutral texture fields.','materials':QA},indent=2)+'\n')
