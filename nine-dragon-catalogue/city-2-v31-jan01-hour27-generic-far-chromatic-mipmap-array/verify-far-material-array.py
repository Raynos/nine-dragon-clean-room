from pathlib import Path
import numpy as np,json,hashlib,sys
from PIL import Image
D=Path(__file__).resolve().parent
P=Path(sys.argv[1]).resolve() if len(sys.argv)==2 else D.parent/'city-2-v31-jan01-hour27-generic-chromatic-architectural-materials'
j=json.loads((D/'manifest.json').read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(P/'manifest.json')==j['sourceMaterialManifestSHA256']
def linear(x):return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def gamma(x):
 return np.where(x<=.0031308,12.92*x,1.055*np.maximum(0,x)**(1/2.4)-.055)
S=[96,48,24,12,6,3,1];results=[];rng=np.random.default_rng(4408);maxcode=0;normalLen=0;total=0
for k,f in enumerate(j['formats']):
 p=D/f['file'];assert sha(p)==f['sha256'];raw=p.read_bytes();assert len(raw)==f['bytes'];offset=0;checks=0
 for m,sz in zip(f['mips'],S):
  w,h,pitch=m['width'],m['height'],m['bytesPerRow'];assert w==h==sz and pitch%256==0 and m['offset']==offset and m['byteLength']==pitch*h*len(j['layers'])
  b=np.frombuffer(raw,dtype=np.uint8,count=m['byteLength'],offset=offset).reshape(len(j['layers']),h,pitch);assert not b[:,:,w*4:].any()
  pixels=b[:,:,:w*4].reshape(len(j['layers']),h,w,4);assert np.all(pixels[:,:,:,3]==255)
  if k==1:
   lens=np.linalg.norm(pixels[:,:,:,:3].astype(float)/255*2-1,axis=-1);normalLen=max(normalLen,float(abs(lens-1).max()));assert lens.min()>=.988 and lens.max()<=1.012
  for l,row in enumerate(j['layers']):
   folder=P/'materials'/row['material']; names={r['file']:r['sha256']for r in row['inputs']}
   assert all(sha(folder/name)==val for name,val in names.items())
   if k==0: color=np.array(Image.open(folder/'albedo-srgb.png'),float)/255
   else:
    normal=np.array(Image.open(folder/'normal-linear.png'),float)/255*2-1;normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    if k==2:orm=np.array(Image.open(folder/'orm-linear.png'),float)/255
   factor=768//sz
   points=sorted(set([(0,0),(sz-1,sz-1),(0,sz-1),(sz-1,0),(sz//2,sz//2),*[(int(y),int(x))for y,x in rng.integers(0,sz,(17,2))]]))
   for iy,ix in points:
    Y=slice(iy*factor,(iy+1)*factor);X=slice(ix*factor,(ix+1)*factor)
    if k==0: expected=gamma(linear(color[Y,X]).mean((0,1)))
    elif k==1:
     v=normal[Y,X].mean((0,1));expected=(v/np.linalg.norm(v)+1)/2
    else:
     o=orm[Y,X];v=normal[Y,X].mean((0,1));expected=np.array([o[:,:,0].mean(),np.clip(np.sqrt((o[:,:,1]**2).mean()+.5*max(0,1-np.linalg.norm(v))),.22,.98),o[:,:,2].mean()])
    dst=np.round(np.clip(expected,0,1)*255);diff=np.abs(dst-pixels[l,iy,ix,:3]).max();maxcode=max(maxcode,int(diff));assert diff<=1
    checks+=1
  offset+=m['byteLength']
 assert offset==len(raw)
 results.append({'file':f['file'],'bytes':len(raw),'independentOriginalFootprintSamples':checks,'paddingAllZero':True,'opaqueAlphaExact255':True});total+=checks
out={'scope':'Independent source-neutral raw byte, map hashes, exact row alignment, direct original 768-square footprint reference. CPU only; no native game or device benchmark.','actualArrayFiles':3,'independentOriginalFootprintSamples':total,'maxQuantizedChannelDifference':maxcode,'maxNormalLengthError':normalLen,'allChecksPassed':True,'formats':results}
(D/'independent-mip-QA.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
