"""Generic local formed weathered zinc industrial roof lining; self-contained deterministic asset builder."""
import io,json,struct,hashlib,math,gzip
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter
from scipy.ndimage import map_coordinates
D=Path(__file__).resolve().parent;N=192
unit=lambda x:x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-9)
def tex(name):
 rng=np.random.default_rng(sum(ord(c)*i for i,c in enumerate(name,1)));y,x=(np.mgrid[0:N,0:N].astype(float)+.5)/N
 def noise(c):
  v=rng.random((c,c));yy,xx=np.mgrid[0:N,0:N];return np.clip(map_coordinates(v,[yy*c/N,xx*c/N],order=3,mode='grid-wrap'),0,1)-.5
 broad=noise(5);med=noise(16);fine=noise(65);micro=rng.normal(0,.025,(N,N));streak=.6*np.sin(2*np.pi*(x*17+.13*med))+.18*np.sin(2*np.pi*(x*71+fine*.4))
 # Weathered old zinc, blue-grey passivation and warm diffuse oxidized iron along practical lap/rib contact. No emissive coat.
 main=np.array([.48,.53,.51]);warm=np.array([.56,.42,.28]);oxid=np.clip((broad+med*.5+.12)*.75,0,.40);H=.0002*med+.00011*fine
 if 'lap-join' in name:main=np.array([.29,.27,.21]);warm=np.array([.47,.29,.13]);oxid=np.clip((broad+med*.5+.20)*1.2,0,.50);H+=.00015*np.sin(2*np.pi*x*9)
 elif 'rib-crown' in name:main=np.array([.61,.65,.58]);warm=np.array([.59,.42,.24]);H+=.00024*np.sin(2*np.pi*y*2)
 base=main*(1-oxid[...,None])+warm*oxid[...,None]+(.045*broad+.035*med+.025*fine+.013*streak+.012*micro)[...,None]
 # Subtle elongated galvanized speckles and oxidation at a physical lap; embedded normal microstructure and real inset geometry.
 gy,gx=np.gradient(H);normal=unit(np.stack([-gx*N*6,gy*N*6,np.ones_like(H)],axis=-1));color=np.uint8(np.clip(base,0,1)*255+.5);normal=np.uint8((normal*.5+.5)*255+.5)
 def enc(a,fmt):
  b=io.BytesIO();Image.fromarray(a).save(b,fmt,quality=89,subsampling=0,optimize=True);return b.getvalue()
 return {'color':color,'normal':normal,'metallic':.32,'roughness':.79,'colorBytes':enc(color,'JPEG'),'normalBytes':enc(normal,'PNG')}
def build_model(name,rows,out):
 binary=bytearray();views=[];access=[];materials=[];textures=[];images=[];primitives=[]
 def view(b,target=None):
  while len(binary)%4:binary.append(0)
  pos=len(binary);binary.extend(b);x={'buffer':0,'byteOffset':pos,'byteLength':len(b)}
  if target:x['target']=target
  views.append(x);return len(views)-1
 def put(a,typ,component,target,limits=False):
  a=np.ascontiguousarray(a);v=view(a.tobytes(),target);d={'bufferView':v,'componentType':component,'count':len(a),'type':typ}
  if limits:d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  access.append(d);return len(access)-1
 def texture(b,mime):
  images.append({'bufferView':view(b),'mimeType':mime});textures.append({'source':len(images)-1,'sampler':0});return len(textures)-1
 for mat in sorted(set(q['material'] for q in rows)):
  r=[q for q in rows if q['material']==mat];P=np.array([q['p'] for q in r],dtype='<f4');UV=np.array([q['uv'] for q in r],dtype='<f4');norm=unit(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0])).astype('<f4');norm=np.repeat(norm[:,None,:],3,axis=1);idx=np.arange(len(r)*3,dtype='<u4');t=tex(mat);color=texture(t['colorBytes'],'image/jpeg');normal=texture(t['normalBytes'],'image/png');materials.append({'name':mat,'doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':color},'metallicFactor':t['metallic'],'roughnessFactor':t['roughness']},'normalTexture':{'index':normal,'scale':.75}});primitives.append({'attributes':{'POSITION':put(P.reshape(-1,3),'VEC3',5126,34962,True),'NORMAL':put(norm.reshape(-1,3),'VEC3',5126,34962),'TEXCOORD_0':put(UV.reshape(-1,2),'VEC2',5126,34962)},'indices':put(idx,'SCALAR',5125,34963),'material':len(materials)-1,'mode':4})
 J={'asset':{'version':'2.0','generator':'Independent period structural-art module toolkit'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name}],'meshes':[{'name':name,'primitives':primitives}],'materials':materials,'images':images,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'bufferViews':views,'accessors':access,'buffers':[{'byteLength':len(binary)}]};js=json.dumps(J,separators=(',',':')).encode();js+=b' '*((-len(js))%4);binary.extend(b'\0'*((-len(binary))%4));blob=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(binary))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(binary),b'BIN\0')+binary;out.write_bytes(blob);return {'file':out.name,'bytes':len(blob),'triangles':len(rows),'sha256':hashlib.sha256(blob).hexdigest(),'materials':sorted(set(q['material'] for q in rows))}
if __name__=='__main__':
 out=D/'models';out.mkdir(exist_ok=True);geo=json.load(gzip.open(D/'generic-local-geometry.json.gz')) if (D/'generic-local-geometry.json.gz').exists() else json.load(open(D/'generic-local-geometry.json'));r=[build_model(k,v,out/(k+'.glb')) for k,v in geo.items()];(D/'model-manifest.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
