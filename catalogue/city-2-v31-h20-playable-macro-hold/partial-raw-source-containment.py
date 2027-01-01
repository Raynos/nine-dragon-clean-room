# Partial actual raw diagnostics only. Does not validate GPU readbacks or strict complete controls.
import gzip,json,base64,pathlib,sys,numpy as np,hashlib
from PIL import Image,ImageDraw
from scipy.ndimage import binary_dilation
P=pathlib.Path(__file__).resolve().parent;L=sys.argv[1];D=pathlib.Path(sys.argv[2]);data=json.load(gzip.open(P/(L+'.json.gz')))
tags=['cold-stock','stock-a','stock-b','stock-c','noop','h19','candidate','candidate-repeat','restored-a','restored-b']
a={t:np.array(Image.open(D/(t+'.png')).convert('RGB')).astype('i2') for t in tags if (D/(t+'.png')).exists()}
H,W=a['stock-a'].shape[:2]
def decode(s,dt):return np.frombuffer(base64.b64decode(s),dtype=dt)
world=[]
for r in data['rows']:
 if not r['target']:continue
 q=r['stock'];pos=(decode(q['pos'],'<f4').reshape(-1,3)+np.array(q['at'],dtype='f4')).astype(float)
 idx=decode(q['idx'],'<u4').reshape(-1,3);mark=decode(r['mask'],'<f4')[idx]>0
 assert np.all(mark==mark[:,:1]);world.extend(pos[idx[mark[:,0]]])
world=np.array(world)
def clip(poly,plane,minSide=True):
 out=[]
 for now,nxt in zip(poly,np.roll(poly,-1,axis=0)):
  valid=now[2]>=plane if minSide else now[2]<=plane;validN=nxt[2]>=plane if minSide else nxt[2]<=plane
  if valid:out.append(now)
  if valid!=validN:out.append(now+(nxt-now)*(plane-now[2])/(nxt[2]-now[2]))
 return np.array(out)
c=data['camera'];eye=np.array(c['eye'],dtype=float);f=np.array(c['target'],dtype=float)-eye;f/=np.linalg.norm(f)
rt=np.cross(f,np.asarray(c.get('up',[0.,1,0])));rt/=np.linalg.norm(rt);up=np.cross(rt,f);cs=(world-eye)@np.column_stack((rt,up,f));focus=H*.5/np.tan(np.radians(c['fov']/2))
img=Image.new('1',(W,H));draw=ImageDraw.Draw(img);count=0
for v in cs:
 if v[:,2].max()<c.get('near',.1) or v[:,2].min()>2400:continue
 if v[:,2].min()<c.get('near',.1):v=clip(v,c.get('near',.1))
 if len(v)<3:continue
 if v[:,2].max()>2400:v=clip(v,2400,False)
 if len(v)<3:continue
 xy=v[:,:2]/v[:,2,None]*focus;xy[:,0]+=W/2;xy[:,1]=H/2-xy[:,1]
 if xy[:,0].max()<-2 or xy[:,0].min()>W+2 or xy[:,1].max()<-2 or xy[:,1].min()>H+2:continue
 count+=1;draw.polygon([tuple(p) for p in np.clip(np.round(xy),-1e6,1e6)],fill=1)
support=binary_dilation(np.array(img,dtype=bool),iterations=2)
delta=lambda u,v:np.max(abs(a[u]-a[v]),2)
metrics=lambda d: {'pixels':int((d>0).sum()),'atLeast8':int((d>=8).sum()),'max':int(d.max(initial=0))}
pairs=[('stock-a','h19'),('noop','candidate'),('h19','candidate'),('candidate','candidate-repeat'),('stock-a','restored-a'),('stock-a','restored-b')]
r={'scope':'Partial actual raw image treatment versus projected exact target source mask union, only available frames. Strict complete controls did not pass; no promotion or completed GPU readback proof.','supportPixels':int(support.sum()),'taggedTriangles':len(world),'projectedTriangles':count,'compared':{},'promotion':False}
for u,v in pairs:
 if u not in a or v not in a:continue
 d=delta(u,v);off=(d>0)&~support;ys,xs=np.where(off)
 r['compared'][u+'__'+v]={'total':metrics(d),'offSourceUnion':metrics(d[~support]),'offCoordinatesIfSmall':[[int(x),int(y)] for y,x in zip(ys,xs)] if len(xs)<=16 else None}
(D/'partial-raw-source-containment.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
