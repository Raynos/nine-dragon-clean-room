"""Independent deterministic NumPy oracle for synthetic test vectors only."""
import math,json,hashlib,sys
from pathlib import Path
import numpy as np

def inputs(W,H,C,seed):
    # All base values are exactly representable float32 fractions. No real asset data.
    a=np.empty(W*H*C,np.float32);x=seed
    for j in range(len(a)):
        x^=(x<<13)&0xffffffff;x^=x>>17;x^=(x<<5)&0xffffffff;x&=0xffffffff
        # Includes negative deltas, near-zero, positive HDR, and strict zero.
        a[j]=0 if j%11==0 else ((x&65535)-32768)/16384
    return a.reshape(H,W,C)

def full(a,w,h):
    H,W,C=a.shape
    I=np.pad(a.cumsum(0,dtype=np.float64).cumsum(1,dtype=np.float64),((1,0),(1,0),(0,0)))
    x=np.linspace(0,W,w+1);y=np.linspace(0,H,h+1);xx,yy=np.meshgrid(x,y)
    ix=np.floor(xx).astype(int);iy=np.floor(yy).astype(int);jx=np.minimum(ix+1,W);jy=np.minimum(iy+1,H);fx=xx-ix;fy=yy-iy
    F=I[iy,ix]*(1-fx)[:,:,None]*(1-fy)[:,:,None]+I[iy,jx]*fx[:,:,None]*(1-fy)[:,:,None]+I[jy,ix]*(1-fx)[:,:,None]*fy[:,:,None]+I[jy,jx]*fx[:,:,None]*fy[:,:,None]
    return ((F[1:,1:]-F[:-1,1:]-F[1:,:-1]+F[:-1,:-1])/((W/w)*(H/h))).astype(np.float32)

def sha(a):return hashlib.sha256(a.tobytes()).hexdigest()
cases=[]
for i,(W,H,C) in enumerate([(1,1,1),(1,7,4),(9,1,3),(7,11,4),(23,17,12),(64,37,3),(129,65,12),(12,12,8),(35,4,4)]):
    seed=(0x6f1539d+0x10111*i)&0xffffffff;a=inputs(W,H,C,seed)
    dims=[(W,H),*( (max(1,math.ceil(W/2**m)),max(1,math.ceil(H/2**m))) for m in range(1,6) )]
    if W>=5 and H>=4:dims.extend([(5,4),(3,2)])
    out=[]
    for m,(w,h) in enumerate(dims):
        ref=full(a,w,h);out.append({'level':m,'width':w,'height':h,'float32SHA256':sha(ref.astype('<f4')),'float16SHA256':sha(ref.astype('<f2'))})
    cases.append({'name':'synthetic-'+str(i+1),'width':W,'height':H,'channels':C,'seed':seed,'inputFloat32SHA256':sha(a.astype('<f4')),'mips':out})
output={'format':'generic-streamed-area-mips-vectors-v1','caseDescription':'Synthetic xorshift32 finite signed exact float32 fractions, zeros, odd dimensions, one-dimensional and singleton inputs, full-size and independent arbitrary downsampler outputs. No source data.','cases':cases}
Path(sys.argv[1]).write_text(json.dumps(output,indent=2)+'\n')
