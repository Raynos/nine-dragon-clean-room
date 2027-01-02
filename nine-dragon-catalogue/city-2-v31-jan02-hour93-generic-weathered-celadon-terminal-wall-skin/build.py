"""Independently generated period glazed ceramic wall-skin panel. Generic local coordinates, no source world IDs."""
import numpy as np, json, hashlib, struct, io, gzip
from PIL import Image
from scipy.ndimage import map_coordinates
from pathlib import Path
D=Path(__file__).parent
N=192; W=10.702163696289062; H=3.3999996185302734
name='weathered-glazed-celadon-and-ivory-terminal-wall-skin'
def unit(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-9)
def geometry():
    rows=[]; ys=[0,.32,.36,1.14,1.2,1.27,3.08,3.15,H]
    for band,(lo,hi) in enumerate(zip(ys[:-1],ys[1:])):
        n=max(1,round((hi-lo)/(.15 if band in [2,5] else .26)))
        for j in range(n):
            y0=lo+(hi-lo)*j/n; y1=lo+(hi-lo)*(j+1)/n; pitch=.31 if band in [2,5] else .52
            cuts=sorted([0,W]+[i*pitch+(j%2)*pitch*.5 for i in range(round(W/pitch)+2) if .03<i*pitch+(j%2)*pitch*.5<W-.03])
            for i,(x0,x1) in enumerate(zip(cuts[:-1],cuts[1:])):
                d=min(.004,(x1-x0)*.2,(y1-y0)*.2)
                base='deep-celadon-glazed-tile' if band in [0,2] else 'weathered-ivory-glazed-tile' if band==5 else 'ochre-olive-border-tile'
                # True surface tessellation, completely planar to honor guarded replacement. Tile UVs are centimeter-scale continuous, with no displaced joins.
                for a,b,c,e,m in [(x0,y0,x1,y0+d,'weathered-lime-mortar-joint'),(x0,y1-d,x1,y1,'weathered-lime-mortar-joint'),(x0,y0+d,x0+d,y1-d,'weathered-lime-mortar-joint'),(x1-d,y0+d,x1,y1-d,'weathered-lime-mortar-joint'),(x0+d,y0+d,x1-d,y1-d,base)]:
                    p=np.array([[a,b,0],[c,b,0],[c,e,0],[a,e,0]]); uv=p[:,:2]/[1.4,.94]
                    # Embodied subtle coherent face variation, no random rainbow. UV shifts per tile alter historic surface wear.
                    if m==base:uv+=np.array([((i*13+j*11)%19)/19,((i*9+j*7)%17)/17])
                    for ind in [[0,1,2],[0,2,3]]:
                        rows.append(dict(material=m,p=p[ind].round(9).tolist(),uv=uv[ind].round(7).tolist()))
    return rows
def tex(name):
    rng=np.random.default_rng(sum(ord(c)*i for i,c in enumerate(name,1))); y,x=(np.mgrid[0:N,0:N]+.5)/N
    def noise(c):
        v=rng.random((c,c));yy,xx=np.mgrid[0:N,0:N];return np.clip(map_coordinates(v,[yy*c/N,xx*c/N],order=3,mode='grid-wrap'),0,1)-.5
    broad=noise(5); med=noise(16); fine=noise(65); micro=rng.normal(0,.025,(N,N))
    main=np.array([.56,.70,.59]) if 'celadon' in name else np.array([.80,.76,.61]) if 'ivory' in name else np.array([.66,.58,.34]) if 'border' in name else np.array([.47,.47,.40])
    pat=np.clip((broad+med*.45+.19)*.83,0,.47);mud=np.array([.48,.40,.29]);base=main*(1-pat[...,None])+mud*pat[...,None]+(.10*broad+.065*med+.025*fine+.014*micro)[...,None]
    crack=(np.sin(2*np.pi*(x*3.3+y*4.7+.24*med))>.998)&(fine>.2);base[crack]*=.84
    h=.00012*med+.00005*fine-.000035*crack;gy,gx=np.gradient(h);normal=unit(np.stack([-gx*N*6,gy*N*6,np.ones_like(h)],axis=-1))
    def enc(a,fmt):
        b=io.BytesIO();Image.fromarray(a).save(b,fmt,quality=89,subsampling=0,optimize=True);return b.getvalue()
    return enc(np.uint8(np.clip(base,0,1)*255+.5),'JPEG'),enc(np.uint8((normal*.5+.5)*255+.5),'PNG')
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
        materials.append(dict(name=material,doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=color),metallicFactor=0.0,roughnessFactor=.66 if 'mortar' in material else .38),normalTexture=dict(index=normal,scale=.75)))
        primitives.append(dict(attributes=dict(POSITION=put(P.reshape(-1,3),'VEC3',5126,34962,True),NORMAL=put(nr.reshape(-1,3),'VEC3',5126,34962),TEXCOORD_0=put(UV.reshape(-1,2),'VEC2',5126,34962)),indices=put(idx,'SCALAR',5125,34963),material=len(materials)-1,mode=4))
    J=dict(asset=dict(version='2.0',generator='Independent period structural-art module toolkit'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0,name=name)],meshes=[dict(name=name,primitives=primitives)],materials=materials,images=images,textures=textures,samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],bufferViews=views,accessors=access,buffers=[dict(byteLength=len(binary))])
    js=json.dumps(J,separators=(',',':')).encode();js+=b' '*((-len(js))%4);binary.extend(b'\0'*((-len(binary))%4));blob=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(binary))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(binary),b'BIN\0')+binary
    out=D/(name+'.glb');out.write_bytes(blob)
    (D/'model-manifest.json').write_text(json.dumps(dict(file=out.name,bytes=len(blob),sha256=hashlib.sha256(blob).hexdigest(),triangles=len(rows),openCoplanarSkin=True,widthM=W,heightM=H),indent=2))
rows=geometry()
(D/'geometry.json.gz').write_bytes(gzip.compress(json.dumps(rows,separators=(',',':')).encode(),mtime=0))
build(rows)
