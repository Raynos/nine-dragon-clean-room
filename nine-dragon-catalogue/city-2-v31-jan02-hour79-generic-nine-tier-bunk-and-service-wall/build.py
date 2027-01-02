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
 if name in ('backboard','deck','post','lip','cap'):
  # Oak-blackened wall backboards; worn endgrain and wax-rubbed fascia separate from mattress contacts.
  vertical=name in ('backboard','post')
  q=x if vertical else y;g=(.22*np.sin(2*np.pi*(q*39+coarse*1.1+med*.38))+.12*np.sin(2*np.pi*(q*93+med*.5))+.38*fine)
  base=np.array({'backboard':[.27,.22,.165],'deck':[.43,.33,.215],'post':[.36,.28,.185],'lip':[.45,.34,.205],'cap':[.38,.285,.18]}[name])+((g*.055+coarse*.11+med*.055+fine*.025)[...,None]*[1,.75,.51])
  if name=='backboard':
   seam=((x*6)%1<.028);base[seam]*=.47;H[seam]-=.0007
  if name in ('lip','cap'):
   # Closed routed beads kept a material-height detail, no physical expansion into cloth.
   groove=(abs(y-.13)<.025)|(abs(y-.86)<.022);edge=(abs(y-.10)<.012)|(abs(y-.89)<.012)
   base[groove]*=.68;base[edge]+=np.array([.07,.046,.024]);H[groove]-=.0009
   if name=='lip':
    for pin in (.065,.935):
     d=((x-pin)*2.0)**2+((y-.5)*.16)**2;head=d<.000025;base[head]=[.18,.14,.10];H[head]-=.0004
  H+=.0002*g+.00013*med;rough=.65 if name=='backboard' else .5
 elif name=='board':
  # Aged workshop petrol enamel, original handle/drill contact plane maintained.
  f=(x*8)%1;seam=(np.minimum(f,1-f)<.007);rust=np.clip((coarse+med*.65+fine*.16-.08)*1.9,0,.70)
  tone=np.array([.145,.238,.221]);oxide=np.array([.35,.245,.135]);base=tone*(1-rust[...,None])+oxide*rust[...,None]+(coarse*.065+med*.038+fine*.022+micro*.14)[...,None];base[seam]*=.57
  base+=(.045*np.exp(-((y-.22)/.28)**2))[...,None];H=.0003*med+.00012*fine;H[seam]-=.001;metal=.55;rough=.68
 elif name in ('trunk','trunk-top'):
  f=(x*5)%1;dy=np.minimum(y,1-y);d=np.minimum(f,1-f);inner=(d>.045)&(dy>.11)
  tone=np.array([.175,.235,.215]);oxide=np.array([.35,.22,.115]);rust=np.clip((coarse+med*.55+fine*.18-.06)*2.2,0,.72)
  base=tone*(1-rust[...,None])+oxide*rust[...,None]+(fine*.025+med*.035+micro*.15)[...,None]
  if name=='trunk':
   seam=((d>.04)&(d<.052))|((dy>.10)&(dy<.12));base[inner]+=[.035,.025,.015];base[seam]*=.49;H[seam]-=.0012
  else:base+=np.array([.065,.035,.012])
  H+=.00018*med+.00007*fine;metal=.7;rough=.73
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
