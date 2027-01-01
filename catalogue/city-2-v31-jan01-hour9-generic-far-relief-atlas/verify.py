"""Independent binary-to-texel check: vectorized Möller–Trumbore ray/triangle intersection."""
from pathlib import Path
import argparse,struct,json,io,hashlib,math
import numpy as np
from PIL import Image
P=Path(__file__).resolve().parent
def rgb_linear(x):return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def read_glb(path):
 a=path.read_bytes();magic,version,sz=struct.unpack_from('<III',a);assert (magic,version,sz)==(0x46546c67,2,len(a));J,tag=struct.unpack_from('<II',a,12);assert tag==0x4e4f534a;j=json.loads(a[20:20+J]);n,tag=struct.unpack_from('<II',a,20+J);data=a[28+J:];assert tag==0x004e4942 and len(data)==n
 def view(i):
  v=j['bufferViews'][i];return data[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
 def attr(i):
  v=j['accessors'][i];x=np.frombuffer(view(v['bufferView']),dtype={5125:'<u4',5126:'<f4'}[v['componentType']]);return x if v['type']=='SCALAR' else x.reshape(-1,{'VEC2':2,'VEC3':3}[v['type']])
 out={}
 for mesh in j['meshes']:
  T=[];N=[];U=[];C=[];mi=[];textures=[]
  for p in mesh['primitives']:
   q=p['attributes'];idx=attr(p['indices']).reshape(-1,3);T.append(attr(q['POSITION'])[idx]);N.append(attr(q['NORMAL'])[idx]);U.append(attr(q['TEXCOORD_0'])[idx]);C.append(attr(q['COLOR_0'])[idx]);mi.extend([len(textures)]*len(idx));ti=j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index'];textures.append(rgb_linear(np.array(Image.open(io.BytesIO(view(j['images'][j['textures'][ti]['source']]['bufferView']))),float)/255))
  out[mesh['name']]=(np.concatenate(T).astype(float),np.concatenate(N).astype(float),np.concatenate(U).astype(float),np.concatenate(C).astype(float),np.array(mi),textures)
 return out,hashlib.sha256(a).hexdigest()
def verify_slice(meta,rgb,aux,data):
 T,N,U,C,mi,textures=data;lo=T.reshape(-1,3).min(0);hi=T.reshape(-1,3).max(0);span=hi-lo;axis=0 if meta['face'][-1]=='X'else 2;sgn=1 if meta['face'][0]=='+'else -1;across=2 if axis==0 else 0;out=(hi[axis]if sgn>0 else -lo[axis]);half=span[axis]/2;direction=np.zeros(3);direction[axis]=-sgn
 e1=T[:,1]-T[:,0];e2=T[:,2]-T[:,0];d=np.cross(direction,e2);det=(e1*d).sum(1);ok=det>1e-10;inv=1/np.where(ok,det,1);ref=rgb_linear(np.array([146,137,113],float)/255);Npixels=64
 errors=[];aoerrors=[]
 for y in [1,8,16,24,32,40,48,56,62]:
  for x in [1,8,16,24,32,40,48,56,62]:
   ray=np.zeros(3);ray[axis]=(out+1)*sgn;ray[across]=lo[across]+span[across]*(x+.5)/Npixels;ray[1]=hi[1]-span[1]*(y+.5)/Npixels
   q=ray-T[:,0];b=(q*d).sum(1)*inv;Q=np.cross(q,e1);c=Q[:,axis]*direction[axis]*inv;t=(e2*Q).sum(1)*inv;hit=ok&(b>=-1e-9)&(c>=-1e-9)&(b+c<=1+1e-9)&(t>=0);assert hit.any()
   i=int(np.argmin(np.where(hit,t,np.inf)));w=np.array([1-b[i]-c[i],b[i],c[i]]);p=w@T[i];n=w@N[i];n/=np.linalg.norm(n);uv=w@U[i];col=w@C[i];tex=textures[mi[i]];h,wid=tex.shape[:2];u=uv[0]*wid-.5;v=uv[1]*h-.5;ix=math.floor(u);iy=math.floor(v);fx,fy=u-ix,v-iy
   texel=tex[iy%h,ix%wid]*(1-fx)*(1-fy)+tex[iy%h,(ix+1)%wid]*fx*(1-fy)+tex[(iy+1)%h,ix%wid]*(1-fx)*fy+tex[(iy+1)%h,(ix+1)%wid]*fx*fy
   ratio=texel*col/ref;depth=(out-sgn*p[axis])/half;expect=np.rint(np.r_[ratio/1.40,n[[across,1]]*.5+.5,depth]*255).astype(int);got=np.r_[rgb[y,x],aux[y,x,:3]].astype(int);errors.append(np.abs(expect-got))
   # Independent approximate AO cross-check using quantized decoded height, no original bake internals.
   field=aux[:,:,2].astype(float)/255*half;parts=[]
   for dx,dy in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,1),(1,-1),(-1,-1)]:
    smax=0
    for k in (1,2,4,8,16,24,32):
     x2,y2=x+k*dx,y+k*dy
     if 0<=x2<Npixels and 0<=y2<Npixels:
      smax=max(smax,(field[y,x]-field[y2,x2])/math.hypot(k*dx*span[across]/Npixels,k*dy*span[1]/Npixels))
    parts.append(1/(1+smax*smax))
   aoerrors.append(abs(round(np.mean(parts)*255)-int(aux[y,x,3])))
 err=np.array(errors);assert err.max()<=1,(meta['component'],meta['face'],err.max());assert all(np.isfinite(aux.ravel()));return {'component':meta['component'],'face':meta['face'],'independentRaySamples':len(errors),'maxDecodedRGBNormalDepthByteError':int(err.max()),'exactSixChannelRaySamples':int((err==0).all(1).sum()),'approxAOCrossCheckMaxByteDifferenceUsingQuantizedHeight':int(max(aoerrors)),'approxAOCrossCheckP95ByteDifferenceUsingQuantizedHeight':float(np.percentile(aoerrors,95))}
def main():
 p=argparse.ArgumentParser();p.add_argument('--models',type=Path,default=P.parent/'generic'/'models');args=p.parse_args();m=json.loads((P/'manifest.json').read_text());arrays=[]
 for x in m['images']:
  r=(P/x['file']).read_bytes();assert hashlib.sha256(r).hexdigest()==x['sha256'] and len(r)==x['bytes'];im=Image.open(io.BytesIO(r));im.load();assert im.size==tuple(m['atlasImageSize']);arrays.append(np.array(im))
 rgb,aux=arrays;assert rgb.shape==(256,384,3)and aux.shape==(256,384,4);models={};results=[]
 for s in m['slices']:
  name=s['canonicalModel']
  if name not in models:models[name]=read_glb(args.models/name)
  model,sha=models[name];assert sha==s['canonicalModelSHA256'];x=s['tileColumn']*64;y=s['tileRow']*64
  results.append(verify_slice(s,rgb[y:y+64,x:x+64],aux[y:y+64,x:x+64],model[s['component']]))
  print(s['component'],s['face'],results[-1]['maxDecodedRGBNormalDepthByteError'],flush=True)
 assert len(results)==24
 out={'scope':'Independent binary ray/triangle sample verification of source-free atlas color ratio, tangent normal xy and relative depth. AO compared approximately using quantized depth; no engine or source integration claim.','slices':len(results),'totalTexels':24*64**2,'totalIndependentRaySamples':sum(x['independentRaySamples']for x in results),'maxDecodedRGBNormalDepthByteError':max(x['maxDecodedRGBNormalDepthByteError']for x in results),'exactSixChannelRaySamples':sum(x['exactSixChannelRaySamples']for x in results),'approxAOCrossCheckMaxByteDifferenceUsingQuantizedHeight':max(x['approxAOCrossCheckMaxByteDifferenceUsingQuantizedHeight']for x in results),'results':results}
 (P/'validation.json').write_text(json.dumps(out,indent=2)+'\n');print({k:v for k,v in out.items()if k!='results'})
if __name__=='__main__':main()
