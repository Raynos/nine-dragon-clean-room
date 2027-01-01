"""Generic closed primitive and embedded PBR GLB builder; no source data or models.
Local metres +Y up. Standard basecolor texture and tangent normal maps, indexed triangle export.
"""
import numpy as np, math, random, io, json, hashlib, struct
from PIL import Image
N=64
def texture(kind,base):
 y,x=np.mgrid[0:N,0:N].astype(float);x/=N;y/=N;r=np.random.default_rng(sum(ord(c)for c in kind)+927);n=r.normal(0,1,(N,N));height=n*.025
 if kind in ('stone','damp-stone','brick','cast-metal'):
  cloud=(.45*np.sin(x*2*np.pi*5+np.sin(y*2*np.pi*3))+.35*np.cos(y*2*np.pi*7+np.sin(x*2*np.pi*4))+.2*np.sin((x+y)*2*np.pi*11)); pores=(np.sin(x*2*np.pi*17)*np.cos(y*2*np.pi*19));height=.055*cloud+.025*pores+.018*n;value=.92+.095*cloud+.025*pores+.022*n
  if kind=='damp-stone':value-=.04*(1+np.sin((x-.5)*2*np.pi*5))*np.sin(y*2*np.pi*2)**2
  if kind=='cast-metal':height*=.5;value=.93+.065*cloud+.016*n
 elif kind=='wood':
  # Original aged work timber: irregular anisotropic grain with coherent longitudinal wear,
  # not high-contrast regular stripes. Texture remains periodic and source independent.
  def anis(nx,ny,seed):
   g=np.random.default_rng(seed).random((ny,nx));u=x*nx;v=y*ny;i=u.astype(int);j=v.astype(int);a=u-i;b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b)
   return (1-b)*((1-a)*g[j%ny,i%nx]+a*g[j%ny,(i+1)%nx])+b*((1-a)*g[(j+1)%ny,i%nx]+a*g[(j+1)%ny,(i+1)%nx])
  broad=anis(14,4,365);fine=anis(81,9,366);sliver=anis(190,15,367);stain=anis(8,7,368);grain=(.55*broad+.31*fine+.14*sliver-.5)
  crack=np.clip((anis(91,5,369)-.74)*3,0,1)*np.clip((stain-.38)*3,0,1)
  height=.18*grain-.07*crack+.013*n;value=.93+.18*grain-.16*crack+.055*(stain-.5)+.009*n
 elif kind=='burlap':
  warp=np.sin(x*N*.31*2*np.pi);weft=np.sin(y*N*.31*2*np.pi);height=.18*warp+.17*weft+.06*warp*weft+.035*n;value=.85+.065*warp+.055*weft+.025*n
 elif kind=='cotton':
  warp=np.sin(x*N*.22*2*np.pi);weft=np.sin(y*N*.24*2*np.pi);fold=np.sin(x*21+y*3+np.sin(y*15)*.5)
  height=.07*warp+.06*weft+.024*fold+.013*n;value=.95+.026*warp+.022*weft+.028*fold+.013*n
 elif kind=='striped-cotton':
  warp=np.sin(x*N*.23*2*np.pi);weft=np.sin(y*N*.22*2*np.pi);stripe=.5+.5*np.cos(x*2*np.pi*10)
  height=.06*warp+.06*weft+.016*n;value=.85+.14*stripe+.028*warp+.016*n
 elif kind=='rubber':
  pores=np.sin(x*N*.29*2*np.pi)*np.sin(y*N*.27*2*np.pi);height=.05*pores+.013*n;value=.92+.045*pores+.018*n
 elif kind=='pegboard':
  xx=(x*15)%1-.5;yy=(y*15)%1-.5;holes=np.exp(-(xx*xx+yy*yy)*44)
  height=.04*n-.26*holes;value=.95-.57*holes+.02*n
 elif kind=='porcelain-aged':
  broad=.58*np.sin(9*x+4*y+np.sin(7*y))+.42*np.sin(11*y+3*x+np.sin(8*x));luster=.64*np.sin(x*17+y*7)+.36*np.sin(y*21+x*11);wash=np.clip(.6*broad+.4*luster,0,1)
  height=.003*n+.009*broad+.004*luster;value=.976-.036*wash+.007*broad+.003*n
 elif kind=='worn-enamel':
  spots=(np.sin(x*85+3*np.sin(y*22))+np.cos(y*77+x*27))>1.86;streak=.5+.5*np.sin(x*11+np.sin(y*5))
  height=.022*n-.11*spots+.035*streak;value=.96-.36*spots-.055*streak+.013*n
 elif kind=='paper':
  height=.018*n;value=.94+.018*n+.025*np.sin(x*12+y*13)
 elif kind=='enamel':
  spots=(np.sin(x*67+3*np.sin(y*13))+np.cos(y*71+x*19))>1.88;height=.018*n+spots*.12;value=.96+.018*n-spots*.21
 elif kind=='metal':
  height=.025*np.sin(x*1430)+.012*n;value=.94+.035*np.sin(x*1430)+.022*n
 elif kind=='rice':
  sx=np.sin(x*N*.27*2*np.pi);sy=np.sin(y*N*.21*2*np.pi);height=.15*sx*sy+.035*n;value=.9+.08*sx*sy+.025*n
 elif kind=='fruit':
  height=.025*np.sin(x*330)*np.cos(y*280)+.017*n;value=.97+.031*np.sin(x*330)*np.cos(y*280)+.018*n
 elif kind=='leather':
  pore=np.sin(x*N*.28*2*np.pi)*np.sin(y*N*.26*2*np.pi);crease=np.sin(x*18+np.sin(y*7)*2)
  height=.07*pore+.018*n+.035*crease;value=.94+.022*pore+.024*crease+.012*n
 elif kind=='leaf':
  vein=np.exp(-abs(x-.5)*38);fib=np.sin(y*63+abs(x-.5)*28)
  height=.11*vein+.025*fib+.02*n;value=.87+.1*vein+.035*fib+.02*n
 elif kind=='ceramic':
  height=.009*n;value=.98+.009*n+.018*np.sin(x*8+y*11)
 elif kind=='glass':
  height=.01*n;value=.98+.008*n
 else:
  height=.02*n;value=.95+.035*n
 rgb=np.clip(np.asarray(base)[None,None,:]*value[...,None],0,1);dy,dx=np.gradient(height);nx=-dx*1.5;ny=-dy*1.5;nn=np.stack([nx,ny,np.ones_like(nx)],axis=-1);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)
 def png(arr):
  f=io.BytesIO();Image.fromarray(np.clip(np.rint(arr*255),0,255).astype('u1')).save(f,format='PNG',optimize=True);return f.getvalue()
 return png(rgb),png(nn*.5+.5)
Mats={}
def mat(name,base,kind='paper',rough=.75,metal=0.,tex=True):
 Mats[name]={'base':base,'rough':rough,'metal':metal,'textures':texture(kind,base) if tex else None}

class Mesh:
 def __init__(self):self.parts={}
 def tri(self,m,a,b,c,normal=None,uv=None):
  a,b,c=map(lambda x:np.asarray(x,dtype=float),(a,b,c));n=np.cross(b-a,c-a);area=np.linalg.norm(n)
  if area<1e-10:return
  n/=area
  if normal is not None:
   desired=np.asarray(normal,dtype=float)
   if desired.ndim==1:
    if np.dot(n,desired)<0:b,c=c,b;n=-n
    norms=[n,n,n]
   else:
    if np.dot(n,desired.mean(axis=0))<0:b,c=c,b;desired=desired[[0,2,1]]
    norms=desired
  else:norms=[n,n,n]
  vs=np.stack([a,b,c])
  if uv is None:
   axis=int(np.argmax(np.abs(n)));uv=vs[:,[i for i in range(3)if i!=axis]]*np.array([1.7,1.7])
  else:uv=np.asarray(uv,dtype=float)
  q=self.parts.setdefault(m,[[],[],[]]);q[0].extend(vs.tolist());q[1].extend(np.asarray(norms).tolist());q[2].extend(uv.tolist())
 def quad(self,m,a,b,c,d,normal=None):self.tri(m,a,b,c,normal);self.tri(m,a,c,d,normal)
 def box(self,m,lo,hi,bevel=.018):
  lo=np.array(lo,dtype=float);hi=np.array(hi,dtype=float);assert np.all(hi>lo),(lo,hi)
  x0,y0,z0=lo;x1,y1,z1=hi;v=min(bevel,*((hi-lo)*.22))
  # Closed bevelled chamfered rectangular prism; top/bottom bevel ring and 8 vertical faces.
  def ring(y,be):
   b=max(v-be,1e-6);return np.array([(x0+be+b,y,z0+be),(x1-be-b,y,z0+be),(x1-be,y,z0+be+b),(x1-be,y,z1-be-b),(x1-be-b,y,z1-be),(x0+be+b,y,z1-be),(x0+be,y,z1-be-b),(x0+be,y,z0+be+b)])
  rr=[ring(y0,v*.62),ring(y0+v,0),ring(y1-v,0),ring(y1,v*.62)]
  for k in range(3):
   for j in range(8):
    a,b,c,d=rr[k][j],rr[k][(j+1)%8],rr[k+1][(j+1)%8],rr[k+1][j];ctr=(a+b+c+d)*.25;ex=ctr-(lo+hi)*.5
    self.quad(m,a,b,c,d,ex)
  self.triangulate_ring(m,rr[0],(0,-1,0));self.triangulate_ring(m,rr[-1],(0,1,0))
 def triangulate_ring(self,m,ring,n):
  ctr=ring.mean(axis=0)
  for j in range(len(ring)):self.tri(m,ctr,ring[j],ring[(j+1)%len(ring)],n)
 def lathe(self,m,x,z,profile,N=20,jitter=0,seed=0,ellipse=1.):
  rings=[];rr=random.Random(seed);phase=rr.random()*6.28
  for k,(y,r) in enumerate(profile):
   r=max(.0004,r);row=[]
   for j in range(N):
    a=2*math.pi*j/N;vv=r*(1+jitter*(.6*math.sin(a*5+phase+k*.6)+.4*math.sin(a*8-phase+k*.5)))
    row.append(np.array([x+vv*math.cos(a),y,z+vv*ellipse*math.sin(a)]))
   rings.append(np.array(row))
  for k in range(len(rings)-1):
   r0,r1=rings[k:k+2];dy=profile[k+1][0]-profile[k][0];dr=profile[k+1][1]-profile[k][1];height=profile[-1][0]-profile[0][0]
   for j in range(N):
    j2=(j+1)%N;a,b,c,d=r0[j],r0[j2],r1[j2],r1[j]
    theta=math.pi*2*(j+.5)/N;nn=np.array([math.cos(theta)*dy,-dr,math.sin(theta)*dy]);nn=nn/max(1e-9,np.linalg.norm(nn))
    # Correct analytic radial profile normal per vertex; flat caps remain independent.
    def radial(vertex,center_y):
     radial=np.array([(vertex[0]-x),0,(vertex[2]-z)/max(ellipse,.01)**2]);radial/=max(np.linalg.norm(radial),1e-9);n=radial*dy+np.array([0,-dr,0]);return n/max(np.linalg.norm(n),1e-9)
    na,nb,nc,nd=(radial(v,0)for v in [a,b,c,d]);self.tri(m,a,b,c,[na,nb,nc]);self.tri(m,a,c,d,[na,nc,nd])
  self.triangulate_ring(m,rings[0],(0,-1,0));self.triangulate_ring(m,rings[-1],(0,1,0))
 def blob(self,m,x,y,z,rx,ry,rz,seed=0,N=12):
  # Organic all-sides fruit/sack silhouette, subtle rib/lenticular variation.
  prof=[(y+ry*math.cos(math.pi*(1-k/7)), max(.001,rx*math.sin(math.pi*k/7)))for k in range(8)]
  self.lathe(m,x,z,prof,N,.05,seed,rz/rx)
 def rod(self,m,a,b,r,N=12):
  a,b=np.array(a),np.array(b);v=b-a;L=np.linalg.norm(v);assert L>0;d=v/L;up=np.array([0,1,0]);t=np.cross(d,up)
  if np.linalg.norm(t)<.01:t=np.cross(d,np.array([1,0,0]))
  t=t/np.linalg.norm(t);s=np.cross(d,t);ring=lambda c:[c+r*(math.cos(2*math.pi*i/N)*t+math.sin(2*math.pi*i/N)*s)for i in range(N)]
  A,B=np.asarray(ring(a)),np.asarray(ring(b))
  for j in range(N):
   j2=(j+1)%N;self.quad(m,A[j],A[j2],B[j2],B[j],(A[j]+A[j2]+B[j]+B[j2])*.25-(a+b)*.5)
  self.triangulate_ring(m,A,-d);self.triangulate_ring(m,B,d)
 def export(self,file,desc):
  buf=bytearray();views=[];acc=[];materials=[];images=[];textures=[];mins=[];maxs=[];prims=[]
  def add(b,target=None):
   while len(buf)%4:buf.append(0)
   offset=len(buf);buf.extend(b);q={'buffer':0,'byteOffset':offset,'byteLength':len(b)}
   if target:q['target']=target
   views.append(q);return len(views)-1
  def arr(a,kind):
   a=np.asarray(a,dtype='<f4');k={'bufferView':add(a.tobytes(),34962),'componentType':5126,'count':len(a),'type':kind}
   if kind=='VEC3':k.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
   acc.append(k);return len(acc)-1
  for m,(P,Nm,UV) in self.parts.items():
   pa=np.array(P,dtype=np.float32);mins.append(pa.min(axis=0));maxs.append(pa.max(axis=0));mi=Mats[m];pbr={'baseColorFactor':[1,1,1,1] if mi['textures'] else list(mi['base'])+[1],'metallicFactor':mi['metal'],'roughnessFactor':mi['rough']};mm={'name':m,'pbrMetallicRoughness':pbr}
   if m=='incense_ember':mm['emissiveFactor']=[.45,.08,.018]
   if m=='candle_flame':mm['emissiveFactor']=[.62,.28,.035]
   if mi['textures']:
    for i,png in enumerate(mi['textures']):
     images.append({'bufferView':add(png),'mimeType':'image/png'});textures.append({'source':len(images)-1,'sampler':0})
     if i==0:pbr['baseColorTexture']={'index':len(textures)-1}
     else:mm['normalTexture']={'index':len(textures)-1,'scale':.58}
   materials.append(mm)
   V=np.concatenate((np.asarray(P,dtype='<f4'),np.asarray(Nm,dtype='<f4'),np.asarray(UV,dtype='<f4')),axis=1);unique,inverse=np.unique(V,axis=0,return_inverse=True)
   inds=np.asarray(inverse,dtype='<u2'if len(unique)<65536 else '<u4');acc.append({'bufferView':add(inds.tobytes(),34963),'componentType':5123 if inds.dtype.itemsize==2 else 5125,'count':len(inds),'type':'SCALAR','min':[int(inds.min())],'max':[int(inds.max())]});ii=len(acc)-1
   prims.append({'attributes':{'POSITION':arr(unique[:,:3],'VEC3'),'NORMAL':arr(unique[:,3:6],'VEC3'),'TEXCOORD_0':arr(unique[:,6:],'VEC2')},'indices':ii,'material':len(materials)-1,'mode':4})
  lo=np.min(mins,axis=0);hi=np.max(maxs,axis=0)
  d={'asset':{'version':'2.0','generator':'Original urban civil and industrial fixtures procedural PBR'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':desc}],'meshes':[{'name':desc,'primitives':prims}],'materials':materials,'images':images,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'buffers':[{'byteLength':len(buf)}],'bufferViews':views,'accessors':acc}
  js=json.dumps(d,separators=(',',':')).encode();js+=b' '*((-len(js))%4);buf.extend(b'\0'*((-len(buf))%4));raw=struct.pack('<III',0x46546c67,2,12+8+len(js)+8+len(buf))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(buf),0x004e4942)+buf;file.write_bytes(raw)
  return dict(file=file.name,sha256=hashlib.sha256(raw).hexdigest(),triangles=sum(len(p[0])//3 for p in self.parts.values()),materials=len(materials),localBounds=[lo.tolist(),hi.tolist()],bytes=len(raw))


