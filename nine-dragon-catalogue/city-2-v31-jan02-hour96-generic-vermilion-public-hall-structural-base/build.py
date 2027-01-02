"""Reconstructed independent vernacular red timber-painted public hall architectural base, source-neutral local metres."""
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
for i,(n,b,r,k) in enumerate([('weathered_vermilion_lacquer',(.56,.20,.135),.75,.0),('warm_oxblood_joinery',(.40,.15,.108),.78,.0),('faded_red_oxide_panels',(.64,.27,.175),.80,.0),('old_dark_hardwood',(.31,.20,.133),.83,.0),('tarnished_antique_brass_trim',(.64,.50,.30),.64,.30),('subdued_aged_jade_moulding',(.38,.45,.33),.79,.05)]):
 MATS[n]=mineral(b,96661+23*i,r,k)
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
# Four exact original shaft envelopes; existing foot, collar and lanterns are left separate.
for x in [-4.,4.]:
 for z in [-4.,4.]:
  box('warm_oxblood_joinery',x-.475,x+.475,.5002,4.8798,z-.475,z+.475)
  for u in [-1,1]:
   # contiguous red panel field on both orthogonal axes, aged wood face relief inside original .54 half-width.
   for lo,hi,ma in [(.502,.691,'old_dark_hardwood'),(.695,.758,'subdued_aged_jade_moulding'),(.762,1.018,'warm_oxblood_joinery'),(1.022,3.696,'weathered_vermilion_lacquer'),(3.864,4.388,'faded_red_oxide_panels'),(4.392,4.879,'warm_oxblood_joinery')]:
    a=x+u*.477; b=x+u*.530;box(ma,min(a,b),max(a,b),lo,hi,z-.469,z+.469)
    a=z+u*.477;b=z+u*.530;box(ma,x-.469,x+.469,lo,hi,min(a,b),max(a,b))
   # subtle frame returns, avoid existing collar overlap 3.7..3.86 and foot.
   for q in [-1,1]:
    for lo,hi in [(1.024,3.695),(3.865,4.386)]:
     a=x+u*.5302;b=x+u*.5398;box('warm_oxblood_joinery',min(a,b),max(a,b),lo,hi,z+q*.414-.035,z+q*.414+.035)
     a=z+u*.5302;b=z+u*.5398;box('warm_oxblood_joinery',x+q*.414-.035,x+q*.414+.035,lo,hi,min(a,b),max(a,b))
  # Four narrow square corner returns, all within shaft boundary.
  for a in [-1,1]:
   for b in [-1,1]:
    box('faded_red_oxide_panels',x+a*.505-.034,x+a*.505+.034,.502,3.696,z+b*.505-.034,z+b*.505+.034)
    box('warm_oxblood_joinery',x+a*.505-.034,x+a*.505+.034,3.862,4.879,z+b*.505-.034,z+b*.505+.034)
# Original cross beams. Long x beams complete; orthogonal z beams split at original exact intersection
# so there is no duplicated coincident surface where the crosses meet.
def beamx(a,b,z):
 box('warm_oxblood_joinery',a,b,4.394,4.879,z-.148,z+.148)
 for y,Y,mat in [(4.3801,4.423,'old_dark_hardwood'),(4.424,4.461,'tarnished_antique_brass_trim'),(4.464,4.84,'weathered_vermilion_lacquer'),(4.842,4.8797,'subdued_aged_jade_moulding')]:
  for e in [-1,1]:
   l=z+e*.149;h=z+e*.179;box(mat,a+.0002,b-.0002,y,Y,min(l,h),max(l,h))
 box('old_dark_hardwood',a+.0002,b-.0002,4.38,4.3938,z-.148,z+.148)
def beamz(a,b,x):
 box('warm_oxblood_joinery',x-.148,x+.148,4.394,4.879,a,b)
 for y,Y,mat in [(4.3801,4.423,'old_dark_hardwood'),(4.424,4.461,'tarnished_antique_brass_trim'),(4.464,4.84,'weathered_vermilion_lacquer'),(4.842,4.8797,'subdued_aged_jade_moulding')]:
  for e in [-1,1]:
   l=x+e*.149;h=x+e*.179;box(mat,min(l,h),max(l,h),y,Y,a+.0002,b-.0002)
 box('old_dark_hardwood',x-.148,x+.148,4.38,4.3938,a+.0002,b-.0002)
for z in [-4.,4.]:beamx(-5.4,5.4,z)
for x in [-4.,4.]:
 for a,b in [(-5.4,-4.1801),(-3.8199,3.8199),(4.1801,5.4)]:beamz(a,b,x)
# Existing red ledge nominal 11.2m square, 0.8m high. New molded fascia within original boundary.
box('warm_oxblood_joinery',-5.54,5.54,4.9201,5.7198,-5.54,5.54)
bands=[(4.9202,5.002,'old_dark_hardwood'),(5.004,5.068,'tarnished_antique_brass_trim'),(5.071,5.17,'subdued_aged_jade_moulding'),(5.173,5.61,'weathered_vermilion_lacquer'),(5.613,5.7197,'warm_oxblood_joinery')]
for y,Y,mat in bands:
 for e in [-1,1]:
  a=e*5.5402;b=e*5.5998;box(mat,-5.5997,5.5997,y,Y,min(a,b),max(a,b))
  box(mat,min(a,b),max(a,b),y,Y,-5.54,5.54)
# Inlaid panel joint seams located inside original red podium, restrained.
for e in [-1,1]:
 for q in np.linspace(-4.9,4.9,8):
  a=e*5.59982;b=e*5.59998;box('warm_oxblood_joinery',q-.027,q+.027,5.182,5.605,min(a,b),max(a,b));box('warm_oxblood_joinery',min(a,b),max(a,b),5.182,5.605,q-.027,q+.027)
B=bytearray();j={'asset':{'version':'2.0','generator':'Independent public architectural timberwork builder'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'four-pillared public hall base','mesh':0}], 'meshes':[{'primitives':[]}],'materials':[],'textures':[],'images':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':[],'bufferViews':[],'buffers':[]}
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
f=D/'models/four-pillared-vermilion-public-hall-structural-base.glb';f.parent.mkdir(exist_ok=True);f.write_bytes(data)
manifest={'file':f.name,'sha256':hashlib.sha256(data).hexdigest(),'triangles':sum(len(v)//3 for v in P.values()),'bytes':len(data),'materials':len(P)}
(D/'generic-model-manifest.json').write_text(json.dumps([manifest],indent=2)+'\n');print(manifest)
