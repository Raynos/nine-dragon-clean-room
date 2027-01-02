"""Reconstructed independent industrial kitchen extraction hood, source-neutral local metres."""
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
for i,(n,b,r,k) in enumerate([('bronze_tarnished_steel',(.57,.51,.39),.62,.48),('warm_brushed_steel',(.65,.62,.51),.60,.52),('dark_oiled_steel',(.35,.35,.28),.70,.40),('aged_verdigris_steel',(.38,.48,.42),.68,.38),('tarnished_copper_edge',(.56,.42,.28),.57,.56),('aged_iron_joint',(.32,.30,.24),.8,.3)]):
 MATS[n]=mineral(b,94461+23*i,r,k)
P={};t=math.tan(math.pi/8)
def quad(mat,a,b,c,d,center):
 p=np.array([a,b,c,d]);n=np.cross(p[1]-p[0],p[2]-p[0])
 if np.dot(n,p.mean(0)-center)<0:p=p[[0,3,2,1]];n=-n
 n=n/np.linalg.norm(n);axis=int(np.argmax(abs(n)));uv=p[:,[k for k in range(3)if k!=axis]]*.46
 for i in [0,1,2,0,2,3]:P.setdefault(mat,[]).append([*p[i],*n,*uv[i]])
def box(mat,x,X,y,Y,z,Z):
 if min(X-x,Y-y,Z-z)<=0:return
 p=[np.array([x,y,z]),np.array([X,y,z]),np.array([X,y,Z]),np.array([x,y,Z])]
 q=[v+np.array([0,Y-y,0])for v in p];center=np.mean(p+q,0)
 for face in [p,q]+[[p[i],p[(i+1)%4],q[(i+1)%4],q[i]]for i in range(4)]:quad(mat,*face,center)
# Upper extraction riser box: actual 1.18 x3.1 x13.4m original source envelope.
# Model origin is neutral (local zero = original low hood underside at z near end).
box('dark_oiled_steel',-2.58,-1.47,3.101,6.2,-30.4,-17.)
# Panel skins face range. Gentle segmented bank, broad field rather than exposed flat gray.
cuts=np.linspace(-30.4,-17.,10)
for k,(z,Z)in enumerate(zip(cuts,cuts[1:])):
 mat=['warm_brushed_steel','bronze_tarnished_steel','warm_brushed_steel','warm_brushed_steel'][k%4]
 box(mat,-1.4698,-1.405,3.28,5.89,z+.012,Z-.012)
 # seam folded vertical support and copper band. Mounted panels remain within original bulk.
 box('dark_oiled_steel',-1.468,-1.400,3.30,5.88,z+.018,z+.053)
 # Lower removable service panel on alternating bays; stamped slots remain shallow.
 if k%2==0:
  box('aged_verdigris_steel',-1.405,-1.4002,3.58,4.17,z+.31,Z-.28)
  for j in range(6):
   y=3.67+j*.067;box('aged_iron_joint',-1.40015,-1.40001,y,y+.017,z+.39,Z-.36)
 else:
  box('bronze_tarnished_steel',-1.405,-1.4002,3.58,4.17,z+.31,Z-.28)
 # Hemmed upper/lower horizontal banks.
box('aged_verdigris_steel',-1.469,-1.4002,3.102,3.267,-30.398,-17.002)
box('tarnished_copper_edge',-1.469,-1.4003,3.269,3.278,-30.397,-17.003)
box('aged_verdigris_steel',-1.469,-1.4002,5.892,6.19,-30.398,-17.002)
# Original canopy lip, x -2.58..-.8; .20m height, 14metres long.
# A closed plenum carries removable filter plate skin within the original envelope.
box('dark_oiled_steel',-2.58,-.838,2.929,3.06,-30.7,-16.7)
for k,(z,Z)in enumerate(zip(np.linspace(-30.7,-16.7,10)[:-1],np.linspace(-30.7,-16.7,10)[1:])):
 box('warm_brushed_steel',-2.579,-.802,3.0602,3.0997,z+.004,Z-.004)
 box('aged_verdigris_steel',-.8378,-.8005,2.951,3.055,z+.005,Z-.005)
 box('bronze_tarnished_steel',-.8378,-.8002,2.9002,2.948,z+.005,Z-.005)
 # Baffle underside cassette (flat detail / no new open space or extension below original underside).
 box('bronze_tarnished_steel',-2.56,-.843,2.9002,2.9288,z+.008,Z-.008)
 for x in [-2.42,-2.23,-2.04,-1.85,-1.66,-1.47,-1.28,-1.09]:
  box('aged_iron_joint',x-.012,x+.012,2.9000,2.90018,z+.045,Z-.045)
# Fine copper rolled lip seam (still within original y and x).
box('tarnished_copper_edge',-.838,-.8,2.9485,2.9505,-30.699,-16.701)
B=bytearray();j={'asset':{'version':'2.0','generator':'Independent architectural metalwork builder'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'continuous industrial extraction hood','mesh':0}], 'meshes':[{'primitives':[]}],'materials':[],'textures':[],'images':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':[],'bufferViews':[],'buffers':[]}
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
 arr=np.asarray(raw,'<f4');arr[:,:3]+=np.array([2.58,-2.9,30.7],dtype='<f4');p=ac(arr[:,:3],'VEC3',5126,34962);n=ac(arr[:,3:6],'VEC3',5126,34962);u=ac(arr[:,6:8],'VEC2',5126,34962);ix=ac(np.arange(len(arr),dtype='<u2'),'SCALAR',5123,34963);mt=len(j['materials']);tids=[]
 for tex in MATS[mat]:
  q=len(j['images']);j['images'].append({'bufferView':bv(tex),'mimeType':'image/png'});tids.append(len(j['textures']));j['textures'].append({'sampler':0,'source':q})
 j['materials'].append({'name':mat,'pbrMetallicRoughness':{'baseColorTexture':{'index':tids[0]},'metallicRoughnessTexture':{'index':tids[2]},'roughnessFactor':1.,'metallicFactor':1.},'normalTexture':{'index':tids[1]},'occlusionTexture':{'index':tids[2]}})
 j['meshes'][0]['primitives'].append({'attributes':{'POSITION':p,'NORMAL':n,'TEXCOORD_0':u},'indices':ix,'mode':4,'material':mt})
while len(B)%4:B.append(0)
j['buffers']=[{'byteLength':len(B)}];J=json.dumps(j,separators=(',',':')).encode();J+=b' '*((-len(J))%4);data=struct.pack('<III',0x46546c67,2,12+8+len(J)+8+len(B))+struct.pack('<II',len(J),0x4e4f534a)+J+struct.pack('<II',len(B),0x004e4942)+B
f=D/'models/continuous-aged-metal-extraction-canopy-and-riser.glb';f.parent.mkdir(exist_ok=True);f.write_bytes(data)
manifest={'file':f.name,'sha256':hashlib.sha256(data).hexdigest(),'triangles':sum(len(v)//3 for v in P.values()),'bytes':len(data),'materials':len(P)}
(D/'generic-model-manifest.json').write_text(json.dumps([manifest],indent=2)+'\n');print(manifest)
