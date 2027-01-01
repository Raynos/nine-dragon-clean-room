"""Matched CPU projection of real current source-packed outer radial faces.
No new vertices or triangles; procedural native thrown() openings are from
current code, stock coloring is a deliberately limited proxy, not actual shader.
"""
from PIL import Image,ImageDraw,ImageFont
import math,numpy as np,gzip,json,pathlib,sys
root=pathlib.Path(sys.argv[1]);work=pathlib.Path(sys.argv[2])
d=json.load(gzip.open(root/'casing-material-addresses.json.gz'));W,H=900,1050
# real Canyon eye; optical axis cropped to the existing group rather than game FOV.
eye=np.array((3.8,281,132));look=np.array((0,279,-140));forward=(look-eye);forward/=np.linalg.norm(forward)
right=np.cross(forward,np.array((0,1,0)));right/=np.linalg.norm(right);up=np.cross(right,forward);up/=np.linalg.norm(up)
# include entire source ring from y~193 to 378
fl=H/2/math.tan(math.radians(45/2))
bg=np.zeros((H,W,3),np.uint8)
for y in range(H):bg[y,:,:]=[int(105-32*y/H),int(132-28*y/H),int(152-26*y/H)]
images=[Image.fromarray(bg.copy()),Image.fromarray(bg.copy())];winChecks=0;painted=0;holePixels=0
def project(p):
 d=np.array(p)-eye;return np.array([W/2+(d@right)*fl/(d@forward),H/2-(d@up)*fl/(d@forward)])
def maprow(r):
 coord=r['faceCoord']; y=[v[1] for v in r['facePos']]
 C=[]
 for highY,highX in [(True,False),(True,True),(False,True),(False,False)]:
  yy=max(y) if highY else min(y);xx=max(coord) if highX else min(coord)
  choices=[i for i in range(4) if abs(y[i]-yy)<.01 and coord[i]==xx]
  if len(choices)!=1:return
  C.append(project(r['facePos'][choices[0]]))
 return np.array(C)
def solve(src,dst):
 A=[];b=[]
 for (x,y),(u,v) in zip(src,dst): A.extend([[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]);b.extend([u,v])
 return np.linalg.solve(np.array(A),np.array(b))
def color(r):
 global winChecks,painted,holePixels
 N=160; low,high=r['coords']; cy=r['center'][1]; hy=r['half'][1]; y=cy+hy-(np.arange(N)+.5)/N*2*hy
 u=(np.arange(N)+.5)/N; coord=low+(high-low)*u; cell=np.floor(coord).astype(int); across=coord-cell; floor=np.floor(y/3.2).astype(int); level=y-floor*3.2
 rgb=np.zeros((N,N,3)); stock=np.zeros_like(rgb);candidate=np.zeros_like(rgb); masks=np.zeros((N,N),bool)
 bay={(t['i'],t['j']):t for t in r['bays']}
 for (i,j),t in bay.items():
  mask=(floor[:,None]==j)&(cell[None,:]==i)
  if not mask.any():continue
  base=np.array(t['base'])*1.4+.07
  rgb[mask]=base
  course=mask & (level[:,None]<.12);rgb[course]*=.74
  if t['kind']=='none':continue
  hmask=mask&(across[None,:]>=t['x0'])&(across[None,:]<=t['x1'])&(level[:,None]>=t['y0'])&(level[:,None]<=t['y1'])
  masks|=hmask;behind=t['behind'];shade=np.array([.028,.036,.050])+np.array(behind['hue'])*behind['lit']*.46;rgb[hmask]=shade
  off=(across-t['x0'])/(t['x1']-t['x0'])
  if t['kind']=='barred':bars=hmask&((np.abs((off[None,:]*7)%1-.5)<.08)|(np.abs((level[:,None]/.5)%1-.5)<.04));rgb[bars]=np.array([.12,.12,.115])
  else:
   bars=hmask&((np.abs(off[None,:]-.33)<.027)|(np.abs(off[None,:]-.66)<.027)|(off[None,:]<.04)|(off[None,:]>.96));rgb[bars]=np.array([.10,.10,.105])
 stock=rgb.copy();candidate=rgb.copy()
 theta=r['yaw'];sector=round((theta%(2*math.pi))/(2*math.pi)*24)//3
 t=((y+1.5)%9.129+9.129)%9.129; belt=(t<.68)|(t>8.66); seam=(t<.18)|(t>8.97)
 palettes=np.array([[.65,.48,.26],[.12,.30,.26],[.16,.21,.31],[.48,.20,.095]])
 goal=palettes[sector%4];alpha=np.where(seam,.85,np.where(belt,.72,.58))
 mix=rgb*(1-alpha[:,None,None])+goal*alpha[:,None,None];mix*=np.where(seam,.43,np.where(belt,.64,1.09))[:,None,None]
 candidate[~masks]=np.clip(mix,.005,.9)[~masks]
 assert np.array_equal(stock[masks],candidate[masks]);winChecks+=1;holePixels+=int(masks.sum());painted+=int(np.any(stock!=candidate,axis=2).sum())
 # Apply same approximate lighting and haze, then gamma transfer. Actual city shader untouched.
 n=np.array([math.sin(theta),0,math.cos(theta)]); key=np.array([-.53,.42,.73]);light=.48+.49*max(0,n@key)
 haze=.15
 def conv(a):
  a=a*light; a=np.clip(a*(1-haze)+np.array([.16,.21,.25])*haze,0,1)
  return Image.fromarray(np.round(a**(1/2.2)*255).astype(np.uint8),'RGB')
 return conv(stock),conv(candidate)
visible=[]
for r in d['targets']:
 n=np.array([math.sin(r['yaw']),0,math.cos(r['yaw'])]);pos=np.array(r['center']);
 if (eye-pos)@n<.015:continue
 c=maprow(r)
 if c is None:continue
 visible.append(((pos-eye)@forward,r,c))
for _,r,c in sorted(visible,key=lambda a:a[0],reverse=True):
 l,t=np.floor(c.min(0)-1).astype(int); rr,b=np.ceil(c.max(0)+1).astype(int);l=max(0,l);t=max(0,t);rr=min(W,rr);b=min(H,b)
 if rr-l<2 or b-t<2:continue
 local=c-np.array([l,t]);src=np.array([(0,0),(159,0),(159,159),(0,159)])
 coeff=solve(local,src);mask=Image.new('L',(rr-l,b-t),0);ImageDraw.Draw(mask).polygon([tuple(x) for x in local],fill=255)
 for out,tex in zip(images,color(r)):
  warped=tex.transform((rr-l,b-t),Image.Transform.PERSPECTIVE,coeff,Image.Resampling.BICUBIC)
  out.paste(warped,(l,t),mask)
for im,name in zip(images,['casing-stock','casing-trial']):im.save(work/(name+'.png'))
receipt={'source':d['meta']['source'],'exactPackedTargetFaces':d['meta']['faces'],'matchedOriginalFirstHitRows':d['meta']['firstHitRows'],'projectionFaces':len(visible),'renderedFaces':winChecks,'untouchedProceduralWindowTexels':holePixels,'treatmentChangedOpaqueTexels':painted,'newGeometryTriangles':0,'liveRendererTested':False,'stockProjection':'current native packed vertices, actual owner/paint phase and CPU Thrown window proxy; no scene environment or whole shader','targetColorOverlaidOnlyOpaquePixels':True}
(root/'casing-render-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(receipt)
