"""Conservative independent screen-area check of depth AO A/B using actual selected native mesh.
This projects the union of generated depth-tagged triangles (including hidden/occluded surfaces).
It is a containment test, not a first-hit guard/window shader equivalence claim."""
import gzip,json,base64,pathlib,sys,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import binary_dilation
P=pathlib.Path(sys.argv[1]);data=json.load(gzip.open(P/'whole-preview-data.json.gz'))
W,H=960,600
def decode(s,dt):return np.frombuffer(base64.b64decode(s),dtype=dt)
world=[]
for r in data['rows']:
 if not r['phaseBank']:continue
 q=r['candidate'];pos=decode(q['pos'],'<f4').reshape(-1,3)
 pos=(pos+np.array(q['at'],dtype='f4')).astype(float)
 ix=decode(q['idx'],'<u4').reshape(-1,3)
 tag=decode(q['relief'],'<f4')[ix]>0
 assert np.all(tag==tag[:,:1])
 depth=decode(q['reliefDepth'],'<f4')[ix]
 select=tag[:,0]&(depth.max(1)>.015)
 world.extend(pos[ix[select]])
world=np.array(world)
def clip(poly,plane,minSide=True):
 out=[]
 for now,next in zip(poly,np.roll(poly,-1,axis=0)):
  valid= now[2]>=plane if minSide else now[2]<=plane
  validN= next[2]>=plane if minSide else next[2]<=plane
  if valid:out.append(now)
  if valid!=validN:
   t=(plane-now[2])/(next[2]-now[2]);out.append(now+(next-now)*t)
 return np.array(out)
rows=[]
for k,c in enumerate(data['cameras']):
 a=P/f'{k}-phase-candidate-no-depth.png';b=P/f'{k}-phase-candidate.png'
 if not a.exists() or not b.exists():continue
 eye=np.array(c['eye'],dtype=float);look=np.array(c['target'],dtype=float);f=look-eye;f/=np.linalg.norm(f)
 rt=np.cross(f,[0.,1,0]);rt/=np.linalg.norm(rt);up=np.cross(rt,f)
 cs=(world-eye)@np.column_stack((rt,up,f));focus=H*.5/np.tan(np.radians(c['fov']/2))
 img=Image.new('1',(W,H));draw=ImageDraw.Draw(img);count=0
 for v in cs:
  near=c.get("near",.1)
  if v[:,2].max()<near or v[:,2].min()>2400:continue
  if v[:,2].min()<near:v=clip(v,near)
  if len(v)<3:continue
  if v[:,2].max()>2400:v=clip(v,2400,False)
  if len(v)<3:continue
  xy=v[:,:2]/v[:,2,None]*focus;xy[:,0]+=W/2;xy[:,1]=H/2-xy[:,1]
  if (xy[:,0].max()< -2 or xy[:,0].min()>W+2 or xy[:,1].max()< -2 or xy[:,1].min()>H+2):continue
  count+=1;draw.polygon([tuple(p) for p in np.clip(np.round(xy),-1e6,1e6)],fill=1)
 support=np.array(img,dtype=bool);dil=binary_dilation(support,iterations=2)
 x=np.array(Image.open(a).convert('RGB')).astype('i2');y=np.array(Image.open(b).convert('RGB')).astype('i2')
 delta=np.max(abs(x-y),2)
 outside=delta[~dil]
 row={'lens':k,'camera':c['scope'],'taggedTrianglesTotal':len(world),'projectedPossibleTriangles':count,'unionProjectedPossiblePixels':int(support.sum()),'dilated2PxSupportPixels':int(dil.sum()),'depthOnlyChangedPixels':int((delta>0).sum()),'depthOnlySignificantPixels':int((delta>=8).sum()),'colorChangedBeyond2PxProjectedTagSupport':int((outside>0).sum()),'significantChangedBeyond2PxProjectedTagSupport':int((outside>=8).sum()),'maxOutsideChannelDelta':int(outside.max(initial=0))}
 rows.append(row)
(P/'depth-screen-mask-receipt.json').write_text(json.dumps({'method':'Conservative union of actual generated tagged triangles with measured depth >.015m; exact current GPU source camera, actual world Float32 positions, perspective and near/far clipping; 2px dilation accommodates raster/MSAA edges. Occluded relief can enlarge support; not first-hit or full guard pixel proof.','rows':rows},indent=2)+'\n')
print(json.dumps(rows,indent=2))
