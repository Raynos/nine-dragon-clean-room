from pathlib import Path
import json,gzip,numpy as np,sys,hashlib
from PIL import Image,ImageDraw,ImageFont
p=Path(sys.argv[1]);work=Path(sys.argv[2]);source=Path(sys.argv[3])
palette=np.array(json.load(gzip.open(source))['palette'],dtype=np.uint32)
assert len(palette)==256
(p/'source-palette.json').write_text(json.dumps(palette.tolist())+'\n')
rgb=np.stack([(palette>>k)&255 for k in (16,8,0)],axis=1)/255.;rgb=rgb**2.2
tone=np.array([[.18,.18,.16],[.24,.22,.20],[.14,.25,.15],[.35,.15,.14],[.22,.25,.19]])
def shade(a,eye):
 kind=np.round(a[:,:,6]).astype(int);tint=np.round(a[:,:,7]).astype(int).clip(0,255)
 n=a[:,:,3:6];lam=np.maximum(0,np.sum(n*np.array([.54,.72,-.42]),axis=2));fill=np.maximum(0,np.sum(n*np.array([-.53,.63,.41]),axis=2))
 c=rgb[tint].copy()
 for k in range(5):c[kind==k]=tone[k]
 dist=np.linalg.norm(a[:,:,:3]-np.asarray(eye),axis=2);h=(1-np.exp(-dist*.00115))*.55
 c=np.clip((c*(.42+.60*lam+.16*fill)[:,:,None]*(1-h[:,:,None])+np.array([.47,.58,.66])*h[:,:,None])**(1/2.12),0,1)
 t=np.arange(a.shape[0])[:,None]/a.shape[0]
 sky=np.broadcast_to(np.stack([.39+.25*t,.54+.19*t,.68+.06*t],axis=2),c.shape);c[kind<0]=sky[kind<0]
 return np.round(c*255).astype(np.uint8)
def F(sz,b=False):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',sz)
d=json.load(open(p/'pilot-raster-receipt.json'));reviews=[]
for r in d['results']:
 id=r['id'].replace('/','-');fn=[work/(id+'-'+stage+'.bin') for stage in ('stock','pilot')]
 a,b=[np.fromfile(f,dtype=np.float32).reshape(800,1280,13) for f in fn];ids=[x[:,:,11].round().astype(int) for x in (a,b)]
 mask=(ids[0]>0)|(ids[1]>0);eye=r['source'].get('eye',r['source'].get('eyes'))
 u,v=[shade(x,eye) for x in (a,b)];dRGB=np.abs(u.astype(int)-v.astype(int)).max(2)
 geo=np.linalg.norm(a[:,:,:3]-b[:,:,:3],axis=2)>0.0001
 protected=(~mask); bad=int((protected&(dRGB>0)).sum())
 assert not bad,(id,bad)
 assert not (protected&geo).any(),id
 changed=int((dRGB>=8).sum());reveal=int(((ids[0]>0)&(ids[1]==0)).sum())
 row={'id':r['id'],'changedRGB>=8':changed,'changedGeometry':int(geo.sum()),'revealsExistingDepth':reveal,'outsideTargetPixels':int(protected.sum()),'outsideRGBChanges':bad,'outsideGeometryChanges':int((protected&geo).sum()),'targetUnion':int(mask.sum())}
 reviews.append(row)
 if changed>50 and mask.any():
  yy,xx=np.where(mask&(dRGB>=8)); x0=max(0,int(xx.min())-24);x1=min(1280,int(xx.max())+25);y0=max(0,int(yy.min())-24);y1=min(800,int(yy.max())+25)
  W=2160;canvas=Image.new('RGB',(W,1320),(19,26,32));dr=ImageDraw.Draw(canvas);dr.text((26,17),"ACTUAL FAR CELL ADAPTER | "+r['id'].upper(),font=F(34,True),fill='#f3d48f');dr.text((26,67),"Current source c4c9b91 · actual native packed cell buffers · CPU palette/lighting proxy, NOT LIVE GAMEPLAY",font=F(21),fill='#b4c6c7')
  for i,img in enumerate([u,v]):
   x=26+i*1064;y=125;im=Image.fromarray(img);dr.text((x,98),('01  STOCK FAR BUFFER','02  OPT-IN NATIVE METAL BUFFER')[i],font=F(24,True),fill='#fff')
   canvas.paste(im.resize((1040,650),Image.Resampling.LANCZOS),(x,y));dr.rectangle((x+x0*1040/1280,y+y0*650/800,x+x1*1040/1280,y+y1*650/800),outline='#ffc960',width=3)
   crop=im.crop((x0,y0,x1,y1));crop.thumbnail((1040,414),Image.Resampling.LANCZOS);scale=min(1040/(x1-x0),414/(y1-y0));crop=im.crop((x0,y0,x1,y1)).resize((round((x1-x0)*scale),round((y1-y0)*scale)),Image.Resampling.LANCZOS)
   dr.text((x,800),"SAME CAMERA DETAIL",font=F(20,True),fill='#b6cdd0');canvas.paste(crop,(x+(1040-crop.width)//2,845+(414-crop.height)//2))
  dr.text((26,1265),f"{changed:,} significant changed samples · {reveal:,} apparent depth reveals · 0 outside target changes · stock roofs/near/collision preserved",font=F(22,True),fill='#f2eee4')
  canvas.save(p/('pilot-'+id+'.jpg'),quality=90,optimize=True,subsampling=0)
 for f in fn:f.unlink()
 print(row)
(p/'pilot-pixel-validation.json').write_text(json.dumps({'results':reviews,'scope':'actual current native Mesh packed ABI CPU raster and proxy lighting. Stock-only upper and near/held cells unchanged; no game GPU test.'},indent=2)+'\n')
