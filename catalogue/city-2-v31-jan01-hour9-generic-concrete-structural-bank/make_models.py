"""Original compact structural architecture mesh generator. Metres, standard glTF,
watertight outward-wound geometry, locally tiled authored PBR textures."""
from pathlib import Path
import numpy as np, math, json, struct, io, hashlib
from PIL import Image
P=Path(__file__).resolve().parent; D=P/'models';D.mkdir(exist_ok=True)
def clamp(x): return max(0,min(1,x))
def sm(x): x=clamp(x);return x*x*(3-2*x)
def ramp(x,a,b):return sm((x-a)/(b-a))
def png(a):
 b=io.BytesIO();Image.fromarray(a).save(b,format='PNG',optimize=True);return b.getvalue()
def texture(base,seed,N=96):
 rng=np.random.default_rng(seed); yy,xx=np.indices((N,N))/N; zz=np.zeros((N,N));gr=np.zeros_like(zz)
 for k in (1,2,4,8,16,24):
  for l in (1,2,3,5):
   zz+=rng.uniform(-1,1)/math.sqrt(k*l)*np.sin(2*np.pi*(k*xx+l*yy)+rng.random()*6.28)
   gr+=rng.uniform(-1,1)/math.sqrt(k*l)*np.cos(2*np.pi*(l*xx-k*yy)+rng.random()*6.28)
 m=.65*zz+.25*gr+.12*np.sin(2*np.pi*(24*xx+2*yy));m=m/max(np.abs(m).max(),1e-5)
 rgb=np.clip(np.array(base)+m[:,:,None]*np.array([14,13,11]),0,255).astype(np.uint8)
 h=.025*m;nx=(np.roll(h,1,axis=1)-np.roll(h,-1,axis=1))*N;ny=(np.roll(h,1,axis=0)-np.roll(h,-1,axis=0))*N
 n=np.stack([nx,ny,np.ones_like(h)],-1);n/=np.linalg.norm(n,axis=-1)[:,:,None];return png(rgb),png(np.clip(n*127.5+127.5,0,255).astype(np.uint8))
PALETTE=[([146,137,113],.88),([90,96,78],.96),([175,161,133],.83)]
tex=[texture(p[0],52+j)for j,p in enumerate(PALETTE)]
class Mesh:
 def __init__(self,name):self.name=name;self.faces=[[] for _ in range(3)]
 def tri(self,a,b,c,m,axis=None,vertexNormals=None,colors=None,uvAxis=None):
  a,b,c=map(lambda q:np.array(q,dtype=np.float64),(a,b,c));n=np.cross(b-a,c-a);nn=np.linalg.norm(n)
  assert nn>1e-9,(self.name,a,b,c)
  if axis is not None and np.dot(n,axis)<0:
   b,c=c,b;n=-n
   if vertexNormals is not None:vertexNormals=[vertexNormals[0],vertexNormals[2],vertexNormals[1]]
   if colors is not None:colors=[colors[0],colors[2],colors[1]]
  n=n/nn
  # local metre-based projection, texture coordinates generally independent of tessellation.
  k=int(np.argmax(np.abs(n))) if uvAxis is None else uvAxis
  uv=lambda z:(float(z[(k+1)%3])/2,float(z[(k+2)%3])/2)
  verts=[]
  for i,q in enumerate((a,b,c)):
   vn=n.copy()if vertexNormals is None else np.array(vertexNormals[i]);dot=float(vn@n)
   if dot<.40:vn=vn+n*(.40-dot)*1.8
   vn/=np.linalg.norm(vn)
   col=[1.,1.,1.] if colors is None else list(colors[i])
   verts.append((q.tolist(),vn.tolist(),uv(q),col))
  self.faces[m].append(verts)
 def quad(self,a,b,c,d,m,axis=None,vertexNormals=None,colors=None,uvAxis=None):
  vv=vertexNormals;vc=colors
  self.tri(a,b,c,m,axis,None if vv is None else [vv[0],vv[1],vv[2]],None if vc is None else [vc[0],vc[1],vc[2]],uvAxis)
  self.tri(a,c,d,m,axis,None if vv is None else [vv[0],vv[2],vv[3]],None if vc is None else [vc[0],vc[2],vc[3]],uvAxis)
 def data(self):return sum(len(x)for x in self.faces)
def gridmesh(name,size,fn,nu=40,nv=28):
 h=np.array(size)/2;m=Mesh(name);U=np.linspace(-1,1,nu+1);V=np.linspace(-1,1,nv+1)
 # Face position p(s,u,v), all boundary seams share outer stock corners. 
 for k in range(4):
  # x/z plane, s signs ordered around perimeter
  n=[(0,0,-1),(1,0,0),(0,0,1),(-1,0,0)][k];n=np.array(n);daxis=0 if k%2==0 else 2;faxis=2 if k%2==0 else 0;sign=n[faxis];sdir=1 if k<2 else -1
  def p(u,v):
   dep,ma=fn(k,float(u),float(v),h);dep=max(0,dep)
   if abs(u)>1-1e-7 or abs(v)>1-1e-7:dep=0
   q=np.zeros(3);q[daxis]=sdir*h[daxis]*u;q[1]=h[1]*v;q[faxis]=sign*(h[faxis]-dep);return q
  def nvtx(u,v):
   e=.0005;du=p(min(1,u+e),v)-p(max(-1,u-e),v);dv=p(u,min(1,v+e))-p(u,max(-1,v-e));w=np.cross(du,dv)
   if w@n<0:w=-w
   return w/np.linalg.norm(w)
  depmax=max(fn(k,u,v,h)[0]for u in U for v in V);depmax=max(depmax,.001)
  pp=np.array([[p(u,v)for v in V]for u in U]);nn=np.array([[nvtx(u,v)for v in V]for u in U])
  def vc(u,v):
   dep,_=fn(k,u,v,h);dark=sm(dep/depmax)
   # Continuous mineral weathering responds to broad recessed profile; linear glTF color factor.
   cap=ramp(abs(v),.74,.96);stain=.90+.10*math.sin(math.pi*(u*.71+v*.26))
   return [min(1,(1-.50*dark)*stain+.09*cap),min(1,(1-.42*dark)*stain+.07*cap),min(1,(1-.49*dark)*stain+.04*cap)]
  colors=np.array([[vc(u,v)for v in V]for u in U])
  for i in range(nu):
   for j in range(nv):
    a,b,c,d=(i,j),(i+1,j),(i+1,j+1),(i,j+1)
    m.quad(pp[a],pp[b],pp[c],pp[d],0,n,[nn[a],nn[b],nn[c],nn[d]],[colors[a],colors[b],colors[c],colors[d]],faxis)
 # full untouched bounding cap plane, tessellated to exact vertical seam perimeter.
 for y,sgn in ((-h[1],-1),(h[1],1)):
  poly=[[-h[0]+i*2*h[0]/nu,y,-h[2]]for i in range(nu)]+[[h[0],y,-h[2]+i*2*h[2]/nu]for i in range(nu)]+[[h[0]-i*2*h[0]/nu,y,h[2]]for i in range(nu)]+[[-h[0],y,h[2]-i*2*h[2]/nu]for i in range(nu)]
  for i,a in enumerate(poly):m.tri([0,y,0],a,poly[(i+1)%len(poly)],2,[0,sgn,0])
 return m
def gates(u,v):return ramp(1-abs(u),0,.14)*ramp(1-abs(v),0,.12)
def collar(k,u,v,h):
 g=gates(u,v);wide=1 if k%2==0 else .65
 # Broad curved haunch collars: double arcing shoulders retaining the bounding skin.
 shoulder=.47-.23*(1-u*u);dist=min(abs(v-shoulder),abs(v+shoulder))
 rib=1-ramp(dist,.055,.16);side=1-ramp(1-abs(u),.16,.32)
 d=min(h[0],h[2])*.32*wide*g*(1-.90*max(rib,side))
 mat=2 if abs(v)>.76 or rib>.65 else 1 if d>.10 else 0
 return d,mat
def crosswall(k,u,v,h):
 g=gates(u,v);a=(u+1)*1.5;c=abs((a%1)-.5)
 # Integral inclined counterfort ribs, each bay deepens toward the top.
 rib=1-ramp(c,.085+.075*(1-v)/2,.24);horiz=1-ramp(abs(v),.06,.20)
 d=min(h[0],h[2])*(.42 if k%2==0 else .19)*g*(1-.92*max(rib,horiz))*(.68+.32*(v+1)/2)
 return d,2 if abs(v)>.79 else 1 if d>.12 else 0
def diaphragm(k,u,v,h):
 g=gates(u,v)
 if k%2:d=h[0]*.025*g*(1-ramp(abs(v),.6,.8));return d,0 if abs(v)<.8 else 2
 rib=1-ramp(min(abs(v-u),abs(v+u)),.12,.30);edge=1-ramp(1-max(abs(u),abs(v)),.13,.28)
 d=h[2]*.60*g*(1-.94*max(rib,edge))
 return d,2 if abs(v)>.82 else 1 if d>h[2]*.28 else 0
def corbel(layer):
 def fn(k,u,v,h):
  g=gates(u,v)
  # True stacked stepped collector: continuous upward load haunch plus deep inset on original retaining side.
  rib=1-ramp(abs(v-(.14+.28*u)),.075,.23);terminal=1-ramp(1-abs(u),.15,.29)
  d=min(h[0],h[2])*(.48 if k%2 else .34)*g*(1-.91*max(rib,terminal))*(.68+.32*(u+1)/2)
  return d,2 if abs(v)>.74 or rib>.72 else 1 if d>.06 else 0
 return fn
def t_mast(size):
 hx,hy,hz=np.array(size)/2;m=Mesh('T flange compression mast')
 full=np.array([[-hx,-hz],[hx,-hz],[hx,0],[hx,.42*hz],[hx,hz],[-hx,hz],[-hx,.42*hz],[-hx,0]])
 t=np.array([[-hx,-hz],[hx,-hz],[hx,-.16*hz],[.34*hx,-.16*hz],[.34*hx,hz],[-.34*hx,hz],[-.34*hx,-.16*hz],[-hx,-.16*hz]])
 LV=[(0,0),(.055,0),(.105,.40),(.16,1),(.43,1),(.72,1),(.83,1),(.91,.45),(.955,0),(1,0)]
 def ring(y,q):return [(a,-hy+2*hy*y,b)for a,b in (full*(1-q)+t*q)]
 for j in range(len(LV)-1):
  y0,q0=LV[j];y1,q1=LV[j+1];a,b=ring(y0,q0),ring(y1,q1)
  for i in range(8):
   z=(i+1)%8; # polygon is CCW in x,z, outward side is right normal; vertical cross order as below
   mat=2 if j in (0,len(LV)-2) else 1 if i in (2,6) and j in range(2,7) else 0
   m.quad(a[i],b[i],b[z],a[z],mat)
 for y in (0,1):
  a=ring(y,0)
  for i in range(8):m.tri((0,-hy+2*hy*y,0),a[i],a[(i+1)%8],2,(0,2*y-1,0))
 return m
def export(n,parts):
 data=bytearray();j={"asset":{"version":"2.0","generator":"Original structural geometry and PBR"},"scene":0,"scenes":[{"nodes":list(range(len(parts)))}],"nodes":[],"meshes":[],"buffers":[{}],"bufferViews":[],"accessors":[],"images":[],"textures":[],"samplers":[{"magFilter":9729,"minFilter":9987,"wrapS":10497,"wrapT":10497}],"materials":[]}
 def buf(b,target=None):
  while len(data)%4:data.append(0)
  i=len(j['bufferViews']);r={'buffer':0,'byteOffset':len(data),'byteLength':len(b)}
  if target:r['target']=target
  j['bufferViews'].append(r);data.extend(b);return i
 def accessor(a,typ,name,target):
  a=np.asarray(a,dtype='<u4' if typ==5125 else '<f4');r={'bufferView':buf(a.tobytes(),target),'componentType':typ,'count':len(a),'type':name}
  if name=='VEC3' and target==34962:r.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  i=len(j['accessors']);j['accessors'].append(r);return i
 for i,((color,normal),(base,rough)) in enumerate(zip(tex,PALETTE)):
  for raw in (color,normal):
   iv=buf(raw);j['images'].append({'bufferView':iv,'mimeType':'image/png'});j['textures'].append({'sampler':0,'source':len(j['images'])-1})
  j['materials'].append({'name':['Cast mineral body','Recessed patina','Bearing cap'][i],'pbrMetallicRoughness':{'baseColorTexture':{'index':2*i},'metallicFactor':0,'roughnessFactor':rough},'normalTexture':{'index':2*i+1,'scale':.35}})
 count=0;components=[]
 for m,translation in parts:
  j['nodes'].append({'name':m.name,'mesh':len(j['meshes']),'translation':translation})
  prim=[];allpos=[]
  for i,fs in enumerate(m.faces):
   if not fs:continue
   idx=[];pos=[];norm=[];uvs=[];cols=[];seen={}
   for f in fs:
    for p,nrm,uv,col in f:
     key=tuple(np.array(p+nrm+list(uv)+col,dtype='<f4'))
     if key not in seen:
      seen[key]=len(pos);pos.append(p);norm.append(nrm);uvs.append(uv);cols.append(col)
     idx.append(seen[key])
   allpos+=pos;count+=len(fs);prim.append({"attributes":{"POSITION":accessor(pos,5126,"VEC3",34962),"NORMAL":accessor(norm,5126,"VEC3",34962),"TEXCOORD_0":accessor(uvs,5126,"VEC2",34962),"COLOR_0":accessor(cols,5126,"VEC3",34962)},"indices":accessor(idx,5125,"SCALAR",34963),"material":i,"mode":4})
  j['meshes'].append({'name':m.name,'primitives':prim});a=np.array(allpos);components.append({'name':m.name,'localBounds':[a.min(0).tolist(),a.max(0).tolist()],'translation':translation,'triangles':m.data()})
 while len(data)%4:data.append(0)
 j['buffers'][0]['byteLength']=len(data);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
 raw=struct.pack('<III',0x46546c67,2,12+8+len(js)+8+len(data))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(data),0x004e4942)+data
 f=D/(n+'.glb');f.write_bytes(raw);return {'family':n,'file':str(f.relative_to(P)),'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'triangles':count,'components':components}
if __name__=='__main__':
 rows=[]
 for n,parts in [
 ('radial-compression-ring-collar',[(gridmesh('Radial compression collar',(8.024,3.62,3.215),collar,40,24),[0,0,0])]),
 ('counterfort-cast-crosswall',[(gridmesh('Counterfort crosswall',(8.0,2.6,2.8),crosswall,48,24),[0,0,0])]),
 ('cross-web-retaining-diaphragm',[(gridmesh('Cross web diaphragm',(3.73,6.4,.62),diaphragm,32,36),[0,0,0])]),
 ('stacked-terrace-corbel-collector',[(gridmesh('Lower collector',(.9,1.2,2.11),corbel(0),20,16),[0,0,0]),(gridmesh('Middle corbel',(.9,.92,3.61),corbel(1),24,16),[0,1.04,.75]),(gridmesh('Upper bearing',(.9,1.22,4.86),corbel(2),28,16),[0,2.09,1.375])]),
 ('t-flange-cast-buttress-mast',[(t_mast((2.28,12.2,2.052)),[0,0,0])])]:
  rows.append(export(n,parts));print(n,rows[-1]['triangles'],rows[-1]['bytes'])
 (P/'manifest.json').write_text(json.dumps({'scope':'Five independent structural architecture design families. Standard reusable locally centered mesh components, authored PBR textures and no external assets. Geometry in metres; prototypes not engine-integrated.','models':rows},indent=2)+'\n')
