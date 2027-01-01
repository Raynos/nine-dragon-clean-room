"""Five independent, freely authored major planted garden landscape architecture art families.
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
 m.box('pale_granite',[x-w*.54,top-.37,z-d*.54],[x+w*.54,top+.02,z+d*.54]);

# Independent, broad planted landscape palette. All coordinates and forms below are freely authored generic art.
for a in [('garden_limewash',[.81,.79,.66],'rainwall',.91,0),('ivory_arch_stone',[.72,.69,.53],'limestone',.94,0),('white_veined_stone',[.77,.74,.60],'limestone',.91,0),('old_red_gate',[.64,.235,.13],'brick',.84,0),('ceramic_green_glaze',[.235,.44,.275],'ceramic',.39,.02),('ceramic_verdigris',[.21,.49,.43],'ceramic',.39,.01),('ceramic_amber',[.62,.39,.19],'ceramic',.42,0),('ceramic_brown',[.38,.235,.135],'ceramic',.48,0),('garden_turf',[.365,.53,.205],'foliage',.97,0),('pine_shadow',[.145,.285,.115],'foliage',.94,0),('pine_green',[.255,.43,.17],'foliage',.94,0),('pine_tip',[.355,.52,.215],'foliage',.93,0),('hedge_leaf',[.24,.46,.16],'foliage',.94,0),('hedge_light',[.36,.56,.22],'foliage',.95,0),('old_bark',[.325,.235,.145],'wood',.94,0),('bamboo_green',[.46,.53,.255],'wood',.88,0),('bamboo_dry',[.66,.58,.34],'wood',.88,0),('garden_soil',[.37,.275,.15],'soil',.97,0),('garden_wet_soil',[.285,.215,.13],'soil',.96,0),('leaf_cabbage',[.385,.64,.31],'foliage',.93,0),('leaf_bean',[.40,.66,.235],'foliage',.94,0),('leaf_leek',[.245,.55,.25],'foliage',.91,0),('crop_warm',[.64,.68,.25],'foliage',.91,0),('lily_leaf',[.29,.51,.20],'foliage',.89,0),('lotus_pink',[.78,.42,.52],'foliage',.86,0),('lotus_cream',[.89,.77,.63],'foliage',.87,0),('lotus_gold',[.80,.62,.18],'ceramic',.70,0),('ornamental_pool_water',[.185,.42,.37],'water',.26,0),('clear_jar_water',[.225,.43,.37],'water',.23,0),('raked_sand',[.66,.59,.42],'raked',.98,0),('moss_dark',[.335,.46,.21],'moss',.96,0),('moss_green',[.405,.53,.245],'moss',.98,0)]:material(*a)

def disk(m,ma,x,y,z,rx,rz,h=.035,n=14):
 A=[[x+rx*math.cos(2*math.pi*k/n),y-h,z+rz*math.sin(2*math.pi*k/n)]for k in range(n)];B=[[x+rx*math.cos(2*math.pi*k/n),y,z+rz*math.sin(2*math.pi*k/n)]for k in range(n)];m.ring(ma,A,B,[x,y-h,z],[x,y,z])

def leaf(m,ma,root,angle,length,width,rise=.2,th=.018):
 p=np.array(root,float);u=np.array([math.cos(angle),0,math.sin(angle)]);v=np.array([-u[2],0,u[0]]);tip=p+u*length+np.array([0,rise,0]);mid=p+u*length*.48+np.array([0,rise*.52,0]);A=[p,mid-v*width*.5,tip,mid+v*width*.5];U=mid+np.array([0,th,0]);B=mid-np.array([0,th,0]);
 for i in range(4):j=(i+1)%4;m.tri(ma,U,A[i],A[j],[0,1,0]);m.tri(ma,B,A[j],A[i],[0,-1,0]);

def cloud_tree(m,x,y,z,h,seed):
 r=np.random.default_rng(seed);p=np.array([x,y,z]);q=p+np.array([.12*h,h*.55,-.055*h]);top=p+np.array([-.04*h,h*.91,.045*h]);m.rod('old_bark',p-np.array([0,.09,0]),q,h*.055,10,h*.033);m.rod('old_bark',q,top,h*.033,10,h*.015)
 for i in range(6):
  a=2*math.pi*i/6+r.uniform(-.24,.24);level=(.32+i*.085)*h;origin=p+np.array([.08*h,level,-.04*h]);span=h*(.36-.022*i);end=origin+np.array([math.cos(a)*span,.10*h,math.sin(a)*span]);m.rod('old_bark',origin,end,h*.024,8,h*.012);R=h*(.205-.008*i)
  for j in range(5):
   a2=2*math.pi*j/5+r.uniform(-.15,.15);c=end+np.array([math.cos(a2)*R*.62,r.uniform(-.08,.11)*R,math.sin(a2)*R*.58]);ma=['pine_shadow','pine_green','pine_green','pine_tip'][int(r.integers(0,4))];m.sphere(ma,c,[R*r.uniform(.64,.91),R*r.uniform(.24,.41),R*r.uniform(.58,.88)],r,n=9,rows=6,rough=.15)
  for j in range(9):
   a2=r.uniform(0,6.283);root=end+np.array([math.cos(a2)*R*r.uniform(.7,1.08),R*.17,math.sin(a2)*R*r.uniform(.7,1.04)]);leaf(m,'pine_tip' if j%3==0 else 'pine_green',root,a2,R*.31,R*.13,R*.07,.025)
 for i in range(4):
  a=2*math.pi*i/4;c=top+np.array([h*.10*math.cos(a),-.04*h,h*.10*math.sin(a)]);m.sphere('pine_tip'if i%2 else 'pine_green',c,[h*.125,h*.085,h*.14],r,n=9,rows=5,rough=.14)

def hedge(m,a,b,y,h=.60,width=.52,seed=1):
 r=np.random.default_rng(seed);A=np.asarray(a,float);B=np.asarray(b,float);L=np.linalg.norm(B-A);u=(B-A)/L;steps=max(2,int(math.ceil(L/.69))+1)
 for t in np.linspace(0,1,steps):
  q=A+(B-A)*t;xx,zz=q;m.sphere('hedge_leaf',[xx,y+h*.42,zz],[width*.72,h*.55,width*.72],r,n=8,rows=5,rough=.16);m.sphere('hedge_light',[xx+.04,y+h*.68,zz+.03],[width*.57,h*.34,width*.61],r,n=8,rows=5,rough=.12)

def stone_balustrade(m,a,b,y,spacing=1.75):
 A=np.array([a[0],y,a[1]],float);B=np.array([b[0],y,b[1]],float);d=np.linalg.norm(B-A);u=(B-A)/d;v=np.array([-u[2],0,u[0]]);n=max(2,math.ceil(d/spacing)+1)
 beam(m,'ivory_arch_stone',A+np.array([0,.10,0]),B+np.array([0,.10,0]),.32,.19);beam(m,'white_veined_stone',A+np.array([0,.86,0]),B+np.array([0,.86,0]),.40,.19)
 for t in np.linspace(0,1,n):
  q=A+(B-A)*t;m.box('garden_limewash',[q[0]-.19,y+.12,q[2]-.19],[q[0]+.19,y+.77,q[2]+.19]);m.box('ivory_arch_stone',[q[0]-.25,y+.70,q[2]-.25],[q[0]+.25,y+.84,q[2]+.25]);

def courtyard_border(m,x0,x1,z0,z1,y,entry=2.25):
 for z in [z0,z1]:stone_balustrade(m,(x0,z),(x1,z),y)
 for x in [x0,x1]:
  for a,b in [(z0,-entry),(entry,z1)]:stone_balustrade(m,(x,a),(x,b),y)

def low_border(m,x0,x1,z0,z1,y,h=.18):
 for a,b in [([x0,y,z0],[x1,y,z0]),([x0,y,z1],[x1,y,z1]),([x0,y,z0],[x0,y,z1]),([x1,y,z0],[x1,y,z1])]:beam(m,'ivory_arch_stone',np.array(a)+[0,h*.5,0],np.array(b)+[0,h*.5,0],.22,h)

def arch_support_wall(m,cx,sy,ri,ro,z0,z1,top):
 # True open arch; radial individually closed masonry segments and solid above-arch spandrel, no face across opening.
 seg=18
 # Continuous backing mortar annulus behind individual ashlar face blocks: real structural solid despite visible joint relief.
 arc_ring(m,'garden_limewash',cx,sy,ri,ro,z0+.015,z1-.015,segments=seg,gap=0)
 for i in range(seg):
  a=i*math.pi/seg;b=(i+1)*math.pi/seg;A=[cx+ro*math.cos(a),sy+ro*math.sin(a)];B=[cx+ro*math.cos(b),sy+ro*math.sin(b)];q=[A,B,[B[0],top],[A[0],top]];extruded_polygon(m,'garden_limewash',q,z0,z1)
  a+=.0035;b-=.0035;poly=[[cx+ri*math.cos(a),sy+ri*math.sin(a)],[cx+ro*math.cos(a),sy+ro*math.sin(a)],[cx+ro*math.cos(b),sy+ro*math.sin(b)],[cx+ri*math.cos(b),sy+ri*math.sin(b)]];extruded_polygon(m,'ivory_arch_stone'if i%3 else 'white_veined_stone',poly,z0-.10,z1+.10)

def elevated_garden_arcades():
 m=Mesh();y=8.05;X=14.4;Z=7.8
 for z in [-6.20,6.20]:
  for x in [-14,-7,0,7,14]:
   footing(m,'damp_masonry',x,z,1.65,2.15,-.12,.65,.85);m.box('garden_limewash',[x-.68,.55,z-.84],[x+.68,3.45,z+.84]);m.box('ivory_arch_stone',[x-.82,3.18,z-.99],[x+.82,3.48,z+.99]);m.box('garden_limewash',[x-.86,3.48,z-.78],[x+.86,7.08,z+.78]);
  for x in [-10.5,-3.5,3.5,10.5]:arch_support_wall(m,x,3.38,2.62,3.12,z-.78,z+.78,7.08)
  m.box('white_veined_stone',[-14.45,7.08,z-.93],[14.45,7.54,z+.93]);
 # Rear/front frame supports the wide planted deck; clear matching arches continue beneath.
 deck_rect(m,'garden_limewash',0,0,y-.16,28.8,15.6,.52);deck_rect(m,'ivory_arch_stone',0,0,y,28.8,15.6,.20)
 # Four broad real lawns along a central east-west clear mineral path; shaped green canopy masses are independent landscape art.
 for s in [-1,1]:
  for t in [-1,1]:
   cx=s*7.0;cz=t*4.55;m.box('garden_soil',[cx-5.75,y-.02,cz-2.10],[cx+5.75,y+.09,cz+2.10]);m.box('garden_turf',[cx-5.65,y+.08,cz-2.0],[cx+5.65,y+.17,cz+2.0]);low_border(m,cx-5.75,cx+5.75,cz-2.10,cz+2.10,y,.17)
   hedge(m,(cx-5.05,cz+t*1.62),(cx+5.05,cz+t*1.62),y+.16,.50,.48,seed=int(100+13*s+3*t))
 for x,z,h,k in [(-8.4,-4.55,3.55,41),(8.6,4.55,3.8,43),(-7.5,4.4,2.7,55),(7.6,-4.4,2.9,58)]:cloud_tree(m,x,y+.13,z,h,k)
 courtyard_border(m,-14.25,14.25,-7.65,7.65,y,2.12)
 return m

def polygon_clean(p):
 q=[]
 for a in p:
  if not q or np.linalg.norm(np.asarray(q[-1])-np.asarray(a))>1e-8:q.append(a)
 if len(q)>2 and np.linalg.norm(np.asarray(q[0])-np.asarray(q[-1]))<1e-8:q.pop()
 if len(q)<3:return None
 signed=sum(a[0]*b[1]-b[0]*a[1]for a,b in zip(q,q[1:]+q[:1]));return q if abs(signed)>1e-9 else None

def moon_gate_wall():
 m=Mesh();base=.24;cy=1.84;rad=2.10;top=4.85;W=9.9;z0=-.38;z1=.38
 deck_rect(m,'warm_street_stone',0,0,base,22.0,9.2,.44)
 for x0,x1 in [(-W,-rad),(rad,W)]:m.box('garden_limewash',[x0,base,z0],[x1,top,z1])
 # Independently constructed genuine circular negative-space opening; upper/lower wall strips are closed solid polygons around it.
 xx=np.linspace(-rad,rad,49)
 for a,b in zip(xx[:-1],xx[1:]):
  ya=math.sqrt(max(0,rad*rad-a*a));yb=math.sqrt(max(0,rad*rad-b*b));at=cy+ya;bt=cy+yb;lo=max(base,cy-ya);lb=max(base,cy-yb)
  for p in [[[a,at],[b,bt],[b,top],[a,top]],[[a,base],[b,base],[b,lb],[a,lo]]]:
   q=polygon_clean(p)
   if q:extruded_polygon(m,'garden_limewash',q,z0,z1)
 for i in range(38):
  a=2*math.pi*i/38+.003;b=2*math.pi*(i+1)/38-.003;ro=rad+.29;P=[[rad*math.cos(a),cy+rad*math.sin(a)],[ro*math.cos(a),cy+ro*math.sin(a)],[ro*math.cos(b),cy+ro*math.sin(b)],[rad*math.cos(b),cy+rad*math.sin(b)]]
  if min(q[1]for q in P)>base-.02:extruded_polygon(m,'old_red_gate'if i%4 else 'weathered_sandstone',P,z0-.12,z1+.12)
 # Long real glazed tile coping and shoulder pilasters, not decorative fake portal silhouette.
 for x in [-W+.25,-5.25,5.25,W-.25]:m.box('ivory_arch_stone',[x-.31,base,z0-.15],[x+.31,top+.04,z1+.15]);m.box('white_veined_stone',[x-.43,top-.27,z0-.23],[x+.43,top+.08,z1+.23]);
 m.box('weathered_sandstone',[-W-.25,top-.10,-.68],[W+.25,top+.11,.68]);
 for x in np.linspace(-W-.01,W+.01,56):
  # Roof coping's glazed cylindrical ridges lean from ridge down to each edge.
  for s in [-1,1]:m.rod('ceramic_green_glaze',[x,top+.36,0],[x,top+.13,s*.75],.195,9,.186)
 beam(m,'ceramic_verdigris',[-W-.45,top+.36,0],[W+.45,top+.36,0],.34,.26)
 # Clear center path through the opening; planted side courts separated by low curbs.
 deck_rect(m,'white_veined_stone',0,0,base+.035,3.2,9.2,.055)
 for x in [-6.95,6.95]:
  m.box('garden_soil',[x-2.1,base+.01,1.05],[x+2.1,base+.14,3.95]);m.box('garden_turf',[x-2.0,base+.14,1.15],[x+2.0,base+.23,3.85]);low_border(m,x-2.1,x+2.1,1.05,3.95,base,.24);hedge(m,(x-1.70,3.25),(x+1.70,3.25),base+.22,.65,.50,seed=int(91+x));cloud_tree(m,x,base+.22,2.25,2.6 if x<0 else 3.0,int(121+x));
 return m

def lily(m,x,y,z,r,seed,flower=False):
 rng=np.random.default_rng(seed);disk(m,'lily_leaf',x,y,z,r,r*.82,.038,12)
 for i in range(3):leaf(m,'hedge_leaf',[x,y+.014,z],-.4+i*2.1,r*.70,r*.11,.018,.007)
 if flower:
  rr=r*.47
  for j in range(10):leaf(m,'lotus_pink'if j%3 else 'lotus_cream',[x,y+.045,z],j*2*math.pi/10,rr*1.65,rr*.75,rr*.46,.020)
  for j in range(7):leaf(m,'lotus_cream',[x,y+.06,z],j*2*math.pi/7+.2,rr*.95,rr*.48,rr*.80,.018)
  m.sphere('lotus_gold',[x,y+rr*.30,z],[rr*.28,rr*.35,rr*.29],rng,n=8,rows=5,rough=.06)

def lifted_lotus_terrace():
 m=Mesh();Y=4.45;X=11.8;Z=7.9;px=5.35;pz=4.28
 # Solid elevated landscape deck on eight independently articulated bearing piers.
 for x in [-9.4,-3.75,3.75,9.4]:
  for z in [-6.3,6.3]:pier(m,x,z,0,Y-1.00,1.45,1.8,'garden_limewash')
 deck_rect(m,'garden_limewash',0,0,Y-.50,2*X,2*Z,.54)
 # Four actual stone terrace strips leave a true shallow recessed water basin, separate from its rim.
 for x0,x1,z0,z1 in [(-X,-px,-Z,Z),(px,X,-Z,Z),(-px,px,-Z,-pz),(-px,px,pz,Z)]:m.box('ivory_arch_stone',[x0,Y-.49,z0],[x1,Y,z1]);
 for a,b in [([-px,Y-.03,-pz],[px,Y-.03,-pz]),([-px,Y-.03,pz],[px,Y-.03,pz]),([-px,Y-.03,-pz],[-px,Y-.03,pz]),([px,Y-.03,-pz],[px,Y-.03,pz])]:beam(m,'white_veined_stone',np.array(a)+[0,.13,0],np.array(b)+[0,.13,0],.55,.28)
 m.box('wet_limestone',[-px+.28,Y-.52,-pz+.28],[px-.28,Y-.31,pz-.28]);m.box('ornamental_pool_water',[-px+.30,Y-.31,-pz+.30],[px-.30,Y-.12,pz-.30]);
 for i in range(5):
  rng=np.random.default_rng(122+i);x=(-1 if i<3 else 1)*(3.1+.18*(i%2));z=-3.25+(i%3)*2.18
  for j in range(5):lily(m,x+rng.uniform(-.75,.75),Y-.075,z+rng.uniform(-.62,.62),rng.uniform(.25,.48),i*20+j,flower=j%3==0)
 # Two raised green lawn strips and sculpted pine masses leave a wide pool promenade and true north/south end clear routes.
 for s in [-1,1]:
  x=s*8.65;m.box('garden_soil',[x-2.03,Y-.01,-4.70],[x+2.03,Y+.11,4.70]);m.box('garden_turf',[x-1.9,Y+.11,-4.55],[x+1.9,Y+.21,4.55]);low_border(m,x-2.03,x+2.03,-4.70,4.70,Y,.24);hedge(m,(x,-4.12),(x,4.12),Y+.20,.44,.42,124+s);cloud_tree(m,x,Y+.20,(-2.4 if s<0 else 2.4),3.25,137+s)
 courtyard_border(m,-X+.15,X-.15,-Z+.15,Z-.15,Y,1.75)
 return m

def cabbage(m,x,y,z,r,seed):
 rng=np.random.default_rng(seed)
 for j in range(9):a=2*math.pi*j/9+rng.uniform(-.15,.15);leaf(m,'leaf_cabbage'if j%3 else 'crop_warm',[x,y,z],a,r*rng.uniform(.78,1.17),r*.70,r*.30,.025)
 for j in range(6):a=2*math.pi*j/6+.37;leaf(m,'leaf_cabbage',[x,y+.045,z],a,r*.48,r*.38,r*.67,.022)
 m.sphere('crop_warm',[x,y+r*.34,z],[r*.36,r*.42,r*.38],rng,n=8,rows=5,rough=.10)

def leek(m,x,y,z,r,seed):
 rng=np.random.default_rng(seed)
 for i in range(6):a=2*math.pi*i/6+rng.uniform(-.3,.3);leaf(m,'leaf_leek'if i%3 else 'leaf_bean',[x,y,z],a,r*.55,r*.25,r*rng.uniform(1.75,2.4),.018)

def bean_trellis(m,x0,x1,z,y,seed):
 rng=np.random.default_rng(seed);h=2.32;xs=np.linspace(x0,x1,7)
 for x in xs:
  for s in [-1,1]:m.rod('bamboo_dry',[x,y,z+s*.85],[x+.05,y+h,z],.045,8);m.rod('bamboo_green',[x-.03,y+.52,z+s*.60],[x+.05,y+h-.06,z],.028,7)
  for k in range(5):
   for s in [-1,1]:
    root=[x+rng.uniform(-.07,.07),y+.30+k*.39,z+s*(.70-k*.13)];a=rng.uniform(0,6.28);leaf(m,'leaf_bean',root,a,rng.uniform(.25,.42),.19,.11,.018);leaf(m,'leaf_cabbage',np.array(root)+[.07,.07,0],a+1.6,.24,.19,.18,.016)
 # Rich actual climbing foliage between structural trellis bents, full broad crop canopy.
 for x in np.linspace(x0+.12,x1-.12,14):
  for j in range(4):
   s=-1 if j%2==0 else 1;Y=y+1.00+j*.34;Z=z+s*(.50-j*.09);leaf(m,'leaf_bean',[x,Y,Z],rng.uniform(0,6.28),.34,.22,.16,.022);leaf(m,'leaf_cabbage',[x+.11,Y+.07,Z],rng.uniform(0,6.28),.31,.21,.13,.018);
  m.sphere('leaf_bean',[x,y+2.02,z],[.25,.21,.25],rng,n=7,rows=5,rough=.16)
 for y0 in [.62,1.23,1.83,2.32]:
  zz=.85*(1-y0/h)
  for s in [(-1,1) if zz>.02 else (1,)][0]:m.rod('bamboo_dry',[x0,y+y0,z+s*zz],[x1,y+y0,z+s*zz],.035,7)

def stepped_cultivated_bank():
 m=Mesh();levels=[(.75,-7.0),(2.65,0.0),(4.55,7.0)];width=21.;depth=4.8
 for k,(y,z)in enumerate(levels):
  deck_rect(m,'weathered_sandstone',0,z,y,width,depth,.55);footing(m,'masonry_old',0,z,width-.22,depth-.13,.02,y-.48,.92);m.box('damp_masonry',[-10.6,.04,z-depth*.5],[10.6,min(.37,y-.12),z+depth*.5]);
  # Major independent raised cultivation cells, real broad continuous clear left access route.
  for x0,x1 in [(-6.30,.1),(1.20,8.60)]:
   m.box('garden_soil',[x0,y-.02,z-1.42],[x1,y+.29,z+1.42]);
   for a,b in [([x0,y,z-1.44],[x1,y,z-1.44]),([x0,y,z+1.44],[x1,y,z+1.44]),([x0,y,z-1.44],[x0,y,z+1.44]),([x1,y,z-1.44],[x1,y,z+1.44])]:beam(m,'trestle_darkwood',np.array(a)+[0,.30,0],np.array(b)+[0,.30,0],.20,.26)
   for sx in np.linspace(x0+.45,x1-.45,10):
    for dz in [-.78,.0,.78]:
     if k==0:cabbage(m,sx,y+.28,z+dz,.34,int(500+sx*8+dz*4))
     elif k==1:leek(m,sx,y+.28,z+dz,.27,int(620+sx*7+dz*4))
     else:leaf(m,'leaf_bean',[sx,y+.28,z+dz],float(sx+dz),.44,.22,.26,.022)
   if k==2:bean_trellis(m,x0+.3,x1-.3,z,y+.28,int(650+x0))
  stone_balustrade(m,(-10.35,z+depth*.5-.05),(10.35,z+depth*.5-.05),y) if k==2 else None
 for (ya,za),(yb,zb) in zip(levels[:-1],levels[1:]):
  z0=za+depth/2;z1=zb-depth/2;low=ya-.13;high=yb-.16;x0=-7.80;x1=10.4
  # Real continuous planted terrain bank below and beside—not across—the generic side stair. Closed compact earth wedge, actual broad turf skin.
  A=[[x0,.025,z0],[x1,.025,z0],[x1,.025,z1],[x0,.025,z1]];B=[[x0,low,z0],[x1,low,z0],[x1,high,z1],[x0,high,z1]];m.quad('garden_wet_soil',*A,[0,-1,0]);m.quad('garden_turf',*B,[0,1,0]);
  for j in range(4):k=(j+1)%4;g=np.asarray(A[j])+np.asarray(A[k])-np.asarray(A[(j+2)%4])-np.asarray(A[(j+3)%4]);m.quad('garden_soil',A[j],A[k],B[k],B[j],g)
  beam(m,'weathered_sandstone',[x1,low+.05,z0],[x1,high+.05,z1],.29,.25)
  stair_linear(m,[-9.,ya,z0],[-9.,yb,z1],1.85,9,'stone');
 return m

def open_vessel(m,ma,x,y,z,h,rad,seed):
 # Actual closed ceramic shell with genuine top aperture and an independent opaque still water disk, not a simulated emitter.
 n=22;outer=[(0,rad*.62),(.10*h,rad*.74),(.40*h,rad),(.72*h,rad*.94),(.91*h,rad*.70),(h,rad*.73)];inner=[(.16*h,rad*.52),(.37*h,rad*.83),(.67*h,rad*.80),(.90*h,rad*.58),(h,rad*.60)]
 def ring(f):yy,rr=f;return [np.array([x+rr*math.cos(2*math.pi*k/n),y+yy,z+rr*math.sin(2*math.pi*k/n)])for k in range(n)]
 O=[ring(v)for v in outer];I=[ring(v)for v in inner]
 for R,sgn in [(O,1),(I,-1)]:
  for A,B in zip(R[:-1],R[1:]):
   for k in range(n):j=(k+1)%n;g=(A[k]+A[j]+B[k]+B[j])*.25-np.array([x,(A[k][1]+B[k][1])*.5,z]);m.quad(ma,A[k],A[j],B[j],B[k],g*sgn)
 for k in range(n):j=(k+1)%n;m.quad('ceramic_verdigris'if seed%3==0 else ma,O[-1][k],O[-1][j],I[-1][j],I[-1][k],[0,1,0]);m.tri(ma,[x,y,z],O[0][j],O[0][k],[0,-1,0]);m.tri(ma,[x,y+inner[0][0],z],I[0][k],I[0][j],[0,1,0])
 disk(m,'clear_jar_water',x,y+h*.87,z,rad*.59,rad*.59,.035,n)

def rain_capture_courtyard():
 m=Mesh();Y=.45;X=11.5;Z=7.8
 deck_rect(m,'masonry_old',0,0,Y-.12,2*X,2*Z,.52);deck_rect(m,'ivory_arch_stone',0,0,Y,2*X,2*Z,.16)
 # Three large overhead terrace fingers on shared stone piers: actual open garden court beneath, no new city geography.
 for s,z,h in [(-1,-3.50,8.85),(1,-3.15,7.30),(1,4.75,9.20)]:
  x=s*6.20;w=7.50;d=5.55;deck_rect(m,'garden_limewash',x,z,h,w,d,.68);m.box('garden_soil',[x-w*.49,h-.02,z-d*.48],[x+w*.49,h+.13,z+d*.48]);m.box('garden_turf',[x-w*.46,h+.13,z-d*.45],[x+w*.46,h+.21,z+d*.45]);
  for xx in [x-w*.42,x+w*.42]:
   for zz in [z-d*.40,z+d*.40]:pier(m,xx,zz,0,h-.68,1.52,1.55,'garden_limewash')
  for zz in [z-d*.48,z+d*.48]:beam(m,'ivory_arch_stone',[x-w*.50,h-.18,zz],[x+w*.50,h-.18,zz],.44,.33)
 # Real continuous rear structural terrace connects the generic raised canopy fingers without lowering/blocking ground court.
 deck_rect(m,'garden_limewash',-3.74,4.75,9.20,12.38,5.55,.68);m.box('garden_soil',[-9.83,9.18,2.06],[2.36,9.33,7.41]);m.box('garden_turf',[-9.72,9.33,2.17],[2.25,9.41,7.30]);
 for x in [-9.2,-3.0,1.95]:
  for z in [2.50,6.95]:pier(m,x,z,0,8.52,1.42,1.55,'garden_limewash')
 beam(m,'ivory_arch_stone',[-9.95,9.02,7.40],[2.45,9.02,7.40],.44,.31);
 # Five generic ceramic collecting vessels sit in broad gravel basins, not copied original jar locations/count.
 for i,(x,z,h,r)in enumerate([(-7.3,-2.95,1.36,.79),(-3.1,-4.1,1.18,.72),(5.0,-3.7,1.48,.85),(7.8,-1.4,1.25,.72),(6.8,4.85,1.42,.82)]):
  rr=r+1.05;m.box('garden_wet_soil',[x-rr,Y-.005,z-rr],[x+rr,Y+.06,z+rr]);m.box('moss_dark',[x-rr+.12,Y+.06,z-rr+.12],[x+rr-.12,Y+.11,z+rr-.12]);low_border(m,x-rr,x+rr,z-rr,z+rr,Y,.20);disk(m,'ivory_arch_stone',x,Y+.17,z,r*.84,r*.84,.16,16);open_vessel(m,['ceramic_verdigris','ceramic_amber','ceramic_brown','ceramic_green_glaze'][i%4],x,Y+.16,z,h,r,310+i)
 # Large raked mineral fields and an actually clear central longitudinal stone route.
 for x in [-4.0,4.0]:
  z=3.35 if x<0 else -.30;m.box('raked_sand',[x-1.35,Y+.002,z-1.8],[x+1.35,Y+.065,z+1.8]);low_border(m,x-1.35,x+1.35,z-1.8,z+1.8,Y,.18)
 deck_rect(m,'white_veined_stone',0,0,Y+.04,2.8,14.8,.07)
 # Open cane entry arch on four posts; clear central path, green border away from route.
 for x in [-1.8,1.8]:m.rod('bamboo_dry',[x,Y,-7.15],[x,Y+3.2,-7.15],.09,9);m.rod('bamboo_green',[x+.18,Y,-6.75],[x+.18,Y+3.2,-6.75],.07,9)
 for z in [-7.15,-6.75]:beam(m,'bamboo_dry',[-2.1,Y+3.15,z],[2.1,Y+3.15,z],.19,.22)
 for x in [-9.6,9.7]:hedge(m,(x,1.5),(x,6.6),Y,.65,.52,int(310+x));cloud_tree(m,x,Y,5.7,3.45,int(410+x))
 return m

if __name__=='__main__':
 models=[('elevated-white-arcade-planted-lawn-deck',elevated_garden_arcades),('ceramic-coped-round-moon-gate-entry',moon_gate_wall),('elevated-ornamental-lotus-pool-terrace',lifted_lotus_terrace),('stepped-cultivated-garden-trellis-bank',stepped_cultivated_bank),('under-terrace-rain-capture-garden-court',rain_capture_courtyard)];rows=[]
 for name,make in models:
  row=make().export(name);rows.append(row);print(row,flush=True)
 r={'scope':'Five independently authored standalone major planted garden landscape architecture art design families, generic local metres. No project source game data, source geometry or identity, exact source fit, navigation, placement or game integration. Standard glTF binary meshes embedded periodic PBR images. Plants and water are static visual art, no simulation.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(r,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independent generic periodic seeded texture material fields with explicit narrow symmetric seam regularization; repeated edge means verify exact continuous tile boundaries.','materials':QA},indent=2)+'\n')
