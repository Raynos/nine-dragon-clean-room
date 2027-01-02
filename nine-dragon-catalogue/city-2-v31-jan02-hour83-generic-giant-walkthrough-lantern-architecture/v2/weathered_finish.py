"""Independent weathered timber and tarnished metal PBR textures, tile safe."""
import numpy as np,io
from PIL import Image
N=256;Y,X=np.mgrid[0:N,0:N].astype(float);U=(X+.5)/N;V=(Y+.5)/N
def smooth(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def noise(nx,ny,seed):
 g=np.random.default_rng(seed).random((ny,nx));x=U*nx;y=V*ny;i=x.astype(int);j=y.astype(int);a=smooth(x-i);b=smooth(y-j)
 return (1-b)*((1-a)*g[j%ny,i%nx]+a*g[j%ny,(i+1)%nx])+b*((1-a)*g[(j+1)%ny,i%nx]+a*g[(j+1)%ny,(i+1)%nx])
def periodic(a):
 z=a.copy()
 for axis in (0,1):
  v=np.moveaxis(z,axis,0);u=(v[0]+v[-1])*.5;v[0]=v[-1]=u
 return z
def png(x):
 out=io.BytesIO();Image.fromarray(np.rint(np.clip(x,0,1)*255).astype('u1'),'RGB').save(out,format='PNG',optimize=True);return out.getvalue()
def tex(kind,base,seed,rough,metal):
 a=noise(7,7,seed);b=noise(24,17,seed+1);c=noise(75,57,seed+2);f=noise(133,97,seed+3);rgb=np.array(base)[None,None,:];rng=np.random.default_rng(seed+4);gran=rng.random((N,N))
 if kind in ('wood','paint'):
  long=noise(38,5,seed+5);fine=noise(93,8,seed+6);warp=.009*np.sin(6*V*2*np.pi)+.004*np.sin(13*V*2*np.pi)
  fibre=.5+.5*np.cos((U+warp)*2*np.pi*36+2*(long-.5));low=noise(11,8,seed+7);groove=smooth((fine-.65)/.34)*smooth((long-.25)/.70)
  h=.025*(long-.5)+.012*(fine-.5)-.012*groove+.006*(fibre-.5)+.006*(f-.5)
  tint=.85+.25*(a-.5)+.21*(long-.5)+.12*(fine-.5)-.13*groove+.06*(gran-.5)
  if kind=='paint':
   chips=smooth((low-.63)/.28)*smooth((b-.22)/.6)*(.40+.60*c)
   agedwood=np.array([.23,.18,.12]);rgba=rgb*tint[...,None]*(1-chips[...,None])+agedwood[None,None,:]*tint[...,None]*chips[...,None];h-=.007*chips
  else:rgba=rgb*tint[...,None]
  R=np.clip(rough+.11*(b-.5)+.10*groove,.50,.99);M=np.full_like(R,metal)
 else:
  # Film-like mottled surface tarnish, real localized red oxidation and metal beneath chipped finish.
  stain=smooth((a-.32)/.50)*smooth((b-.28)/.55);ferric=smooth((a-.49)/.40)*smooth((c-.30)/.50);scratches=smooth((noise(76,4,seed+8)-.68)/.29)*smooth((b-.37)/.55)
  h=.014*(b-.5)+.013*(c-.5)+.012*(f-.5)-.007*scratches+.009*ferric
  tone=.86+.23*(a-.5)+.14*(b-.5)+.10*(c-.5)+.06*(gran-.5)
  rust=np.array([.26,.15,.084]);film=np.array([.22,.29,.235])
  if kind=='tin':rgba=rgb*tone[...,None]*(1-.52*ferric[...,None])+rust[None,None,:]*tone[...,None]*(.52*ferric[...,None])
  else:rgba=rgb*tone[...,None]*(1-.40*stain[...,None])+film[None,None,:]*tone[...,None]*(.40*stain[...,None]);rgba=rgba*(1-.18*ferric[...,None])+rust*.18*ferric[...,None]
  rgba*=1+.16*scratches[...,None];R=np.clip(rough+.15*ferric+.09*(b-.5),.5,.98);M=np.clip(metal-.25*ferric,.15,.75)
 h=periodic(h);dy,dx=np.gradient(h);normal=np.stack([-dx*5,-dy*5,np.ones_like(h)],-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
 orm=np.stack([np.clip(.95+.08*(a-.5),.82,1),R,M],-1)
 return {'base':png(periodic(rgba)),'normal':png(periodic(normal*.5+.5)),'orm':png(periodic(orm))}
