"""Source-native packed face projection. Opaque-only material test, zero added native triangles.
CPU Thrown nominal aperture + fixture masks and matched actual register apertures protected.
This is a face projection proxy, not the renderer or a fully occluded game screenshot."""
from PIL import Image,ImageDraw
import math,numpy as np,gzip,json,pathlib,sys,collections
root=pathlib.Path(sys.argv[1]);work=pathlib.Path(sys.argv[2]);data=json.load(gzip.open(root/'blindback-mask-addresses.json.gz'));windows=json.load(gzip.open(root/'window-context.json.gz'))
W,H=1280,800
# Exact archived Market source eye, optical axis re-aimed to fit group5053.
eye=np.array((70.,290.,60.));look=np.array((0.,270.,-120.));forward=look-eye;forward/=np.linalg.norm(forward)
right=np.cross(forward,np.array((0,1,0)));right/=np.linalg.norm(right);up=np.cross(right,forward)
fl=H/2/math.tan(math.radians(54/2))
bg=np.zeros((H,W,3),np.uint8)
for y in range(H):bg[y,:,:]=[int(103-28*y/H),int(125-28*y/H),int(144-27*y/H)]
images=[Image.fromarray(bg.copy()),Image.fromarray(bg.copy())]
by=collections.defaultdict(list)
for w in windows:
 for p in w['pieceIds']:by[p].append(w)
total=collections.Counter();allfaces=[]
def project(p):
 d=np.array(p)-eye;return np.array([W/2+(d@right)*fl/(d@forward),H/2-(d@up)*fl/(d@forward)])
def maprow(r):
 coord=r['faceCoord']; y=[v[1] for v in r['facePos']]
 C=[]
 for highY,highX in [(True,False),(True,True),(False,True),(False,False)]:
  yy=max(y) if highY else min(y);xx=max(coord) if highX else min(coord)
  choices=[i for i in range(4) if abs(y[i]-yy)<.01 and coord[i]==xx]
  if len(choices)!=1:return
  C.append(r['facePos'][choices[0]])
 return np.array(C)
def solve(src,dst):
 A=[];b=[]
 for (x,y),(u,v) in zip(src,dst): A.extend([[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]);b.extend([u,v])
 return np.linalg.solve(np.array(A),np.array(b))
def color(r,C):
 N=192; low,high=r['coords']; cy,hy=r['center'][1],r['half'][1];y=cy+hy-(np.arange(N)+.5)/N*2*hy
 u=(np.arange(N)+.5)/N; coord=low+(high-low)*u; cell=np.floor(coord).astype(int); across=coord-cell; floor=np.floor(y/3.2).astype(int); level=y-floor*3.2
 rgb=np.zeros((N,N,3)); mask=np.zeros((N,N),bool);actual=np.zeros_like(mask);nominal=np.zeros_like(mask)
 for t in r['bays']:
  i,j=t['i'],t['j'];m=(floor[:,None]==j)&(cell[None,:]==i)
  if not m.any():continue
  rgb[m]=np.array(t['base'])*1.55+.075
  course=m&(level[:,None]<.15);rgb[course]*=.66
  if t['kind']=='none':continue
  hole=m&(across[None,:]>=t['x0'])&(across[None,:]<=t['x1'])&(level[:,None]>=t['y0'])&(level[:,None]<=t['y1'])
  behind=t['behind'];shade=np.array([.025,.032,.045])+np.array(behind['hue'])*behind['lit']*.58;rgb[hole]=shade
  off=(across-t['x0'])/(t['x1']-t['x0'])
  if t['kind']=='barred':bars=hole&((np.abs((off[None,:]*7)%1-.5)<.08)|(np.abs((level[:,None]/.5)%1-.5)<.04))
  else:bars=hole&((np.abs(off[None,:]-.33)<.027)|(np.abs(off[None,:]-.66)<.027)|(off[None,:]<.04)|(off[None,:]>.96))
  rgb[bars]=(.095,.1,.11)
  # Guard nominal hole plus conservative rim/fixture footprint; this is not
  # actual derivative-driven shader mask sampling.
  def box(l,b,rr,h):return m&(across[None,:]>=l)&(across[None,:]<=rr)&(level[:,None]>=b)&(level[:,None]<=h)
  nominal |= box(t['x0']-.046,t['y0']-.12,t['x1']+.046,t['y1']+.12)
  if t['kind']=='balcony':nominal|=box(.035,0,.965,2.80)
  if t['kind']=='shutters':nominal|=box(t['x0']-.20,t['y0']-.06,t['x1']+.20,t['y1']+.06)
  if t.get('cooler'):nominal|=box(.49,.25,.83,.80)
  if t.get('hood'):nominal|=box(t['x0']-.09,t['y1']+.02,t['x1']+.09,t['y1']+.29)
 # Match actual worker registered closed apertures by owner, normal, plane.
 origin=C[0];along=C[1]-C[0];width=np.linalg.norm(along);along/=width
 normal=np.array(r['normal']);normal/=np.linalg.norm(normal)
 for w in by[r['piece']]:
  a=math.radians(w['yaw']);n=np.array((math.sin(a),0,math.cos(a)));wc=np.array(w['center'])
  if n@normal<.99 or abs((wc-origin)@normal)>.045:continue
  x=(wc-origin)@along
  actual|=(np.abs(u[None,:]*width-x)<=w['wide']/2+.075)&(np.abs(y[:,None]-wc[1])<=w['high']/2+.075)
  total['workerFootprints']=total['workerFootprints']+1
 mask=nominal|actual
 stock=rgb.copy(); candidate=rgb.copy()
 # Macro material: 19.333m vertical tiers aligned to actual stacked spine,
 # bright plaster fields with inset-shade stripes 1.5–4m tall.
 phase=(y-191.8)%19.333;head=(phase<1.5)|(phase>17.833);belt=(phase>6.2)&(phase<8.1)
 side=(u<.18)|(u>.82)
 stripe=(phase[:,None]>12.5)&(phase[:,None]<16.5)
 tone=np.empty((N,N,3));tone[:]=(.48,.34,.18)
 tone[np.broadcast_to(side[None,:],(N,N))]=(.10,.22,.24)
 tone[np.broadcast_to(stripe,(N,N))]=(.26,.145,.075)
 tone[np.broadcast_to(belt[:,None],(N,N))]=(.05,.105,.11)
 tone[np.broadcast_to(head[:,None],(N,N))]=(.11,.13,.12)
 amount=np.where(head[:,None],.96,np.where(belt[:,None],.96,np.where(side[None,:],.92,.69)))
 mix=(rgb*(1-amount[:,:,None])+tone*amount[:,:,None])
 candidate[~mask]=np.clip(mix,.004,.95)[~mask]
 assert np.array_equal(stock[mask],candidate[mask])
 total.update(faces=1,nominalProtectedTexels=int(nominal.sum()),actualProtectedTexels=int(actual.sum()),unionProtectedTexels=int(mask.sum()),changedOpaqueTexels=int(np.any(stock!=candidate,axis=2).sum()))
 # Shared light/haze proxy on both, no physical texture/geometry changes.
 key=np.array((.80,.44,.35));light=.48+.55*max(0,normal@key);haze=.11
 def conv(a):
  a=np.clip(a*light*(1-haze)+np.array([.13,.19,.24])*haze,0,1)
  return Image.fromarray(np.round(a**(1/2.2)*255).astype(np.uint8),'RGB')
 return (conv(stock),conv(candidate)),tuple(Image.fromarray(np.round(np.clip(a,0,1)**(1/2.2)*255).astype(np.uint8),'RGB') for a in (stock,candidate))
# Compute all CPU masks, including hidden faces; project only facing those in crop.
# Build a reproducible texture atlas for the source-native Blender review.
columns=16;tile=192;atlasRows=math.ceil(len(data['targets'])/columns);atlases=[Image.new('RGB',(columns*tile,atlasRows*tile)) for _ in range(2)];atlasMap=[]
for index,r in enumerate(data['targets']):
 C=maprow(r)
 if C is None:raise AssertionError(r)
 tex,raw=color(r,C)
 for im,picture in zip(atlases,raw):im.paste(picture,((index%columns)*tile,(index//columns)*tile))
 atlasMap.append(dict(row=r['row'],cell=r['cell'],piece=r['piece'],nativeFace=r['face'],corners=C.tolist(),column=index%columns,atlasRow=index//columns))
 normal=np.array(r['normal']);pos=np.array(r['center'])
 if (eye-pos)@normal<.025:continue
 d=(pos-eye)@forward
 if d<=0:continue
 c=np.array([project(p) for p in C]);allfaces.append((d,r,c,tex))
for _,r,c,tex in sorted(allfaces,key=lambda a:a[0],reverse=True):
 l,t=np.floor(c.min(0)-1).astype(int);rr,b=np.ceil(c.max(0)+1).astype(int);l=max(0,l);t=max(0,t);rr=min(W,rr);b=min(H,b)
 if rr-l<2 or b-t<2:continue
 local=c-np.array([l,t]);src=np.array([(0,0),(191,0),(191,191),(0,191)])
 coeff=solve(local,src);mask=Image.new('L',(rr-l,b-t),0);ImageDraw.Draw(mask).polygon([tuple(x) for x in local],fill=255)
 for im,picture in zip(images,tex):
  warped=picture.transform((rr-l,b-t),Image.Transform.PERSPECTIVE,coeff,Image.Resampling.BICUBIC)
  im.paste(warped,(l,t),mask)
 total['projectedFaces']+=1
for im,name in zip(images,['mask-stock','mask-trial']):im.save(work/(name+'.png'))
for im,name in zip(atlases,['atlas-stock','atlas-trial']):im.save(work/(name+'.png'))
(work/'atlas-map.json').write_text(json.dumps(dict(width=columns*tile,height=atlasRows*tile,tile=tile,faces=atlasMap),separators=(',',':'))+'\n')
receipt=dict(data['receipt'],**total,untouchedProtectedMask=True,zeroNewGeometryTriangles=True,liveRendererTested=False,scope='Stock source face CPU proxy, exact train-bridge eye and axis, partial face-only diagram; approximate light, no surrounding city/near handoff/production shader. Nominal and matched actual aperture texel union unchanged.')
(root/'mass-material-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(receipt)
