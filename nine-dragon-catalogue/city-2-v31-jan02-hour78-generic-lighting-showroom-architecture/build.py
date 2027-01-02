"""Generic local retail construction modules; self-contained deterministic asset builder."""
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
 if name=='wall':
  # Sun-baked apricot limewash, muted green glazed dado and stained horizontal cap. Whole wall atlas.
  base=np.broadcast_to(np.array([.58,.43,.325]),(N,N,3)).copy(); damp=np.exp(-((1-y)/.15)**2)*(.75+coarse*.6); runoff=np.maximum(noise(13)+.2,0)*np.maximum(med+.3,0); stains=.12*coarse+.055*med+.013*fine+.015*micro-.15*damp-.065*runoff
  base+=stains[...,None]*[1.,.91,.75];tile=y>.775; tx=np.abs((x*18+.5*(np.floor((y-.775)*18)%2))%1-.5);ty=(y-.775)*18%1; grout=(tx>.477)|(ty<.055);base[tile]=np.array([.23,.31,.27])+(coarse*.08+med*.065+fine*.04+.06*(1-ty))[tile,None];base[tile&grout]=[.21,.21,.17]; cap=(y>.759)&(y<.775);base[cap]=[.31,.235,.14];H=.00045*coarse+.00018*med+.00006*fine;H[tile]+=.0025;H[tile&grout]-=.0028;H[cap]+=.003
  rough=.79
 elif name=='ceiling':
  base=np.array([.46,.40,.30])+((coarse*.15+med*.10+fine*.035+micro*.4)[...,None]);H=.0017*med+.0005*fine;rough=.88
 elif name=='counter':
  # Broad genuinely framed four-panel cabinetry across face; end grain and hand-contact polish.
  f=(x*4)%1;dist=np.minimum(f,1-f);dy=np.minimum(y,1-y); inset=(dist>.101)&(dy>.108); innerborder=(dist>.091)&(dist<.108)&(dy>.08) | ((dy>.096)&(dy<.124)&(dist>.083));outer=(dist<.025)|(dy<.025);grainV=.32*np.sin(2*np.pi*(x*41+.65*np.sin(y*6.1)+coarse*.9+med*.25))+.10*np.sin(2*np.pi*(x*113+.5*np.sin(y*7)+med))+.35*fine
  field=np.where(inset,grainV,grain);base=np.array([.29,.188,.108])+((field*.038+coarse*.12+med*.037+fine*.012)[...,None]*[1,.7,.42]);base[inset]+=np.array([.06,.044,.027]);base[innerborder]-=[.08,.062,.041];base[outer]+=np.array([.04,.025,.012]);base+=(.048*np.exp(-((y-.075)/.13)**2))[...,None];H=.000095*field-.0004*innerborder;rough=.49
 elif name=='shelf':
  # lengthwise, straight-grained old hardwood; rubbed top edge with waxed patina.
  base=np.array([.39,.265,.15])+((grain*.045+coarse*.09+med*.033+fine*.012)[...,None]*[1,.7,.45]);base+=(.08*np.exp(-((y-.12)/.095)**2))[...,None]*[1,.72,.43];H=.00013*grain+.00012*med;rough=.54
 else:
  metal=.82 if name!='agediron' else .60;rough=.61 if name!='agediron' else .81
  rust=np.clip((coarse+med*.17-.045)*2.5,0,.82);fineLines=np.sin(y*2*np.pi*(30 if name=='shutter' else 18))*.006
  tone=np.array([.29,.33,.31]) if name=='shutter' else np.array([.26,.29,.27]) if name=='header' else np.array([.14,.18,.16]);oxide=np.array([.34,.225,.143]);base=tone*(1-rust[...,None])+oxide*rust[...,None]+(fine*.015+micro*.15+fineLines)[...,None];H=.00016*med+.00007*fine+.0004*fineLines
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
 J={'asset':{'version':'2.0','generator':'Retail construction module toolkit'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name}],'meshes':[{'name':name,'primitives':primitives}],'materials':materials,'images':images,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'bufferViews':views,'accessors':access,'buffers':[{'byteLength':len(binary)}]};js=json.dumps(J,separators=(',',':')).encode();js+=b' '*((-len(js))%4);binary.extend(b'\0'*((-len(binary))%4));blob=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(binary))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(binary),b'BIN\0')+binary;out.write_bytes(blob);return {'file':out.name,'bytes':len(blob),'triangles':len(rows),'sha256':hashlib.sha256(blob).hexdigest(),'materials':sorted(set(q['material'] for q in rows))}
if __name__=='__main__':
 out=D/'models';out.mkdir(exist_ok=True);geo=json.load(open(D/'generic-local-geometry.json'));r=[build_model(k,v,out/(k+'.glb')) for k,v in geo.items()];(D/'model-manifest.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
