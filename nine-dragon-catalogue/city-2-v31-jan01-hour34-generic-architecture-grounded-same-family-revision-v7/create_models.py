"""Five independent large trestle, market undercroft, roof-aperture, theatre and rehearsal architecture families.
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

def line_trestle():
 m=Mesh();X=15.8;D=4.2;deck=7.65;posts=[-15,-9,-3.0,3.0,9,15]
 # Stout splayed supports carry a real open passage, no opaque false skyline infill.
 for j,x in enumerate(posts):
  for side in [-1,1]:
   z=side*3.04;footing(m,'masonry_old',x,side*3.70,1.62,1.80,-.18,.96,.80)
   rod_bamboo(m,[x,0.75,side*3.70],[x,deck-.6,z],.28,'span_bamboo_green',7)
   rod_bamboo(m,[x-side*.56,1.04,side*3.63],[x+side*.47,deck-.67,z],.19,'span_bamboo_dark',6)
   beam(m,'trestle_wood',[x,deck-2.18,z],[x+(.85 if j%2==0 else-.85),deck-.20,z],.24)
   beam(m,'trestle_darkwood',[x,deck-2.1,z],[x,deck-.18,side*1.95],.25)
   rod_bamboo(m,[x,deck-.05,side*3.45],[x,deck+3.44,side*3.53],.15,'span_bamboo_honey',4)
   rod_bamboo(m,[x,deck+2.65,side*3.54],[x,deck+4.50,0],.13,'span_bamboo_green',4)
  beam(m,'trestle_darkwood',[x,deck-.60,-4.05],[x,deck-.60,4.05],.32,.50)
  rod_bamboo(m,[x,deck+3.42,-3.62],[x,deck+3.42,3.62],.12,'span_bamboo_dark',5)
 for a,b in zip(posts[:-1],posts[1:]):
  for side in [-1,1]:
   z=side*3.08
   beam(m,'trestle_darkwood',[a,deck-2.10,z],[b,deck-2.10,z],.29)
   beam(m,'trestle_wood',[a,deck-.32,z],[b,deck-.32,z],.30)
   rod_bamboo(m,[a,deck-1.95,z],[b,deck-.42,z],.15,'span_bamboo_honey',6)
   rod_bamboo(m,[a,deck-.42,z],[b,deck-1.95,z],.12,'span_bamboo_green',6)
  beam(m,'trestle_darkwood',[a,deck+3.34,-3.58],[b,deck+3.34,-3.58],.16,.23)
  beam(m,'trestle_darkwood',[a,deck+3.34,3.58],[b,deck+3.34,3.58],.16,.23)
  rod_bamboo(m,[a,deck+4.58,0],[b,deck+4.58,0],.13,'span_bamboo_honey',5)
  # Alternating roof cloth and one intentionally open structural bay lets the undercroft breathe.
  j=posts.index(a)
  if j!=2:cloth_bay(m,['canopy_madder_red','canopy_linen_gold','canopy_indigo','canopy_petrol_green','canopy_cream'][j],a+.045,b-.045,-3.86,3.86,deck+3.40,1.22,.12,24,16)
 for i in range(99):
  x=-X+(i+.5)*2*X/99;w=2*X/99;m.box('trestle_wood'if i%5 else'wood_pale_worn',[x-w*.49,deck-.18,-3.76],[x+w*.49,deck,3.76])
 for side in [-1,1]:
  beam(m,'trestle_darkwood',[-X,deck-.22,side*3.68],[X,deck-.22,side*3.68],.20,.27)
  edge_rail(m,[[x,deck,side*3.65]for x in np.linspace(-X+.09,X-.09,30)],'span_bamboo_dark',1.02)
 return m

def market_portals():
 m=Mesh();X=16.8;zF=-4.60;zB=4.55;Y=10.9;xs=[-15,-7.5,0,7.5,15]
 m.box('market_floor_ochre',[-X-.40,-.25,zF-1.25],[X+.40,.08,zB+1.25])
 # Every portal is a genuine full-depth clear bay with paired side masonry walls.
 for k,x in enumerate(xs):
  w=1.85 if abs(x)<14 else 2.3
  m.box('market_base_green',[x-w*.62,.08,zF-.28],[x+w*.62,1.08,zB+.28])
  m.box('market_mineral_pale',[x-w*.5,1.08,zF],[x+w*.5,7.3,zB])
  for z in [zF-.13,zB+.13]:
   m.box('market_mineral_sienna',[x-w*.58,.98,z-.17],[x+w*.58,1.38,z+.17])
   m.box('market_cornice_gold',[x-w*.62,6.82,z-.20],[x+w*.62,7.12,z+.20])
   m.box('market_ceramic_jade' if k%2 else'market_ceramic_red',[x-w*.53,1.40,z-.16],[x+w*.53,2.45,z+.16])
  # Deep corbel knees at each original independently authored masonry post, not free transfer frame.
  for z in [zF-.10,zB+.10]:
   for side in [-1,1]:
    m.box('market_mineral_sienna',[x+side*w*.50-.27,6.09,z-.12],[x+side*w*.50+.27,7.32,z+.12])
 # Coherent permanent masonry header and upper slab. No painted windows.
 m.box('market_mineral_sienna',[-X,7.30,zF-.38],[X,8.10,zB+.38])
 m.box('market_cornice_gold',[-X-.16,8.10,zF-.50],[X+.16,8.36,zB+.50])
 m.box('market_mineral_pale',[-X,8.36,zF],[X,Y,zB])
 for z in [zF-.04,zB+.04]:
  m.box('market_base_green',[-X,Y-.32,z-.17],[X,Y-.02,z+.17]);m.box('market_cornice_gold',[-X-.20,Y,z-.24],[X+.20,Y+.26,z+.24])
  for j in range(6):
   y=8.52+j*.36
   for xa,xb in zip(xs[:-1],xs[1:]):
    m.box('market_mineral_sienna' if j%3==0 else'market_mineral_pale',[xa+.91,y,z-.067],[xb-.91,y+.09,z+.067])
  for x in xs:m.box('market_mineral_sienna',[x-.32,8.35,z-.13],[x+.32,Y,z+.13])
 # Four strong retractable canvas shades at portal mouths, attached with side wall brackets.
 for j,(a,b)in enumerate(zip(xs[:-1],xs[1:])):
  lo=a+1.13;hi=b-1.13;ma=['canopy_madder_red','canopy_linen_gold','canopy_petrol_green','canopy_indigo'][j]
  rows=[]
  for v in np.linspace(0,1,10):
   rows.append([[q,5.53+.80*v-.065*math.cos((q-lo)/(hi-lo)*math.pi*8),zF-1.7+1.7*v]for q in np.linspace(lo,hi,25)])
  strip(m,ma,rows,.065)
  for x in [lo,hi]:
   beam(m,'painted_iron_teal',[x,5.45,zF-1.64],[x,6.25,zF],.08);beam(m,'rusted_iron',[x,6.25,zF],[x,5.0,zF],.11)
  beam(m,'trestle_darkwood',[lo,5.47,zF-1.7],[hi,5.47,zF-1.7],.13)
 # Real broad open usable upper slab, no implied navigation.
 m.box('market_floor_ochre',[-X,Y+.10,zF+.24],[X,Y+.23,zB-.24])
 return m

def stair_house():
 m=Mesh();Y=6.;A=-8.3;B=8.8;Z=4.9
 # Thick masonry enclosure with tall true rear aperture and exposed cutaway side.
 m.box('market_floor_ochre',[A-.30,-.70,-Z-.30],[B+.30,.04,Z+.30])
 m.box('stair_sage_cast',[A-.38,.04,Z-.38],[B+.38,Y+.2,Z+.38])
 m.box('market_base_green',[A-.50,.04,Z-.48],[B+.50,1.06,Z+.48])
 for x in [A-.1,B+.08]:
  m.box('market_mineral_pale',[x-.45,.04,-Z],[x+.45,Y+.20,Z])
  m.box('market_base_green',[x-.58,.04,-Z-.14],[x+.58,1.05,Z+.14])
 # Lower flight and upper return. Upper aperture is a genuine void cut in slab assembly.
 zz=-1.73;zz2=1.74
 stair_linear(m,[-6.55,.04,zz],[3.55,3.02,zz],2.46,16,'stone',True)
 stair_linear(m,[3.55,3.02,zz2],[-6.55,6.00,zz2],2.46,16,'stone',True)
 # Closed thin stair flank stringer face, follows exact tread envelope and closes exposed seams.
 for a,b,z in [([-6.55,.04],[3.55,3.02],zz),([3.55,3.02],[-6.55,6.],zz2)]:
  for side in (-1,1):
   zface=z+side*1.265
   # Continuous sloping exterior fascia, outside the original tread width, overlaps underside edge minimally.
   X0,X1=sorted([a[0],b[0]])
   y0=a[1] if a[0]<b[0] else b[1];y1=b[1] if a[0]<b[0] else a[1]
   sloped_box(m,'stair_sage_cast',X0,X1,zface-.052,zface+.052,y0-.64,y1-.64,.68)

 deck_rect(m,'market_floor_ochre',5.68,0,3.02,4.26,6.10,.50)
 landing_rails(m,5.68,0,3.02,4.26,6.10,('north','south','east'),'stair_verdigris_rail')
 # Real upper floor around void x[-6.35,7.20], z[-3.0,3.0].
 for x0,x1,z0,z1 in [(A,-6.35,-Z,Z),(7.20,B,-Z,Z),(-6.35,7.20,-Z,-3.03),(-6.35,7.20,3.03,Z)]:
  m.box('market_floor_ochre',[x0,Y-.58,z0],[x1,Y,z1]);m.box('stair_sage_cast',[x0,Y-.64,z0],[x1,Y-.48,z1])
 # Upper flight lands seamlessly onto east-west stair walk. Preserve aperture through vertical rays over lower flight.
 for z in [-3.03,3.03]:
  beam(m,'stair_verdigris_rail',[-6.33,Y-.12,z],[7.18,Y-.12,z],.17,.24)
  edge_rail(m,[[x,Y,z]for x in np.linspace(-6.32,7.17,13)],'stair_verdigris_rail',1.16)
  # Narrow vertical iron grille, actual open bays between rods; no filled polygon proxy.
  for x in np.linspace(-6.20,7.05,38):m.rod('blackened_iron',[x,Y+.06,z],[x,Y+1.10,z],.036,8)
 for x in [7.20]:
  edge_rail(m,[[x,Y,z]for z in np.linspace(-3.0,3.0,7)],'stair_verdigris_rail',1.15)
 for z0,z1 in [(-3.03,.46),(3.0,3.03)]:
  if z1-z0>.10:edge_rail(m,[[-6.35,Y,z]for z in np.linspace(z0,z1,max(3,int((z1-z0)/.53)))],'stair_verdigris_rail',1.15)
 # Visible masonry facade piers and lintels to read as a full stair-house shell.
 for x in [A+.50,B-.56]:
  m.box('market_mineral_sienna',[x-.45,.08,-Z-.30],[x+.45,Y-.05,-Z+.25])
  m.box('market_ceramic_jade',[x-.52,1.12,-Z-.37],[x+.52,2.25,-Z-.20])
 for z in [-Z,Z]:
  m.box('market_cornice_gold',[A-.35,Y-.30,z-.26],[B+.35,Y-.03,z+.26])
  m.box('market_mineral_pale',[A-.39,Y+.01,z-.25],[B+.39,Y+.40,z+.25])
 return m

def mask_shell(m,x,y,z,rx,ry,palette,kind):
 # Four independently sculpted stage faces: angular temple guardian, broad stern marshal,
 # narrow scholar, and joyful round guardian. Each a closed convex-relief paper/wood scenic solid.
 body,trim,ink,highlight=palette;n=56
 A=[];B=[]
 for j in range(n):
  a=2*math.pi*j/n;u=math.cos(a);v=math.sin(a)
  if kind==0:fac=1-.27*max(0,-v)+.055*math.cos(4*a);U=math.copysign(abs(u)**.78,u)*fac;V=v
  elif kind==1:fac=1-.12*max(0,-v)+.045*math.cos(6*a);U=math.copysign(abs(u)**.58,u)*fac;V=math.copysign(abs(v)**.83,v)
  elif kind==2:fac=.90-.18*max(0,-v)+.045*math.cos(3*a+.8);U=math.copysign(abs(u)**1.05,u)*fac;V=v*1.03
  else:fac=1.03-.09*max(0,-v)+.045*math.cos(4*a);U=math.copysign(abs(u)**.88,u)*fac;V=math.copysign(abs(v)**.93,v)*.96
  A.append(np.array([x+rx*U,y+ry*V,z]));B.append(np.array([x+rx*U,y+ry*V,z+.20]))
 front=np.array([x,y+.06,z-.70]);back=np.array([x,y,z+.20]);inner=[]
 for ss in [.28,.56,.82,1.]:
  inner.append([front+(p-front)*ss+np.array([0,0,-.135*math.sin(math.pi*ss)])for p in A])
 for j in range(n):
  k=(j+1)%n;m.tri(body,front,inner[0][j],inner[0][k],[0,0,-1]);m.tri(body,back,B[k],B[j],[0,0,1]);m.quad(trim,A[j],A[k],B[k],B[j],A[j]-np.array([x,y,z]))
 for ss in range(3):
  for j in range(n):
   k=(j+1)%n
   # Thin actual perimeter gilding and asymmetrically broken concentric cheek colors.
   ma=trim if ss==2 else body
   if ss==1 and ((kind==0 and j in range(1,13))or(kind==1 and j in range(31,43))or(kind==2 and j in range(11,17))or(kind==3 and j in range(43,55))):ma=highlight
   m.quad(ma,inner[ss][j],inner[ss+1][j],inner[ss+1][k],inner[ss][k],[0,0,-1])
 # Closed polygon relief overlays, no transparent painted decal or copied reference shape.
 def relief(ma,pts,frontZ=-.70,backZ=-.40):
  poly=[np.array([x+u*rx,y+v*ry])for u,v in pts]
  def cross(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  area=sum(poly[j][0]*poly[(j+1)%len(poly)][1]-poly[j][1]*poly[(j+1)%len(poly)][0]for j in range(len(poly)))
  if area<0:poly=poly[::-1]
  # A simple concave painted shape requires ear-clipped solid caps, not a centroid fan.
  changed=True
  while changed:
   changed=False
   for i in range(len(poly)):
    if len(poly)>3 and abs(cross(poly[i-1],poly[i],poly[(i+1)%len(poly)]))<1e-10:
     poly.pop(i);changed=True;break
  I=list(range(len(poly)));tri=[]
  while len(I)>3:
   found=False
   for j,b in enumerate(I):
    a=I[j-1];c=I[(j+1)%len(I)];A,B,C=poly[a],poly[b],poly[c]
    if cross(A,B,C)<=1e-10:continue
    if any(min(cross(A,B,poly[q]),cross(B,C,poly[q]),cross(C,A,poly[q]))>=-1e-10 for q in I if q not in [a,b,c]):continue
    tri.append((a,b,c));I.pop(j);found=True;break
   if not found:raise ValueError('polygon relief ear clipping')
  tri.append(tuple(I));F=[np.r_[a,z+frontZ]for a in poly];B=[np.r_[a,z+backZ]for a in poly]
  for a,b,c in tri:m.tri(ma,F[a],F[b],F[c],[0,0,-1]);m.tri(ma,B[a],B[b],B[c],[0,0,1])
  for i in range(len(poly)):
   j=(i+1)%len(poly);d=poly[j]-poly[i];m.quad(ma,F[i],F[j],B[j],B[i],[d[1],-d[0],0])
 def ribbon(ma,pts,w=.046,frontZ=-.67):
  # Generous raised graphic bands with curved beam profiles, each closed.
  P=[np.array([x+u*rx,y+v*ry,z+frontZ])for u,v in pts]
  for a,b in zip(P[:-1],P[1:]):m.rod(ma,a,b,w,8,w*.92)
 rng=np.random.default_rng(881+kind)
 for sign in [-1,1]:
  # Geometric eye patches have distinct sloping brow architecture and larger highlights.
  baseY=[.22,.20,.20,.27][kind];up=[.15,.10,.20,.17][kind];sx=[.37,.38,.33,.39][kind]
  eye=[(sign*(sx-.29),baseY-.035),(sign*(sx-.08),baseY+up*.60),(sign*(sx+.17),baseY+up),(sign*(sx+.32),baseY+.025),(sign*(sx+.15),baseY-up*.58),(sign*(sx-.08),baseY-up*.62)]
  relief(highlight,eye,-.73,-.46)
  innerEye=[(sign*(sx-.22),baseY),(sign*(sx-.06),baseY+up*.38),(sign*(sx+.15),baseY+up*.58),(sign*(sx+.23),baseY+.026),(sign*(sx+.09),baseY-up*.29),(sign*(sx-.06),baseY-up*.34)]
  relief(ink,innerEye,-.80,-.61)
  m.sphere(highlight,[x+sign*(sx-.055)*rx,y+(baseY+.012)*ry,z-.83],[.047*rx,.043*ry,.05],rng,12,7,.01)
  brow=[(sign*(sx-.26),baseY+up+.045),(sign*(sx-.04),baseY+up+.14),(sign*(sx+.19),baseY+up+.15),(sign*(sx+.35),baseY+up+.06)]
  ribbon(trim,brow,.074 if kind in [0,1]else .057,-.68)
  # Broad radiating painted cheek motifs and independent crown-side embellishments.
  if kind==0:
   relief(trim,[(sign*.24,-.015),(sign*.53,.05),(sign*.73,-.08),(sign*.57,-.30),(sign*.37,-.23)],-.57,-.32)
   ribbon(highlight,[(sign*.59,-.08),(sign*.72,-.24),(sign*.65,-.40)],.056,-.45)
  elif kind==1:
   relief(ink,[(sign*.25,-.08),(sign*.54,-.01),(sign*.67,-.09),(sign*.57,-.34),(sign*.36,-.28)],-.55,-.36)
   relief(highlight,[(sign*.49,-.07),(sign*.66,-.11),(sign*.56,-.24),(sign*.40,-.19)],-.59,-.42)
  elif kind==2:
   ribbon('festival_cinnabar',[(sign*.31,-.03),(sign*.47,-.11),(sign*.59,-.30),(sign*.38,-.42)],.075,-.53)
   ribbon(ink,[(sign*.12,-.39),(sign*.28,-.33),(sign*.41,-.40),(sign*.51,-.50)],.059,-.61)
  else:
   relief(highlight,[(sign*.25,-.04),(sign*.57,-.045),(sign*.65,-.16),(sign*.43,-.30),(sign*.25,-.25)],-.59,-.36)
   ribbon(trim,[(sign*.47,-.14),(sign*.61,-.29),(sign*.49,-.39)],.068,-.48)
  # Two real suspension cords terminate on the high bamboo rig behind the face.
  rod_bamboo(m,[x+sign*.63*rx,y+.72*ry,z+.04],[x+sign*.63*rx,y+1.25*ry,z+.16],.047,'span_bamboo_dark',2)
 # Sculpted nose ridge and distinct expressive mouth/forehead shapes.
 noseWidth=[.13,.17,.11,.14][kind];m.sphere(trim,[x,y-.055*ry,z-.72],[noseWidth*rx,.24*ry,.235],rng,19,11,.006)
 if kind==0:mouth=[(-.29,-.47),(-.12,-.53),(.12,-.53),(.29,-.47),(.19,-.59),(-.19,-.59)]
 elif kind==1:mouth=[(-.33,-.57),(-.16,-.46),(.16,-.46),(.33,-.57),(.16,-.56),(-.16,-.56)]
 elif kind==2:mouth=[(-.20,-.52),(-.08,-.48),(.08,-.48),(.20,-.52),(.08,-.57),(-.08,-.57)]
 else:mouth=[(-.34,-.44),(-.13,-.52),(.13,-.52),(.34,-.44),(.20,-.66),(-.20,-.66)]
 relief(ink,mouth,-.73,-.45)
 # Bold inset gold forehead seal, geometric radiating contours that can read from the yard.
 relief(highlight,[(0,.84),(.21,.66),(0,.47),(-.21,.66)],-.55,-.25)
 relief(trim,[(0,.78),(.105,.66),(0,.56),(-.105,.66)],-.60,-.40)
 for e in [-1,1]:ribbon(highlight,[(e*.12,.82),(e*.37,.76),(e*.57,.62)],.063,-.37)

def festival_stage():
 m=Mesh();X=13.5;Z=5.6;y=1.30
 m.box('loft_stone_plinth',[-X-.65,-.25,-Z-.3],[X+.65,.72,Z+.6]);m.box('festival_wine',[-X-.20,.72,-Z-.18],[X+.20,1.08,Z+.18])
 m.box('loft_timber_floor',[-X,1.08,-Z],[X,1.285,Z])
 for i in range(80):
  x=-X+(i+.5)*2*X/80;w=2*X/80;m.box('loft_timber_floor',[x-w*.49,1.08,-Z],[x+w*.49,y,Z])
 # Three broad stair blocks, genuine treads; open performer access central.
 for x in [-8.,0,8.]:
  for j in range(5):
   depth=.41*(5-j);m.box('loft_stone_plinth',[x-1.45,-.25,-Z-depth],[x+1.45,(j+1)*y/5,-Z+.02])
 # Major backdrop support rails at rear, no central stage obstruction.
 for x in [-13.,-7.8,0,7.8,13.]:
  for z in [4.65]:
   rod_bamboo(m,[x,y,z],[x,11.8,z],.24,'span_bamboo_honey',9)
   beam(m,'loft_timber_red',[x,y+.04,z-.45],[x,4.8,z],.18)
 for x in [-12.9,12.9]:
  rod_bamboo(m,[x,y,-4.75],[x,11.8,-4.75],.25,'span_bamboo_green',9)
  beam(m,'loft_timber_red',[x,9.4,-4.75],[x,11.3,4.6],.18)
 for zz in [-4.70,4.76]:
  beam(m,'loft_timber_dark',[-13.45,11.7,zz],[13.45,11.7,zz],.30,.43)
 for x in np.linspace(-13.1,13.1,8):
  rod_bamboo(m,[x,11.78,-4.80],[x,13.88,0],.13,'span_bamboo_green',4)
  rod_bamboo(m,[x,13.88,0],[x,11.78,4.80],.13,'span_bamboo_honey',4)
 for j,(a,b)in enumerate(zip(np.linspace(-13.5,13.5,7)[:-1],np.linspace(-13.5,13.5,7)[1:])):
  cloth_bay(m,['festival_cinnabar','festival_golden','festival_azurite','festival_cinnabar','festival_golden','festival_jade'][j],a+.02,b-.02,-5.18,5.20,11.77,2.12,.15,20,16)
 beam(m,'loft_timber_red',[-12.95,10.65,3.54],[12.95,10.65,3.54],.19)
 # Independently designed giant colorful festival masks, linked to real rear rig.
 for j,(x,ry,rx,cy,p)in enumerate([
  (-9.10,2.55,1.78,7.12,('festival_azurite','festival_golden','festival_ink','festival_paper')),
  (-3.05,2.84,2.03,7.04,('festival_cinnabar','festival_wine','festival_ink','festival_golden')),
  (3.10,2.73,1.95,7.05,('festival_paper','festival_cinnabar','festival_ink','festival_jade')),
  (9.02,2.62,1.76,7.13,('festival_jade','festival_azurite','festival_ink','festival_golden'))]):
  mask_shell(m,x,cy,3.60,rx,ry,p,j)
  for side in [-1,1]:m.rod('loft_timber_dark',[x+side*.63*rx,cy+ry*1.25,3.76],[x+side*.63*rx,10.65,3.54],.046,8)
 # Layered red/ochre pleated cloth side wings keep center open.
 for side in [-1,1]:
  for i in range(12):
   x=side*(11.3+i*.115);z=1.82+.10*math.sin(i*math.pi/2);m.box('festival_wine'if i%3 else'festival_cinnabar',[x-.075,1.42,z-.09],[x+.075,8.9,z+.09])
  beam(m,'loft_timber_dark',[side*11.24,8.94,1.82],[side*12.8,8.94,1.82],.16)
 return m

def rehearsal_loft():
 m=Mesh();X=12.8;Z=5.5;floor=7.55;Y=14.5
 # Independent broad street-spanning timber hall, open route below, real bearing posts and diagonal struts.
 for x in [-11.5,11.5]:
  for z in [-4.6,4.6]:
   footing(m,'loft_stone_plinth',x,z,2.15,2.12,-.35,1.52,.83)
   m.box('loft_timber_dark',[x-.50,1.27,z-.50],[x+.50,floor-.33,z+.50])
   beam(m,'loft_timber_red',[x,floor-3.2,z],[x-math.copysign(2.25,x),floor-.36,z],.32,.49)
   m.box('market_cornice_gold',[x-.65,floor-1.03,z-.65],[x+.65,floor-.74,z+.65])
 for z in [-4.72,4.72]:
  beam(m,'loft_timber_dark',[-X,floor-.35,z],[X,floor-.35,z],.47,.83)
  beam(m,'loft_timber_red',[-X,floor-1.12,z],[X,floor-1.12,z],.34,.51)
  for x in np.linspace(-11.4,11.4,9):beam(m,'loft_timber_red',[x,floor-1.00,z],[x+1.3,floor-.30,z],.20,.35)
 # True upper workshop deck, rear aperture for a narrow stair. Generic independent local details only.
 for a,b,c,d in [(-X,3.30,-Z,Z),(3.30,10.97,-Z,1.2),(3.30,10.97,3.95,Z),(10.97,X,-Z,Z)]:
  m.box('loft_timber_floor',[a,floor-.23,c],[b,floor,d])
 for z in [-Z+.16,Z-.16]:
  beam(m,'loft_timber_red',[-X+.3,floor+.03,z],[X-.3,floor+.03,z],.24,.31)
  for x in np.linspace(-12.3,12.3,7):
   beam(m,'loft_timber_dark',[x,floor,z],[x,Y,z],.24,.34)
 # Genuine open frames and louvers; broad plaster lower panels / actual framed window apertures above.
 for z in [-Z+.12,Z-.12]:
  for a,b in zip(np.linspace(-12.3,12.3,7)[:-1],np.linspace(-12.3,12.3,7)[1:]):
   lo=a+.17;hi=b-.17
   m.box('loft_wall_plaster',[lo,floor+.13,z-.10],[hi,floor+2.16,z+.10])
   m.box('loft_wall_plaster',[lo,floor+4.93,z-.10],[hi,Y-.12,z+.10])
   m.box('loft_timber_red',[lo,floor+2.10,z-.17],[hi,floor+2.30,z+.17])
   m.box('loft_timber_red',[lo,floor+4.71,z-.17],[hi,floor+4.95,z+.17])
   for x in [lo,(lo+hi)/2,hi]:beam(m,'loft_louver_teal',[x,floor+2.27,z],[x,floor+4.80,z],.13,.18)
   # Half of openings have slender angled timber bars; alternate completely clear window bays.
   if z>0 or int(round((a+12.3)/4.1))%2==0:
    for k in range(5):
     yy=floor+2.60+k*.41;m.box('loft_louver_teal',[lo+.15,yy,z-.15],[hi-.15,yy+.075,z+.15])
 # Open gable ends with real cross-bracing, two shaded upper entries.
 for x in [-X+.18,X-.18]:
  for z in [-4.65,0,4.65]:beam(m,'loft_timber_dark',[x,floor,z],[x,Y,z],.32,.35)
  for z in [-4.6,4.6]:beam(m,'loft_timber_red',[x,floor+4.5,z],[x,Y+.1,0],.22,.33)
  beam(m,'loft_timber_dark',[x,Y,-Z],[x,Y,Z],.32)
  beam(m,'loft_timber_red',[x,Y,0],[x,Y+3.3,0],.26)
 # Actual independent rear iron service stair with headroom, rises into the open floor aperture.
 # Route runs x toward the aperture in rear section. This elevated scaffold is standalone, not installed.
 stair_linear(m,[1.00,4.55,2.58],[10.98,7.55,2.58],2.06,16,'iron',True)
 deck_rect(m,'loft_timber_floor',-.32,2.58,4.55,2.60,2.3,.26)
 stair_linear(m,[-10.85,.05,2.58],[-1.60,4.55,2.58],2.06,22,'iron',True)
 for xx,yy in [(-7.3,1.65),(-3.85,3.31)]:
  for zz in [1.75,3.40]:
   footing(m,'loft_stone_plinth',xx,zz,.63,.66,-.35,.32,.77);beam(m,'dark_steel',[xx,.22,zz],[xx,yy-.25,zz],.14,.21)
 deck_rect(m,'loft_stone_plinth',-11.27,2.58,.05,.84,2.16,.40)
 for zz in [1.20,3.95]:edge_rail(m,[[x,floor,zz]for x in np.linspace(3.38,10.88,8)],'loft_louver_teal',1.08)
 edge_rail(m,[[3.30,floor,zz]for zz in np.linspace(1.20,3.95,5)],'loft_louver_teal',1.08)
 for x in [-.70,2.0]:
  footing(m,'loft_stone_plinth',x,3.95,.76,.80,-.35,.28,.73);beam(m,'dark_steel',[x,.08,3.95],[x,4.36,3.70],.24,.28)
 # Workshop scenery support structure with overhead cross beams, not tiny furniture.
 for z in [-2.6,0.,2.6]:beam(m,'loft_timber_red',[-11.95,Y-.43,z],[11.95,Y-.43,z],.22,.34)
 for x in [-8.8,-4.4,0,4.4,8.8]:
  beam(m,'loft_timber_dark',[x,Y,-5.3],[x,Y,5.3],.29,.36)
  beam(m,'loft_timber_red',[x,Y,-5.3],[x,Y+3.35,0],.26,.34);beam(m,'loft_timber_red',[x,Y,5.3],[x,Y+3.35,0],.26,.34)
  beam(m,'loft_timber_red',[x,Y+.09,0],[x,Y+3.26,0],.21)
 # Layered blue/terracotta roof: actual corrugated thick sheets + raised seam battens.
 for side in [-1,1]:
  zs=np.linspace(0,side*(Z+.62),24)
  if side<0:zs=zs[::-1]
  rows=[]
  for z in zs:
   yy=Y+3.4*(1-abs(z)/(Z+.62));rows.append([[x,yy+.046*math.cos((x+X+.18)*2*math.pi/.56),z]for x in np.linspace(-X-.7,X+.7,105)])
  strip(m,'loft_roof_blue'if side<0 else'loft_roof_clay',rows,.115)
  for x in np.linspace(-X-.5,X+.5,26):beam(m,'loft_timber_red',[x,Y+3.37,0],[x,Y+.03,side*(Z+.59)],.064,.10)
 beam(m,'loft_timber_red',[-X-.74,Y+3.45,0],[X+.74,Y+3.45,0],.22,.36)
 return m

if __name__=='__main__':
 rows=[]
 for name,fn in [('open-bamboo-canopy-trestle-street',line_trestle),('heavy-colored-market-undercroft-portal-bank',market_portals),('enclosed-stair-house-upper-aperture-and-grille',stair_house),('outdoor-festival-proscenium-scenic-mask-rig',festival_stage),('overstreet-roof-rehearsal-loft-and-structural-gate',rehearsal_loft)]:
  row=fn().export(name);rows.append(row);print(row,flush=True)
 M={'scope':'Five original generic large independent environment assemblies in conventional local metres. No project source geometry, fit, identifiers or placement; static visual art only.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independently authored periodic PBR source-neutral texture fields.','materials':QA},indent=2)+'\n')
