"""Read actual complete GLB triangles, embedded material textures/UV and source normals.
Deterministic orthographic CPU raster for stock/candidate model QA. No gameplay claim."""
import json,sys,struct,io,gzip,hashlib
import numpy as np
from pathlib import Path
from PIL import Image
P,W=map(Path,sys.argv[1:3]);reps=json.load(open(P/'representatives.json'));fit={r['id']:r for r in json.load(gzip.open(P/'placements.json.gz'))}
def unit(v):return v/np.linalg.norm(v)
def render(path,direction,extent,wh=(720,405),center=None):
 b=path.read_bytes();jlen=struct.unpack_from('<I',b,12)[0];d=json.loads(b[20:20+jlen]);raw=b[28+jlen:]
 def a(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];dt=np.dtype({5125:'<u4',5126:'<f4'}[a['componentType']]);return np.frombuffer(raw,dt,count=a['count']*c,offset=v['byteOffset']).reshape(-1,c)
 wi,he=wh;bg=np.ones((he,wi,3),dtype=np.float32)*np.array([.21,.26,.32]);buf=bg.copy();dp=np.full((he,wi),-np.inf)
 right=unit(np.cross([0,1,0],direction));up=unit(np.cross(direction,right));axes=np.stack([right,up,direction],axis=1)
 scl=min(wi/(extent[0]*1.15),he/(extent[1]*1.15));sun=unit(direction*.7-right*.5+up*.65);fill=unit(direction*.3+right*.6+up*.35)
 for p in d['meshes'][0]['primitives']:
  mat=d['materials'][p['material']]['pbrMetallicRoughness'];v=a(p['attributes']['POSITION']);uv=a(p['attributes']['TEXCOORD_0']);n=a(p['attributes']['NORMAL']);fx=a(p['indices']).reshape(-1,3);v=(v-(np.zeros(3) if center is None else np.asarray(center)))@axes
  v[:,0]=v[:,0]*scl+wi*.5;v[:,1]=-v[:,1]*scl+he*.5
  if 'baseColorTexture' in mat:
   t=d['textures'][mat['baseColorTexture']['index']];im=d['images'][t['source']];view=d['bufferViews'][im['bufferView']];tex=np.array(Image.open(io.BytesIO(raw[view['byteOffset']:view['byteOffset']+view['byteLength']])).convert('RGB'),dtype=np.float32)/255
  else:tex=np.array(mat.get('baseColorFactor',[.4,.4,.4])[:3])**(1/2.2);tex=tex.reshape(1,1,3)
  for f in fx:
   nn=unit(n[f[0]]);normalshade=.46+.45*max(0,nn@sun)+.23*max(0,nn@fill)
   if nn@direction<=0:continue
   q=v[f];l=max(0,int(np.floor(q[:,0].min())));r=min(wi-1,int(np.ceil(q[:,0].max())));top=max(0,int(np.floor(q[:,1].min())));bot=min(he-1,int(np.ceil(q[:,1].max())))
   if r<l or bot<top:continue
   x,y=np.meshgrid(np.arange(l,r+1)+.5,np.arange(top,bot+1)+.5);a1=q[1,:2]-q[0,:2];a2=q[2,:2]-q[0,:2];den=a1[0]*a2[1]-a1[1]*a2[0]
   if abs(den)<1e-7:continue
   w1=((x-q[0,0])*a2[1]-(y-q[0,1])*a2[0])/den;w2=(a1[0]*(y-q[0,1])-a1[1]*(x-q[0,0]))/den;w0=1-w1-w2;z=w0*q[0,2]+w1*q[1,2]+w2*q[2,2]
   sub=dp[top:bot+1,l:r+1];mask=(w0>=-1e-6)&(w1>=-1e-6)&(w2>=-1e-6)&(z>sub)
   if not mask.any():continue
   sub[mask]=z[mask];uv0=w0[mask,None]*uv[f[0]]+w1[mask,None]*uv[f[1]]+w2[mask,None]*uv[f[2]];h,w=tex.shape[:2];x0=np.clip(np.rint(uv0[:,0]*(w-1)).astype(int),0,w-1);y0=np.clip(np.rint(uv0[:,1]*(h-1)).astype(int),0,h-1);rgb=tex[y0,x0]**2.2*normalshade
   buf[top:bot+1,l:r+1][mask]=np.clip(rgb,0,1)**(1/2.2)
 return Image.fromarray(np.rint(np.clip(buf,0,1)*255).astype('uint8')),int((dp!=-np.inf).sum())
receipt=[]
for i,row in enumerate(reps):
 normal=np.asarray(fit[row['faceId']]['normal']);tangent=unit(np.cross([0,1,0],normal));direction=unit(normal+tangent*.65+np.array([0,.23,0]));right=unit(np.cross([0,1,0],direction));up=unit(np.cross(direction,right))
 # Camera from complete exact stock OBB's world-oriented extents, not candidate-dependent.
 corners=np.array([[x,y,z] for x in [-1,1] for y in [-1,1] for z in [-1,1]])*row['source']['half']
 r=row['source']['rot'];x,y,z,w=[r[k] for k in ('x','y','z','w')];R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
 corners=corners@R.T;extent=[np.ptp(corners@right),np.ptp(corners@up)]
 rec={'file':row['file'],'orthographicSourceNormalDirection':direction.tolist(),'extentM':extent}
 for stage in ['stock','candidate']:
  path=W/('stock-'+row['file']) if stage=='stock' else P/row['file'];im,n=render(path,direction,extent);im.save(W/f'model-{i}-{stage}.png');rec[stage]={'binarySHA256':hashlib.sha256(path.read_bytes()).hexdigest(),'modelVisiblePixels':n}
  assert n>1000
  # Genuine zoomed orthographic GLB render around one exact existing fitted pocket,
  # matching camera and center in stock/candidate. No paint, geometry or texture editing.
  fr=fit[row['faceId']];C=np.asarray(fr['corners']);du=C[1]-C[0];dv=C[3]-C[0];a,b,c,d=max(fr['pockets'],key=lambda q:(q[2]-q[0])*(q[3]-q[1]))
  target=C[0]+du*((a+c)*.5)+dv*((b+d)*.5)-np.asarray(row['source']['center'])
  edge0=np.linalg.norm(du)*(c-a);edge1=np.linalg.norm(dv)*(d-b);diam=max(edge0,edge1,1.8)
  ext=(diam*2.,diam*1.55)
  opt,nn=render(path,direction,ext,wh=(720,405),center=target);assert nn>10000
  opt.save(W/f'model-detail-{i}-{stage}.png')
  rec[stage]['detail']={'centerLocal':target.tolist(),'extentM':list(ext),'pocketUV':[a,b,c,d],'actualModelVisiblePixels':nn}
 receipt.append(rec)
(P/'model-cpu-review-receipt.json').write_text(json.dumps({'models':receipt,'scope':'Deterministic CPU raster of real complete GLB model bytes with stock embedded proxy material, original exact geometry and UV, fixed matched stock OBB camera and flat-normal directional shading. Isolated model QA, not gameplay.'},indent=2)+'\n')
