"""Deterministic original industrial deck soffit family in generic local metres. No source files/IDs or external assets."""
from pathlib import Path
import io, json, math, struct, hashlib
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
ROOT=Path(__file__).resolve().parent;SIZE=256
def sha(b):return hashlib.sha256(b).hexdigest()
def unit(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-10)
def make_tex(kind):
 rng=np.random.default_rng(947+kind*991);Y,X=np.mgrid[0:SIZE,0:SIZE];u=(X+.5)/SIZE;v=(Y+.5)/SIZE
 def periodic(n,m):
  a=rng.uniform(-.5,.5,(n,m));return map_coordinates(a,[Y*n/SIZE,X*m/SIZE],order=3,mode='grid-wrap')
 coarse=periodic(6,6);mid=periodic(18,20);grain=periodic(91,91);streak=periodic(4,58);micro=rng.normal(0,.022,(SIZE,SIZE));wear=coarse*.75+mid*.34+grain*.14+streak*.08;rust=np.clip((wear-.18)*3.2,0,.37);chip=np.exp(-((wear-.16)/.032)**2);damp=np.clip((coarse+streak*.24+.08)*.32,0,.17)
 tone=[np.array([.37,.48,.49]),np.array([.25,.31,.32]),np.array([.44,.33,.22])][kind];oxide=np.array([.31,.23,.17]);a=(tone[None,None,:]*(1-rust[...,None])+oxide*rust[...,None])*(1-damp[...,None]);a+=(mid*.055+grain*.075+streak*.033-chip*.024+micro*.65)[...,None]
 h=.00035*mid+.00021*grain-.00016*rust-.00012*chip;dy,dx=np.gradient(h);nn=unit(np.stack([-dx*SIZE*8,dy*SIZE*8,np.ones_like(h)],axis=-1))
 def enc(a,fmt):
  b=io.BytesIO();Image.fromarray(a).save(b,fmt,quality=88,subsampling=0,optimize=True);return b.getvalue()
 return enc(np.uint8(np.clip(a,0,1)*255+.5),'JPEG'),enc(np.uint8((nn*.5+.5)*255+.5),'PNG')
def mesh(L,W):
 S=max(L,W);T=min(L,W);swap=L<W;edge=.24;rib=.10;depth=.030;center=T/2;count=max(2,round(S/2.45));pitch=(S-2*edge)/count
 X=sorted(set([edge,S-edge]+[edge+i*pitch+j for i in range(count+1)for j in [-rib,-rib*.55,0,rib*.55,rib]if edge<edge+i*pitch+j<S-edge]))
 Z=sorted(set([edge,edge+.07,center-.17,center-.10,center,center+.10,center+.17,T-edge-.07,T-edge]))
 def profile(x,z):
  if x<=edge+1e-9 or x>=S-edge-1e-9 or z<=edge+1e-9 or z>=T-edge-1e-9:return 0.
  along=min(abs(x-edge-k*pitch) for k in range(count+1));across=abs(z-center)
  fx=np.clip((along-rib*.55)/(rib*.45),0,1);fz=np.clip((across-.10)/.07,0,1)*np.clip((min(z,T-z)-edge)/.07,0,1)
  return float(depth*fx*fz)
 def point(x,z,top=False):
  y=.16 if top else profile(x,z)
  return (z,y,x) if swap else (x,y,z)
 faces=[];material=[];uv=[];col=[]
 def add(v,k,tint=1.,phase=(0.,0.)):
  a=np.array(v,float);n=np.cross(a[1]-a[0],a[2]-a[0]);assert np.linalg.norm(n)>1e-12
  val=np.column_stack([a[:,0]/2.4+a[:,1]*.11,a[:,2]/2.4+a[:,1]*.21])+np.array(phase);faces.append(v);material.append(k);uv.append(val.tolist());col.append([[tint,tint,tint]]*3)
 def quad(p,k,tint=1,phase=(0.,0.)):
  if swap:p=[p[0],p[3],p[2],p[1]]
  add([p[0],p[1],p[2]],k,tint,phase);add([p[0],p[2],p[3]],k,tint,phase)
 for i,(x0,x1) in enumerate(zip(X[:-1],X[1:])):
  for j,(z0,z1) in enumerate(zip(Z[:-1],Z[1:])):
   x=(x0+x1)/2;z=(z0+z1)/2;bx=min(abs(x-edge-t*pitch) for t in range(count+1));bz=abs(z-center);boundary=min(x,S-x,z,T-z)<edge+1e-8;framing=boundary or bx<rib or bz<.17
   bay=min(count-1,max(0,math.floor((x-edge)/pitch)));var=[.88,.975,.94,.96,.855,1.0,.945][(bay*3+(z>center)*2)%7]
   mat=2 if (not boundary and bx<rib*.55 and bay%3!=1) else 1 if framing else 0
   phase=((bay*.381966+(z>center)*.21761)%1,(bay*.618034+(z>center)*.43321)%1) if mat==0 else (0.,0.)
   quad([point(x0,z0),point(x1,z0),point(x1,z1),point(x0,z1)],mat,var if not framing else 1.,phase)
   quad([point(x0,z0,True),point(x0,z1,True),point(x1,z1,True),point(x1,z0,True)],1,1.)
 def tri(p,k,tint=1):
  if swap:p=[p[0],p[2],p[1]]
  add(p,k,tint)
 rims=[
  [(0,0),(S,0)]+[(x,edge)for x in X[::-1]],
  [(S,T),(0,T)]+[(x,T-edge)for x in X],
  [(0,T),(0,0)]+[(edge,z)for z in Z],
  [(S,0),(S,T)]+[(S-edge,z)for z in Z[::-1]]
 ]
 for r in rims:
  for i in range(1,len(r)-1):
   t=[r[0],r[i],r[i+1]]
   tri([point(*q)for q in t],1)
   tri([point(*q,True)for q in t[::-1]],1)
 quad([point(0,0),point(0,0,True),point(S,0,True),point(S,0)],1)
 quad([point(S,T),point(S,T,True),point(0,T,True),point(0,T)],1)
 quad([point(0,T),point(0,T,True),point(0,0,True),point(0,0)],1)
 quad([point(S,0),point(S,0,True),point(S,T,True),point(S,T)],1)
 P=np.asarray(faces,'<f4');U=np.asarray(uv,'<f4');C=np.asarray(col,'<f4');M=np.asarray(material)
 V=np.round(P.reshape(-1,3),6);_,ind=np.unique(V,axis=0,return_inverse=True);tri=ind.reshape(-1,3);edges={}
 for t in tri:
  for a,b in [(t[0],t[1]),(t[1],t[2]),(t[2],t[0])]:
   key=(min(a,b),max(a,b));edges[key]=edges.get(key,[0,0]);edges[key][0]+=1;edges[key][1]+=1 if a<b else -1
 assert all(c==2 and b==0 for c,b in edges.values()),'not closed manifold'
 volume=float(np.einsum('ij,ij->i',P[:,0],np.cross(P[:,1],P[:,2])).sum()/6);assert volume>0,volume
 return P,U,C,M,{'weldedEdges':len(edges),'signedVolume':volume,'maxPhysicalInsetM':depth,'edgeFlushMarginM':edge,'bounds':[P.min((0,1)).tolist(),P.max((0,1)).tolist()]}
def build(name,L,W):
 P,U,C,M,proof=mesh(L,W);normals=unit(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0])).astype('<f4');normals=np.repeat(normals[:,None,:],3,axis=1)
 bin=bytearray();views=[];acc=[];images=[];textures=[];materials=[];primitives=[]
 def view(b,target=None):
  bin.extend(b'\0'*((-len(bin))%4));off=len(bin);bin.extend(b);v={'buffer':0,'byteOffset':off,'byteLength':len(b)}
  if target:v['target']=target
  views.append(v);return len(views)-1
 def put(a,typ,comp,target,lim=False):
  a=np.ascontiguousarray(a);v=view(a.tobytes(),target);d={'bufferView':v,'componentType':comp,'count':len(a),'type':typ};
  if lim:d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  acc.append(d);return len(acc)-1
 def tex(b,mime):
  images.append({'bufferView':view(b),'mimeType':mime});textures.append({'sampler':0,'source':len(images)-1});return len(textures)-1
 for k,name0 in enumerate(['weathered-petrol-blue-panel-steel','coal-graphite-pressed-flange','oxidized-umber-cross-bands']):
  c,n=make_tex(k);m={'name':name0,'pbrMetallicRoughness':{'baseColorTexture':{'index':tex(c,'image/jpeg')},'metallicFactor':.42 if k!=2 else .24,'roughnessFactor':.75 if k!=2 else .82},'normalTexture':{'index':tex(n,'image/png'),'scale':.65}};materials.append(m)
  for role,sel in [('underside',(M==k)&(normals[:,0,1]<-.3)),('closure',(M==k)&(normals[:,0,1]>=-.3))]:
   if not sel.any():continue
   p=P[sel].reshape(-1,3);nn=normals[sel].reshape(-1,3);u=U[sel].reshape(-1,2);col=C[sel].reshape(-1,3);v=np.concatenate([p,np.round(nn,6),u,col],axis=1).astype('<f4');_,unique,inv=np.unique(v,axis=0,return_index=True,return_inverse=True);p=p[unique];nn=nn[unique];u=u[unique];col=col[unique];ind=inv.astype('<u4')
   primitives.append({'attributes':{'POSITION':put(p,'VEC3',5126,34962,True),'NORMAL':put(nn,'VEC3',5126,34962),'TEXCOORD_0':put(u,'VEC2',5126,34962),'COLOR_0':put(col,'VEC3',5126,34962)},'indices':put(ind,'SCALAR',5125,34963),'material':k,'mode':4,'extras':{'partRole':role}})
 bin.extend(b'\0'*((-len(bin))%4));j={'asset':{'version':'2.0','generator':'Independent structural soffit art toolkit'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name}],'meshes':[{'name':name,'primitives':primitives}],'materials':materials,'textures':textures,'images':images,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(bin)}]};j=json.dumps(j,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 blob=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(bin))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(bin),b'BIN\0')+bin;f=ROOT/'models'/(name+'.glb');f.parent.mkdir(exist_ok=True);f.write_bytes(blob)
 return {'file':f.name,'sha256':sha(blob),'bytes':len(blob),'triangles':len(P),'undersideTriangles':int((normals[:,0,1]<-.3).sum()),'physicalDesignFamily':'industrial-deck-soffit','genericWidthDepthM':[L,W],**proof}
if __name__=='__main__':
 r=[build('industrial-folded-panel-deck-soffit-long',39.2,2.72),build('industrial-folded-panel-deck-soffit-return',2.65,5.84)];(ROOT/'model-manifest.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
