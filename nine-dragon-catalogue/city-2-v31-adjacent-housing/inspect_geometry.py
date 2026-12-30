"""Deterministic depth-buffer raster of actual Shape triangle data and stock source shells.
Model inspection only: neighbors deliberately excluded, nominal windows CPU proxy.
This is supplemental to the matched source-eye Cycles context renders."""
import gzip, json, sys, math, pathlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
p=pathlib.Path(sys.argv[1])
src=json.load(gzip.open(p/'source-native.json.gz')); fit=json.load(gzip.open(p/'placements.json.gz')); scene=json.load(gzip.open(p/'native-candidate-scene.json.gz'))
def R(rot):
 x,y,z,w=(rot[k] for k in ('x','y','z','w'))
 return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def facepoints(f,q):
 t=math.radians(f['turn']);a=np.array([[math.cos(t),0,math.sin(t)],[0,1,0],[-math.sin(t),0,math.cos(t)]])
 return np.array(q)@a.T+np.array(f['at'])
def box(tris,lo,hi,transform,color):
 v=np.array([[x,y,z] for z in [lo[2],hi[2]] for y in [lo[1],hi[1]] for x in [lo[0],hi[0]]])
 v=transform(v)
 for face in [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]:
  for i in [(face[0],face[1],face[2]),(face[0],face[2],face[3])]:tris.append((v[list(i)],color))
pos=np.array(scene['attrs']['position']['array']).reshape(-1,3)
ix=np.array(scene['index']).reshape(-1,3); tints=np.array(scene['attrs']['aTint']['array']).reshape(-1,4)
I0=0;groups={}
for a in fit['accepted']:
 i1=I0+a['triangles'];groups.setdefault(a['piece'],[])
 for idx in ix[I0:i1]:
  tint=tints[idx[0],:3]/255.*1.6
  groups[a['piece']].append((pos[idx],tuple(np.clip(tint,0,1))))
 I0=i1
def draw_stock(t):
 row=t['rows'][0];c=np.array(row['center']);rot=R(row['rot']);h=np.array(row['half']);base=[]
 pc=src['palette'][row['paint']['tint']]
 color=[((pc>>k)&255)/255*.8+.09 for k in (16,8,0)]
 box(base,-h,h,lambda v:v@rot.T+c,color)
 for f in t['fronts']:
  for bw in f['nominalWindows']:
   l,y,u,v=bw['rect'];rgb=np.array(bw['hue'])*bw['light']*.42+.13;W=u-l;H=v-y
   F=lambda v:facepoints(f,v)
   box(base,[l,y,.003],[u,v,.017],F,[.095,.105,.12])
   m=min(.045,.07*W,.07*H)
   box(base,[l+m,y+m,.019],[u-m,v-m,.025],F,rgb)
 return base
def render(tris,c,h,eye,W,H):
 forward=np.array(eye,dtype=float);forward/=np.linalg.norm(forward)
 right=np.cross([0,1,0],forward);right/=np.linalg.norm(right)
 up=np.cross(forward,right)
 scale=H/(2*h*1.2);depth=np.full((H,W),-np.inf,dtype=np.float64)
 bg=np.full((H,W,3),[26,36,42],dtype=np.uint8)
 bg=(bg.astype(float)+np.linspace(10,0,H)[:,None,None]).astype(np.uint8)
 light=np.array([.48,.79,.39]);light/=np.linalg.norm(light)
 for tri,color in tris:
  q=tri-c;proj=np.stack((q@right*scale+W/2, -q@up*scale+H/2,q@forward),axis=-1)
  a,b,d=proj
  v=b-a;w=d-a;den=v[0]*w[1]-v[1]*w[0]
  if abs(den)<1e-9:continue
  x0=max(0,int(math.floor(min(proj[:,0]))));x1=min(W,int(math.ceil(max(proj[:,0])))+1)
  y0=max(0,int(math.floor(min(proj[:,1]))));y1=min(H,int(math.ceil(max(proj[:,1])))+1)
  if x1<=x0 or y1<=y0:continue
  ys,xs=np.ogrid[y0:y1,x0:x1];X=xs+.5-a[0];Y=ys+.5-a[1]
  U=(X*w[1]-Y*w[0])/den;V=(v[0]*Y-v[1]*X)/den
  Z=a[2]+U*v[2]+V*w[2]
  view=depth[y0:y1,x0:x1];mask=(U>=-1e-9)&(V>=-1e-9)&(U+V<=1+1e-9)&(Z>view)
  if not mask.any():continue
  n=np.cross(tri[1]-tri[0],tri[2]-tri[0]);n/=max(1e-9,np.linalg.norm(n))
  if n@forward<0:n=-n
  shade=.49+.51*max(0,float(n@light))
  rgb=np.clip(np.array(color)*255*shade,0,255).astype(np.uint8)
  view[mask]=Z[mask];bg[y0:y1,x0:x1][mask]=rgb
 return Image.fromarray(bg)
font=pathlib.Path('/usr/share/fonts/truetype/dejavu')
ft=lambda s,b=False:ImageFont.truetype(str(font/('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf')),s)
W,H=420,820;pad=18;top=136
out=Image.new('RGB',(W*4+5*pad,H*2+3*pad+top+82),(20,29,34));d=ImageDraw.Draw(out)
d.text((pad,16),'NINE DRAGON CITY 2  /  ADJACENT HOUSING',font=ft(28,True),fill=(230,169,99))
d.text((pad,54),'Exact source-coordinate model inspection  ·  all existing faces',font=ft(31,True),fill=(237,241,226))
d.text((pad,99),'Visual-only additions • two opposite orthographic angles • neighbors intentionally omitted to reveal placements',font=ft(22),fill=(159,178,182))
for row,t in enumerate(src['targets']):
 piece=t['piece'];base=draw_stock(t);candidate=groups[piece];ctr=np.array(t['center']);dtyp=[np.array([4,.6,3]),np.array([-4,.6,-3])]
 for j,eye in enumerate(dtyp):
  for k,arm in enumerate(['STOCK','TRIAL']):
   img=render(base if k==0 else base+candidate,ctr,t['rows'][0]['half'][1],eye,W,H)
   x=pad+(j*2+k)*(W+pad);y=top+row*(H+pad)
   out.paste(img,(x,y))
   d.text((x+12,y+9),f'PIECE {piece}   /   {j+1} {arm}',font=ft(18,True),fill=(245,240,224))
 y=top+(row+1)*(H+pad)-pad
d.text((pad,out.height-55),'OFFLINE GEOMETRY DIAGNOSTIC — NOT GAMEPLAY  |  Exact candidate Shape triangles, stock shell and nominal CPU aperture proxy.',font=ft(22,True),fill=(230,169,99))
out.save(p/'adjacent-housing-geometry-inspection.jpg',quality=94,subsampling=0,optimize=True)
