"""Bake actual canonical glTF relief geometry into source-free four-face material slices.
No external assets or runtime data. Image sheets are archival; split tiles before mipmapping."""
from pathlib import Path
import argparse,struct,json,hashlib,io,math
import numpy as np
from PIL import Image
P=Path(__file__).resolve().parent;N=64
DIRECTIONS=[('+X',0,1,2),('-X',0,-1,2),('+Z',2,1,0),('-Z',2,-1,0)]
RATIO_RANGE=1.40
BASE=np.array([146,137,113],float)/255
FILES=['radial-compression-ring-collar','counterfort-cast-crosswall','cross-web-retaining-diaphragm','stacked-terrace-corbel-collector']
def sha(x):return hashlib.sha256(x).hexdigest()
def parse(path):
 raw=path.read_bytes();ln=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+ln]);binary=raw[28+ln:]
 def view(i):
  v=j['bufferViews'][i];return binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
 def acc(i):
  a=j['accessors'][i];v=np.frombuffer(view(a['bufferView']),dtype={5126:'<f4',5125:'<u4'}[a['componentType']]);n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];return v if n==1 else v.reshape(-1,n)
 for mesh in j['meshes']:
  parts=[]
  for p in mesh['primitives']:
   a=p['attributes'];idx=acc(p['indices']).reshape(-1,3);pos=acc(a['POSITION']);normal=acc(a['NORMAL']);uv=acc(a['TEXCOORD_0']);col=acc(a['COLOR_0']);ti=j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index'];t=j['images'][j['textures'][ti]['source']]['bufferView'];tex=np.array(Image.open(io.BytesIO(view(t))),dtype=float)/255
   parts.append([pos[idx].astype(float),normal[idx].astype(float),uv[idx].astype(float),col[idx].astype(float),tex])
  yield mesh['name'],parts,sha(raw)
def sample(tex,uv):
 # glTF image origin top-left, texture wrap repeat. Sample in linear color before bilinear filtering.
 H,W=tex.shape[:2];X=uv[:,0]*W-.5;Y=uv[:,1]*H-.5;i=np.floor(X).astype(int);j=np.floor(Y).astype(int);u=(X-i)[:,None];v=(Y-j)[:,None]
 def lin(c):return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
 a=lin(tex[j%H,i%W]);b=lin(tex[j%H,(i+1)%W]);c=lin(tex[(j+1)%H,i%W]);d=lin(tex[(j+1)%H,(i+1)%W]);return (1-u)*(1-v)*a+u*(1-v)*b+(1-u)*v*c+u*v*d
def aslin(c):return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def sample_horizon(z,span):
 # Actual orthographic height field, eight horizon directions, finite world-meter offsets.
 yy,xx=np.indices(z.shape);occ=np.zeros_like(z);U,V=span
 for dx,dy in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,1),(1,-1),(-1,-1)]:
  maxs=np.zeros_like(z)
  for s in (1,2,4,8,16,24,32):
   x=xx+dx*s;y=yy+dy*s;valid=(x>=0)&(x<N)&(y>=0)&(y<N);q=z[np.clip(y,0,N-1),np.clip(x,0,N-1)];length=math.hypot(dx*s*U/N,dy*s*V/N);maxs=np.maximum(maxs,np.where(valid,(q-z)/length,0))
  occ+=1/(1+maxs**2)
 return occ/8
def bake_face(parts,axis,sgn,across):
 vertices=np.concatenate([x[0].reshape(-1,3)for x in parts]);lo=vertices.min(0);hi=vertices.max(0);span=hi-lo;half=span[axis]/2;plane=hi[axis]*sgn if sgn>0 else lo[axis]*sgn
 yy,xx=np.indices((N,N));front=np.full((N,N),-1e30);norm=np.zeros((N,N,3));ratio=np.zeros((N,N,3));cover=np.zeros((N,N),int)
 for tris,norms,uvs,cols,tex in parts:
  outward=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0])[:,axis]*sgn;valid=outward>1e-10
  for t,n,uv,col in zip(tris[valid],norms[valid],uvs[valid],cols[valid]):
   p=np.stack([(t[:,across]-lo[across])/span[across]*N,(hi[1]-t[:,1])/span[1]*N,sgn*t[:,axis]],axis=1)
   bog=np.maximum(np.floor(p[:,:2].min(0)).astype(int),0);up=np.minimum(np.ceil(p[:,:2].max(0)).astype(int)+1,N);x0,y0=bog;x1,y1=up
   if x1<=x0 or y1<=y0:continue
   div=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
   if abs(div)<1e-10:continue
   X=xx[y0:y1,x0:x1]+.5;Y=yy[y0:y1,x0:x1]+.5
   A=((p[1,1]-p[2,1])*(X-p[2,0])+(p[2,0]-p[1,0])*(Y-p[2,1]))/div;B=((p[2,1]-p[0,1])*(X-p[2,0])+(p[0,0]-p[2,0])*(Y-p[2,1]))/div;C=1-A-B
   z=A*p[0,2]+B*p[1,2]+C*p[2,2];f=front[y0:y1,x0:x1];hit=(A>=-1e-9)&(B>=-1e-9)&(C>=-1e-9)&(z>f)
   if not hit.any():continue
   weights=np.stack([A[hit],B[hit],C[hit]],1);nv=weights@n;nv/=np.linalg.norm(nv,axis=1)[:,None];vc=weights@col;texel=sample(tex,weights@uv)
   norm[y0:y1,x0:x1][hit]=nv;ratio[y0:y1,x0:x1][hit]=texel*vc/aslin(BASE);f[hit]=z[hit];cover[y0:y1,x0:x1][hit]=1
 assert cover.all(),int(cover.sum())
 depth=(plane-front)/half;assert depth.min()>-1e-5 and depth.max()<1.001
 xy=norm[:,:,[across,1]];z=norm[:,:,axis]*sgn;assert z.min()>0,(z.min(),axis,sgn)
 ao=sample_horizon(front,(span[across],span[1]));assert ratio.min()>0 and ratio.max()<=RATIO_RANGE
 rgb=np.rint(np.clip(ratio/RATIO_RANGE,0,1)*255).astype('uint8')
 pack=np.rint(np.clip(np.concatenate([xy*.5+.5,depth[:,:,None],ao[:,:,None]],2),0,1)*255).astype('uint8')
 return rgb,pack,{'completeTexels':int(cover.sum()),'nominalFaceWidthHeightM':[float(span[across]),float(span[1])],'outwardHalfExtentM':float(half),'depthFractionRange':[float(depth.min()),float(depth.max())],'linearRatioRange':[float(ratio.min()),float(ratio.max())],'outwardNormalMin':float(z.min()),'reliefHorizonAO':[float(ao.min()),float(ao.mean()),float(ao.max())]}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--models',type=Path,default=P.parent/'generic'/'models');args=ap.parse_args()
 atlas=np.zeros((N*4,N*6,3),dtype='uint8');aux=np.zeros((N*4,N*6,4),dtype='uint8');slices=[];column=0
 for family in FILES:
  for name,parts,h in parse(args.models/(family+'.glb')):
   for row,(face,axis,sgn,across)in enumerate(DIRECTIONS):
    rgb,packed,stats=bake_face(parts,axis,sgn,across);atlas[row*N:(row+1)*N,column*N:(column+1)*N]=rgb;aux[row*N:(row+1)*N,column*N:(column+1)*N]=packed
    slices.append({'component':name,'canonicalModel':family+'.glb','canonicalModelSHA256':h,'face':face,'tileColumn':column,'tileRow':row,'sliceIndex':column*4+row,'textureUIncreasingLocalAxis':'Z'if across==2 else 'X','textureVIncreasingLocalAxis':'Y','imageOrigin':'top-left; image row decreases as V increases','normalChannelBasis':['increasing U','increasing V','outward face normal'],**stats})
   column+=1;print(name,flush=True)
 assert column==6
 paths=[]
 for name,im in [('linear-material-ratio.png',atlas),('normal-depth-horizon.png',aux)]:
  out=P/name;Image.fromarray(im).save(out,optimize=True);raw=out.read_bytes();paths.append({'file':name,'bytes':len(raw),'sha256':sha(raw),'encoding':'raw linear data, no sRGB decoding'})
 manifest={'scope':'Source-free material approximation baked directly by orthographic triangle rasterization of authored canonical glTF. No source or game specific data, no geometry install. Six components from four candidate designs; T-section silhouette design deliberately omitted because a flat surface cannot preserve its geometry.','images':paths,'atlasColumns':6,'atlasRows':4,'sliceSize':[N,N],'atlasImageSize':[N*6,N*4],'slices':slices,'ratioDecode':'RGB / 255 * 1.40 (linear per-channel relative canonical cast mineral; multiply original material only where independently permitted)','auxDecode':'RG / 255 * 2 - 1 tangent-plane normal U,V; reconstruct positive outward normal sqrt(max(0,1-u²-v²)); B /255 = inward depth as fraction of nominal outward half-extent; A /255 = approximate geometric horizon AO.','runtimeContract':'Image sheets are storage only: extract each 64x64 tile into an independent texture-array layer or separate texture before creating mipmaps. Do not sample the whole sheet with ordinary atlas mips. AO and depth are optional; no alpha masking or openings. Preserve original lighting, source hue, semantic, geometry and collision.'}
 (P/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
 print(paths)
if __name__=='__main__':main()
