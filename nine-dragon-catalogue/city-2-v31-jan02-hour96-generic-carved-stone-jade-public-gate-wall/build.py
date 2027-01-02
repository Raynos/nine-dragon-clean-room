"""Independently generated paired courtyard stone carved mineral gate-wall skins. Generic local coordinates, no source world IDs."""
import numpy as np, json, hashlib, struct, io, gzip
from PIL import Image
from scipy.ndimage import map_coordinates
from pathlib import Path
D=Path(__file__).parent
N=256
name='paired-courtyard-ashlar-and-carved-mineral-gate-wall-skins'
def unit(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-9)
QUADS=np.array([[[0.0, 0.0, 0.0], [11.1599981171, 0.0, 0.0], [11.1599981171, 2.7600097656, 0.0], [0.0, 2.7600097656, 0.0]], [[11.1599920345, 0.0, -0.3999921342], [-5.0182e-06, 0.0, -0.4000073558], [-5.0182e-06, 2.7600097656, -0.4000073558], [11.1599920345, 2.7600097656, -0.3999921342]], [[14.6000029601, 0.0, 4.7652e-06], [18.9600041882, 0.0, 7.26e-06], [18.9600041882, 2.7600097656, 7.26e-06], [14.6000029601, 2.7600097656, 4.7652e-06]], [[18.9599981056, 0.0, -0.3999848742], [14.5999968775, 0.0, -0.399987369], [14.5999968775, 2.7600097656, -0.399987369], [18.9599981056, 2.7600097656, -0.3999848742]]])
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
  # Dark local stone foot: coursed rectangular ashlar with stagger and lime joints.
  for j in range(3):
   y0=.42*j/3;y1=.42*(j+1)/3;cuts=sorted([0,w]+[x for x in np.arange((j%2)*.28,w,.56)if .01<x<w-.01])
   for x0,x1 in zip(cuts[:-1],cuts[1:]):border(x0,x1,y0,y1,min(.006,(x1-x0)*.15),'aged-lime-joint','dark-weathered-stone-plinth')
  rect(0,w,.42,.49,'warm-stone-coping-rib');rect(0,w,.49,.59,'antique-glazed-jade-band');rect(0,w,.59,.64,'warm-stone-coping-rib')
  # Large traditional blind carved stone panels, balanced at gate edges. Geometric carved diamond medallions are opaque, not windows.
  count=max(2,round(w/1.75)); pitch=w/count
  for i in range(count):
   x0=i*pitch;x1=(i+1)*pitch; d=.085
   rect(x0,x1,.64,.75,'warm-weathered-mineral-field');rect(x0,x1,2.17,2.26,'warm-weathered-mineral-field');rect(x0,x0+d,.75,2.17,'warm-weathered-mineral-field');rect(x1-d,x1,.75,2.17,'warm-weathered-mineral-field')
   l=x0+d;r=x1-d;y0=.75;y1=2.17;b=.032
   rect(l,r,y0,y0+b,'aged-carved-mineral-edge');rect(l,r,y1-b,y1,'aged-carved-mineral-edge');rect(l,l+b,y0+b,y1-b,'aged-carved-mineral-edge');rect(r-b,r,y0+b,y1-b,'aged-carved-mineral-edge')
   l+=b;r-=b;y0+=b;y1-=b;cx=(l+r)/2;cy=(y0+y1)/2;rx=min(.36,(r-l)/2-.03);ry=.31
   # Split central rect fully by a four-point lozenge. Same plane with ornamental material; no hole.
   p=[(cx-rx,cy),(cx,cy-ry),(cx+rx,cy),(cx,cy+ry)];q=[(l,y0),(r,y0),(r,y1),(l,y1)]
   # four outer polygons around lozenge
   for k in range(4):
    a=q[k];z=q[(k+1)%4];d0=p[(k+1)%4];d1=p[k]
    tri([a,z,d0],'warm-weathered-mineral-field');tri([a,d0,d1],'warm-weathered-mineral-field')
   # lozenge edges with central carved inset; all same surface extent. 
   inn=[(cx+(x-cx)*.86,cy+(y-cy)*.86)for x,y in p]
   for k in range(4):
    tri([p[k],p[(k+1)%4],inn[(k+1)%4]],'aged-carved-mineral-edge');tri([p[k],inn[(k+1)%4],inn[k]],'aged-carved-mineral-edge')
   tri([inn[0],inn[1],inn[2]],'warm-stone-coping-rib');tri([inn[0],inn[2],inn[3]],'warm-stone-coping-rib')
  rect(0,w,2.26,2.31,'warm-stone-coping-rib')
  for i in range(max(1,round(w/.36))):
   n=max(1,round(w/.36));x0=w*i/n;x1=w*(i+1)/n
   border(x0,x1,2.31,2.58,.01,'aged-lime-joint','antique-glazed-jade-band')
  rect(0,w,2.58,2.66,'warm-stone-coping-rib');rect(0,w,2.66,h,'warm-weathered-mineral-field')
 return rows
def tex(name):
 rng=np.random.default_rng(sum(ord(c)*i for i,c in enumerate(name,1)));y,x=(np.mgrid[0:N,0:N]+.5)/N
 def noise(c):
  v=rng.random((c,c));yy,xx=np.mgrid[0:N,0:N];return np.clip(map_coordinates(v,[yy*c/N,xx*c/N],order=3,mode='grid-wrap'),0,1)-.5
 broad=noise(5);mid=noise(15);fine=noise(58);micro=rng.normal(0,.03,(N,N))
 main=np.array([.73,.67,.54]);dark=np.array([.43,.36,.28])
 if 'plinth' in name:main=np.array([.43,.46,.41]);dark=np.array([.24,.28,.22])
 elif 'jade' in name:main=np.array([.25,.52,.41]);dark=np.array([.17,.34,.27])
 elif 'edge' in name:main=np.array([.52,.45,.33]);dark=np.array([.32,.28,.21])
 elif 'coping' in name:main=np.array([.78,.70,.54]);dark=np.array([.49,.39,.28])
 elif 'joint' in name:main=np.array([.47,.43,.34]);dark=np.array([.31,.28,.23])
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
        materials.append(dict(name=material,doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=color),metallicFactor=0.0,roughnessFactor=.42 if 'jade' in material else .87),normalTexture=dict(index=normal,scale=.75)))
        primitives.append(dict(attributes=dict(POSITION=put(P.reshape(-1,3),'VEC3',5126,34962,True),NORMAL=put(nr.reshape(-1,3),'VEC3',5126,34962),TEXCOORD_0=put(UV.reshape(-1,2),'VEC2',5126,34962)),indices=put(idx,'SCALAR',5125,34963),material=len(materials)-1,mode=4))
    J=dict(asset=dict(version='2.0',generator='Independent period structural-art module toolkit'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0,name=name)],meshes=[dict(name=name,primitives=primitives)],materials=materials,images=images,textures=textures,samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],bufferViews=views,accessors=access,buffers=[dict(byteLength=len(binary))])
    js=json.dumps(J,separators=(',',':')).encode();js+=b' '*((-len(js))%4);binary.extend(b'\0'*((-len(binary))%4));blob=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(binary))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(binary),b'BIN\0')+binary
    out=D/(name+'.glb');out.write_bytes(blob)
    (D/'model-manifest.json').write_text(json.dumps(dict(file=out.name,bytes=len(blob),sha256=hashlib.sha256(blob).hexdigest(),triangles=len(rows),openCoplanarSkin=True,widthM=18.9600042,heightM=2.76000977),indent=2))
rows=geometry()
(D/'geometry.json.gz').write_bytes(gzip.compress(json.dumps(rows,separators=(',',':')).encode(),mtime=0))
build(rows)
