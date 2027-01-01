"""Five independent, freely authored large hillside circulation architecture art families.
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
 # Far alternatives preserve every rod post centre and rail path. Use six-sided rods and merge only truly collinear longitudinal segments.
 for p in points:m.rod(ma,p,[p[0],p[1]+height,p[2]],.055,6)
 pts=np.asarray(points,float);breaks=[0]
 for i in range(1,len(pts)-1):
  u=norm(pts[i]-pts[i-1]);v=norm(pts[i+1]-pts[i]);
  if np.linalg.norm(np.cross(u,v))>1e-7 or np.dot(u,v)<.999999:breaks.append(i)
 breaks.append(len(pts)-1)
 for i,j in zip(breaks[:-1],breaks[1:]):
  a,b=pts[i],pts[j]
  for h in [.49,height]:m.rod(ma,[a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],.045,6)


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

def scissor_spine():
 m=Mesh();W=15.2;X=7.1;Z=2.25;bottom=1.0;rise=4.15;count=4;top=bottom+rise*count
 # Four corner columns and narrow supporting frames are visually load-bearing, open in every bay.
 for x in [-8.25,8.25]:
  for z in [-4.28,4.28]:
   pier(m,x,z,0,.92,1.55,1.55);beam(m,'olive_iron',[x,.92,z],[x,top+.35,z],.39,.48);m.box('blackened_iron',[x-.30,.90,z-.32],[x+.30,1.13,z+.32]);
 for h in [bottom+i*rise for i in range(count+1)]:
  for x in [-8.25,8.25]:beam(m,'blackened_iron',[x,h-.20,-4.28],[x,h-.20,4.28],.34,.42)
  for z in [-4.28,4.28]:beam(m,'olive_iron',[-8.25,h-.29,z],[8.25,h-.29,z],.30,.38)
  for x in [-6.75,6.75]:
   # Shared landing reaches both separate stair lanes where the two paths turn.
   deck_rect(m,'warm_street_stone',x,0,h,3.2,7.7,.45);m.box('pale_stair_nosing',[x-1.61,h-.11,-3.89],[x+1.61,h+.04,-3.74]);landing_rails(m,x,0,h,3.2,7.7,('north','south'),'blackened_iron')
 for i in range(count):
  h=bottom+i*rise
  for x in [-8.23,8.23]:
   beam(m,'olive_iron',[x,h+.20,-4.10],[x,h+rise-.20,4.10],.24,.29);beam(m,'dark_steel',[x,h+.20,4.10],[x,h+rise-.20,-4.10],.21,.27)
  # The two stair runs have opposite movement direction and separate depth lanes, no physical crossing.
  for lane in [-1,1]:
   sign=1 if lane<0 else -1;z=lane*Z;a=[-sign*5.15,h,z];b=[sign*5.15,h+rise,z];stair_linear(m,a,b,2.35,24,'iron')
  # Brace from each landing into exterior frame, not through stair treads.
  for x in [-6.5,6.5]:
   for z in [-4.06,4.06]:beam(m,'dark_steel',[x,h-.34,z],[x*.90,h-1.20,z*.93],.22,.25)
 # Separate footing connection pads make this generic infrastructure read as part of an existing stepped hillside.
 for x in [-6.5,6.5]:deck_rect(m,'warm_street_stone',x,0,bottom,4.20,8.20,.64)
 return m

def hybrid_cliff_route():
 m=Mesh();x0=-18.2;z=0;low=2.25;mid=7.36;top=12.65
 # Low timber span connecting two independently bearing cliff ledges.
 for x in [-17.0,-8.0]:pier(m,x,z,0,low-.22,2.45,4.3,'masonry_old')
 for zz in [-1.18,1.18]:beam(m,'trestle_darkwood',[x0,low-.49,zz],[-8.0,low-.49,zz],.38,.50)
 for a,b in zip(np.linspace(x0,-8,30)[:-1],np.linspace(x0,-8,30)[1:]):oriented_plate(m,'trestle_wood'if int((a-x0)*3)%3 else 'wood_pale_worn',[a+.012,low,z],[b-.012,low,z],3.05,.16)
 for zz in [-1.48,1.48]:edge_rail(m,[[x,low,zz]for x in np.linspace(x0+.12,-8.12,9)],'trestle_darkwood',1.02)
 # Steel intermediate climb, visible truss stringers and ground-mounted support piers.
 a=[-8,low,z];b=[3.35,mid,z];stair_linear(m,a,b,2.65,26,'iron')
 for x in [-4,1.1]:
  q=(x-a[0])/(b[0]-a[0]);h=low+(mid-low)*q
  for zz in [-1.15,1.15]:pier(m,x,zz,0,h-.36,1.12,1.12,'masonry_old');beam(m,'oxide_red_iron',[x,h-.38,zz],[x+1.25,h+.20,zz],.23,.28)
 # Broad, physically connected intermediate rock shelf and public stone ascent.
 deck_rect(m,'warm_street_stone',5.02,z,mid,3.85,6.3,.57);footing(m,'masonry_old',5.02,z,4.22,6.65,.2,mid-.57,.72);landing_rails(m,5.02,z,mid,3.85,6.3,('north','south'),'blackened_iron')
 a=[6.82,mid,z];b=[18.5,top,z];stair_linear(m,a,b,4.52,28,'stone')
 for x in [9.0,13.2,17.0]:
  q=(x-a[0])/(b[0]-a[0]);h=mid+(top-mid)*q;pier(m,x,z,0,h-.68,2.45,4.2,'masonry_old')
 for zz in [-2.55,2.55]:beam(m,'weathered_sandstone',[6.82,mid-.50,zz],[18.5,top-.50,zz],.43,.58)
 deck_rect(m,'warm_street_stone',20.32,z,top,3.9,7.0,.66);footing(m,'masonry_old',20.32,z,4.2,7.25,.12,top-.66,.71);landing_rails(m,20.32,z,top,3.9,7,('north','south','east'),'blackened_iron')
 return m

def curved_plate(m,ma,center,r0,r1,a0,a1,y,th,segments=28):
 cx,cz=center
 def pos(r,z,h):return [cx+r*math.sin(z),h,cz+r*math.cos(z)]
 angles=np.linspace(a0,a1,segments+1);T=[(pos(r0,t,y),pos(r1,t,y),pos(r0,t,y-th),pos(r1,t,y-th))for t in angles]
 for i in range(segments):
  A,B,C,E=T[i];F,G,H,I=T[i+1];m.quad(ma,A,B,G,F,[0,1,0]);m.quad(ma,C,H,I,E,[0,-1,0]);m.quad(ma,A,F,H,C,np.array([cx,0,cz])-np.array(A));m.quad(ma,B,E,I,G,np.array(B)-np.array([cx,0,cz]));
 for i,d in [(0,-1),(-1,1)]:
  A,B,C,E=T[i];t=angles[i];g=np.array([math.cos(t),0,-math.sin(t)])*d;m.quad(ma,A,C,E,B,g)
 return angles

def curved_transfer():
 m=Mesh();c=(0.,-7.0);r0=12.0;r1=19.2;a0=-math.radians(65);a1=math.radians(65);top=11.5
 angles=curved_plate(m,'civil_concrete',c,r0,r1,a0,a1,top,.83,32);curved_plate(m,'grey_roadstone',c,r0+.65,r1-.68,a0+.006,a1-.006,top+.06,.07,32);curved_plate(m,'warm_street_stone',c,r0,r0+.63,a0,a1,top+.16,.18,32);curved_plate(m,'warm_street_stone',c,r1-.66,r1,a0,a1,top+.16,.18,32)
 # Real open underneath; no center support blocking actual generic central passage.
 for th in np.radians([-57,-29,29,57]):
  x=c[0]+15.55*math.sin(th);z=c[1]+15.55*math.cos(th);pier(m,x,z,0,top-.83,2.7,3.6,'masonry_old');beam(m,'pale_granite',[x-1.84,top-.80,z],[x+1.84,top-.80,z],.47,.65)
  for rr in [r0+.12,r1-.12]:xx=c[0]+rr*math.sin(th);zz=c[1]+rr*math.cos(th);beam(m,'masonry_old',[x,top-3.6,z],[xx,top-.78,zz],.54,.68)
 for radius,parts in [(r1-.05,[(a0,a1)]),(r0+.05,[(a0,-.19),(.19,a1)])]:
  for l,h in parts:edge_rail(m,[[c[0]+radius*math.sin(t),top+.16,c[1]+radius*math.cos(t)]for t in np.linspace(l,h,max(3,int((h-l)*radius/1.35)+1))],'blackened_iron')
 # Lower public landing and stair through the grade separation, passing below the curved road deck before rising into its open inner gap.
 deck_rect(m,'warm_street_stone',-13.7,-1.2,.65,4.2,5.2,.63);a=[-12.05,.65,-1.2];b=[-.35,7.10,-1.2];stair_linear(m,a,b,2.80,31,'stone');pier(m,-7.0,-1.2,0,2.85,1.7,2.0,'masonry_old');deck_rect(m,'warm_street_stone',1.02,-1.8,7.10,3.1,3.2,.5);pier(m,1.02,-1.8,0,6.60,2.0,2.3,'masonry_old')
 # Complete rise in the inner void before the upper road starts; connect by a flat landing rather than penetrating the road slab.
 a=[1.02,7.10,-.20];b=[1.02,top+.16,4.55];stair_linear(m,a,b,2.65,24,'iron');pier(m,1.02,1.5,0,7.32,1.72,1.92,'masonry_old');beam(m,'olive_iron',[.0,7.32,1.5],[.0,8.40,1.82],.23,.31);beam(m,'olive_iron',[2.04,7.32,1.5],[2.04,8.40,1.82],.23,.31);deck_rect(m,'warm_street_stone',1.02,5.17,top+.16,2.9,1.36,.3)
 # Small genuine public lower cross street slab, separate from the upper road deck.
 deck_rect(m,'grey_roadstone',0,10.0,.58,16.0,3.5,.58)
 return m

def double_descent_gateway():
 m=Mesh();low=1.35;mid=7.45;top=13.60
 # Three separate broad street-level terraces. The middle/upper pass-through band visibly carries an independent public level.
 deck_rect(m,'warm_street_stone',0,-11.0,top,25.0,5.4,.70);deck_rect(m,'warm_street_stone',0,.0,mid,25.0,6.2,.65);deck_rect(m,'warm_street_stone',0,12.8,low,25.0,6.4,.72)
 for x in [-10.3,10.3]:
  pier(m,x,-11.0,0,top-.67,2.45,4.0,'masonry_old');pier(m,x,.05,0,mid-.65,2.15,4.7,'masonry_old')
 # High rear structural shoulders leave a true wide lower street void in the central span.
 footing(m,'masonry_old',0,-13.2,25.0,2.0,.2,top-.74,.84);beam(m,'weathered_sandstone',[-10.8,top-.82,-8.42],[10.8,top-.82,-8.42],.85,.92);beam(m,'weathered_sandstone',[-10.8,mid-.78,2.78],[10.8,mid-.78,2.78],.72,.86)
 # Broad retaining shoulder mineral courses on actual generic rear structural mass.
 for h in [2.10,5.15,8.22,11.30]:
  m.box('ochre_sandstone',[-10.6,h,-12.42],[10.6,h+.17,-12.06]);
 # Actual framed open central mid-to-lower gateway; side shoulders and lintel only, no hidden solid blocking it.
 for x in [-5.5,5.5]:pier(m,x,1.0,0,mid-.65,1.75,2.2,'masonry_old')
 beam(m,'pale_granite',[-6.0,mid-.67,1.0],[6.0,mid-.67,1.0],.68,.82)
 # Opposite oblique descents (two distinct flights tied to a real cross-street terrace, not a scissor shaft).
 stair_linear(m,[-10.1,top,-6.55],[8.2,mid,-5.0],3.25,31,'stone')
 stair_linear(m,[8.2,mid,4.85],[-9.9,low,7.9],3.42,31,'stone')
 for a,b in [([-10.1,top,-6.55],[8.2,mid,-5.0]),([8.2,mid,4.85],[-9.9,low,7.9])]:
  A,B,u,v,L=frame_path(a,b)
  for t in [.29,.63]:
   q=A+(B-A)*t
   if q[1]>2.3:pier(m,q[0],q[2],0,q[1]-.68,2.30,2.75,'masonry_old')
 # Real connection pads on the open side of angled flights; no pad spans the stair tread run.
 for x,z,y,w,d in [(-11.9,-7.1,top,3.6,4.9),(10.1,-4.5,mid,3.8,3.5),(10.15,4.0,mid,3.9,3.8),(-11.8,9.0,low,3.8,3.8)]:
  deck_rect(m,'warm_street_stone',x,z,y,w,d,.55);pier(m,x,z,0,y-.53,1.5,1.65,'masonry_old') if y>2.2 else None
 # Tile bands and long outer guards, with arrival ends intentionally left open on each real terrace.
 for x,z,h in [(0,-11.,top),(0,0,mid),(0,12.8,low)]:m.box('worn_terracotta_tile',[x-11.85,h-.02,z-.60],[x+11.85,h+.04,z+.60]);
 landing_rails(m,0,-11.,top,24.8,5.2,('north',),'blackened_iron')
 # North terrace guard spans explicitly leave the two actual arriving stair widths clear.
 for z,h,gap in [(-2.98,mid,10.1),(9.71,low,-11.8)]:
  for a,b in [(-12.4,gap-1.95),(gap+1.95,12.4)]:
   if b-a>.2:edge_rail(m,[[x,h,z]for x in np.linspace(a,b,max(2,int((b-a)/1.35)+1))],'blackened_iron')
 deck_rect(m,'grey_roadstone',0,.9,.58,21.0,4.3,.56)
 return m

def corner_gallery():
 m=Mesh();low=.72;mid=7.7;coretop=11.4
 # A generic heavy masonry corner bearing core, not an invented whole building. It supports open public galleries on three sides.
 footing(m,'masonry_old',0,0,8.6,6.9,.12,coretop,.88);m.box('pale_granite',[-4.22,coretop-.45,-3.30],[4.22,coretop+.08,3.30]);
 # Broad real buttress/coursing relief on existing generic core faces, below/above—not across—the gallery.
 for h,w,d in [(.32,8.85,7.1),(2.2,8.22,6.58),(5.05,8.00,6.40),(7.04,7.92,6.34),(9.72,7.7,6.18)]:
  m.box('weathered_sandstone',[-w/2,h,-d/2],[w/2,h+.16,d/2]);
 for x in [-2.7,2.7]:
  footing(m,'damp_masonry',x,3.24,.78,.64,.22,.78,.90);footing(m,'ochre_sandstone',x,3.14,.64,.68,.68,6.91,.78);m.box('pale_granite',[x-.46,6.69,2.80],[x+.46,6.91,3.77]);
 # Broad corner masonry coursing and weathered iron frame around gallery levels.
 for x in [-3.8,3.8]:
  for h in [2.2,4.6,7.3,9.7]:m.box('weathered_sandstone',[x-.40,h-.24,-3.21],[x+.40,h+.21,3.21]);
 for z in [-3.00,3.00]:m.box('ochre_sandstone',[-3.96,mid-.48,z-.22],[3.96,mid-.08,z+.22]);
 # Three-sided L/U open gallery, genuine visible outer bearing brackets and deck plates.
 for x,z,w,d in [(0,4.65,18.9,3.45),(-6.50,.0,4.35,6.05),(6.50,.0,4.35,6.05)]:
  deck_rect(m,'warm_street_stone',x,z,mid,w,d,.61)
 for x in [-8.8,-4.8,4.8,8.8]:
  z=5.8;pier(m,x,z,0,mid-.61,1.56,1.7,'masonry_old');beam(m,'dark_steel',[x,mid-.69,z],[x*.45,mid-2.4,2.65],.31,.41);beam(m,'blackened_iron',[x,mid-.69,z],[x*.45,mid-.69,2.65],.30,.38)
 for side in [-1,1]:
  for z in [-2.55,1.2]:
   x=side*8.30;pier(m,x,z,0,mid-.61,1.5,1.7,'masonry_old');beam(m,'olive_iron',[x,mid-.69,z],[side*3.85,mid-2.35,z],.33,.43);beam(m,'blackened_iron',[x,mid-.66,z],[side*3.85,mid-.66,z],.31,.41)
 landing_rails(m,0,4.65,mid,18.9,3.45,('south',),'blackened_iron');landing_rails(m,-6.5,0,mid,4.35,6.05,('west',),'blackened_iron');landing_rails(m,6.5,0,mid,4.35,6.05,('east','north'),'blackened_iron')
 # Side two-stage lower access stair. Horizontal turn landing joins explicit gallery deck without blocking the corner.
 a=[-17.0,low,-12.0];b=[-7.0,4.16,-12.0];stair_linear(m,a,b,2.75,20,'iron');pier(m,-12,-12,0,2.1,1.5,1.8,'masonry_old');deck_rect(m,'warm_street_stone',-5.5,-12.,4.16,3.0,3.0,.45);pier(m,-5.5,-12.,0,3.70,1.72,1.9,'masonry_old')
 a=[-5.5,4.16,-10.5];b=[-5.5,mid,-3.25];stair_linear(m,a,b,2.70,20,'iron');pier(m,-5.5,-7.1,0,5.05,1.5,1.9,'masonry_old');beam(m,'olive_iron',[-6.49,5.05,-7.1],[-6.49,5.53,-6.9],.23,.30);beam(m,'olive_iron',[-4.51,5.05,-7.1],[-4.51,5.53,-6.9],.23,.30);deck_rect(m,'warm_street_stone',-5.5,-3.03,mid,2.85,.53,.24)
 # Broad lower corner street platform and one open cantilever-side apron; no new skyline building.
 deck_rect(m,'grey_roadstone',-12.35,-12.,low,10.0,4.2,.65);deck_rect(m,'walk_patina',0,5.8,.60,17.8,3.05,.55)
 return m

if __name__=='__main__':
 models=[('offset-dual-scissor-stair-spine',scissor_spine),('hybrid-plank-iron-stone-cliff-route',hybrid_cliff_route),('curved-grade-separated-road-stair-transfer',curved_transfer),('double-descent-split-level-terrace-gateway',double_descent_gateway),('wraparound-corner-gallery-stair-bearing',corner_gallery)];rows=[]
 for name,make in models:
  row=make().export(name+'-far-lod');rows.append(row);print(row,flush=True)
 r={'scope':'Five lower-detail geometry variants of independently authored standalone major hillside circulation architecture art design families; zero new distinct design families relative to canonical bank, generic local metres. No source game data, source geometry, source identity, placement, exact source fit, navigation or game integration. Standard glTF binary meshes with embedded periodic PBR base-color, tangent normal and occlusion/roughness/metallic maps.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(r,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independent generic periodic seeded texture material fields with explicit narrow symmetric seam regularization; repeated edge means verify exact continuous tile boundaries.','materials':QA},indent=2)+'\n')
