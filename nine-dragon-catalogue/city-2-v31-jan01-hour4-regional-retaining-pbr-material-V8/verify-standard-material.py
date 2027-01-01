from pathlib import Path
import hashlib,json
import numpy as np
from PIL import Image
P=Path(__file__).parent
raw=(P/'retaining-normal-roughness.rgba8').read_bytes();a=np.frombuffer(raw,'u1').reshape(512,1024,4)
assert np.array_equal(a,np.asarray(Image.open(P/'retaining-normal-roughness.png'))[::-1])
assert np.array_equal(a[:,:,:3],np.asarray(Image.open(P/'retaining-normal-linear.png'))[::-1])
assert np.array_equal(a[:,:,3],np.asarray(Image.open(P/'retaining-roughness-linear.png'))[::-1])
assert Image.open(P/'retaining-basecolor-srgb.png').size==(1024,512)
height=np.asarray(Image.open(P/'retaining-height-16bit.png'))[::-1]/65535*1.1-.25
assert height.min()>-.25 and height.max()<.85
n=a[:,:,:3]/127.5-1;maxerr=float(abs(np.linalg.norm(n,axis=2)-1).max());assert maxerr<.007
levels=[]
for i in range(11):
 norm=np.linalg.norm(n,axis=2);mn=float(np.min(n[:,:,2]/norm));assert mn>.65
 h,w=n.shape[:2];levels.append([w,h,mn])
 if h==w==1:break
 nh,nw=max(1,h//2),max(1,w//2);n=n.reshape(nh,h//nh,nw,w//nw,3).mean((1,3))
assert len(levels)==11
print(json.dumps({'packedLinearRGBA8Sha256':hashlib.sha256(raw).hexdigest(),'allStandardPNGAndRawOrientationsExact':True,'normalMaxUnitError':maxerr,'outwardAtEveryCpuMip':True,'decodedHeightMetersMinMax':[float(height.min()),float(height.max())]},indent=2))
