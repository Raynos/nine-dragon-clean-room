"""Five lower-detail mesh variants of independently authored large mineral environment architecture families.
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
 else: pigment=.91+.20*(a-.5)+.13*(b-.5)+grain;h=.06*(a-.5)+.035*(b-.5)+.018*(c-.5)
 base=np.array(base);rgb=base[None,None,:]*pigment[...,None]
 if kind=='shotcrete':
  rust=smooth((weather-.31)/.47)*smooth((run-.28)/.47);damp=smooth((a-.22)/.61)*(1-smooth((run-.25)/.55));rgb*=1+rust[...,None]*np.array([.10,.026,-.105])+damp[...,None]*np.array([-.065,.026,-.074])
 dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*.5;dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*.5;normal=np.stack([-dx*7,-dy*7,np.ones_like(dx)],axis=-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True);normal=normal*.5+.5;ao=np.clip(.96+.15*(a-.5)-.07*seam,0.76,1);R=np.clip(rough+.09*(b-.5)+.055*(c-.5),.08,1);M=np.full_like(R,metal);orm=np.stack([ao,R,M],axis=-1);MAT[name]={'base':png(rgb),'normal':png(normal),'orm':png(orm)}
 def seam_metric(im):return [float(np.abs(im[:,0]-im[:,-1]).mean()),float(np.abs(im[0]-im[-1]).mean())]
 QA[name]={'baseRepeatSeamMean':seam_metric(rgb),'normalRepeatSeamMean':seam_metric(normal),'ormRepeatSeamMean':seam_metric(orm),'size':[N,N]}
for m in [
 ('deep_mortar',[.255,.239,.204],'stone',.97,0),('dressed_sandstone',[.63,.53,.40],'limestone',.92,0),('brown_limestone',[.56,.49,.365],'limestone',.93,0),('silver_limestone',[.61,.61,.52],'limestone',.90,0),('olive_limestone',[.45,.47,.36],'limestone',.94,0),('iron_stained_stone',[.52,.365,.265],'limestone',.92,0),('wet_stone',[.31,.35,.29],'wet',.75,0),('basalt_dark',[.25,.28,.27],'basalt',.96,0),('basalt_olive',[.34,.36,.31],'basalt',.94,0),('basalt_grey',[.40,.415,.39],'basalt',.95,0),('basalt_ochre',[.42,.36,.275],'basalt',.94,0),('concrete_warm',[.535,.50,.425],'shotcrete',.94,0),('concrete_grey',[.47,.49,.46],'shotcrete',.92,0),('concrete_old',[.37,.38,.33],'shotcrete',.95,0),('rusted_anchor_steel',[.26,.195,.145],'iron',.65,.62),('weathered_steel',[.32,.35,.33],'iron',.58,.70),('tufa_cream',[.69,.63,.49],'tufa',.88,0),('tufa_ochre',[.58,.46,.33],'tufa',.91,0),('tufa_dark',[.38,.34,.285],'wet',.82,0),('moss_olive',[.30,.37,.19],'moss',.94,0),('moss_deep',[.21,.30,.145],'moss',.96,0),('plant_green',[.28,.43,.19],'moss',.89,0),('plant_light',[.43,.51,.23],'moss',.90,0),('earth_root',[.28,.22,.15],'stone',.96,0),('rain_weathered_wall',[.55,.49,.39],'rainwall',.93,0),('shotcrete_weathered',[.55,.51,.435],'shotcrete',.94,0),('cyclopean_warm',[.58,.535,.441],'limestone',.94,0),('cyclopean_ash',[.56,.565,.50],'limestone',.94,0),('cyclopean_damp',[.46,.49,.42],'wet',.86,0),('cyclopean_brown',[.54,.49,.405],'limestone',.94,0)]:material(*m)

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

def wall_shell(m,xs,ys,zfun,zback,matfun,back='deep_mortar',front_scale=.23,smooth_front=False,colorfun=None):
 xs=np.asarray(xs,float);ys=np.asarray(ys,float);X0,Y0=np.meshgrid(xs,ys);Z0=zfun(X0,Y0) if callable(zfun) else np.full(X0.shape,zfun);lo=np.unravel_index(np.argmin(Z0),Z0.shape);hi=np.unravel_index(np.argmax(Z0),Z0.shape);i0=np.unique(np.r_[np.arange(0,len(xs),2 if len(xs)>16 else 1),len(xs)-1,lo[1],hi[1]]);j0=np.unique(np.r_[np.arange(0,len(ys),2 if len(ys)>16 else 1),len(ys)-1,lo[0],hi[0]]);xs=xs[i0];ys=ys[j0];X,Y=np.meshgrid(xs,ys);Z=Z0[np.ix_(j0,i0)];V=np.stack([X,Y,Z],axis=-1);dy,dx=np.gradient(Z,ys,xs);NN=np.stack([-dx,-dy,np.ones_like(Z)],axis=-1);NN/=np.linalg.norm(NN,axis=2,keepdims=True);X,Y=np.meshgrid(xs,ys);C=colorfun(X,Y,Z) if colorfun is not None else None
 for j in range(len(ys)-1):
  for i in range(len(xs)-1):
   a,b,c,d=V[j,i],V[j,i+1],V[j+1,i+1],V[j+1,i];ma=matfun(i,j,(a+b+c+d)*.25) if callable(matfun) else matfun;m.quad(ma,a,b,c,d,[0,0,1],scale=front_scale,vn=[NN[j,i],NN[j,i+1],NN[j+1,i+1],NN[j+1,i]] if smooth_front else None,vc=[C[j,i],C[j,i+1],C[j+1,i+1],C[j+1,i]] if C is not None else None)
 for i in range(len(xs)-1):
  for j,dir in [(0,[0,-1,0]),(len(ys)-1,[0,1,0])]:
   a,b=V[j,i],V[j,i+1];m.quad(back,[a[0],a[1],zback],[b[0],b[1],zback],b,a,dir)
 for j in range(len(ys)-1):
  for i,dir in [(0,[-1,0,0]),(len(xs)-1,[1,0,0])]:
   a,b=V[j,i],V[j+1,i];m.quad(back,[a[0],a[1],zback],a,b,[b[0],b[1],zback],dir)
 # Planar back fan preserves actual boundary segmentation and same coordinates/texture, no interior grid.
 perimeter=[[x,ys[0],zback]for x in xs]+[[xs[-1],y,zback]for y in ys[1:]]+[[x,ys[-1],zback]for x in xs[-2::-1]]+[[xs[0],y,zback]for y in ys[-2:0:-1]];C=[(xs[0]+xs[-1])*.5,(ys[0]+ys[-1])*.5,zback]
 for i in range(len(perimeter)):m.tri(back,C,perimeter[i],perimeter[(i+1)%len(perimeter)],[0,0,-1])
 return V

def clip_halfplane(poly,n,c):
 result=[]
 for a,b in zip(poly,np.roll(poly,-1,axis=0)):
  u=np.dot(a,n)-c;v=np.dot(b,n)-c
  if u<=1e-9:result.append(a)
  if (u<=1e-9)!=(v<=1e-9):result.append(a+(b-a)*(u/(u-v)))
 return np.asarray(result,float)

def stone_polygon(m,ma,poly,zfun,relief,rng,bevel=.11,edge_mat=None):
 p=np.asarray(poly,float);center=p.mean(0);q=center+(p-center)*(1-bevel);A=np.c_[p,np.array(zfun(p[:,0],p[:,1]))-.11];B=np.c_[q,np.array(zfun(q[:,0],q[:,1]))+relief+np.array([rng.uniform(-.055,.055)for _ in q])];C=np.array([center[0],center[1],float(zfun(center[0],center[1]))+relief+rng.uniform(.02,.13)]);CB=np.array([center[0],center[1],float(zfun(center[0],center[1]))-.11]);n=len(p)
 for i in range(n):j=(i+1)%n;d=(p[i]+p[j])*.5-center;guide=np.array([d[0],d[1],.24]);m.quad(edge_mat or ma,A[i],A[j],B[j],B[i],guide);m.tri(ma,C,B[i],B[j],[0,0,1]);m.tri(ma,CB,A[j],A[i],[0,0,-1])

def rough_stone_polygon(m,ma,poly,zfun,relief,rng):
 # Independently chipped convex polygon outline, beveled outer ring and irregular broad faceted front.
 poly=np.asarray(poly,float);c=poly.mean(0);Q=[]
 for a,b in zip(poly,np.roll(poly,-1,axis=0)):
  Q.append(a);mid=(a+b)*.5;Q.append(mid+(c-mid)*rng.uniform(.006,.034))
 p=np.asarray(Q);n=len(p);center=p.mean(0);q=center+(p-center)*rng.uniform(.87,.94);inner=center+(p-center)*rng.uniform(.49,.66);
 A=np.c_[p,np.array(zfun(p[:,0],p[:,1]))-.14];B=np.c_[q,np.array(zfun(q[:,0],q[:,1]))+relief*.60+np.array([rng.uniform(-.075,.075)for _ in q])];C=np.c_[inner,np.array(zfun(inner[:,0],inner[:,1]))+relief+np.array([rng.uniform(-.075,.085)for _ in inner])];F=np.array([center[0]+rng.uniform(-.11,.11),center[1]+rng.uniform(-.10,.10),float(zfun(center[0],center[1]))+relief+rng.uniform(.08,.19)]);BA=np.array([center[0],center[1],float(zfun(center[0],center[1]))-.14]);
 # Natural convex stone relief: physically rounded smooth front, sharp chipped perimeter/bevel retained.
 V=np.concatenate([B,C,F[None,:]]);faces=[]
 for i in range(n):
  j=(i+1)%n;faces.extend([(i,j,n+j),(i,n+j,n+i),(2*n,n+i,n+j)])
 normals=np.zeros_like(V)
 for face in faces:
  a,b,c=V[list(face)];nn=np.cross(b-a,c-a);nn=nn if nn[2]>=0 else -nn
  for k in face:normals[k]+=nn
 normals=np.array([norm(v)for v in normals]);
 for i in range(n):
  j=(i+1)%n;d=(p[i]+p[j])*.5-center;guide=[d[0],d[1],.28];m.quad(ma,A[i],A[j],B[j],B[i],guide);m.tri(ma,BA,A[j],A[i],[0,0,-1])
 for i in range(n):
  j=(i+1)%n;m.tri(ma,F,B[i],B[j],[0,0,1],vn=[normals[2*n],normals[i],normals[j]])

def cyclopean():
 rng=np.random.default_rng(103921);m=Mesh();W=21.4;H=15.8;x0=-W/2;x1=W/2;z=lambda x,y:.55-.082*y+.17*np.cos(x*.36)+.09*np.sin(y*.8+x*.24)
 wall_shell(m,np.linspace(x0,x1,21),np.linspace(0,H,17),z,-2.65,'deep_mortar','deep_mortar')
 # Independently authored hierarchical irregular polygon stones rather than uniform cellular tile grid.
 seeds=[];weights=[]
 for j,y in enumerate([.85,2.7,4.8,7.,9.05,11.25,13.3,15.]):
  count=[8,7,8,6,8,7,8,7][j];span=W/count
  for i in range(count):
   xx=x0+(i+.5)*span+rng.uniform(-.61,.61)+(.29 if j%2 else -.23)*np.sin(i*.93);yy=y+rng.uniform(-.70,.70);seeds.append([np.clip(xx,x0+.2,x1-.2),np.clip(yy,.18,H-.18)]);weights.append(rng.uniform(-.65,.65))
   if rng.random()<.16:seeds.append([np.clip(xx+.72,x0+.16,x1-.16),np.clip(yy-.56,.16,H-.16)]);weights.append(rng.uniform(-.95,-.35))
 seeds=np.asarray(seeds);weights=np.asarray(weights);rect=np.array([[x0,0],[x1,0],[x1,H],[x0,H]])
 for k,p in enumerate(seeds):
  poly=rect.copy()
  for q,w in zip(seeds,weights):
   if np.array_equal(p,q):continue
   normal=q-p;limit=(np.dot(q,q)-np.dot(p,p)+weights[k]-w)*.5;poly=clip_halfplane(poly,normal,limit)
   if len(poly)<3:break
  if len(poly)<3:continue
  C=poly.mean(0);poly=C+(poly-C)*rng.uniform(.975,.991);pp=np.roll(poly,-1,axis=0);ar=abs((poly[:,0]*pp[:,1]-poly[:,1]*pp[:,0]).sum())*.5
  if ar<.042:continue
  material=rng.choice(['cyclopean_warm','cyclopean_ash','cyclopean_brown'],p=[.40,.29,.31]);material='cyclopean_damp'if C[1]<2.4 and rng.random()<.26 else material;rough_stone_polygon(m,material,poly,z,rng.uniform(.15,.39),rng)
 m.box('wet_stone',[x0-.18,-.2,-2.45],[x1+.18,.34,.97]);edges=np.linspace(x0-.22,x1+.22,12)
 for i in range(len(edges)-1):
  a,b=edges[i],edges[i+1];h=H+rng.uniform(.03,.17);m.box('cyclopean_ash'if i%3==0 else 'cyclopean_warm',[a+.018,H-.15,-2.72],[b-.018,h+.24,-.24])
 return m

def basalt_cut():
 rng=np.random.default_rng(91633);m=Mesh();W=22.;x0=-W/2;x1=W/2;H=11.4;back=lambda x,y:-.62-.07*y+.28*np.sin(x*.42+y*.16)+.23*np.cos(y*.7-x*.53)
 wall_shell(m,np.linspace(x0,x1,29),np.linspace(0,H,23),back,-4.0,'basalt_dark','basalt_dark',front_scale=.22)
 def column(cx,width,centerz,depth,height,material0,phase0):
  ns=int(rng.choice([5,6,6,6,7]));phase=np.array([phase0+2*math.pi*k/ns for k in range(ns)]);shape=rng.uniform(.79,1.15,ns);rx=width*.59;cuts=[0.]
  while cuts[-1]<height-1.1:cuts.append(min(height,cuts[-1]+rng.uniform(1.45,3.9)))
  if cuts[-1]<height:cuts.append(height)
  angle_offsets=rng.uniform(-.029,.029,len(cuts));slopes=rng.uniform(-.23,.23,(len(cuts),ns));slopes-=slopes.mean(axis=1,keepdims=True);slopes[0]*=.15
  def ring(y,k,delta):
   taper=1-.011*y+.043*np.sin(y*.58+cx*.29);xx=cx+.20*np.sin(y*.32+cx*.25);zz=centerz-.048*y+.14*np.sin(y*.59+cx*.23);ang=phase+angle_offsets[k];return np.stack([xx+rx*shape*np.cos(ang)*taper,np.full(ns,y+delta)+slopes[k],zz+depth*shape*np.sin(ang)*taper],axis=1),[xx,y+delta,zz]
  for j,(ya,yb) in enumerate(zip(cuts[:-1],cuts[1:])):
   if yb-ya<.22:continue
   A,ca=ring(ya,j,.022 if j else 0);B,cb=ring(yb,j+1,-.018);mat='wet_stone'if ya<1.9 and rng.random()<.22 else material0;m.ring(mat,A,B,ca,cb)
  if rng.random()<.39:m.sphere(material0,[cx,height-.12,centerz-.048*height],[width*.43,.34,depth*.53],rng,n=9,rows=5,rough=.18)
 for layer in (0,1):
  edges=[x0-.05]
  while edges[-1]<x1-.6:edges.append(min(x1+.05,edges[-1]+rng.uniform(1.34,2.23)if layer==0 else edges[-1]+rng.uniform(.82,1.60)))
  if edges[-1]<x1-.13:edges[-1]=x1+.03
  for i,(a,b) in enumerate(zip(edges[:-1],edges[1:])):
   cx=(a+b)*.5;w=b-a;mat=rng.choice(['basalt_dark','basalt_olive','basalt_grey'],p=[.39,.36,.25]);baseheight=15.6 if layer==0 else 12.6;height=baseheight+2.0*np.sin(cx*.24+.8*layer)+rng.uniform(-1.7,1.7);centerz=(-1.48 if layer==0 else .10)+rng.uniform(-.48,.29);depth=rng.uniform(1.12,1.67)if layer==0 else rng.uniform(.66,1.18);column(cx+rng.uniform(-.12,.12),w,centerz,depth,height,mat,rng.uniform(-.35,.35))
 # Broken outer shoulders merge the toe into the cliff instead of a regular column-plinth boundary.
 m.box('wet_stone',[x0-.12,-.2,-3.65],[x1+.12,.22,.70]);m.box('basalt_dark',[x0-.18,-.20,.70],[x1+.18,.10,1.65])
 for i in range(31):
  x=rng.uniform(x0+.18,x1-.18);z=rng.uniform(.12,1.30);r=rng.uniform(.25,.77);m.sphere(rng.choice(['basalt_dark','basalt_olive','basalt_grey']),[x,.12+r*.26,z],[r,r*.62,r*.83],rng,n=9,rows=5,rough=.21)
 return m

def anchored_shotcrete():
 rng=np.random.default_rng(39496);m=Mesh();W=23.2;H=16.4;x0=-W/2;x1=W/2
 def z(x,y):
  ridge=.85*np.sin(x*.48+y*.055)+.38*np.cos(y*.61-x*.25)+.21*np.sin(x*1.12+y*.25);top=.30*np.exp(-((y-(H-.9))/.8)**2);seam=.17*np.cos(x*.30+y*.12)*np.exp(-((y-7.9)/2.9)**2);return .56-.052*y+ridge+top+seam
 # Uninterrupted shotcrete texture across a physically folded face; avoid square material mosaics/geometric dots.
 wall_shell(m,np.linspace(x0,x1,43),np.linspace(0,H,39),z,-3.15,'shotcrete_weathered','concrete_old',front_scale=.20,smooth_front=True)
 columns=[(-8.1,3.4),(-4.9,5.8),(-.9,3.2),(3.3,5.1),(7.4,3.5),(-7.0,10.9),(-2.7,11.7),(2.5,10.0),(7.9,12.0)]
 for i,(x,y)in enumerate(columns):
  za=float(z(x,y));w=rng.uniform(1.18,1.65);h=rng.uniform(.84,1.18);poly=np.array([[x-w*.5,y-h*.28],[x-w*.28,y-h*.53],[x+w*.34,y-h*.48],[x+w*.54,y-h*.18],[x+w*.48,y+h*.37],[x+w*.24,y+h*.52],[x-w*.36,y+h*.41]]);stone_polygon(m,'concrete_old'if i%4==0 else 'concrete_warm',poly,z,.29,rng,.10)
  # Recessed steel bearing plate and explicit projecting fastener, not an aperture or wire.
  A=[x,y,za+.28];m.rod('weathered_steel',A,[x,y,za+.43],.31,n=8);m.box('weathered_steel',[x-.155,y-.155,za+.39],[x+.155,y+.155,za+.51]);m.rod('rusted_anchor_steel',[x,y,za+.47],[x,y,za+.65],.102,n=6);m.rod('weathered_steel',[x,y,za+.62],[x,y,za+.70],.073,n=6)
  for j in range(3):a=j*2*math.pi/3+.34;m.rod('rusted_anchor_steel',[x+.217*np.cos(a),y+.217*np.sin(a),za+.42],[x+.217*np.cos(a),y+.217*np.sin(a),za+.48],.035,n=6)
 # Continuous rough exposed bedrock seam shoulders, not a repeated decorative bead border.
 mineral_ribbon(m,'basalt_olive',z,x0+.31,.4,.20,H-.25,.52,.47);mineral_ribbon(m,'basalt_grey',z,x1-.32,2.1,.42,H-.13,.59,.42);horizontal_mineral_band(m,'basalt_olive',z,x0+.32,x1-.32,H-.46,.47,.36)
 # Two integrated irregular rock shoulders at the toe, rather than evenly spaced external boulders.
 for x,y in [(x0+.35,.82),(x1-.43,1.12)]:m.sphere('basalt_olive',[x,y,float(z(x,y))-.19],[.71,.83,.51],rng,n=11,rows=6,rough=.18)
 m.box('concrete_old',[x0-.18,-.22,-3.0],[x1+.18,.27,.98]);m.box('shotcrete_weathered',[x0-.10,H-.04,-3.15],[x1+.10,H+.23,-.38]);return m

def sloped_prism(m,ma,x0,x1,z0,z1,y0,y1,th):
 a,b,c,d=[x0,y0,z0],[x1,y1,z0],[x1,y1,z1],[x0,y0,z1];A,B,C,D=[[x,y-th,z]for x,y,z in (a,b,c,d)];m.quad(ma,a,b,c,d,[0,1,0]);m.quad(ma,A,D,C,B,[0,-1,0]);m.quad(ma,A,B,b,a,[0,0,-1]);m.quad(ma,D,C,c,d,[0,0,1]);m.quad(ma,A,a,d,D,[-1,0,0]);m.quad(ma,B,C,c,b,[1,0,0])

def prism_side(m,ma,a,b,c,x0,x1):
 # Triangle in YZ plane, then extrusion along x. Closed gravity corbel.
 A=np.array([[x0,*a],[x0,*b],[x0,*c]],float);B=A.copy();B[:,0]=x1;center=(A+B).mean(0);m.tri(ma,*A,[-1,0,0]);m.tri(ma,*B,[1,0,0]);
 for j in range(3):k=(j+1)%3;m.quad(ma,A[j],A[k],B[k],B[j],(A[j]+A[k]+B[k]+B[j])*.25-center)

def rain_collection_wall():
 rng=np.random.default_rng(93662);m=Mesh();W=22.1;H=16.7;x0=-W/2;x1=W/2
 def z(x,y):
  joint=sum(.13*np.exp(-((y-t)/.24)**2)for t in [2.2,6.3,10.5,14.7]);return .10-.062*y+.14*np.sin(x*.54+y*.36)+.09*np.cos(x*.28-y*1.07)-joint
 wall_shell(m,np.linspace(x0,x1,39),np.linspace(0,H,45),z,-2.9,'rain_weathered_wall','deep_mortar',front_scale=.17,smooth_front=True)
 # Three heavy wall-integrated collector shelves, all sloping toward independent open down-channel at eastern end.
 X0=x0+.13;X1=x1-2.25
 for level in [4.12,8.35,12.50]:
  y0=level+.22;y1=level-.06;front=float(z(0,level))+1.47;rear=float(z(0,level))-.16;floorfront=front-.13;floorrear=rear+.22
  sloped_prism(m,'wet_stone',X0,X1,rear,front,y0,y1,.24);sloped_prism(m,'dressed_sandstone',X0,X1,front-.17,front+.055,y0+.43,y1+.43,.53);sloped_prism(m,'olive_limestone',X0,X1,rear-.14,rear+.23,y0+.29,y1+.29,.36)
  sloped_prism(m,'wet_stone',X0+.04,X1-.03,floorrear,floorfront,y0+.025,y1+.025,.035)
  # Large segmented coping preserves open top and broad continuous trough. Stone overlying simple core, not a fake façade detail.
  edges=np.linspace(X0,X1,11)
  for a,b in zip(edges[:-1],edges[1:]):
   u=(a-X0)/(X1-X0);v=(b-X0)/(X1-X0);Y0=y0+(y1-y0)*u;Y1=y0+(y1-y0)*v;sloped_prism(m,'silver_limestone'if rng.random()<.23 else 'dressed_sandstone',a+.025,b-.025,front-.23,front+.105,Y0+.51,Y1+.51,.12)
  for x in np.linspace(X0+.7,X1-.5,7):
   yf=y0+(y1-y0)*(x-X0)/(X1-X0);zz=float(z(x,yf));prism_side(m,'brown_limestone',[yf-1.25,zz-.12],[yf-.24,front-.05],[yf-.24,zz-.15],x-.24,x+.24)
 # Broad continuous open stone down-runner, inset front apron. Three collector shelves discharge sideways into it.
 cx=x1-1.20;yb=.25;yt=H-.36;zs=lambda y:float(z(cx,y))+.69
 wall_shell(m,[cx-.48,cx+.48],np.linspace(yb,yt,30),lambda X,Y: z(X,Y)+.41,-1.85,'wet_stone','wet_stone')
 for side in [-1,1]:
  x=cx+side*.56
  for a,b in zip(np.linspace(yb,yt,13)[:-1],np.linspace(yb,yt,13)[1:]):
   zz0=zs(a);zz1=zs(b);
   # Continuous stone gutters have physical thickness; segments overlap into source-neutral base shell.
   zm=min(zz0,zz1)-.25;Zm=max(zz0,zz1)+.04;m.box('brown_limestone',[x-.14,a+.015,zm],[x+.14,b-.015,Zm])
 for level in [4.12,8.35,12.50]:
  y=level-.05;zz=zs(y);m.box('wet_stone',[X1-.12,y-.14,zz-.20],[cx+.54,y+.12,zz+.52]);m.box('olive_limestone',[cx-.65,y-.28,zz+.45],[cx+.65,y+.13,zz+.61]);
 m.box('dressed_sandstone',[x0-.17,-.20,-2.7],[x1+.17,.24,.78]);m.box('wet_stone',[cx-.75,-.22,.65],[cx+.75,.08,1.65]);m.box('brown_limestone',[cx-.78,.08,1.42],[cx+.78,.28,1.64]);m.box('silver_limestone',[x0-.13,H-.14,-2.99],[x1+.13,H+.19,-.41]);return m

def thick_leaf(m,c,d,width,ma):
 c=np.asarray(c,float);d=np.asarray(d,float);axis=norm(d);side=np.cross(axis,[0,1,0]);side=norm(side if np.linalg.norm(side)>1e-6 else np.cross(axis,[1,0,0]));n=norm(np.cross(side,axis));u=c+d*.47;tip=c+d;off=n*.012;ring=[c,u+side*width,tip,u-side*width];A=np.array(ring)-off;B=np.array(ring)+off;C=A.mean(0);D=B.mean(0);m.ring(ma,A,B,C,D)

def shrub_cluster(m,c,scale,rng):
 c=np.asarray(c,float);ma='plant_green';root=c.copy()
 for j in range(7):
  a=j*2*math.pi/7+rng.uniform(-.22,.22);stem=c+np.array([math.cos(a)*scale*rng.uniform(.22,.58),scale*rng.uniform(.34,.75),math.sin(a)*scale*rng.uniform(.25,.59)]);m.rod('earth_root',root,stem,.022*scale,n=5)
  for k in range(3):
   p=root+(stem-root)*(k+1)/4;ang=a+(-1)**k*.61;d=np.array([math.cos(ang)*scale*rng.uniform(.18,.38),scale*rng.uniform(.08,.25),math.sin(ang)*scale*rng.uniform(.14,.37)]);thick_leaf(m,p,d,scale*.078,'plant_light'if rng.random()<.35 else ma)

def mineral_ribbon(m,ma,zfun,at,phase,y0,y1,width,relief):
 ys=np.linspace(y0,y1,23);U=np.linspace(-1,1,11);V=[];B=[]
 for j,y in enumerate(ys):
  t=(y-y0)/(y1-y0);fade=np.sin(math.pi*t)**.55;cx=at+.29*np.sin(y*.27+phase)+.09*np.cos(y*.65+phase);w=width*(.62+.20*np.sin(y*.68+phase)+.30*fade);x=cx+U*w;p=np.stack([x,np.full(len(x),y),zfun(x,y)+.025+relief*fade*np.maximum(0,1-U**2)**.75*(.85+.15*np.sin(U*2.7+y*.52))],axis=1);q=p.copy();q[:,2]=zfun(x,y)-.12;V.append(p);B.append(q)
 V=np.array(V);B=np.array(B);lo=np.unravel_index(np.argmin(V[:,:,2]),V.shape[:2]);hi=np.unravel_index(np.argmax(V[:,:,2]),V.shape[:2]);I=np.unique(np.r_[np.arange(0,len(U),2),len(U)-1,lo[1],hi[1]]);J=np.unique(np.r_[np.arange(0,len(ys),2),len(ys)-1,lo[0],hi[0]]);V=V[np.ix_(J,I)];B=B[np.ix_(J,I)];ys=ys[J];U=U[I]
 for j in range(len(ys)-1):
  for i in range(len(U)-1):m.quad(ma,V[j,i],V[j,i+1],V[j+1,i+1],V[j+1,i],[0,0,1],scale=.28);m.quad(ma,B[j,i],B[j,i+1],B[j+1,i+1],B[j+1,i],[0,0,-1],scale=.28)
 for j,dir in [(0,[0,-1,0]),(len(ys)-1,[0,1,0])]:
  for i in range(len(U)-1):m.quad(ma,B[j,i],B[j,i+1],V[j,i+1],V[j,i],dir,scale=.28)
 for i,dir in [(0,[-1,0,0]),(len(U)-1,[1,0,0])]:
  for j in range(len(ys)-1):m.quad(ma,B[j,i],V[j,i],V[j+1,i],B[j+1,i],dir,scale=.28)

def horizontal_mineral_band(m,ma,zfun,x0,x1,y,width,relief):
 xs=np.linspace(x0,x1,35);U=np.linspace(-1,1,9);V=[];B=[]
 for j,x in enumerate(xs):
  t=(x-x0)/(x1-x0);fade=np.sin(math.pi*t)**.55;cy=y+.22*np.sin(x*.57)+.10*np.cos(x*1.41);w=width*(.76+.26*np.sin(x*.51)+.12*fade);Y=cy+U*w;P=np.stack([np.full(len(Y),x),Y,zfun(x,Y)+.025+relief*fade*np.maximum(0,1-U**2)**.85*(.74+.23*np.sin(U*2.2+x*.77))],axis=1);Q=P.copy();Q[:,2]=zfun(x,Y)-.17;V.append(P);B.append(Q)
 V=np.array(V);B=np.array(B);lo=np.unravel_index(np.argmin(V[:,:,2]),V.shape[:2]);hi=np.unravel_index(np.argmax(V[:,:,2]),V.shape[:2]);I=np.unique(np.r_[np.arange(0,len(U),2),len(U)-1,lo[1],hi[1]]);J=np.unique(np.r_[np.arange(0,len(xs),2),len(xs)-1,lo[0],hi[0]]);V=V[np.ix_(J,I)];B=B[np.ix_(J,I)];xs=xs[J];U=U[I]
 for j in range(len(xs)-1):
  for i in range(len(U)-1):m.quad(ma,V[j,i],V[j+1,i],V[j+1,i+1],V[j,i+1],[0,0,1],scale=.28);m.quad(ma,B[j,i],B[j+1,i],B[j+1,i+1],B[j,i+1],[0,0,-1],scale=.28)
 for j,dir in [(0,[-1,0,0]),(len(xs)-1,[1,0,0])]:
  for i in range(len(U)-1):m.quad(ma,B[j,i],B[j,i+1],V[j,i+1],V[j,i],dir,scale=.28)
 for i,dir in [(0,[0,-1,0]),(len(U)-1,[0,1,0])]:
  for j in range(len(xs)-1):m.quad(ma,B[j,i],V[j,i],V[j+1,i],B[j+1,i],dir,scale=.28)

def mineral_shelf(m,x,y,z,w,rng):
 # Embedded tapered irregular horizontal shelf: no unsupported floating vegetation discs.
 footprint=np.array([[-.82,-.52],[.72,-.54],[1.02,-.10],[.82,.59],[.24,.78],[-.58,.58],[-1.03,.02]])*np.array([w,.76]);A=[];B=[]
 for px,pz in footprint:
  a=np.array([x+px,y+rng.uniform(-.055,.055),z+pz]);b=a.copy();b[1]=y-.62+(.41*max(0,pz));b[2]-=.18+.16*max(0,pz);A.append(b);B.append(a)
 A=np.array(A);B=np.array(B);m.ring('tufa_ochre',A,B,A.mean(0),B.mean(0))

def tufa_seep():
 rng=np.random.default_rng(82406);m=Mesh(colored=True);W=21.8;H=17.6;x0=-W/2;x1=W/2;channels=[(-8.5,1.10,1.45),(-4.2,.80,1.35),(.1,1.22,1.65),(4.8,.91,1.15),(8.5,.77,1.30)];pockets=[(-7.0,4.0,1.38),(-2.6,8.2,1.65),(3.2,5.9,1.52),(7.4,12.25,1.44)]
 def seep(x,y):
  out=np.zeros_like(np.asarray(x,dtype=float))
  for i,(at,amp,w) in enumerate(channels):out+=amp*np.exp(-((x-at-.52*np.sin(y*.21+i)-.18*np.sin(y*.61+i))/(w+.25*np.cos(y*.43+i)))**2)
  return out
 def z(x,y):
  texture=.36*np.sin(x*.58+y*.25)+.30*np.cos(y*.76-x*.27)+.15*np.sin(x*1.23+y*.44)+.10*np.cos(x*2.01-y*1.11);flute=seep(x,y)*(1+.29*np.cos(y*.81+x*.21));strat=.32*np.maximum(0,np.sin(y*.90+x*.16+.60*np.sin(x*.46)))**2;ledges=sum(np.exp(-((y-h-.37*np.sin(x*.38+i))/(.42+.08*i))**2)*(.44+.31*np.sin(x*.51+i))for i,h in enumerate([3.4,8.0,12.7]));pocket=sum(.73*np.exp(-((x-cx)/w)**2-((y-cy+.32)/1.0)**2)for cx,cy,w in pockets);return .35-.061*y+texture+flute+strat+ledges+pocket
 def mineral_tint(x,y,Z):
  wet=smooth((seep(x,y)-.25)/.80)*(.58+.42*smooth((8.5-y)/8));iron=smooth((seep(x,y)-.38)/.70)*(.36+.32*np.sin(y*.39+x*.14));moss=np.zeros_like(x)
  for cx,cy,w in pockets:moss+=.46*np.exp(-((x-cx)/(w*.91))**2-((y-cy+.03)/.7)**2)
  cool=.13*wet;warm=.17*iron;occlude=.10*wet+.10*np.minimum(1,moss);return np.clip(np.stack([1-occlude-warm*.13-moss*.18-cool*.23,1-occlude-warm*.65-moss*.07+cool*.01,1-occlude-warm*.96-moss*.25-cool*.18],axis=-1),.46,1)
 # Continuous relief with interpolated linear mineral coloration: no independent dark strip edges or pseudo-apertures.
 wall_shell(m,np.linspace(x0,x1,67),np.linspace(0,H,63),z,-3.15,'tufa_cream','brown_limestone',front_scale=.18,smooth_front=True,colorfun=mineral_tint)
 for i,(x,y,w)in enumerate(pockets):
  zz=float(z(x,y));mineral_shelf(m,x,y,zz,w,rng)
  # Deeply embedded irregular mineral supporting shoulders, visibly connected to lower scarp face.
  m.sphere('tufa_ochre',[x,y-.36,zz-.10],[w*.85,.74,.64],rng,n=14,rows=7,rough=.10)
  for j in range(3):
   xx=x+(j-1)*w*.43;z1=zz+.20+rng.uniform(-.12,.17);m.sphere('earth_root',[xx,y+.055,z1],[w*.34,.09,.29],rng,n=9,rows=4,rough=.12);m.sphere('moss_deep',[xx,y+.10,z1+.11],[w*.27,.060,.23],rng,n=9,rows=4,rough=.18)
   if j!=1 or i%2==0:shrub_cluster(m,[xx,y+.15,z1+.10],rng.uniform(.40,.67),rng)
 m.box('tufa_dark',[x0-.12,-.18,-3.05],[x1+.12,.17,.72]);
 for i in range(18):
  x=rng.uniform(x0+.3,x1-.3);z0=float(z(x,.35));m.sphere('tufa_ochre',[x,.25,z0-.10],[rng.uniform(.25,.72),rng.uniform(.20,.38),rng.uniform(.30,.59)],rng,n=9,rows=5,rough=.15)
 return m

if __name__=='__main__':
 models=[('cyclopean-polygonal-gravity-masonry-wall',cyclopean),('columnar-basalt-fractured-cliff-cut',basalt_cut),('sparse-anchor-folded-shotcrete-stabilization-face',anchored_shotcrete),('gravity-retaining-rain-collection-shelves',rain_collection_wall),('layered-calcareous-tufa-seep-face',tufa_seep)];rows=[]
 for name,make in models:
  row=make().export(name+'-far-lod');rows.append(row);print(row,flush=True)
 r={'scope':'Five lower-detail variants of existing independently authored standalone generic land-facing art families. No new distinct designs, source game data, source geometry, source identity, placement, exact source fit, or game integration. Original major relief silhouettes, standardized glTF embedded PBR.','distinctDesignFamiliesAdded':0,'variantCount':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(r,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps({'scope':'Independent generic periodic seeded texture material fields; repeated edge mean differences are sampled adjacent-pixel values, not exact duplicated image endpoints.','materials':QA},indent=2)+'\n')
