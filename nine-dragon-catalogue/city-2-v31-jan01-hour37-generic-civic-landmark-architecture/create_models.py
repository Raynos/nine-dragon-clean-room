"""Five independently authored wind-bell, maritime, loft, industrial and amusement civic architecture families.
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

for a in [
 ('bell_brass_warm',[.72,.53,.22],'iron',.49,.79),('bell_bronze_deep',[.52,.39,.25],'iron',.59,.58),('bell_green_patina',[.31,.56,.43],'iron',.54,.62),('bell_ceramic_blue',[.25,.51,.65],'ceramic',.46,.02),('bell_ceramic_red',[.76,.29,.18],'ceramic',.46,.02),('bell_ceramic_jade',[.30,.63,.47],'ceramic',.45,.02),('bell_ceramic_amber',[.88,.59,.24],'ceramic',.44,.02),('bell_ceramic_cream',[.86,.79,.57],'ceramic',.48,.02),('bell_brick_base',[.54,.37,.23],'brick',.92,0),('bell_tile_jade',[.28,.48,.39],'glazed_tile',.64,0),('bell_red_lacquer',[.64,.24,.15],'wood',.85,0),
 ('key_maritime_iron',[.34,.39,.37],'iron',.65,.73),('key_yellow_brass',[.72,.50,.20],'iron',.58,.72),('key_oxidized_copper',[.39,.56,.40],'iron',.67,.65),('key_silver_old',[.66,.65,.56],'iron',.65,.70),('key_oxide_brass',[.57,.31,.18],'iron',.66,.67),('key_aged_shipwood',[.43,.30,.20],'wood',.91,0),('key_dark_oak',[.31,.24,.18],'wood',.92,0),('key_red_silk',[.69,.17,.13],'cloth',.91,0),('key_plaster_sand',[.65,.57,.43],'rainwall',.94,0),('key_roof_green',[.35,.47,.40],'corrugated',.74,.36),('key_shutter_teal',[.29,.46,.38],'wood',.90,0),('key_shutter_rust',[.64,.34,.21],'wood',.93,0),
 ('rope_loft_gold',[.61,.45,.29],'wood',.90,0),('rope_loft_teal',[.29,.45,.38],'wood',.92,0),('rope_loft_tin',[.36,.46,.48],'corrugated',.78,.38),('rope_loft_red',[.59,.30,.19],'wood',.94,0),('rope_loft_cream',[.72,.62,.46],'rainwall',.95,0),('rope_loft_dark',[.30,.26,.20],'wood',.93,0),('rope_loft_lashing',[.58,.47,.31],'cloth',.95,0),('rope_loft_stone',[.54,.48,.38],'rainwall',.95,0),('rope_loft_ochre',[.65,.49,.29],'glazed_tile',.75,0),
 ('firehall_oxide_red',[.56,.30,.20],'iron',.73,.68),('firehall_green_steel',[.31,.43,.38],'iron',.66,.68),('firehall_dull_brass',[.62,.48,.27],'iron',.67,.65),('firehall_redbrick',[.63,.35,.24],'brick',.94,0),('firehall_sootbrick',[.34,.27,.22],'brick',.95,0),('firehall_tan_cast',[.58,.52,.42],'shotcrete',.93,0),('firehall_grayroof',[.43,.48,.45],'corrugated',.78,.45),('firehall_clayroof',[.53,.34,.24],'corrugated',.80,.36),('firehall_ceramic_blue',[.26,.45,.50],'glazed_tile',.67,0),
 ('ride_cinnabar',[.74,.22,.14],'glazed_tile',.43,0),('ride_cream_gold',[.89,.75,.46],'ceramic',.43,0),('ride_teal',[.21,.47,.40],'ceramic',.39,0),('ride_blue',[.22,.40,.65],'ceramic',.45,0),('ride_gold',[.85,.61,.24],'iron',.46,.77),('ride_russet',[.66,.38,.23],'ceramic',.44,0),('ride_white',[.86,.84,.73],'ceramic',.40,0),('ride_black',[.16,.19,.18],'ceramic',.40,0),('ride_pink',[.76,.43,.49],'ceramic',.43,0),('ride_lapis',[.25,.31,.52],'ceramic',.46,0),('ride_wood_deck',[.66,.48,.30],'wood',.85,0),('ride_wood_dark',[.40,.28,.19],'wood',.88,0),('ride_roof_red',[.78,.25,.19],'cloth',.91,0),('ride_roof_cream',[.88,.76,.50],'cloth',.92,0),('ride_roof_teal',[.26,.54,.48],'cloth',.92,0),('ride_roof_blue',[.27,.45,.65],'cloth',.92,0)
]:material(*a)

def lathe_shell(m,ma,profile,x,z,n=48,band=None):
 # Closed annular profile, continuous actual shell. Profile in (local radius, world y), closed loop.
 P=np.array(profile,float);assert P[:,0].min()>0
 for j in range(len(P)):
  k=(j+1)%len(P);r0,y0=P[j];r1,y1=P[k];dr=r1-r0;dy=y1-y0
  # Outer profile goes upward: outward radial normal dy, vertical -dr. Inner goes downward.
  for i in range(n):
   a=2*math.pi*i/n;b=2*math.pi*((i+1)%n)/n;angle=2*math.pi*(i+.5)/n;g=[dy*math.cos(angle),-dr,dy*math.sin(angle)]
   m.quad(band[j]if band and j in band else ma,polar(r0,a,y0,(x,z)),polar(r0,b,y0,(x,z)),polar(r1,b,y1,(x,z)),polar(r1,a,y1,(x,z)),g)
def hollow_bell(m,x,z,y,r,h,ma,trim='bell_brass_warm'):
 # Thick actual hollow bronze / glazed enamel bell, open mouth, hanging eye.
 profile=[(r,y),(.86*r,y+.10*h),(.68*r,y+.27*h),(.62*r,y+.66*h),(.52*r,y+.84*h),(.33*r,y+.96*h),(.19*r,y+h),(.19*r,y+.86*h),(.30*r,y+.81*h),(.44*r,y+.72*h),(.52*r,y+.61*h),(.57*r,y+.27*h),(.72*r,y+.11*h),(.86*r,y)]
 n=38 if r>.9 else 22;lathe_shell(m,ma,profile,x,z,n,{0:trim,1:trim,12:trim,13:trim})
 # Top cap encloses central attachment without filling bottom opening.
 m.rod(ma,[x,y+.85*h,z],[x,y+h,z],.192*r,n,.193*r)
 m.rod(trim,[x,y+.96*h,z],[x,y+h+.18*r,z],.11*r,12)
 m.rod('bell_bronze_deep',[x,y+.88*h,z],[x,y-.08*r,z],.068*r,10)
 m.sphere(trim,[x,y+.06*h,z],[.16*r,.16*r,.16*r],np.random.default_rng(17),12,7,.02)
def wind_bell_court():
 m=Mesh();R=13.5
 plinth_disc(m,'weathered_sandstone',R,DATUM,.12,80)
 ash_ring(m,'bell_brick_base',10.35,12.80,.12,.54,36,start=math.pi*.04,end=math.pi*.96)
 ash_ring(m,'bell_tile_jade',10.28,12.89,.54,.72,36,start=math.pi*.04,end=math.pi*.96)
 # Nine original connected alcove bell frames. Curved arc, no full radial cloth ring.
 angles=np.linspace(.10*math.pi,.90*math.pi,9)
 for t in angles:
  x,z=polar(11.55,t,.12)[::2]
  footing(m,'masonry_old',x,z,1.42,1.42,DATUM,1.40,.82)
  m.box('bell_red_lacquer',[x-.29,1.12,z-.29],[x+.29,7.55,z+.29])
  for yy in [1.55,6.9,7.38]:m.box('bell_bronze_deep',[x-.34,yy-.09,z-.34],[x+.34,yy+.09,z+.34])
 # Long curved top two connected rails, true timber support across each bay.
 for i,(a,b) in enumerate(zip(angles[:-1],angles[1:])):
  v=np.array(polar(11.55,a,7.48));w=np.array(polar(11.55,b,7.48));beam(m,'trestle_darkwood',v,w,.45,.53)
  for k in [.20,.50,.80]:
   c=v+(w-v)*k;x,z=c[0],c[2];r=.46+.20*((i+int(k*10))%3)/2;h=1.03+.36*((i+int(k*10))%4)/3;y=4.70+.40*math.sin(i*1.72+k*4.0)
   ma=['bell_ceramic_blue','bell_ceramic_jade','bell_ceramic_red','bell_ceramic_amber','bell_ceramic_cream'][(i+int(k*10))%5]
   hollow_bell(m,x,z,y,r,h,ma)
   m.rod('bell_bronze_deep',[x,y+h+.18*r,z],[x,7.35,z],.055,8)
   # hanging narrow colorful paper streamers, actual close folded panels below individual bells.
   rr=np.array([math.cos((a+b)/2),0,math.sin((a+b)/2)]);tt=np.array([-rr[2],0,rr[0]])
   top=np.array([x,y-.10,z]);m.rod('bell_bronze_deep',[x,y+.02,z],top,.028,8);p=top+tt*.14;q=top-tt*.14;s=top-tt*.12+[0,-.78,0]+rr*.10;u=top+tt*.10+[0,-.78,0]+rr*.16
   band_poly(m,'canopy_cream'if i%2 else'canopy_madder_red',[p,q,s,u],rr*.035)
 # Monumental central rear bronze bell with independent red timber frame and true hollow bronze skirt.
 for x in [-2.7,2.7]:
  for z in [-1.50,1.50]:
   footing(m,'ochre_sandstone',x,z,1.36,1.40,DATUM,.73,.80)
   m.box('bell_red_lacquer',[x-.35,.55,z-.35],[x+.35,8.4,z+.35])
   beam(m,'trestle_darkwood',[x,6.1,z],[x-math.copysign(1.55,x),8.24,z],.28,.38)
 for z in [-1.5,1.5]:beam(m,'trestle_darkwood',[-3.0,8.25,z],[3.0,8.25,z],.44,.68)
 for x in [-2.7,0,2.7]:beam(m,'trestle_darkwood',[x,8.25,-1.72],[x,8.25,1.72],.40,.52)
 hollow_bell(m,0,0,2.28,2.16,4.84,'bell_bronze_deep','bell_brass_warm')
 # Broad actual cast relief collars and eight individually raised ornamental plaques, independent geometry.
 # The exact hollow internal shell is unchanged; external bronze/gold/patina silhouette now reads at district distance.
 for y,ri,ro,ma in [(3.55,1.40,1.54,'bell_green_patina'),(3.73,1.40,1.53,'bell_brass_warm'),(5.21,1.24,1.45,'bell_brass_warm'),(5.40,1.23,1.42,'bell_green_patina'),(6.13,1.04,1.25,'bell_brass_warm')]:
  ash_ring(m,ma,ri,ro,y-.065,y+.065,64)
 for i in range(8):
  t=2*math.pi*i/8;rad=np.array([math.cos(t),0,math.sin(t)]);tan=np.array([-rad[2],0,rad[0]]);c=rad*1.355;c[1]=4.54
  # Embossed concentric diamond and small copper circular seal as actual raised metal.
  pp=[c+np.array([0,.50,0]),c+tan*.37,c+np.array([0,-.50,0]),c-tan*.37]
  band_poly(m,'bell_green_patina',pp,rad*.128)
  q=c+rad*.129;points=[q+[0,.29,0],q+tan*.22,q+[0,-.29,0],q-tan*.22]
  band_poly(m,'bell_brass_warm',points,rad*.055)
  q=q+rad*.055;annular_plate(m,'bell_bronze_deep',q,tan,[0,1,0],.075,.14,.050,16)

 m.rod('bell_green_patina',[0,7.0,0],[0,8.40,0],.22,16)
 # Actual mineral platform and decorative open area for bell approach.
 plinth_disc(m,'bell_tile_jade',3.85,.12,.34,60)
 for x in [-5.7,5.7]:
  deck_rect(m,'weathered_sandstone',x,-4.30,.83,2.75,1.00,.71)
  for z in [-4.7,-3.9]:footing(m,'masonry_old',x,z,1.8,.64,DATUM,.55,.83)
 return m

def annular_plate(m,ma,c,u,v,ri,ro,th,n=18):
 c=np.array(c,float);u=norm(u);v=norm(v);d=norm(np.cross(u,v));A=lambda r,t:c+r*(math.cos(t)*u+math.sin(t)*v)
 for i in range(n):
  a=2*math.pi*i/n;b=2*math.pi*((i+1)%n)/n;I,J,K,L=A(ri,a),A(ri,b),A(ro,a),A(ro,b);f=d*th*.5;t=2*math.pi*(i+.5)/n;g=math.cos(t)*u+math.sin(t)*v
  m.quad(ma,I+f,K+f,L+f,J+f,d);m.quad(ma,I-f,J-f,L-f,K-f,-d)
  m.quad(ma,K-f,L-f,L+f,K+f,g);m.quad(ma,I-f,I+f,J+f,J-f,-g)
def decorative_key(m,c,u,v,size,ma,style):
 c=np.array(c,float);u=norm(u);v=norm(v);n=norm(np.cross(u,v));r=size*.23
 annular_plate(m,ma,c,u,v,r*.52,r,.105*size,18 if style%2 else 14)
 start=c-v*(r*.91);end=c-v*(size*.90);beam(m,ma,start,end,size*.11,size*.10,guide=n)
 for j in range(2+(style%2)):
  a=end+v*(j*.14*size);b=a+u*((.15+.04*(j%2))*size*(-1 if style%3==0 else 1));beam(m,ma,a,b,size*.095,size*.10,guide=n)
 return c+v*r
def maritime_mast_street():
 m=Mesh();X=10.75;Z=9.0
 deck_rect(m,'key_plaster_sand',0,0,.12,2*X+1.0,2*Z+1.0,.42)
 plinth_disc(m,'masonry_old',1.70,DATUM,.60,48);plinth_disc(m,'key_dark_oak',1.14,.60,1.28,40)
 m.rod('key_aged_shipwood',[0,1.20,0],[0,14.80,0],.51,20,.35)
 for y in [2.0,5.3,8.0,10.7,13.8]:m.rod('key_maritime_iron',[0,y-.13,0],[0,y+.13,0],.56,24,.54)
 # Independently designed FOUR memory rings, actual decorative keys with open bows and heavy supports.
 for j,(y,r,n) in enumerate([(7.0,4.35,15),(9.35,3.45,13),(11.65,2.52,10),(13.55,1.56,7)]):
  ash_ring(m,'key_maritime_iron',r-.09,r+.10,y-.08,y+.085,64)
  for t in np.linspace(0,2*math.pi,7,endpoint=False):
   beam(m,'key_maritime_iron',[0,y,0],polar(r,t,y),.17,.21)
   m.rod('key_maritime_iron',[0,y+.64,0],polar(r,t,y),.071,9)
  for k in range(n):
   t=2*math.pi*(k+.27*j)/n;rad=np.array([math.cos(t),0,math.sin(t)]);u=np.array([-rad[2],0,rad[0]]);v=np.array([0,1,0]);l=.74+.22*((k*3+j)%5)/4;top=y-.41-.28*((k+j)%4);c=rad*(r-.02);c[1]=top
   ma=['key_yellow_brass','key_oxidized_copper','key_silver_old','key_oxide_brass'][(k+j)%4];hook=decorative_key(m,c,u,v,l,ma,k+j)
   tag=rad*r;tag[1]=y-.019;m.rod('key_red_silk',tag,hook,.025,7)
 # Broad red pennant at crown held on independently attached spar.
 beam(m,'key_dark_oak',[0,14.43,0],[3.3,14.43,0],.13,.17)
 arr=[]
 for vv in np.linspace(0,1,4):
  arr.append([[x,14.34-.83*vv*(1-x/3.4*.56)-.22*(x/3.4)**2,.15*math.sin(x*2.3+vv)] for x in np.linspace(.25,3.30,20)])
 closed_grid(m,'key_red_silk',arr,[0,0,.045],[0,0,-1])
 # Side sheltered shutter frontage and high ledge opposite, actual main open central approach.
 for side in [-1,1]:
  x=side*8.2
  deck_rect(m,'key_plaster_sand',x,0,.52,3.8,17.7,.40)
  for z in [-7.45,-2.50,2.50,7.45]:
   footing(m,'masonry_old',x,z,.88,.90,DATUM,.79,.80)
   m.box('key_dark_oak',[x-.22,.65,z-.22],[x+.22,5.8,z+.22])
   beam(m,'key_aged_shipwood',[x,4.75,z],[x-side*1.8,5.77,z],.18,.27)
  for z in [-5.,0.,5.]:
   # Real withdrawn closed shutter leaf, independent local facade. Large visible wood rhythm.
   xa=x+side*1.70;lo,hi=sorted([xa-.20,xa+.20])
   m.box('key_plaster_sand',[lo,.52,z-2.25],[hi,3.82,z+2.25])
   for i in range(8):
    zz=z-2.+i*.5;lo,hi=sorted([xa-side*.42,xa-side*.24]);m.box('key_shutter_teal'if int(z)%2 else'key_shutter_rust',[lo,.70,zz-.21],[hi,3.60,zz+.21])
   for yy in [1.4,2.95]:beam(m,'key_dark_oak',[xa-side*.43,yy,z-2.04],[xa-side*.43,yy,z+2.04],.11,.14)
  # Broad sheltered side roof linked to 4 posts, physically connected to support beams.
  beam(m,'key_dark_oak',[x,5.77,-8.8],[x,5.77,8.8],.25,.37)
  xs=sorted([x-side*2.15,x+side*2.06]);arr=[]
  for z in np.linspace(-8.8,8.8,47):
   arr.append([[xx,5.92-.32*(1-abs(xx-x)/2.2)+.06*math.cos((z+8.8)*2*math.pi/.46),z]for xx in np.linspace(xs[0],xs[1],23)])
  strip(m,'key_roof_green',arr,.115)
 # Monumental capstan drum on side island, nonfunctional decorative reference.
 for x,z in [(5.0,6.80),(-5.0,-6.80)]:
  plinth_disc(m,'weathered_sandstone',.94,.12,.44,32,(x,z));m.rod('key_dark_oak',[x,.44,z],[x,1.45,z],.52,24,.44)
  for t in np.linspace(0,2*math.pi,7,endpoint=False):
   beam(m,'key_aged_shipwood',[x,1.25,z],polar(1.12,t,1.25,(x,z)),.12,.13)
 return m
def underterrace_loft_frontage():
 m=Mesh();X=14.8;Z=5.50;Y=6.25
 # Actual broad elevated timber street supported on ground-bearing mixed masonry and shear braces.
 for x in [-13.6,-8.2,-2.7,2.7,8.2,13.6]:
  for z in [-4.35,3.75]:
   footing(m,'rope_loft_stone',x,z,1.36,1.43,DATUM,.92,.81)
   m.box('rope_loft_dark',[x-.28,.77,z-.28],[x+.28,Y-.32,z+.28])
   beam(m,'rope_loft_dark',[x,2.08,z],[x+(.95 if x<0 else-.95),Y-.33,z+math.copysign(1.0,-z)],.31,.37)
   for yy in [1.16,Y-1.05,Y-.37]:m.box('rope_loft_teal',[x-.34,yy-.08,z-.34],[x+.34,yy+.08,z+.34])
   # External deep shear knee and real heavy timber crossing from each main post under board span.
   beam(m,'rope_loft_gold',[x,Y-.43,-5.15],[x,Y-.43,4.98],.34,.53)
   if z<0:beam(m,'rope_loft_dark',[x,2.74,z],[x,Y-.49,3.77],.29,.41)
 for z in [-4.94,-.90,4.85]:beam(m,'rope_loft_dark',[-X,Y-.28,z],[X,Y-.28,z],.28,.46)
 # Actual continuous plank deck. Closed main slab below visible alternating planks; no sliver walk gaps.
 deck_rect(m,'rope_loft_dark',0,0,Y-.16,2*X,2*Z,.22)
 for i in range(58):
  x0=-X+i*2*X/58;dx=2*X/58; m.box('rope_loft_gold'if i%5 else 'wood_pale_worn',[x0,Y-.17,-Z],[x0+dx-.009,Y,Z])
 # Three enclosed residential/trade rooms alternate with three genuine open crossing bay arches.
 # All rooms set back on rear side, continuous common front walk remains 4.3m open.
 roomXs=[-11.45,0.0,11.45];openXs=[-7.64,-3.8,3.8,7.64]
 for idx,x in enumerate(roomXs):
  w=4.1;y=Y;z0=.65;z1=4.7;h=3.62
  # Side and rear walls closed, front real framed opening into room rather than solid painted pane.
  for xx in [x-w/2,x+w/2]:m.box('rope_loft_cream',[xx-.13,y,z0],[xx+.13,y+h,z1])
  m.box('rope_loft_cream',[x-w/2,y,z1-.16],[x+w/2,y+h,z1+.13])
  for z in [z0,z1]:
   for xx in [x-w/2,x+w/2]:m.box('rope_loft_red',[xx-.18,y,z-.15],[xx+.18,y+h,z+.15])
  m.box('rope_loft_cream',[x-w/2,y+h-.60,z0-.13],[x+w/2,y+h,z0+.13])
  for xx in [x-w/2,x+w/2]:m.box('rope_loft_teal',[xx-.28,y+.20,z0-.20],[xx+.28,y+2.78,z0+.07])
  # Actual raised half-height panel and a separate wide real door recess.
  center=x-.88 if idx%2 else x+.88
  m.box('rope_loft_red',[center-.70,y+.1,z0-.08],[center+.70,y+1.0,z0+.12])
  for k in range(5):
   xx=center-.54+k*.27;m.box('rope_loft_teal',[xx-.07,y+1.0,z0-.11],[xx+.07,y+2.86,z0+.12])
  beam(m,'rope_loft_gold',[x-w/2,y+3.08,z0],[x+w/2,y+3.08,z0],.17,.24)
  # Fixed shelf and weathered rope stock, not a separate fixture model.
  deck_rect(m,'rope_loft_gold',x,3.90,Y+1.31,3.45,.58,.18)
  for k in range(4):
   xx=x-1.20+.80*k
   annular_plate(m,'rope_loft_lashing',[xx,Y+1.69,4.04],[1,0,0],[0,1,0],.14,.26,.12,18)
 # Open crossing roof frames and supported lintels, real apertures across each rear bay.
 for x in [-13.9,-9.,-6.0,-2.8,2.8,6.0,9.0,13.9]:
  for z in [.63,4.76]:
   m.box('rope_loft_dark',[x-.16,Y,z-.16],[x+.16,Y+3.70,z+.16])
   beam(m,'rope_loft_red',[x,Y+2.80,z],[x,Y+3.65,z+math.copysign(1.0,2.7-z)],.13,.20)
  beam(m,'rope_loft_gold',[x,Y+3.66,.50],[x,Y+3.66,4.91],.22,.36)
  m.box('rope_loft_dark',[x-.15,Y+3.63,4.76-.15],[x+.15,Y+4.65,4.76+.15])
  beam(m,'rope_loft_gold',[x,Y+3.70,.06],[x,Y+4.68,5.35],.19,.31)
 for z in [.45,4.92]:beam(m,'rope_loft_dark',[-X,Y+3.65,z],[X,Y+3.65,z],.31,.38)
 beam(m,'rope_loft_dark',[-X,Y+4.52,4.92],[X,Y+4.52,4.92],.22,.32)
 # Real broad sloped weather roof above room and open crossing bays, independent alternating metal pigments.
 for j in range(5):
  x0=-X+2*X*j/5;x1=-X+2*X*(j+1)/5
  rows=[]
  for z in np.linspace(.0,5.37,17):
   rows.append([[x,Y+3.80+.93*z/5.37+.058*math.cos(x*math.pi*2/.48),z]for x in np.linspace(x0,x1,27)])
  strip(m,'rope_loft_tin'if j%2 else'key_roof_green',rows,.13)
 # Rich exterior deck fascia, rope lashings, open front rail. All lashing posts on actual support columns.
 for x in np.linspace(-X+.3,X-.3,19):
  m.rod('rope_loft_dark',[x,Y,-5.42],[x,Y+1.14,-5.42],.078,9)
  for yy in [Y+.08,Y+.90,Y+1.08]:m.rod('rope_loft_lashing',[x,yy-.025,-5.42],[x,yy+.025,-5.42],.09,10)
 edge_rail(m,[[x,Y,-5.42]for x in np.linspace(-X+.3,X-.3,19)],'rope_loft_teal',1.06)
 beam(m,'rope_loft_red',[-X,Y-.13,-5.52],[X,Y-.13,-5.52],.13,.25)
 # Short exterior stair transfer with deliberately same base datum, real treads/headroom and clear arrival.
 stair_linear(m,[-17.1,.12,-5.0],[-17.1,Y,5.0],2.0,32,'wood',True)
 deck_rect(m,'rope_loft_stone',-17.1,-5.42,.12,2.2,.84,.42)
 deck_rect(m,'rope_loft_gold',-15.85,5.55,Y,4.50,1.10,.34)
 for x in [-17.78,-14.10]:
  footing(m,'rope_loft_stone',x,5.68,.86,.86,DATUM,.67,.79)
  beam(m,'rope_loft_dark',[x,.58,5.68],[x,Y-.20,5.68],.24,.34)
 beam(m,'rope_loft_dark',[-18.06,Y-.37,5.68],[-13.62,Y-.37,5.68],.28,.34)
 edge_rail(m,[[x,Y,6.06]for x in np.linspace(-18.08,-13.63,6)],'rope_loft_teal',1.06)
 for z in [-2.8,.25,3.2]:
  y=.12+(z+5.)/10*(Y-.12)
  for x in [-17.9,-16.3]:
   footing(m,'rope_loft_stone',x,z,.65,.71,DATUM,.47,.83)
   beam(m,'rope_loft_dark',[x,.38,z],[x,y-.19,z],.22,.30)
 return m

def industrial_vent_hall():
 m=Mesh();X=17.4;Z=10.;Y=11.7
 deck_rect(m,'firehall_tan_cast',0,0,.12,2*X+.8,2*Z+.8,.42)
 # Ground bearing tall framed exterior ribs. Interior clear lanes reserved authentically.
 for x in [-16.3,-10.9,-5.45,0.,5.45,10.9,16.3]:
  for z in [-8.92,8.92]:
   footing(m,'firehall_tan_cast',x,z,1.92,1.82,DATUM,1.11,.78)
   m.box('firehall_green_steel',[x-.34,.85,z-.34],[x+.34,Y-.34,z+.34])
   for yy in [1.30,5.90,Y-1.1,Y-.42]:m.box('firehall_dull_brass',[x-.40,yy-.10,z-.40],[x+.40,yy+.10,z+.40])
   # broad true cast/steel corner brackets.
   for s in [-1,1]:
    beam(m,'firehall_oxide_red',[x,8.98,z],[x+s*1.50,Y-.40,z],.28,.40)
  beam(m,'firehall_green_steel',[x,Y-.28,-9.25],[x,Y-.28,9.25],.50,.75)
  beam(m,'firehall_oxide_red',[x,Y-.34,-9.25],[x,Y+2.45,0],.35,.55)
  beam(m,'firehall_oxide_red',[x,Y-.34,9.25],[x,Y+2.45,0],.35,.55)
  for z in [-5.8,5.8]:
   beam(m,'firehall_green_steel',[x,Y-.27,z],[x,Y+.95,z],.18,.29)
   beam(m,'firehall_oxide_red',[x,Y-.28,z],[x,Y+2.42,0],.16,.24)
 for z in [-8.95,-3.7,3.7,8.95]:beam(m,'firehall_green_steel',[-X,Y-.29,z],[X,Y-.29,z],.41,.55)
 # Grounded heavy masonry exterior spandrels and real louver apertures; don't enclose actual machine aisles.
 for side in [-1,1]:
  z=side*8.92
  for i,cx in enumerate([-13.6,-8.17,-2.72,2.72,8.17,13.6]):
   x0=cx-2.45;x1=cx+2.45
   if i%3!=1:
    m.box('firehall_redbrick',[x0,.12,z-.35],[x1,2.45,z+.35])
    for yy in [1.1,2.42]:m.box('firehall_tan_cast',[x0-.02,yy-.09,z-.42],[x1+.02,yy+.09,z+.42])
   # Upper vent canopy frame with real slats and the clear gaps.
   for xx in [x0,x1]:m.box('firehall_sootbrick',[xx-.17,5.75,z-.32],[xx+.17,10.90,z+.32])
   m.box('firehall_redbrick',[x0,5.75,z-.31],[x1,6.46,z+.31])
   m.box('firehall_redbrick',[x0,10.24,z-.31],[x1,10.90,z+.31])
   for j in range(7):
    yy=6.92+j*.43
    beam(m,'firehall_green_steel',[x0+.08,yy,z-side*.11],[x1-.08,yy,z+side*.11],.15,.36)
   for j in range(3):
    xx=x0+.67+j*1.55;m.box('firehall_dull_brass',[xx-.07,6.44,z-.21],[xx+.07,10.26,z+.21])
 # Fully thick actual two-sided roof with central high open ventilation ridge.
 for side in [-1,1]:
  rows=[]
  for z in np.linspace(side*1.25,side*10.1,27):
   rows.append([[x,Y+2.12-2.0*(abs(z)-1.25)/8.85+.055*math.cos((x+X)*2*math.pi/.53),z]for x in np.linspace(-X-.25,X+.25,86)])
  strip(m,'firehall_grayroof'if side<0 else'firehall_clayroof',rows if side>0 else rows[::-1],.16)
 # Long raised ventilation ridge monitor: braced, open lower vent and full cap, no invented machine.
 for x in [-16.,-10.7,-5.3,0,5.3,10.7,16.]:
  for z in [-1.28,1.28]:
   m.box('firehall_green_steel',[x-.14,Y+1.95,z-.14],[x+.14,Y+4.12,z+.14])
   beam(m,'firehall_oxide_red',[x,Y+2.30,z],[x,Y+3.86,0],.15,.19)
  beam(m,'firehall_green_steel',[x,Y+4.08,-1.47],[x,Y+4.08,1.47],.21,.30)
 for z in [-1.29,1.29]:
  for yy in [Y+2.51,Y+3.04,Y+3.57]:beam(m,'firehall_oxide_red',[-X,yy,z],[X,yy,z],.17,.26)
  beam(m,'firehall_green_steel',[-X,Y+4.08,z],[X,Y+4.08,z],.24,.30)
 for side in [-1,1]:
  rows=[]
  for z in np.linspace(0,side*2.,13):
   rows.append([[x,Y+4.45-.33*abs(z)/2+.045*math.cos((x+X)*2*math.pi/.52),z]for x in np.linspace(-X-.42,X+.42,81)])
  strip(m,'firehall_ceramic_blue',rows if side>0 else rows[::-1],.13)
 beam(m,'firehall_dull_brass',[-X-.44,Y+4.53,0],[X+.44,Y+4.53,0],.20,.29)
 # Side work galleries entirely outside clear interior lanes, old-worn cast platforms.
 for side in [-1,1]:
  z=side*7.1;deck_rect(m,'firehall_tan_cast',5.04,z,4.53,23.64,2.7,.44)
  for x in [-5.45,0,5.45,10.9,16.3]:
   beam(m,'firehall_green_steel',[x,2.55,side*8.8],[x,4.32,z-side*1.31],.26,.38)
  edge_rail(m,[[x,4.53,z-side*1.31]for x in np.linspace(-6.72,16.86,15)],'firehall_oxide_red',1.10)
  stair_linear(m,[-16.2,.12,z],[-6.73,4.53,z],2.25,22,'iron',True)
  for x in [-13.2,-9.9]:
   y=.12+(x+16.2)/9.47*4.41
   for zz in [z-.82,z+.82]:
    footing(m,'firehall_tan_cast',x,zz,.75,.75,DATUM,.54,.82)
    beam(m,'firehall_green_steel',[x,.42,zz],[x,y-.20,zz],.18,.28)
  deck_rect(m,'firehall_tan_cast',-16.58,z,.12,.77,2.43,.42)
 return m
def transform_add(m,s,c,turn):
 c=np.asarray(c,float);M=np.array([[math.cos(turn),0,-math.sin(turn)],[0,1,0],[math.sin(turn),0,math.cos(turn)]])
 for ma,rows in s.parts.items():
  v=np.array(rows,float);v[:,:3]=v[:,:3]@M.T+c;v[:,3:6]=v[:,3:6]@M.T;m.parts.setdefault(ma,[]).extend(v.tolist())
def toy_animal(style):
 m=Mesh();rng=np.random.default_rng(240+style)
 def ell(ma,c,r,segments=20,rows=10):m.sphere(ma,c,r,rng,segments,rows,.025)
 def limb(ma,a,b,r1,r2):m.rod(ma,a,b,r1,12,r2)
 def eyes(x,y,z,s=1.):
  for side in [-1,1]:
   ell('ride_white',[x,y,side*z],[.105*s,.12*s,.048*s],14,7)
   ell('ride_black',[x+.025*s,y+.025*s,side*(z+.04*s)],[.055*s,.069*s,.033*s],12,6)
 def hoof(ma,x,z,y):
  ell(ma,[x,y,z],[.20,.15,.17],14,7)
 mats=['ride_cream_gold','ride_white','ride_russet','ride_white','ride_russet','ride_blue'];coat=mats[style];trim=['ride_cinnabar','ride_teal','ride_cream_gold','ride_gold','ride_lapis','ride_cream_gold'][style];dark='ride_black'
 if style==0: # Proud lacquer horse with distinct arched neck, saddle, scalloped mane and lifted legs.
  ell(coat,[-.16,1.79,0],[1.04,.49,.45])
  limb(coat,[.62,1.79,0],[.88,2.70,0],.37,.30);ell(coat,[.88,2.62,0],[.38,.48,.29]);ell(coat,[1.22,2.65,0],[.45,.29,.26]);ell('ride_russet',[1.47,2.54,0],[.20,.17,.25],16,8)
  for s in [-1,1]:
   limb(dark,[.70,2.85,s*.16],[.66,3.27,s*.21],.11,.035)
   limb(coat,[.55,1.61,s*.28],[.67,1.02,s*.30],.14,.11);limb(coat,[.67,1.02,s*.30],[.94,.69,s*.30],.11,.075);hoof(dark,.94,s*.30,.69)
   limb(coat,[-.73,1.62,s*.28],[-.83,1.00,s*.30],.17,.11);limb(coat,[-.83,1.00,s*.30],[-1.03,.63,s*.28],.11,.08);hoof(dark,-1.03,s*.28,.63)
  for j in range(5):ell('ride_russet',[.56-j*.035,2.25+j*.14,0],[.20,.23,.32],14,7)
  for a,b in [([-1.07,1.85,0],[-1.43,1.52,0]),([-1.43,1.52,0],[-1.64,1.02,-.12])]:limb('ride_russet',a,b,.18,.12)
  eyes(1.07,2.77,.27)
 elif style==1: # Seated rabbit, broad tilted ears and lifted forepaws, original merry-go-round toy.
  ell(coat,[-.22,1.67,0],[.87,.62,.53]);ell(coat,[.57,2.05,0],[.48,.51,.41]);ell('ride_cream_gold',[.91,1.91,0],[.29,.23,.31],16,8)
  for s in [-1,1]:
   ell(coat,[.48,2.77,s*.19],[.17,.73,.15],18,10);ell('ride_pink',[.56,2.90,s*.19],[.07,.46,.08],16,8)
   ell(coat,[-.54,1.04,s*.30],[.59,.31,.30],18,9);ell('ride_pink',[.00,.89,s*.35],[.41,.17,.20],16,8)
   limb(coat,[.35,1.65,s*.32],[.80,1.32,s*.39],.17,.13);ell(coat,[.85,1.31,s*.39],[.22,.14,.18],14,7)
  ell(coat,[-1.10,1.72,0],[.28,.26,.24],16,9);eyes(.74,2.18,.38)
  ell('ride_pink',[1.10,1.96,0],[.10,.10,.10],12,7)
 elif style==2: # Fox with curled broad tail and triangular ears.
  ell(coat,[-.24,1.72,0],[1.00,.45,.42]);ell(coat,[.73,2.07,0],[.49,.44,.37]);ell('ride_cream_gold',[1.10,1.93,0],[.44,.22,.26],18,9);ell(dark,[1.44,1.96,0],[.14,.11,.13],14,7)
  for s in [-1,1]:
   limb(coat,[.54,2.37,s*.22],[.48,2.86,s*.27],.17,.015);limb('ride_cream_gold',[.64,2.40,s*.23],[.53,2.71,s*.26],.055,.012)
   limb(coat,[.45,1.52,s*.29],[.52,.95,s*.31],.13,.10);limb(dark,[.52,.95,s*.31],[.64,.68,s*.30],.10,.08);hoof(dark,.64,s*.30,.67)
   limb(coat,[-.80,1.55,s*.30],[-.67,1.00,s*.36],.19,.11);limb(dark,[-.67,1.00,s*.36],[-1.04,.66,s*.34],.11,.075);hoof(dark,-1.04,s*.34,.66)
  pts=[[-1.16,1.75,0],[-1.56,1.95,.12],[-1.88,2.32,.28],[-1.55,2.70,.39],[-1.21,2.66,.39]]
  for j,(a,b)in enumerate(zip(pts[:-1],pts[1:])):limb('ride_cream_gold'if j==3 else coat,a,b,.26 if j<2 else .20,.15 if j==3 else .25)
  eyes(.94,2.17,.34)
 elif style==3: # Swan with true curved S neck, wings and broad bill.
  ell(coat,[-.28,1.74,0],[1.13,.54,.63])
  pts=[[.52,1.72,0],[.86,2.12,0],[.92,2.64,0],[.79,3.10,0],[1.01,3.38,0]]
  for j,(a,b)in enumerate(zip(pts[:-1],pts[1:])):limb(coat,a,b,.28-.025*j,.24-.022*j)
  ell(coat,[1.12,3.32,0],[.36,.27,.25],20,10);ell('ride_russet',[1.45,3.22,0],[.33,.13,.15],18,9);eyes(1.17,3.37,.23,.82)
  for s in [-1,1]:
   ell('ride_cream_gold',[-.42,1.86,s*.40],[.88,.22,.31],20,10)
   for i in range(4):ell(coat,[-.78+.16*i,1.72+i*.08,s*(.51+.025*i)],[.58,.13,.18],14,7)
  limb(coat,[-1.12,1.91,0],[-1.63,2.28,0],.36,.04)
  for s in [-1,1]:limb('ride_gold',[-.20,1.24,s*.23],[-.31,.82,s*.30],.08,.075);ell('ride_gold',[-.06,.78,s*.30],[.30,.09,.18],14,7)
 elif style==4: # Deer fawn with distinct branch antlers and saddle.
  ell(coat,[-.10,1.81,0],[.97,.44,.41]);limb(coat,[.58,1.74,0],[.87,2.58,0],.29,.21);ell(coat,[1.0,2.65,0],[.42,.33,.30]);ell('ride_cream_gold',[1.31,2.54,0],[.33,.20,.23],16,9);ell(dark,[1.55,2.56,0],[.11,.09,.10],12,7)
  for s in [-1,1]:
   limb(coat,[.82,2.78,s*.19],[.70,3.10,s*.38],.13,.03)
   a=np.array([.93,2.84,s*.12]);b=np.array([.83,3.32,s*.28]);c=np.array([.52,3.61,s*.40]);limb('ride_cream_gold',a,b,.09,.065);limb('ride_cream_gold',b,c,.065,.027);limb('ride_cream_gold',b,[1.08,3.61,s*.44],.051,.020)
   for xx in [-.73,.51]:
    limb(coat,[xx,1.59,s*.28],[xx+.10,1.01,s*.31],.13,.085);limb(coat,[xx+.10,1.01,s*.31],[xx-.07,.64,s*.31],.085,.06);hoof(dark,xx-.07,s*.31,.65)
  for i in range(7):
   for s in [-1,1]:ell('ride_cream_gold',[-.73+i*.17,1.87+.05*(i%2),s*.38],[.075,.07,.045],10,5)
  ell(coat,[-1.10,1.85,0],[.29,.15,.13],14,7);eyes(1.13,2.77,.28)
 else: # Friendly blue whale rocking-seat toy, broad fins and forked tail (not carp).
  ell(coat,[-.06,1.70,0],[1.27,.59,.55]);ell('ride_teal',[.63,1.77,0],[.73,.51,.50],20,10);ell('ride_cream_gold',[.64,1.47,0],[.66,.23,.45],20,10);eyes(.96,1.90,.48)
  for s in [-1,1]:
   poly=[[.05,1.65,s*.30],[-.40,1.45,s*1.05],[-.87,1.53,s*.90],[-.65,1.87,s*.31]]
   band_poly(m,'ride_teal',poly,[0,.08,0])
   poly=[[-1.12,1.75,0],[-1.80,2.25,s*.69],[-2.0,2.08,s*.74],[-1.74,1.79,s*.12]];band_poly(m,coat,poly,[0,.09,0])
  limb(coat,[-1.05,1.67,0],[-1.62,1.92,0],.25,.12)
  band_poly(m,'ride_blue',[[-.63,2.06,-.1],[-.92,2.54,0],[-1.02,2.15,.12]],[0,0,.12])
 # Shared actual carved saddle and decorative colorful saddle strap, attached to body.
 saddleY=2.02 if style in [0,2,4] else 2.06
 if style==1:saddleY=2.12
 if style==3:saddleY=2.11
 if style==5:saddleY=2.16
 ell(trim,[-.20,saddleY,0],[.43,.20,.47],18,9)
 for s in [-1,1]:ell('ride_gold',[-.24,saddleY-.12,s*.40],[.17,.14,.085],12,7)
 return m

def static_carousel_landmark():
 m=Mesh();R=8.95
 plinth_disc(m,'weathered_sandstone',9.80,DATUM,.24,80)
 plinth_disc(m,'ride_wood_dark',R,.24,.55,80)
 plinth_disc(m,'ride_wood_deck',R,.55,.82,80)
 ash_ring(m,'ride_gold',R-.17,R+.08,.61,.83,80)
 # Distinct decorative broad sections around radial deck side.
 for i in range(12):
  a=2*math.pi*i/12+.018;b=2*math.pi*(i+1)/12-.018
  ash_ring(m,'ride_cinnabar'if i%2 else'ride_teal',R-.04,R+.04,.25,.53,6,start=a,end=b)
 # Grounded entrance stairs on three approach directions.
 for t in [math.pi*.30,math.pi*1.0,math.pi*1.70]:
  for j in range(3):
   a=polar(10.0-.39*j,t,.24+(j+1)*.193);b=polar(9.60-.39*j,t,.24+(j+1)*.193);oriented_plate(m,'ochre_sandstone',a,b,2.05,.24+(j+1)*.193-DATUM)
 # Actual central cylindrical radial bearing cover, non-moving static decorative architecture.
 plinth_disc(m,'ride_cinnabar',1.68,.82,1.40,64);plinth_disc(m,'ride_gold',1.46,1.40,1.57,56)
 m.rod('ride_wood_dark',[0,1.54,0],[0,10.22,0],.83,36,.70)
 for j in range(10):
  t=math.pi*2*j/10;a=polar(.84,t,2.03);b=polar(.84,t,6.65)
  beam(m,'ride_gold',a,b,.12,.14)
  p=polar(.84,t+.16,2.0);q=polar(.84,t+.46,2.0)
  P=[p,q,[q[0],5.52,q[2]],[p[0],5.52,p[2]]];n=[math.cos(t+.31),0,math.sin(t+.31)]
  band_poly(m,'ride_teal'if j%2 else'ride_lapis',P,np.array(n)*.075)
 for y in [1.57,5.75,6.80,9.53]:ash_ring(m,'ride_gold',.72,1.04,y-.075,y+.075,56)
 # Exterior gable canopy radial roof beams supported by 10 full stories and real inward bearing frame.
 for i in range(10):
  t=2*math.pi*i/10;x,z=polar(8.20,t,.82)[::2]
  m.rod('ride_gold',[x,.82,z],[x,7.55,z],.14,12,.12)
  m.rod('ride_cinnabar',[x,.82,z],[x,1.09,z],.24,16,.18)
  m.rod('ride_teal',[x,6.62,z],[x,7.06,z],.23,16,.19)
  beam(m,'ride_wood_dark',[0,10.10,0],polar(8.86,t,7.16),.22,.33)
  a=polar(7.60,t,7.20);b=polar(7.60,t+2*math.pi/10,7.20);beam(m,'ride_wood_dark',a,b,.20,.28)
 ash_ring(m,'ride_wood_dark',8.73,8.95,6.94,7.24,80)
 ash_ring(m,'ride_gold',8.82,9.02,7.21,7.34,80)
 # Rich original striped draped roof, closed ten wedge volumes and actual outer valance.
 colors=['ride_roof_red','ride_roof_cream','ride_roof_teal','ride_roof_cream','ride_roof_blue']*2
 for i in range(10):
  a=2*math.pi*i/10;b=2*math.pi*(i+1)/10;rows=[]
  for t in np.linspace(a,b,16):
   row=[]
   for r in np.linspace(.72,9.10,22):
    f=r/9.1;g=(t-a)/(b-a);yy=7.35+2.98*(1-f)**.82-.16*math.sin(math.pi*g)*math.sin(math.pi*f)
    row.append(polar(r,t,yy))
   rows.append(row)
  closed_grid(m,colors[i],rows,[0,-.115,0],[0,1,0])
  # scalloped opaque canvas deep external edge panel; own radial direction shell thickness.
  rows=[]
  for f in np.linspace(0,1,6):
   row=[]
   for t in np.linspace(a,b,21):
    u=(t-a)/(b-a);y=7.28-f*(.44+.20*math.sin(math.pi*u)**2);row.append(polar(8.91,t,y))
   rows.append(row)
  t0=(a+b)/2;d=[math.cos(t0),0,math.sin(t0)];closed_grid(m,colors[i],rows,-np.array(d)*.07,d)
  # Colorful sculptural bulbs on eaves not point light simulation.
  for j in range(5):
   t=a+(j+.5)*(b-a)/5;x,z=polar(8.98,t,7.33)[::2];m.sphere('ride_cream_gold',[x,7.35,z],[.115,.115,.115],np.random.default_rng(111+i*8+j),10,5,.02)
 plinth_disc(m,'ride_gold',.78,10.15,10.39,32)
 m.rod('ride_cinnabar',[0,10.30,0],[0,10.88,0],.35,24,.12)
 m.sphere('ride_gold',[0,10.91,0],[.23,.24,.23],np.random.default_rng(97),16,8,.02)
 # Six original static animal sculptures, each real mounted pole passes through own seated toy body and attaches overhead.
 for k in range(6):
  t=math.pi*2*(k+.20)/6;c=np.array(polar(5.13,t,.39));turn=t+math.pi/2
  transform_add(m,toy_animal(k),c,turn)
  x,z=c[0],c[2]
  m.rod('ride_gold',[x,.82,z],[x,8.60,z],.085,12)
  # Actual spoke support for each animal pole joins outer roof rib and radial center to canopy.
  beam(m,'ride_wood_dark',[0,10.05,0],polar(8.80,t,7.18),.16,.24)
  m.rod('ride_teal',[x,.83,z],[x,1.03,z],.17,16,.14)
 return m

if __name__=='__main__':
 rows=[]
 for name,fn in [('monumental-wind-bell-courtyard-and-bronze-frame',wind_bell_court),('maritime-memory-key-mast-and-sheltered-frontage',maritime_mast_street),('elevated-rope-loft-underterrace-crossing-frontage',underterrace_loft_frontage),('tall-machine-hall-clear-aisle-and-vent-monitor',industrial_vent_hall),('complete-static-carousel-six-original-animal-rides',static_carousel_landmark)]:
  row=fn().export(name);rows.append(row);print(row,flush=True)
 M={'scope':'Five original generic large independent civic architecture assemblies in conventional local metres. No project source geometry, fit, identifiers or placement; static visual art only.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independently authored periodic PBR source-neutral texture fields.','materials':QA},indent=2)+'\n')
