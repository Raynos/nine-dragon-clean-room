"""Independently generated long period mineral and oil-painted wall-skin panel. Generic local coordinates, no source world IDs."""
import numpy as np, json, hashlib, struct, io, gzip
from PIL import Image
from scipy.ndimage import map_coordinates
from pathlib import Path
D=Path(__file__).parent
N=256
name='long-board-formed-mineral-and-petrol-oilpaint-wall-cladding'
def unit(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-9)
def geometry():
    rows=[]
    # A long broad mineral backing plane and the original narrow layered surface. All generic local, exact planar and source-neutral.
    faces=[(0.,59.0000075,0.,15.0999985,0.,0.,'upper'),(.00999765132,58.9900044,.0100021362,3.29000092,.0249938313,.0250068827,'lower')]
    for xmin,xmax,ymin,ymax,z0,z1,role in faces:
        # Original 4.2m rhythm is treated with board-mark and worn cold joints rather than a new doorway or protruding structure.
        pitches=[xmin,xmax]+[q for q in np.arange(.5,59,1.4) if xmin+.04<q<xmax-.04];xs=sorted(pitches)
        ys=sorted([ymin,ymax]+[q for q in np.arange(.25,15.2,.93 if role=='upper' else .56) if ymin+.04<q<ymax-.04])
        def quad(x0,x1,y0,y1,mat,offset):
          p=np.array([[x0,y0,z0+(z1-z0)*(x0-xmin)/(xmax-xmin)],[x1,y0,z0+(z1-z0)*(x1-xmin)/(xmax-xmin)],[x1,y1,z0+(z1-z0)*(x1-xmin)/(xmax-xmin)],[x0,y1,z0+(z1-z0)*(x0-xmin)/(xmax-xmin)]])
          uv=p[:,:2]/[3.8,2.3]+offset
          for ind in [[0,1,2],[0,2,3]]:rows.append(dict(material=mat,p=p[ind].round(9).tolist(),uv=uv[ind].round(7).tolist()))
        for j,(y0,y1) in enumerate(zip(ys[:-1],ys[1:])):
          for i,(x0,x1) in enumerate(zip(xs[:-1],xs[1:])):
            h=.006 if role=='upper' else .004
            # Soft long pour joints, no high contrast grid; muted blue-grey damp plinth and warm worn mineral through existing shadows.
            p='warm-aged-limewashed-board-formed-mineral' if role=='upper' else 'damp-petrol-oilpaint-mineral'
            seam='worn-mineral-cold-joint' if role=='upper' else 'weathered-oilpaint-cold-joint'
            quad(x0,x1,y0,y0+h,seam,[0,0]);quad(x0,x1,y1-h,y1,seam,[0,0])
            quad(x0,x1,y0+h,y1-h,p,[0,0])
    return rows
def tex(name):
    rng=np.random.default_rng(sum(ord(c)*i for i,c in enumerate(name,1)));y,x=(np.mgrid[0:N,0:N]+.5)/N
    def noise(c):
        v=rng.random((c,c));yy,xx=np.mgrid[0:N,0:N];return np.clip(map_coordinates(v,[yy*c/N,xx*c/N],order=3,mode='grid-wrap'),0,1)-.5
    broad=noise(4);mid=noise(14);fine=noise(58);micro=rng.normal(0,.035,(N,N))
    upper='limewashed' in name or name=='worn-mineral-cold-joint';joint='joint' in name
    base=np.array([.65,.56,.43]) if upper else np.array([.33,.43,.39]);dark=np.array([.34,.30,.24]) if upper else np.array([.19,.25,.22])
    # Elongated runoff and mineral leaching; coherent weather patches, not uniform stone speckle.
    # Separate lower oil paint has small paint-loss islands with real edge patina and restrained color.
    runoff=noise(5);colnoise=rng.random((5,19));yy,xx=np.mgrid[0:N,0:N]
    long=np.clip(map_coordinates(colnoise,[yy*5/N,xx*19/N],order=3,mode='grid-wrap'),0,1)-.5
    streak=np.clip((long+.15*mid-.06)*.64,0,.29);wear=np.clip((runoff+.23*mid+.08)*.74,0,.38)
    chipmask=(broad+.36*mid+.055*fine)>.40;chipedge=np.clip((broad+.36*mid-.33)*6,0,1)
    mix=base*(1-wear[...,None])+dark*wear[...,None]-.16*streak[...,None]+(.035*broad+.018*mid+.006*fine+.005*micro)[...,None]
    sub=np.array([.51,.47,.36]) if upper else np.array([.42,.40,.31]);mix=mix*(1-.23*chipedge[...,None])+sub*.23*chipedge[...,None]
    if joint:mix*=.91
    H=.00012*mid+.000065*fine-.00004*streak;gy,gx=np.gradient(H);normal=unit(np.stack([-gx*N*6,gy*N*6,np.ones_like(H)],axis=-1))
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
        materials.append(dict(name=material,doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=color),metallicFactor=0.0,roughnessFactor=.78 if 'oilpaint' in material else .91),normalTexture=dict(index=normal,scale=.75)))
        primitives.append(dict(attributes=dict(POSITION=put(P.reshape(-1,3),'VEC3',5126,34962,True),NORMAL=put(nr.reshape(-1,3),'VEC3',5126,34962),TEXCOORD_0=put(UV.reshape(-1,2),'VEC2',5126,34962)),indices=put(idx,'SCALAR',5125,34963),material=len(materials)-1,mode=4))
    J=dict(asset=dict(version='2.0',generator='Independent period structural-art module toolkit'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0,name=name)],meshes=[dict(name=name,primitives=primitives)],materials=materials,images=images,textures=textures,samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],bufferViews=views,accessors=access,buffers=[dict(byteLength=len(binary))])
    js=json.dumps(J,separators=(',',':')).encode();js+=b' '*((-len(js))%4);binary.extend(b'\0'*((-len(binary))%4));blob=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(binary))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(binary),b'BIN\0')+binary
    out=D/(name+'.glb');out.write_bytes(blob)
    (D/'model-manifest.json').write_text(json.dumps(dict(file=out.name,bytes=len(blob),sha256=hashlib.sha256(blob).hexdigest(),triangles=len(rows),openCoplanarSkin=True,widthM=59.0000075,heightM=15.0999985),indent=2))
rows=geometry()
(D/'geometry.json.gz').write_bytes(gzip.compress(json.dumps(rows,separators=(',',':')).encode(),mtime=0))
build(rows)
