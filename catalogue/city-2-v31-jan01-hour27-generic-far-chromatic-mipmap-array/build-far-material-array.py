"""Build source-independent, far-only RGBA8 texture-array mips from the sibling eight-material bank."""
from pathlib import Path
import json,hashlib,sys,numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parent
P=Path(sys.argv[1]).resolve() if len(sys.argv)==2 else ROOT.parent/'city-2-v31-jan01-hour27-generic-chromatic-architectural-materials'
M=json.loads((P/'manifest.json').read_text())
N=768;SIZES=[96,48,24,12,6,3,1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def lin(x):return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def srgb(x):return np.where(x<=.0031308,12.92*x,1.055*np.maximum(x,0)**(1/2.4)-.055)
def load(p):return np.array(Image.open(p),dtype=np.float64)/255.
def avg(x,n):
 assert N%n==0
 f=N//n
 return x.reshape(n,f,n,f,*x.shape[2:]).mean((1,3))
def pack(a):
 return np.concatenate([np.round(np.clip(a,0,1)*255).astype('u1'),np.full((*a.shape[:2],1),255,dtype='u1')],axis=-1)
rows=[]
data=[]
for m in M['materials']:
 f=P/'materials'/m['material']
 for r in m['mapFiles']:assert sha(P/r['path'])==r['sha256']
 color=lin(load(f/'albedo-srgb.png'));normal=load(f/'normal-linear.png')*2-1
 normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
 orm=load(f/'orm-linear.png')
 data.append((color,normal,orm));rows.append({'material':m['material'],'inputs':[{'file':Path(x['path']).name,'sha256':x['sha256']}for x in m['mapFiles']]})
formats=[('far-albedo.rgba8','rgba8unorm-srgb'),('far-normal.rgba8','rgba8unorm'),('far-orm.rgba8','rgba8unorm')]
manifest={'scope':'Generic far-only texture-array alternatives for the eight original opaque architectural materials. No game source or placement. Direct exact original texture footprints, row-aligned upload, no native GPU execution.','sourceMaterialManifestSHA256':sha(P/'manifest.json'),'layerCount':len(rows),'layers':rows,'width':96,'height':96,'mipLevelCount':len(SIZES),'formats':[],'colorMipMethod':'Direct area average in linear light; encode sRGB.','normalMipMethod':'Area average normalized original tangent-space normals, then renormalize.','ormMipMethod':'Area average original AO and metal; roughness RMS in perceptual roughness plus 0.5*normal-vector variance, then clamp .22 to .98.'}
for k,(name,fmt) in enumerate(formats):
 out=bytearray();mips=[]
 for level,n in enumerate(SIZES):
  pitch=(n*4+255)//256*256
  start=len(out)
  for color,normal,orm in data:
   nc=avg(normal,n);l=np.linalg.norm(nc,axis=-1,keepdims=True)
   if k==0:a=srgb(avg(color,n))
   elif k==1:a=(nc/np.maximum(l,1e-10)+1)*.5
   else:
    ao=avg(orm[:,:,0],n);metal=avg(orm[:,:,2],n);rms=avg(orm[:,:,1]**2,n);var=np.clip(1-l[:,:,0],0,1)
    rough=np.clip(np.sqrt(rms+.5*var),.22,.98)
    a=np.stack([ao,rough,metal],axis=-1)
   rgba=pack(a)
   padded=np.zeros((n,pitch),dtype='u1');padded[:,:n*4]=rgba.reshape(n,n*4);out.extend(padded.tobytes())
  mips.append({'level':level,'width':n,'height':n,'offset':start,'byteLength':len(out)-start,'bytesPerRow':pitch,'rowsPerImage':n,'bytesPerLayer':pitch*n})
 p=ROOT/name;p.write_bytes(out);manifest['formats'].append({'file':name,'textureFormat':fmt,'sha256':sha(p),'bytes':len(out),'mips':mips})
(ROOT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print([(x['file'],x['bytes'])for x in manifest['formats']])
