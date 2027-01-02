"""Reconstructed independent nineteen-sixties industrial wok range carcass, source-neutral local metres."""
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
for i,(n,b,r,k) in enumerate([('worn_dark_enamel_steel',(.36,.36,.29),.74,.48),('aged_warm_stainless',(.58,.56,.47),.59,.55),('coal_soot_cast_iron',(.25,.24,.20),.78,.35),('tarnished_copper_trim',(.53,.38,.25),.59,.52),('muted_verdigris_enamel',(.34,.43,.38),.66,.44),('dark_refractory_stone',(.34,.28,.22),.89,0)]):
 MATS[n]=mineral(b,95551+23*i,r,k)
P={};t=math.tan(math.pi/8)
def quad(mat,a,b,c,d,center):
 p=np.array([a,b,c,d]);n=np.cross(p[1]-p[0],p[2]-p[0])
 if np.dot(n,p.mean(0)-center)<0:p=p[[0,3,2,1]];n=-n
 n=n/np.linalg.norm(n);axis=int(np.argmax(abs(n)));uv=p[:,[k for k in range(3)if k!=axis]]*.46
 for i in [0,1,2,0,2,3]:P.setdefault(mat,[]).append([*p[i],*n,*uv[i]])
def box(mat,x,X,y,Y,z,Z):
 # Stay inside the original 20mm chamfered carcass: avoid outer edge and corner intersections.
 # Preserve original planar center faces and zero-gap top at the existing wok, while clipping
 # geometry only near source bevel boundaries.
 if min(y,.86-Y)<.0201:
  x=max(x,.0202);X=min(X,1.2298);z=max(z,.0202);Z=min(Z,1.4998)
 elif min(x,1.25-X)<.0201:
  z=max(z,.0202);Z=min(Z,1.4998)
 if min(X-x,Y-y,Z-z)<=0:return
 p=[np.array([x,y,z]),np.array([X,y,z]),np.array([X,y,Z]),np.array([x,y,Z])]
 q=[v+np.array([0,Y-y,0])for v in p];center=np.mean(p+q,0)
 for face in [p,q]+[[p[i],p[(i+1)%4],q[(i+1)%4],q[i]]for i in range(4)]:quad(mat,*face,center)
# Closed original 1.25 x .86 x 1.52m carcass. Coordinate frame x depth, z station width.
# Exact outer body envelope, original external fire marker remains in front at x>1.25.
box('worn_dark_enamel_steel',.002,1.193,.002,.85,.002,1.518)
# Heavy bottom plinth, muted warm cast metal, all within source box.
box('coal_soot_cast_iron',.008,1.247,.001,.085,.006,1.514)
box('aged_warm_stainless',1.194,1.246,.087,.141,.008,1.512)
# Side/back folded panels and restrained upper band.
for z,Z in [(0.0,.024),(1.496,1.52)]:
 box('aged_warm_stainless',.021,1.194,.145,.706,z+.0001,Z-.0001)
 box('muted_verdigris_enamel',.024,1.194,.708,.809,z+.0001,Z-.0001)
 box('coal_soot_cast_iron',.021,1.194,.086,.143,z+.0001,Z-.0001)
box('aged_warm_stainless',0.,.021,.087,.816,.025,1.495)
# Front structural shell: keep the existing fire panel as original fixture, not part of this model.
for z,Z in [(.025,.328),(1.192,1.495)]:box('muted_verdigris_enamel',1.1936,1.248,.143,.645,z,Z)
box('dark_refractory_stone',1.1936,1.2478,.141,.516,.328,1.192)
box('tarnished_copper_trim',1.194,1.25,.143,.154,.329,1.191)
box('tarnished_copper_trim',1.194,1.25,.505,.520,.329,1.191)
for z,Z in [(.327,.340),(1.180,1.193)]:
 box('tarnished_copper_trim',1.194,1.25,.154,.505,z,Z)
# Upper service cover and stamped seams. No new controls, no real function; visual detail.
box('aged_warm_stainless',1.1935,1.249,.522,.706,.024,1.496)
box('coal_soot_cast_iron',1.2491,1.2498,.618,.629,.07,1.45)
for z in [.17,1.35]:
 box('coal_soot_cast_iron',1.2491,1.2498,.548,.594,z-.038,z+.038)
 for y in [.185,.39]:
  box('aged_warm_stainless',1.2482,1.2498,y,y+.025,z-.012,z+.012)
box('muted_verdigris_enamel',1.1935,1.248,.708,.807,.021,1.499)
# Soot-darkened cooktop below original wok (whose bottom is at y=.86); no contact intrusion.
box('aged_warm_stainless',0.001,1.249,.808,.8598,.001,1.519)
# Geometric radial dark cooktop trim ring just under the original pot envelope, exact source bounds.
# annular wedge components all closed and separated to avoid shared welded edges.
def ring_piece(mat,cx,cz,a,b,r,R,y,Y):
 p=[np.array([cx+math.cos(a)*r,y,cz+math.sin(a)*r]),np.array([cx+math.cos(a)*R,y,cz+math.sin(a)*R]),np.array([cx+math.cos(b)*R,y,cz+math.sin(b)*R]),np.array([cx+math.cos(b)*r,y,cz+math.sin(b)*r])]
 q=[v+np.array([0,Y-y,0])for v in p];center=np.mean(p+q,0)
 for face in [p,q]+[[p[i],p[(i+1)%4],q[(i+1)%4],q[i]]for i in range(4)]:quad(mat,*face,center)
for i in range(32):
 a=i*2*math.pi/32+.001;b=(i+1)*2*math.pi/32-.001
 ring_piece('coal_soot_cast_iron',.65,.76,a,b,.502,.575,.85981,.86)
B=bytearray();j={'asset':{'version':'2.0','generator':'Independent commercial metalwork builder'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'commercial range body visual assembly','mesh':0}], 'meshes':[{'primitives':[]}],'materials':[],'textures':[],'images':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':[],'bufferViews':[],'buffers':[]}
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
f=D/'models/aged-enamel-commercial-range-carcass.glb';f.parent.mkdir(exist_ok=True);f.write_bytes(data)
manifest={'file':f.name,'sha256':hashlib.sha256(data).hexdigest(),'triangles':sum(len(v)//3 for v in P.values()),'bytes':len(data),'materials':len(P)}
(D/'generic-model-manifest.json').write_text(json.dumps([manifest],indent=2)+'\n');print(manifest)
