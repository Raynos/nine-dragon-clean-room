"""Independent generic tall redbrick and mineral utility blind house wall skin. Local coordinates only, no source world IDs."""
import numpy as np, json, hashlib, struct, io, gzip
from PIL import Image
from scipy.ndimage import map_coordinates
from pathlib import Path
D=Path(__file__).parent
N=256
name='tall-aged-redbrick-and-mineral-utility-blind-house-wall-skin'
def unit(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-9)
QUADS=np.array([[[0.0, 0.0, 0.0], [9.0, 0.0, 0.0], [9.0, 12.386688232421875, 0.0], [0.0, 12.386688232421875, 0.0]]])
def geometry():
 rows=[]
 for role,Q in enumerate(QUADS):
  A,B,C,D=Q;w=np.linalg.norm(B-A);h=np.linalg.norm(D-A);normal=unit(np.cross(B-A,D-A))
  P=lambda x,y: (1-x/w)*((1-y/h)*A+(y/h)*D)+(x/w)*((1-y/h)*B+y/h*C)
  def tri(points,mat):
   p=np.array([P(x,y)for x,y in points]);uv=np.array(points)/[1.3,1.3];rows.append(dict(material=mat,p=p.round(9).tolist(),uv=uv.round(7).tolist()))
  def rect(x0,x1,y0,y1,mat):
   if x1-x0<1e-6 or y1-y0<1e-6:return
   tri([(x0,y0),(x1,y0),(x1,y1)],mat);tri([(x0,y0),(x1,y1),(x0,y1)],mat)
  def border(x0,x1,y0,y1,d,mat,center):
   rect(x0,x1,y0,y0+d,mat);rect(x0,x1,y1-d,y1,mat);rect(x0,x0+d,y0+d,y1-d,mat);rect(x1-d,x1,y0+d,y1-d,mat);rect(x0+d,x1-d,y0+d,y1-d,center)
  # Solid multi-storey utility blind wall, no fictitious windows or apertures.
  # Structural concrete plinth, masonry courses below and pale weathered render above.
  plinth=.38
  rect(0,w,0,plinth,'dark-mineral-base')
  # 0.3m perimeter weathered columns, source plane retained.
  rect(0,.27,plinth,h,'dark-mineral-base');rect(w-.27,w,plinth,h,'dark-mineral-base')
  left=.27;right=w-.27
  # Four storeys of dense period red-brown brick and real mortar. Irregular lime patches.
  levels=[.38,3.05,6.0,8.95,h]
  for k,(y0,y1) in enumerate(zip(levels[:-1],levels[1:])):
   band=.13
   if k==0:
    n=round((y1-y0-band)/.13)
    for j in range(n):
     a=y0+(y1-y0-band)*j/n;b=y0+(y1-y0-band)*(j+1)/n
     cuts=sorted([left,right]+[x for x in np.arange(left+(j%2)*.22,right,.44)if left+.02<x<right-.02])
     for i,(x0,x1)in enumerate(zip(cuts[:-1],cuts[1:])):border(x0,x1,a,b,min(.005,(x1-x0)*.2),'lime-mortar','aged-red-brown-brick' if (i+3*j)%7 else 'scorched-brown-brick')
   else:
    # Board-cast weathered mineral concrete in tall panels with staggered construction seams.
    count=3 if k%2 else 4;pw=(right-left)/count
    for i in range(count):
     x0=left+i*pw;x1=left+(i+1)*pw
     border(x0,x1,y0,y1-band,.012,'weathered-oxide-steel','warm-mineral-render' if (i+k)%3 else 'cool-mineral-render')
   rect(left,right,y1-band,y1,'weathered-oxide-steel')
 return rows
def tex(name):
 rng=np.random.default_rng(sum(ord(c)*i for i,c in enumerate(name,1)));y,x=(np.mgrid[0:N,0:N]+.5)/N
 def noise(c):
  v=rng.random((c,c));yy,xx=np.mgrid[0:N,0:N];return np.clip(map_coordinates(v,[yy*c/N,xx*c/N],order=3,mode='grid-wrap'),0,1)-.5
 broad=noise(5);mid=noise(15);fine=noise(58);micro=rng.normal(0,.03,(N,N))
 main=np.array([.58,.56,.48]);dark=np.array([.31,.28,.23])
 if 'red-brown' in name: main=np.array([.58,.29,.17]);dark=np.array([.30,.16,.10])
 elif 'scorched' in name: main=np.array([.43,.22,.14]);dark=np.array([.22,.12,.08])
 elif 'mortar' in name: main=np.array([.44,.41,.34]);dark=np.array([.30,.27,.22])
 elif 'dark-mineral' in name: main=np.array([.36,.38,.33]);dark=np.array([.21,.24,.20])
 elif 'oxide-steel' in name: main=np.array([.26,.38,.34]);dark=np.array([.17,.22,.19])
 elif 'cool' in name: main=np.array([.55,.59,.53]);dark=np.array([.31,.38,.31])
 elif 'warm' in name: main=np.array([.68,.56,.40]);dark=np.array([.38,.29,.21])
 weather=np.clip((broad+.30*mid+.18)*.70,0,.43);run=np.clip((np.sin(2*np.pi*(x*7+.14*mid))+.18*mid-.68)*.22,0,.18)
 mix=main*(1-weather[...,None])+dark*weather[...,None]-.12*run[...,None]+(.047*broad+.027*mid+.014*fine+.008*micro)[...,None]
 H=.00014*mid+.00007*fine-.00003*run;gy,gx=np.gradient(H);normal=unit(np.stack([-gx*N*8,gy*N*8,np.ones_like(H)],axis=-1))
 def enc(a,fmt):
  b=io.BytesIO();Image.fromarray(a).save(b,fmt,quality=90,subsampling=0,optimize=True);return b.getvalue()
 return enc(np.uint8(np.clip(mix,0,1)*255+.5),'JPEG'),enc(np.uint8((normal*.5+.5)*255+.5),'PNG')
def build(rows):
    binary=bytearray();views=[];access=[];materials=[];textures=[];images=[];primitives=[]
    def view(data,target=None):
        while len(binary)%4:binary.append(0)
        pos=len(binary);binary.extend(data);a=dict(buffer=0,byteOffset=pos,byteLength=len(data))
        if target:a['target']=target
        views.append(a);return len(views)-1
    def put(a,typ,component,target,limits=False):
        a=np.ascontiguousarray(a);v=view(a.tobytes(),target);d=dict(bufferView=v,componentType=component,count=len(a),type=typ)
        if limits:d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        access.append(d);return len(access)-1
    def texture(b,mime):
        images.append(dict(bufferView=view(b),mimeType=mime));textures.append(dict(source=len(images)-1,sampler=0));return len(textures)-1
    for material in sorted(set(q['material'] for q in rows)):
        r=[q for q in rows if q['material']==material];P=np.array([q['p']for q in r],dtype='<f4');UV=np.array([q['uv']for q in r],dtype='<f4')
        nr=unit(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0])).astype('<f4');nr=np.repeat(nr[:,None,:],3,axis=1);idx=np.arange(len(r)*3,dtype='<u4')
        col,norm=tex(material);color=texture(col,'image/jpeg');normal=texture(norm,'image/png')
        materials.append(dict(name=material,doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=color),metallicFactor=0.0,roughnessFactor=.42 if 'glazed' in material else .87),normalTexture=dict(index=normal,scale=.75)))
        primitives.append(dict(attributes=dict(POSITION=put(P.reshape(-1,3),'VEC3',5126,34962,True),NORMAL=put(nr.reshape(-1,3),'VEC3',5126,34962),TEXCOORD_0=put(UV.reshape(-1,2),'VEC2',5126,34962)),indices=put(idx,'SCALAR',5125,34963),material=len(materials)-1,mode=4))
    J=dict(asset=dict(version='2.0',generator='Independent period structural-art module toolkit'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0,name=name)],meshes=[dict(name=name,primitives=primitives)],materials=materials,images=images,textures=textures,samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],bufferViews=views,accessors=access,buffers=[dict(byteLength=len(binary))])
    js=json.dumps(J,separators=(',',':')).encode();js+=b' '*((-len(js))%4);binary.extend(b'\0'*((-len(binary))%4));blob=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(binary))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(binary),b'BIN\0')+binary
    out=D/(name+'.glb');out.write_bytes(blob)
    (D/'model-manifest.json').write_text(json.dumps(dict(file=out.name,bytes=len(blob),sha256=hashlib.sha256(blob).hexdigest(),triangles=len(rows),openCoplanarSkin=True,widthM=9,heightM=12.38668823),indent=2))
rows=geometry()
(D/'geometry.json.gz').write_bytes(gzip.compress(json.dumps(rows,separators=(',',':')).encode(),mtime=0))
build(rows)
