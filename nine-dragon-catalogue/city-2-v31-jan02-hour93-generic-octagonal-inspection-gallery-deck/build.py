"""Reconstructed independent radial gallery deck, source-neutral local metres."""
from pathlib import Path
import numpy as np, math, json, struct, io, hashlib
from PIL import Image
D=Path(__file__).parent;N=256;Y,X=np.mgrid[0:N,0:N].astype(float);U=(X+.5)/N;V=(Y+.5)/N
def smooth(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def noise(nx,ny,seed):
 g=np.random.default_rng(seed).random((ny,nx));x=U*nx;y=V*ny;i=x.astype(int);j=y.astype(int);a=smooth(x-i);b=smooth(y-j)
 return (1-b)*((1-a)*g[j%ny,i%nx]+a*g[j%ny,(i+1)%nx])+b*((1-a)*g[(j+1)%ny,i%nx]+a*g[(j+1)%ny,(i+1)%nx])
def periodic(a):
 z=a.copy()
 for axis in (0,1):
  v=np.moveaxis(z,axis,0);u=(v[0]+v[-1])*.5;v[0]=v[-1]=u
 return z
def png(x):
 out=io.BytesIO();Image.fromarray(np.rint(np.clip(x,0,1)*255).astype('u1'),'RGB').save(out,format='PNG',optimize=True);return out.getvalue()
def mineral(base,seed,rough=.85,metal=0):
 a=noise(5,5,seed);b=noise(17,13,seed+1);c=noise(68,56,seed+2);f=noise(118,91,seed+3);run=noise(18,3,seed+4);tide=smooth((run-.48)/.43)*smooth((a-.23)/.7)
 col=np.array(base)[None,None,:]*(.97+.22*(a-.5)+.13*(b-.5)+.09*(c-.5)+.037*(f-.5)-.17*tide)[...,None]
 h=periodic(.003*(a-.5)+.005*(b-.5)+.004*(c-.5)+.002*(f-.5)-.008*tide);dy,dx=np.gradient(h);M=np.stack([-dx*5,-dy*5,np.ones_like(h)],-1);M/=np.linalg.norm(M,axis=-1,keepdims=True)
 return [png(periodic(col)),png(periodic(M*.5+.5)),png(periodic(np.stack([.95+.04*(b-.5),np.clip(rough+.065*(c-.5)+.06*tide,.40,.99),np.full_like(a,metal)],-1)))]
MATS={}
for i,(n,b,r,k) in enumerate([('worn_warm_sandstone_paving',(.70,.635,.51),.89,0),('honey_stone_paving',(.65,.59,.47),.87,0),('pale_mineral_paving',(.73,.675,.57),.86,0),('aged_teal_iron',(.34,.47,.445),.65,.4),('oxidized_warm_metal',(.42,.40,.33),.74,.35),('dark_joint_steel',(.33,.33,.28),.8,.3),('tarnished_brass_banding',(.54,.46,.28),.58,.55)]):
 MATS[n]=mineral(b,93351+23*i,r,k)
P={};t=math.tan(math.pi/8)
def quad(mat,a,b,c,d,center):
 p=np.array([a,b,c,d]);n=np.cross(p[1]-p[0],p[2]-p[0])
 if np.dot(n,p.mean(0)-center)<0:p=p[[0,3,2,1]];n=-n
 n=n/np.linalg.norm(n);axis=int(np.argmax(abs(n)));uv=p[:,[k for k in range(3)if k!=axis]]*.46
 for i in [0,1,2,0,2,3]:P.setdefault(mat,[]).append([*p[i],*n,*uv[i]])
def prism(mat,a,b,u,v,y,Y):
 p=[np.array([u*a*t,y,-a]),np.array([v*a*t,y,-a]),np.array([v*b*t,y,-b]),np.array([u*b*t,y,-b])]
 q=[x+np.array([0,Y-y,0])for x in p];center=np.mean(p+q,0)
 for face in [p,q]+[[p[i],p[(i+1)%4],q[(i+1)%4],q[i]]for i in range(4)]:quad(mat,*face,center)
prism('dark_joint_steel',10.0003,12.2197,-.99998,.99998,-.20,-.045)
for row,(a,b)in enumerate(zip(np.linspace(10,12.22,4)[:-1],np.linspace(10,12.22,4)[1:])):
 n=11;cuts=[-1]+[i*2/n-1+(1/n if row%2 else 0) for i in range(1,n+1) if -1<i*2/n-1+(1/n if row%2 else 0)<1]+[1]
 for j,(u,v)in enumerate(zip(cuts,cuts[1:])):
  mat=['worn_warm_sandstone_paving','worn_warm_sandstone_paving','honey_stone_paving','pale_mineral_paving'][(row*7+j*11)%4]
  prism(mat,a+.003,b-.003,u+.0007,v-.0007,-.0455,0.)
for j,(u,v)in enumerate(zip(np.linspace(-1,1,9)[:-1],np.linspace(-1,1,9)[1:])):prism('oxidized_warm_metal',10.055,12.219,u+.0016,v-.0016,-.239,-.1995)
for y,Y,mat in [(-.242,-.192,'aged_teal_iron'),(-.188,-.152,'tarnished_brass_banding'),(-.148,-.048,'aged_teal_iron')]:prism(mat,10.,10.052,-.99995,.99995,y,Y)
for x in np.linspace(-.88,.88,9):prism('aged_teal_iron',10.057,12.215,x-.003,x+.003,-.242,-.238)
B=bytearray();j={'asset':{'version':'2.0','generator':'Independent gallery model builder'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'octagonal inspection gallery deck','mesh':0}], 'meshes':[{'primitives':[]}],'materials':[],'textures':[],'images':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':[],'bufferViews':[],'buffers':[]}
def bv(data,target=None):
 while len(B)%4:B.append(0)
 i=len(j['bufferViews']);row={'buffer':0,'byteOffset':len(B),'byteLength':len(data)}
 if target:row['target']=target
 B.extend(data);j['bufferViews'].append(row);return i
def ac(A,typ,ct,target):
 A=np.ascontiguousarray(A);i=len(j['accessors']);row={'bufferView':bv(A.tobytes(),target),'componentType':ct,'count':len(A),'type':typ}
 if typ=='VEC3' and ct==5126:row['min']=A.min(0).tolist();row['max']=A.max(0).tolist()
 j['accessors'].append(row);return i
for mat,raw in P.items():
 arr=np.asarray(raw,'<f4');p=ac(arr[:,:3],'VEC3',5126,34962);n=ac(arr[:,3:6],'VEC3',5126,34962);u=ac(arr[:,6:8],'VEC2',5126,34962);ix=ac(np.arange(len(arr),dtype='<u2'),'SCALAR',5123,34963);mt=len(j['materials']);tids=[]
 for tex in MATS[mat]:
  q=len(j['images']);j['images'].append({'bufferView':bv(tex),'mimeType':'image/png'});tids.append(len(j['textures']));j['textures'].append({'sampler':0,'source':q})
 j['materials'].append({'name':mat,'pbrMetallicRoughness':{'baseColorTexture':{'index':tids[0]},'metallicRoughnessTexture':{'index':tids[2]},'roughnessFactor':1.,'metallicFactor':1.},'normalTexture':{'index':tids[1]},'occlusionTexture':{'index':tids[2]}})
 j['meshes'][0]['primitives'].append({'attributes':{'POSITION':p,'NORMAL':n,'TEXCOORD_0':u},'indices':ix,'mode':4,'material':mt})
while len(B)%4:B.append(0)
j['buffers']=[{'byteLength':len(B)}];J=json.dumps(j,separators=(',',':')).encode();J+=b' '*((-len(J))%4);data=struct.pack('<III',0x46546c67,2,12+8+len(J)+8+len(B))+struct.pack('<II',len(J),0x4e4f534a)+J+struct.pack('<II',len(B),0x004e4942)+B
f=D/'models/octagonal-inspection-gallery-inner-deck-and-fascia.glb';f.parent.mkdir(exist_ok=True);f.write_bytes(data)
manifest={'file':f.name,'sha256':hashlib.sha256(data).hexdigest(),'triangles':sum(len(v)//3 for v in P.values()),'bytes':len(data),'materials':len(P)}
(D/'generic-model-manifest.json').write_text(json.dumps([manifest],indent=2)+'\n');print(manifest)
