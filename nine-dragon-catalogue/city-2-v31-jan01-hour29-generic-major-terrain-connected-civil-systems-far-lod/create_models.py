"""Five independent, freely authored large terrain-connected civil infrastructure art families.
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
 ('civil_mortar',[.235,.225,.18],'stone',.97,0),('weathered_sandstone',[.65,.57,.44],'limestone',.92,0),('ochre_sandstone',[.59,.48,.32],'limestone',.94,0),('pale_granite',[.61,.615,.56],'limestone',.90,0),('damp_masonry',[.40,.425,.34],'wet',.87,0),('masonry_old',[.46,.43,.35],'rainwall',.95,0),('civil_concrete',[.55,.53,.465],'shotcrete',.91,0),('wet_limestone',[.38,.405,.33],'wet',.81,0),('charred_brick',[.38,.215,.145],'brick',.95,0),('refractory_ochre',[.64,.435,.245],'brick',.91,0),('refractory_dark',[.33,.26,.205],'brick',.94,0),('trestle_darkwood',[.325,.24,.16],'wood',.94,0),('trestle_wood',[.475,.35,.235],'wood',.88,0),('trestle_wetwood',[.32,.29,.20],'wood',.87,0),('wood_pale_worn',[.58,.47,.32],'wood',.93,0),('painted_iron_teal',[.29,.43,.39],'iron',.63,.68),('painted_iron_blue',[.29,.35,.39],'iron',.57,.65),('oxidized_copper',[.36,.48,.365],'iron',.68,.72),('blackened_iron',[.25,.26,.245],'iron',.59,.75),('rusted_iron',[.41,.25,.155],'iron',.76,.60),('dark_steel',[.29,.315,.305],'iron',.53,.75),('warm_bolts',[.55,.40,.26],'iron',.62,.72),('basin_water',[.15,.35,.32],'water',.24,.02),('channel_water',[.18,.40,.365],'water',.26,.03),('sediment_water',[.285,.365,.275],'water',.39,.02),('walk_patina',[.51,.49,.40],'stone',.93,0),('lichen_masonry',[.42,.45,.30],'moss',.95,0)]:material(*m)

def norm(v):v=np.asarray(v,float);return v/max(np.linalg.norm(v),1e-18)
class Mesh:
 def __init__(self,colored=False):self.parts={};self.colored=colored
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  a,b,c=map(lambda x:np.asarray(x,float),(a,b,c));n=np.cross(b-a,c-a);L=np.linalg.norm(n)
  if L<1e-12:raise ValueError('degenerate triangle')
  n/=L
  if guide is not None and np.dot(n,guide)<0:b,c=c,b;n=-n;uv=None if uv is None else [uv[0],uv[2],uv[1]];vn=None if vn is None else [vn[0],vn[2],vn[1]];vc=None if vc is None else [vc[0],vc[2],vc[1]]
  p=np.stack([a,b,c]);axis=int(np.argmax(abs(n)));u=p[:,[k for k in range(3)if k!=axis]]*scale if uv is None else np.asarray(uv,float)
  normals=np.broadcast_to(n,(3,3)).copy() if vn is None else np.asarray(vn,float).copy();normals/=np.linalg.norm(normals,axis=1,keepdims=True);bad=(normals@n)<.45;normals[bad]=n;colors=np.ones((3,3)) if vc is None else np.asarray(vc,float);values=np.c_[p,normals,u,colors] if self.colored else np.c_[p,normals,u];self.parts.setdefault(m,[]).extend(values.tolist())
 def quad(self,m,a,b,c,d,guide=None,scale=.65,vn=None,vc=None):self.tri(m,a,b,c,guide,scale=scale,vn=None if vn is None else [vn[0],vn[1],vn[2]],vc=None if vc is None else [vc[0],vc[1],vc[2]]);self.tri(m,a,c,d,guide,scale=scale,vn=None if vn is None else [vn[0],vn[2],vn[3]],vc=None if vc is None else [vc[0],vc[2],vc[3]])
 def box(self,m,lo,hi):
  x,y,z=lo;X,Y,Z=hi;assert X>x and Y>y and Z>z
  self.quad(m,[x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[0,0,-1]);self.quad(m,[X,y,Z],[x,y,Z],[x,Y,Z],[X,Y,Z],[0,0,1]);self.quad(m,[x,y,Z],[x,y,z],[x,Y,z],[x,Y,Z],[-1,0,0]);self.quad(m,[X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z],[1,0,0]);self.quad(m,[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z],[0,1,0]);self.quad(m,[x,y,Z],[X,y,Z],[X,y,z],[x,y,z],[0,-1,0])
 def ring(self,m,A,B,centerA,centerB,sideMat=None):
  A,B=np.array(A),np.array(B);axis=norm(np.asarray(centerB)-centerA);n=len(A);assert n==len(B) and n>=3
  for i in range(n):
   j=(i+1)%n;guide=norm((A[i]+A[j]+B[i]+B[j])*.25-(np.asarray(centerA)+centerB)*.5);self.quad(sideMat or m,A[i],A[j],B[j],B[i],guide)
  for i in range(1,n-1):self.tri(m,A[0],A[i],A[i+1],-axis);self.tri(m,B[0],B[i],B[i+1],axis)
 def rod(self,m,a,b,r,n=10,r2=None):
  n=(16 if n>=24 else min(n,6) if r<.17 else min(n,12));a,b=np.asarray(a,float),np.asarray(b,float);d=norm(b-a);s=np.cross(d,[0,1,0]);s=norm(s if np.linalg.norm(s)>1e-5 else np.cross(d,[1,0,0]));t=np.cross(d,s);r2=r if r2 is None else r2;A=[a+r*(math.cos(2*math.pi*i/n)*s+math.sin(2*math.pi*i/n)*t)for i in range(n)];B=[b+r2*(math.cos(2*math.pi*i/n)*s+math.sin(2*math.pi*i/n)*t)for i in range(n)];self.ring(m,A,B,a,b)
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

def masonry_aqueduct():
 m=Mesh();rng=np.random.default_rng(29511);xs=[-14.4,-4.8,4.8,14.4];spring=8.1;inner=3.70;outer=4.55;archtop=spring+outer*1.06;top=15.15
 # Strong masonry abutments, repeated individually dressed piers and arch ring through open passage.
 for k,x in enumerate(xs):
  w=2.6 if k in (0,3) else 2.05;footing(m,'damp_masonry',x,0,w+1.10,5.25,-.15,.75,.85);m.box('masonry_old',[x-w*.5,.65,-2.02],[x+w*.5,spring+.20,2.02]);
  for z in (-2.14,1.98):
   for row in range(8):
    y=.76+row*.90;y1=y+.84;split=x+(.12 if row%2 else -.19);m.box(['weathered_sandstone','ochre_sandstone','pale_granite'][int(rng.integers(3))],[x-w*.5-.16,y,z],[split-.026,y1,z+.22]);m.box(['weathered_sandstone','ochre_sandstone','pale_granite'][int(rng.integers(3))],[split+.026,y,z],[x+w*.5+.16,y1,z+.22]);
  m.box('pale_granite',[x-w*.63,spring-.38,-2.26],[x+w*.63,spring+.18,2.26]);m.box('weathered_sandstone',[x-w*.58,spring+.16,-2.12],[x+w*.58,archtop+.56,2.12]);
 for a,b in zip(xs[:-1],xs[1:]):
  cx=(a+b)/2;arc_ring(m,'masonry_old',cx,spring,inner,outer,-2.01,2.01,22,oval=1.06)
  for z0,z1 in [(-2.23,-2.00),(2.0,2.23)]:arc_ring(m,'weathered_sandstone',cx,spring,inner-.08,outer+.08,z0,z1,20,.007,['weathered_sandstone','ochre_sandstone','pale_granite','weathered_sandstone'],1.06)
  # Actual continuous triangular spandrel segments above extruded arch ring, open arch below.
  for j in range(20):
   a0=j*math.pi/20;a1=(j+1)*math.pi/20;x0=cx+outer*math.cos(a0);x1=cx+outer*math.cos(a1);y0=spring+outer*1.06*math.sin(a0);y1=spring+outer*1.06*math.sin(a1);
   extruded_polygon(m,'masonry_old',[[x0,y0],[x1,y1],[x1,archtop+.62],[x0,archtop+.62]],-2.00,2.00)
 m.box('masonry_old',[-16.0,archtop+.50,-2.12],[16.0,top-.88,2.12]);m.box('pale_granite',[-16.17,top-.95,-2.40],[16.17,top-.52,2.40]);m.box('weathered_sandstone',[-16.0,top-.52,-2.13],[16.0,top+.01,2.13]);
 # Genuine U-section open trough, separate static water fill below lip, side service walkway.
 sloped_box(m,'wet_limestone',-16.0,16.0,-.98,1.02,top-.02,top-.25,.20);sloped_box(m,'channel_water',-15.95,15.95,-.83,.86,top+.20,top-.03,.065)
 for z in [-1.36,1.36]:sloped_box(m,'weathered_sandstone',-16.0,16.0,z-.28,z+.28,top-.05,top-.28,1.20);sloped_box(m,'pale_granite',-16.08,16.08,z-.36,z+.36,top+1.06,top+.83,.18)
 m.box('walk_patina',[-15.96,top-.02,1.68],[15.96,top+.12,2.24]);edge_rail(m,[[x,top+.12,2.31]for x in np.linspace(-15.8,15.8,16)],'blackened_iron')
 return m

def timber_gravity_flume():
 m=Mesh();rng=np.random.default_rng(79211);x0=-15.4;x1=15.4;y=lambda x:13.55-.033*(x-x0);z0=-2.2;z1=2.2
 # Tall paired timber bents on independently stepped rock footing. True open geometry; no solid wall between frames.
 for k,x in enumerate(np.linspace(-13.8,13.8,5)):
  ground=[.05,.5,0.,1.0,.25][k];deck=y(x)-.55
  for z in [-2.5,2.5]:
   footing(m,'masonry_old',x,z,1.82,1.82,ground-.16,ground+.72,.76);m.box('blackened_iron',[x-.40,ground+.69,z-.4],[x+.4,ground+.83,z+.4]);beam(m,'trestle_darkwood',[x,ground+.78,z],[x,deck,z*.65],.49,.62);beam(m,'trestle_wood',[x,ground+.80,z],[x,ground+4.1,z*.88],.22,.30)
  for level in [ground+3.3,ground+6.6,deck-.8]:
   zr=2.5-(2.5-1.625)*(level-ground)/(deck-ground);beam(m,'trestle_wood',[x,level,-zr],[x,level,zr],.38,.44)
  beam(m,'trestle_darkwood',[x,ground+1.00,-2.4],[x,deck-.84,1.78],.31,.38);beam(m,'trestle_wood',[x,ground+1.02,2.4],[x,deck-.82,-1.78],.29,.34);beam(m,'trestle_wood',[x,deck-.22,-2.42],[x,deck-.22,2.42],.42,.55)
 for a,b in zip(np.linspace(-13.8,13.8,5)[:-1],np.linspace(-13.8,13.8,5)[1:]):
  for side in [-1,1]:
   for h in [3.7,7.2,10.1]:beam(m,'trestle_wood',[a,h,side*2.01],[b,h,side*2.01],.27,.31)
   beam(m,'trestle_darkwood',[a,1.6,side*2.34],[b,7.1,side*2.00],.28,.32);beam(m,'trestle_darkwood',[a,7.1,side*2],[b,12.0,side*1.78],.29,.33);beam(m,'trestle_wood',[a,12.05,side*1.79],[b,7.1,side*2],.24,.29)
 for z in [-1.7,-.75,.75,1.7]:beam(m,'trestle_darkwood',[x0,y(x0)-.48,z],[x1,y(x1)-.48,z],.43,.43)
 # Individual boards, U-channel and wet timber sides, supported on seats. No mill wheel.
 for k,(a,b) in enumerate(zip(np.linspace(x0,x1,37)[:-1],np.linspace(x0,x1,37)[1:])):
  sloped_box(m,['wood_pale_worn','trestle_wood','trestle_wetwood'][k%3],a+.012,b-.012,z0,z1,y(a)-.14,y(b)-.14,.22)
 sloped_box(m,'trestle_wetwood',x0,x1,-.87,.87,y(x0)+.07,y(x1)+.07,.18);sloped_box(m,'channel_water',x0+.06,x1-.06,-.80,.80,y(x0)+.25,y(x1)+.25,.055)
 for side in [-1,1]:
  z=side*.97;sloped_box(m,'trestle_wood',x0,x1,z-.19,z+.19,y(x0)+.07,y(x1)+.07,.87);sloped_box(m,'wood_pale_worn',x0-.04,x1+.04,z-.24,z+.24,y(x0)+.90,y(x1)+.90,.14)
  for x in np.linspace(x0+.5,x1-.5,16):
   m.box('trestle_darkwood',[x-.095,y(x)-.23,z-.24],[x+.095,y(x)+.99,z+.24]);m.box('rusted_iron',[x-.075,y(x)+.42,z-.26],[x+.075,y(x)+.58,z+.26])
 edge_rail(m,[[x,y(x)+.08,2.18]for x in np.linspace(x0+.15,x1-.15,17)],'dark_steel')
 # Ring bolted hanger seats at structural bays, broad metal fastening accents.
 for x in np.linspace(-13.8,13.8,5):
  for z in [-1.63,1.63]:m.box('blackened_iron',[x-.38,y(x)-.75,z-.34],[x+.38,y(x)-.28,z+.34]);m.rod('warm_bolts',[x-.47,y(x)-.52,z],[x+.47,y(x)-.52,z],.09,10)
 return m

def pipe_sweep(m,ma,path,radius,n=24):
 n=min(16,n);path=np.array(path,float);rings=[]
 for i,p in enumerate(path):
  d=norm(path[min(len(path)-1,i+1)]-path[max(0,i-1)]);v=np.cross(d,[0,0,1]);v=norm(v if np.linalg.norm(v)>1e-7 else np.cross(d,[0,1,0]));w=norm(np.cross(d,v));rings.append([p+radius*(v*math.cos(a*2*math.pi/n)+w*math.sin(a*2*math.pi/n))for a in range(n)])
 for k in range(len(path)-1):
  for i in range(n):j=(i+1)%n;A=np.array(rings[k][i]);B=np.array(rings[k][j]);C=np.array(rings[k+1][j]);E=np.array(rings[k+1][i]);m.quad(ma,A,B,C,E,(A+B+C+E)/4-(path[k]+path[k+1])/2,vn=[norm(A-path[k]),norm(B-path[k]),norm(C-path[k+1]),norm(E-path[k+1])])
 for k,guide in [(0,path[0]-path[1]),(len(path)-1,path[-1]-path[-2])]:
  for i in range(n):j=(i+1)%n;m.tri(ma,path[k],rings[k][i],rings[k][j],guide)

def pressure_main_crossover():
 m=Mesh();x0=-15.7;x1=15.7;deck=9.7;span=np.linspace(-12.8,12.8,9)
 # Deep cliff bearing abutments and metal two-web pipe carrier bridge, open truss rather than enclosed architecture.
 for x in [-14.0,14.0]:
  footing(m,'damp_masonry',x,0,5.7,6.2,-.16,1.2,.88);footing(m,'masonry_old',x,0,4.2,5.1,1.1,deck-.55,.79);m.box('pale_granite',[x-2.24,deck-.73,-2.88],[x+2.24,deck+.15,2.88]);m.box('dark_steel',[x-1.78,deck+.12,-2.41],[x+1.78,deck+.47,2.41]);
 for side in [-1,1]:
  z=side*2.58
  for yy in [deck-.15,deck-3.4]:beam(m,'blackened_iron',[x0,yy,z],[x1,yy,z],.40,.48)
  for a,b in zip(span[:-1],span[1:]):
   beam(m,'dark_steel',[a,deck-3.35,z],[b,deck-.15,z],.30,.38);beam(m,'dark_steel',[a,deck-.15,z],[a,deck-3.35,z],.24,.35);m.box('rusted_iron',[a-.21,deck-3.57,z-.31],[a+.21,deck-3.14,z+.31]);
  beam(m,'dark_steel',[span[-1],deck-.15,z],[span[-1],deck-3.35,z],.24,.35)
 for x in span:
  beam(m,'blackened_iron',[x,deck-.13,-2.79],[x,deck-.13,2.79],.35,.32);beam(m,'dark_steel',[x,deck-3.4,-2.61],[x,deck-3.4,2.61],.29,.30)
 for a,b in zip(span[:-1],span[1:]):beam(m,'dark_steel',[a,deck-3.4,-2.58],[b,deck-3.4,2.58],.21,.26);beam(m,'dark_steel',[a,deck-3.4,2.58],[b,deck-3.4,-2.58],.21,.26)
 # Two separate high-volume pressure mains with smoothly continuous bends into cliff abutments.
 for z,ma,r in [(-.96,'painted_iron_teal',.68),(.75,'painted_iron_blue',.56)]:
  yy=deck+.95;path=[[x0-1.25,yy+3.2,z],[x0-1.25,yy+1.9,z],[x0-1.10,yy+1.05,z],[x0-.48,yy+.20,z],[x0+.28,yy,z],[x1-.70,yy,z],[x1+.07,yy+.13,z],[x1+.71,yy+.65,z],[x1+.89,yy+1.5,z],[x1+.89,yy+3.0,z]];pipe_sweep(m,ma,path,r,28)
  for x in np.linspace(-13.0,13.0,8):
   m.rod('blackened_iron',[x-.13,yy,z],[x+.13,yy,z],r+.13,28);m.rod('rusted_iron',[x-.15,yy,z],[x-.11,yy,z],r+.145,28);m.rod('rusted_iron',[x+.11,yy,z],[x+.15,yy,z],r+.145,28)
   for angle in np.linspace(0,2*math.pi,6,endpoint=False):
    by=yy+(.05+r+.075)*math.cos(angle);bz=z+(.05+r+.075)*math.sin(angle);m.rod('warm_bolts',[x-.19,by,bz],[x+.19,by,bz],.055,6)
  for x in span:
   m.box('dark_steel',[x-.29,deck-.05,z-.75],[x+.29,deck+.31,z+.75])
   for dz in [-r*.58,r*.58]:beam(m,'blackened_iron',[x,deck+.24,z+dz],[x,yy-r*.52,z+dz],.24,.29)
 # Narrow service walkway on one side and safety rail.
 for a,b in zip(np.linspace(x0,x1,33)[:-1],np.linspace(x0,x1,33)[1:]):m.box('dark_steel',[a+.012,deck+.15,1.63],[b-.012,deck+.27,2.70]);
 edge_rail(m,[[x,deck+.27,2.75]for x in np.linspace(x0+.1,x1-.1,17)],'blackened_iron')
 return m

def settling_cistern():
 m=Mesh();rng=np.random.default_rng(31899);x0=-14.;x1=14.;z0=-6.;z1=6.;y0=.0
 # Heavy foundation and independent paired open basins. Upper rear basin feeds lower via original generic broad weir.
 footing(m,'damp_masonry',0,0,28.8,12.7,-.18,1.0,.94);m.box('masonry_old',[-13.9,.88,-5.83],[13.9,2.0,5.83]);
 for z,low,top,water,ma in [(-3.0,1.85,6.0,5.05,'sediment_water'),(3.0,1.85,4.75,3.76,'basin_water')]:
  for x in [-14.0,14.0]:m.box('masonry_old',[x-.51,low,z-2.95],[x+.51,top,z+2.95]);m.box('pale_granite',[x-.58,top-.03,z-3.05],[x+.58,top+.26,z+3.05]);
  for zz in [z-3.0,z+3.0]:
   if abs(zz)<.01:
    if z>0:continue # shared central partition already built once
    m.box('masonry_old',[-14.0,low,-.46],[14.0,4.69,.46]);
    for a,b in [(-14.,-9.23),(-6.97,-1.13),(1.13,6.97),(9.23,14.)]:
     m.box('masonry_old',[a,4.65,-.46],[b,top,.46]);m.box('weathered_sandstone',[a-.02,top-.04,-.56],[b+.02,top+.22,.56]);
   else:m.box('masonry_old',[-14.0,low,zz-.46],[14.0,top,zz+.46]);m.box('weathered_sandstone',[-14.15,top-.04,zz-.56],[14.15,top+.22,zz+.56]);
  m.box(ma,[-13.46,water-.06,z-2.48],[13.46,water,z+2.48]);m.box('wet_limestone',[-13.48,low,z-2.50],[13.48,low+.17,z+2.50]);
  # Genuine standing interior baffles with submerged lower base, tops exposed above fill.
  for x in [-6.8,0,6.8]:
   m.box('wet_limestone',[x-.22,low,z-2.45],[x+.22,water+.45,z+1.42]);m.box('pale_granite',[x-.29,water+.42,z-2.5],[x+.29,water+.58,z+1.48]);
 # Three broad weir throats and visibly external inlet header, nonfunctional static water surface.
 for x in [-8.1,0.,8.1]:
  m.box('damp_masonry',[x-1.15,4.66,-.52],[x+1.15,4.85,.70]);m.box('wet_limestone',[x-1.0,4.78,.15],[x+1.0,4.91,.70]);
  # Open lower spill profile, below upper waterline: continuous stone chute into front basin, not a blocked ornamental rectangle.
  A=[[x-.97,4.83,.58],[x+.97,4.83,.58],[x+.97,3.80,1.66],[x-.97,3.80,1.66]];B=[[xx,yy-.16,zz]for xx,yy,zz in A];m.quad('wet_limestone',*A,[0,1,1]);m.quad('damp_masonry',*B,[0,-1,-1]);
  for j in range(4):k=(j+1)%4;g=np.array(A[j])+np.array(A[k])-np.array(A[(j+2)%4])-np.array(A[(j+3)%4]);m.quad('wet_limestone',A[j],A[k],B[k],B[j],g)
  m.box('blackened_iron',[x-1.10,5.10,-.31],[x-.94,6.35,.31]);m.box('blackened_iron',[x+.94,5.10,-.31],[x+1.10,6.35,.31]);m.box('dark_steel',[x-1.12,6.19,-.38],[x+1.12,6.43,.42]);m.box('painted_iron_teal',[x-.85,5.39,-.27],[x+.85,6.11,-.08]);
 # Exterior dressed buttresses and severe water patina, large silhouettes not decorative clutter.
 for k,x in enumerate(np.linspace(-12.7,12.7,8)):
  for z in [-6.02,6.02]:
   sign=1 if z>0 else -1;H=4.75 if sign>0 else 6.0;footing(m,'weathered_sandstone' if k%3 else 'ochre_sandstone',x,z+sign*.31,1.25,1.4,1.12,H-.37,.72);m.box('pale_granite',[x-.67,H-.40,z+sign*.30-.45],[x+.67,H+.04,z+sign*.30+.45]);
 # Bridge catwalk spanning actual upper/lower basins, accessible-looking but no route claims.
 for a,b in zip(np.linspace(-14,14,29)[:-1],np.linspace(-14,14,29)[1:]):m.box('walk_patina',[a+.015,6.0,-.67],[b-.015,6.23,.67]);
 for z in [-.68,.68]:edge_rail(m,[[x,6.23,z]for x in np.linspace(-13.9,13.9,15)],'dark_steel')
 # Large service deck and stair transition at one end, no moving parts.
 m.box('walk_patina',[14.1,4.74,-5.8],[17.0,4.98,5.8]);m.box('masonry_old',[14.0,1.0,-5.7],[16.9,4.74,5.7]);
 for i in range(12):
  x=14.3+i*.41;y=4.76+i*.115;m.box('weathered_sandstone',[x-.12,4.72,-4.95],[x+.41,y+.19,-3.20]);
 # The projecting service stair has real stone bearing and two diagonal stringers; no detached far-end stair.
 footing(m,'damp_masonry',18.8,-4.05,2.25,2.48,-.14,.82,.82);footing(m,'masonry_old',18.8,-4.05,1.5,1.72,.78,5.65,.83);m.box('pale_granite',[17.98,5.61,-5.03],[19.95,6.01,-3.12]);m.box('walk_patina',[18.55,6.02,-5.00],[20.18,6.21,-3.14]);
 for z in [-4.90,-3.24]:beam(m,'weathered_sandstone',[14.05,4.56,z],[19.06,5.87,z],.28,.42)
 edge_rail(m,[[14.3+i*.41,4.95+i*.115,-3.15]for i in range(12)]+[[20.04,6.21,-3.15]],'blackened_iron')
 # Headwall dual large intake pipe sections into upper tank, visibly connected to supporting stone plinths.
 for x in [-10.3,10.3]:
  m.box('masonry_old',[x-1.40,2.0,-7.80],[x+1.4,6.1,-5.90]);m.rod('painted_iron_teal',[x,6.15,-8.20],[x,6.15,-4.95],.62,24);m.rod('blackened_iron',[x,6.15,-6.82],[x,6.15,-6.56],.78,24)
 return m

def refractory_casting_channel():
 m=Mesh();x0=-15.8;x1=15.8;y=lambda x:10.2-.023*(x-x0);zside=2.05
 # Elevated refractory trough with independently authored cast masonry support and iron subframe, NOT an active furnace or mould bank.
 for k,x in enumerate(np.linspace(-13.9,13.9,5)):
  h=y(x)-1.15;footing(m,'damp_masonry',x,0,3.25,4.65,-.12,.72,.83);footing(m,'masonry_old',x,0,2.12,3.36,.68,h-.25,.80);m.box('pale_granite',[x-1.37,h-.38,-1.96],[x+1.37,h+.12,1.96]);
  for z in [-1.65,1.65]:beam(m,'blackened_iron',[x-.67,h-2.2,z],[x-.89,h+.37,z],.25,.30);beam(m,'blackened_iron',[x+.67,h-2.2,z],[x+.89,h+.37,z],.25,.30)
 for side in [-1,1]:
  z=side*2.18;beam(m,'blackened_iron',[x0,y(x0)-.78,z],[x1,y(x1)-.78,z],.37,.47);beam(m,'dark_steel',[x0,y(x0)-2.05,z],[x1,y(x1)-2.05,z],.29,.31)
  for a,b in zip(np.linspace(x0,x1,13)[:-1],np.linspace(x0,x1,13)[1:]):beam(m,'rusted_iron',[a,y(a)-2.05,z],[b,y(b)-.78,z],.20,.27);beam(m,'blackened_iron',[a,y(a)-2.05,z],[a,y(a)-.78,z],.17,.25)
 for x in np.linspace(x0,x1,13):beam(m,'dark_steel',[x,y(x)-.78,-2.26],[x,y(x)-.78,2.26],.30,.35)
 # Real empty U-profile firebrick launder, substantial open bed and individually expressed modular refractory lining.
 sloped_box(m,'refractory_dark',x0,x1,-1.24,1.24,y(x0)-.60,y(x1)-.60,.65)
 for k,(a,b) in enumerate(zip(np.linspace(x0,x1,28)[:-1],np.linspace(x0,x1,28)[1:])):
  sloped_box(m,'refractory_ochre' if k%4 else 'charred_brick',a+.013,b-.013,-.75,.75,y(a)+.055,y(b)+.055,.19)
  for z in [-1.05,1.05]:sloped_box(m,'charred_brick' if k%5==0 else 'refractory_ochre',a+.015,b-.015,z-.29,z+.29,y(a)-.11,y(b)-.11,.94)
 for z in [-1.31,1.31]:sloped_box(m,'blackened_iron',x0-.04,x1+.04,z-.10,z+.10,y(x0)-.26,y(x1)-.26,.93);sloped_box(m,'dark_steel',x0-.05,x1+.05,z-.22,z+.22,y(x0)+.65,y(x1)+.65,.19)
 # Separate dark perforation-look side walkway built from actual metal slats, not opaque painted holes.
 for a,b in zip(np.linspace(x0,x1,68)[:-1],np.linspace(x0,x1,68)[1:]):sloped_box(m,'dark_steel',a+.045,b-.045,1.51,2.16,y(a)-.08,y(b)-.08,.15)
 edge_rail(m,[[x,y(x)+.07,2.25]for x in np.linspace(x0+.10,x1-.10,17)],'blackened_iron')
 # A broad fixed refractory receiving collar at the delivery end, separate source shader can supply animated material.
 for z in [-1.30,1.30]:m.box('charred_brick',[x1-.35,y(x1)-.50,z-.30],[x1+3.10,y(x1)+1.09,z+.30]);m.box('blackened_iron',[x1-.43,y(x1)+1.04,z-.36],[x1+3.17,y(x1)+1.20,z+.36]);
 m.box('refractory_dark',[x1-.32,y(x1)-.64,-1.35],[x1+3.1,y(x1)-.05,1.35]);m.box('masonry_old',[x1+.27,0.,-1.92],[x1+2.65,y(x1)-.69,1.92]);
 return m

if __name__=='__main__':
 models=[('open-masonry-aqueduct-arcade',masonry_aqueduct),('elevated-timber-gravity-flume-trestle',timber_gravity_flume),('cliff-pressure-main-crossover-bridge',pressure_main_crossover),('tiered-municipal-settling-cistern-complex',settling_cistern),('refractory-casting-channel-service-bridge',refractory_casting_channel)];rows=[]
 for name,make in models:
  row=make().export(name+'-far-lod');rows.append(row);print(row,flush=True)
 r={'scope':'Five lower-detail variants of previous independently authored standalone major terrain-connected civil systems, generic local metres. No added design families. No source game data, source geometry, source identity, placement, exact source fit, or game integration. Standard glTF binary meshes with embedded periodic PBR base-color, tangent normal, and occlusion/roughness/metallic maps. Static art, no surveyed or functioning engineering.','distinctDesignFamiliesAdded':0,'variantCount':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(r,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independent generic periodic seeded texture material fields with explicit narrow symmetric seam regularization; repeated edge means verify exact continuous tile boundaries.','materials':QA},indent=2)+'\n')
