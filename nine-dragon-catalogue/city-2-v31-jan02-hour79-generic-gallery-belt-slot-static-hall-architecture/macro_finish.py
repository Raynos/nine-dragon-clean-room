"""Independent broad aged mineral and firebrick wall finishes.
Texture coordinates span a complete 18–27 m indoor wall. No external assets.
"""
import numpy as np
from PIL import Image
import io
W,H=768,384
Y,X=np.mgrid[0:H,0:W].astype(float);U=(X+.5)/W;V=(Y+.5)/H
def png(a):
 o=io.BytesIO();Image.fromarray(np.rint(np.clip(a,0,1)*255).astype('u1'),'RGB').save(o,format='PNG',optimize=True);return o.getvalue()
def smooth(a):
 a=np.clip(a,0,1);return a*a*(3-2*a)
def grid(nx,ny,seed):
 a=np.random.default_rng(seed).random((ny+1,nx+1));x=U*nx;y=V*ny;ix=x.astype(int);iy=y.astype(int);dx=smooth(x-ix);dy=smooth(y-iy)
 return ((1-dy)*((1-dx)*a[iy,ix]+dx*a[iy,ix+1])+dy*((1-dx)*a[iy+1,ix]+dx*a[iy+1,ix+1]))
def generate(role,base,seed):
 rng=np.random.default_rng(seed);large=grid(6,4,seed);med=grid(23,19,seed+1);fine=grid(83,67,seed+2);fine2=grid(173,109,seed+3);grain=rng.random((H,W))
 # Flow starts from localized top pipe/ceiling junctions; irregular long gravity-driven stains taper downward.
 seep=np.zeros((H,W));rust=np.zeros_like(seep)
 for k in range(19):
  x=rng.uniform(.025,.97);width=rng.uniform(.0015,.009);bottom=rng.uniform(.1,.73);drift=rng.uniform(-.006,.006);path=x+drift*np.sin(V*5+rng.uniform(0,6.28));s=np.exp(-((U-path)/width)**2*.52);tail=smooth((V-bottom)/.14)*(.65+.35*grid(7,30,seed+10+k));strength=rng.uniform(.22,.85);seep=np.maximum(seep,s*tail*strength)
  if k%3==0:rust=np.maximum(rust,np.exp(-((U-path)/(width*.55))**2)*tail*strength)
 floorDamp=np.exp(-V*5.5)*smooth((grid(19,4,seed+54)-.2)/.7)*.68
 ceilingDamp=smooth((V-.77)/.22)*smooth((grid(20,8,seed+55)-.37)/.5)*.47
 mineral=(.87+.22*(large-.5)+.13*(med-.5)+.05*(fine-.5)+.023*(grain-.5));dark=np.clip(.37*seep+.27*floorDamp+.23*ceilingDamp,0,.65)
 rgb=np.asarray(base)[None,None,:]*(mineral*(1-dark))[...,None]
 rgb*=1+rust[...,None]*np.array([.12,-.04,-.16])+floorDamp[...,None]*np.array([-.10,-.03,.055])
 height=.007*(med-.5)+.009*(fine-.5)+.005*(fine2-.5)+.002*(grain-.5)
 if role=='firebrick':
  # 72×56 masonry courses per full wall: staggered load-bearing visual brickwork, muted thin mortar,
  # realistic varying fired color per individual brick, localized chalk deposits and soot.
  rows=56;cols=78;rv=V*rows;ri=np.floor(rv).astype(int);xu=U*cols+.5*(ri%2);ci=np.floor(xu).astype(int);xm=xu%1;ym=rv%1
  levels=rng.uniform(.86,1.12,(rows+1,cols+2));burn=rng.uniform(-.044,.045,(rows+1,cols+2));l=levels[ri,ci];b=burn[ri,ci]
  rowjoint=np.minimum(ym,1-ym);coljoint=np.minimum(xm,1-xm);g=1-smooth((np.minimum(rowjoint,coljoint)-.015)/.080)
  rgb=rgb*l[...,None]+b[...,None]*np.array([.70,.45,.22]);mortar=np.array([.38,.30,.23])*(.90-.14*dark)[...,None];rgb=rgb*(1-g[...,None]*.82)+mortar*g[...,None]*.82
  chalk=smooth((grid(14,11,seed+88)-.61)/.37)*smooth((fine-.16)/.8)*.13
  rgb+=chalk[...,None]*np.array([.26,.22,.16]);height-=.011*g
 elif role=='plaster':
  # Sparse tiny hairline settling scars, not grid seams: thin fissures localized to upper/lower moisture zones.
  for k in range(6):
   x=rng.uniform(.02,.98);yy=rng.uniform(.13,.85);length=rng.uniform(.08,.24);path=x+.008*np.sin((V-yy)*28)+.018*(V-yy);d=np.exp(-((U-path)/.0012)**2)*smooth((V-yy)/.015)*smooth((yy+length-V)/.025)
   rgb*=1-.13*d[...,None];height-=.003*d
 # Conservative roughness, slight material normal only; broad aging is in base color rather than false noise.
 dy,dx=np.gradient(height);normal=np.stack([-dx*9,-dy*9,np.ones_like(dx)],-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True);ao=np.clip(.97-dark*.15,.78,1);rough=np.clip(.90+.06*(fine-.5)+.07*dark,.76,1);orm=np.stack([ao,rough,np.zeros_like(ao)],-1)
 return {'base':png(rgb),'normal':png(normal*.5+.5),'orm':png(orm)}
