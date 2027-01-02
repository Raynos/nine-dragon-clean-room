"""Generic local period interior modules; self-contained deterministic asset builder."""
import io,json,struct,hashlib,math
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter
D=Path(__file__).resolve().parent;N=512
unit=lambda x:x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-9)
def tex(name):
 rng=np.random.default_rng(sum(ord(c)*i for i,c in enumerate(name,1))); y,x=(np.mgrid[0:N,0:N].astype(float)+.5)/N
 def noise(c):
  v=rng.random((c,c));v=np.pad(v,((0,1),(0,1)),mode='wrap');a=np.array(Image.fromarray(v.astype('float32'),'F').resize((N+N//c,N+N//c),Image.Resampling.BICUBIC))[:N,:N];return a-.5
 coarse=noise(6);med=noise(19);fine=noise(70);micro=rng.normal(0,.025,(N,N)); grain=(.3*np.sin(2*np.pi*(y*31+.9*np.sin(x*5.1)+coarse*1.1+med*.4))+.12*np.sin(2*np.pi*(y*95+.7*np.sin(x*7)+med))+.45*fine)
 H=np.zeros_like(x);metal=.0;rough=.67
 if name in ('post','frame'):
  # Worn lacquered iron, dark cinnabar pigments rubbed on edges and oxidized at the sill.
  rust=np.clip((coarse+med*.5+fine*.15-.18)*2.0,0,.68); tone=np.array([.53,.142,.081]);ox=np.array([.37,.23,.14]);base=tone*(1-rust[...,None])+ox*rust[...,None]+(med*.028+fine*.04+micro*.35)[...,None];H=.00025*med+.0001*fine;metal=.55;rough=.63
 elif name in ('header-brass','header-edge','header-bead'):
  # Hand-aged hammered brass, dark patina and pale burnished horizontal bead.
  rust=np.clip((coarse+med*.4-.13)*1.6,0,.54);tone=({'header-brass':np.array([.72,.52,.23]),'header-edge':np.array([.46,.29,.115]),'header-bead':np.array([.85,.62,.29])}[name]);oxide=np.array([.32,.28,.16]);base=tone*(1-rust[...,None])+oxide*rust[...,None]+(med*.038+fine*.03+micro*.2)[...,None]
  scratches=(np.abs(np.sin((x*70+.45*noise(25))*np.pi))<.06)&(noise(10)>.19);base[scratches]-=[.07,.055,.032];H=.00025*med+.00018*fine;metal=.7;rough=.56 if name=='header-brass' else .64
 # Texture normal map: world-scale height gradients with microdetail. The major relief remains real geometry.
 gy,gx=np.gradient(H);normal=unit(np.stack([-gx*N*6,gy*N*6,np.ones_like(H)],axis=-1)); color=np.uint8(np.clip(base,0,1)*255+.5);normal=np.uint8((normal*.5+.5)*255+.5)
 def enc(a,fmt):
  b=io.BytesIO();Image.fromarray(a).save(b,fmt,quality=89,subsampling=0,optimize=True);return b.getvalue()
 return {'color':color,'normal':normal,'metallic':metal,'roughness':rough,'colorBytes':enc(color,'JPEG'),'normalBytes':enc(normal,'PNG')}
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
 J={'asset':{'version':'2.0','generator':'Period interior module toolkit'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name}],'meshes':[{'name':name,'primitives':primitives}],'materials':materials,'images':images,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'bufferViews':views,'accessors':access,'buffers':[{'byteLength':len(binary)}]};js=json.dumps(J,separators=(',',':')).encode();js+=b' '*((-len(js))%4);binary.extend(b'\0'*((-len(binary))%4));blob=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(binary))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(binary),b'BIN\0')+binary;out.write_bytes(blob);return {'file':out.name,'bytes':len(blob),'triangles':len(rows),'sha256':hashlib.sha256(blob).hexdigest(),'materials':sorted(set(q['material'] for q in rows))}
if __name__=='__main__':
 out=D/'models';out.mkdir(exist_ok=True);geo=json.load(open(D/'generic-local-geometry.json'));r=[build_model(k,v,out/(k+'.glb')) for k,v in geo.items()];(D/'model-manifest.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
