"""Independent generic paired elevated dry-air path integral lookup. Standard RGBA8Unorm, linear clamp, no scene data."""
from pathlib import Path
import numpy as np,json,hashlib
D=Path(__file__).parent;N=384;LO=-100.;HI=600.;h=np.linspace(LO,HI,28001);t=np.clip((h-85)/95,0,1);s=t*t*(3-2*t);base=.004;ref=np.maximum(.0006,base*np.exp(-np.maximum(h-120,0)*np.log(2)/130))
profiles=[dict(name='dry-high-day',halfHeight=42,suppression=.50,floor=.00035,minRatio=.32),dict(name='clear-inversion-day',halfHeight=30,suppression=.62,floor=.00025,minRatio=.24)]
cum=lambda a:np.r_[0,np.cumsum((a[:-1]+a[1:])*.5*np.diff(h))]
R=cum(ref);knotsH=np.array([-100,85,120,180,198.1,225.6,475.8,600.]);knotsI=np.array([0,36,96,186,222,258,360,383]);X=np.interp(np.arange(N),knotsI,knotsH);x=np.broadcast_to(X[None,:],(N,N));y=x.T
rng=np.random.default_rng(764);aa=rng.uniform(LO,HI,250000);bb=rng.uniform(LO,HI,250000);near=np.repeat(np.linspace(LO,HI,10000),7);aa=np.r_[aa,near];bb=np.r_[bb,np.clip(near+np.tile([-.01,-.1,-1.,0,1,.1,.01],10000),LO,HI)]
r=np.interp(aa,knotsH,knotsI);q=np.interp(bb,knotsH,knotsI);i=np.clip(np.floor(r).astype(int),0,N-2);j=np.clip(np.floor(q).astype(int),0,N-2);f=(r-i)[:,None];g=(q-j)[:,None]
channels=[];receipts=[]
for p in profiles:
 dry=np.maximum(p['floor'],base*np.exp(-np.maximum(h-120,0)*np.log(2)/p['halfHeight'])*(1-p['suppression']*s));A=cum(dry)
 def truth(a,b):
  m=(a+b)*.5;dr=np.interp(b,h,R)-np.interp(a,h,R);dd=np.interp(b,h,A)-np.interp(a,h,A);return np.divide(dd,dr,out=np.interp(m,h,dry)/np.interp(m,h,ref),where=np.abs(dr)>1e-10)
 tab=np.rint(np.clip(truth(x,y),0,1)*65535).astype('u2');assert np.array_equal(tab,tab.T);raw=np.stack((tab>>8,tab&255),axis=-1).astype('u1');channels.append(raw)
 sample=(1-g)*((1-f)*raw[j,i]+f*raw[j,i+1])+g*((1-f)*raw[j+1,i]+f*raw[j+1,i+1]);value=np.clip((sample[:,0]*256+sample[:,1])/65535,p['minRatio'],1);true=np.clip(truth(aa,bb),p['minRatio'],1);err=np.abs(value-true);eT=max(float(np.abs(np.power(v,value)-np.power(v,true)).max())for v in np.linspace(0,1,31));print(p["name"],err.max(),np.quantile(err,.99),eT,flush=True);assert err.max()<.003 and np.quantile(err,.99)<.00020 and eT<.002;receipts.append(dict(**p,independentCases=len(aa),p99RatioAbsError=float(np.quantile(err,.99)),maxRatioAbsError=float(err.max()),maxTransmissionAbsError=eT))
data=np.concatenate(channels,axis=-1).tobytes();path=D/'dual-profile-optical-integral.rgba8';path.write_bytes(data)
manifest={'scope':'Standalone numerical dry-air relative density profiles, no scene geometry or code. CPU-verified numerical texture, no runtime adoption or native performance claim.','file':path.name,'sha256':hashlib.sha256(data).hexdigest(),'byteLength':len(data),'format':'RGBA8Unorm','width':N,'height':N,'heightRangeMeters':[LO,HI],'verticalTextureCoordinate':'ascending end height; no flip','encoding':'RG dry-day uint16 high-low; BA inversion-day uint16 high-low. Each pair decode (highNorm*255*256 + lowNorm*255)/65535 then bound. Linear clamp no mipmaps or color-space conversion.','heightKnotMeters':knotsH.tolist(),'heightKnotTexelIndices':knotsI.tolist(),'texelCenterUV':'(0.5 + piecewiseLinearMappedHeightIndex)/N','outsideDomainFallback':'16 midpoint density evaluations over actual endpoints; no clamped extrapolation','referenceDensityParameters':{'floor':.0006,'base':base,'heightDatum':120,'halfHeight':130,'suppressionInterval':[85,180]},'profileReceipts':receipts,'independentReferenceStepM':.025,'nativeGpuVerified':False};(D/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print(manifest)
