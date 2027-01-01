from PIL import Image,ImageFont,ImageDraw
import numpy as np,pathlib,sys,json,hashlib
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2]);routes=json.load(open(P/'route-proof.json'))['routes']
F=lambda n,b=False:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
result={}
for r in routes:
 id=r['route']['id'].replace('/','-');images=[Image.open(W/(id+'-'+stage+'.ppm')).convert('RGB') for stage in ['stock','candidate']]
 a,b=[np.asarray(im).astype(np.int16) for im in images];m=np.abs(a-b).max(2)>=8;s,t=[np.fromfile(W/(id+'-'+stage+'-owners.bin'),np.uint8).reshape(a.shape[:2]) for stage in ['stock','candidate']]
 union=(s>0)|(t>0);assert not (m&~union).any()
 result[id]=dict(stockTargetPixels=int((s>0).sum()),candidateTargetPixels=int((t>0).sum()),changedPixelsAtLeast8=int(m.sum()),framePercentChanged=float(m.mean()*100),changedOutsideTargetOwnerUnion=int((m&~union).sum()),admittedSourcePieces=len(r['targetKeys']),heldSourceRows=len(r['held']),sourceCameraTrace=r['route']['trace'])
 # full matches plus enlarged target-detail crop in same frame.
 yy,xx=np.where(union);x0=max(0,int(xx.min())-28);x1=min(1280,int(xx.max())+29);y0=max(0,int(yy.min())-28);y1=min(800,int(yy.max())+29)
 if x1-x0<330:x0=max(0,x0-(330-(x1-x0))//2);x1=min(1280,x0+330)
 rect=(x0,y0,x1,y1)
 pad=28;W0=1336;H0=2140;I=Image.new('RGB',(W0,H0),(20,25,29));d=ImageDraw.Draw(I)
 d.text((pad,20),'EXISTING TRANSFER PIERS — CHAMFERED COLUMN BANK',font=F(30,True),fill='#f5f1e6')
 d.text((pad,63),f"Recorded flight camera · {r['route']['id']} · current native geometry 5d502e8",font=F(20),fill='#b6c5c7')
 for i,im in enumerate(images):
  # full view scaled 960x600, detail crop inset alongside width 304
  Y=117+i*908;d.rounded_rectangle((pad,Y,pad+1280,Y+42),radius=5,fill='#35444a');d.text((pad+12,Y+8),['STOCK / EXISTING SQUARE BLOCKS','CANDIDATE / INWARD OCTAGONAL SHAFT, FLARED COLLARS'][i],font=F(22,True),fill='#eef2e9')
  I.paste(im,(pad,Y+44))
  # owner location outline corners only
  for x,y,dx,dy in [(x0,y0,1,1),(x1-1,y0,-1,1),(x0,y1-1,1,-1),(x1-1,y1-1,-1,-1)]:
   X=pad+x;Z=Y+44+y;d.line((X,Z,X+dx*18,Z),fill='#edb477',width=3);d.line((X,Z,X,Z+dy*18),fill='#edb477',width=3)
  d.text((pad,Y+852),['Boxy far silhouette and plain field','Corner facets bring depth; original cap, location and nearby state retained'][i],font=F(21),fill='#c2cfd0')
 st=result[id]
 d.text((pad,1944),f"{st['changedPixelsAtLeast8']:,} pixels changed · {st['admittedSourcePieces']} exact admitted pieces · zero outside owner union",font=F(23,True),fill='#f4efe6')
 d.text((pad,1983),'Recorded camera pose, current pinned geometry CPU comparison; stock palette / proxy lighting.',font=F(20),fill='#c2cfd0')
 d.text((pad,2020),'Not a matched archive video frame, live gameplay, installed art or FPS claim.',font=F(20),fill='#e6ad76')
 filename=('01' if id=='archive-dive-9000ms' else '02')+'-'+id+'-pier-bank.jpg';I.save(P/filename,quality=92,optimize=True,subsampling=0)
 # Matched target crop, preserve aspect and do not upscale by enormous amount.
 if id=='archive-dive-9000ms':
  crop=[im.crop(rect) for im in images];sz=(625,round(crop[0].height*625/crop[0].width));h=sz[1]
  C=Image.new('RGB',(1336,145+h+94),(20,25,29));c=ImageDraw.Draw(C)
  c.text((28,20),'PIER BANK DETAIL — SAME RECORDED FLIGHT CAMERA',font=F(29,True),fill='#f5f1e6')
  c.text((28,64),'Stock source geometry (left); exact envelope-constrained candidate (right)',font=F(21),fill='#c2cfd0')
  for j,im in enumerate(crop):
   X=28+j*652;c.text((X,105),['STOCK','CANDIDATE'][j],font=F(22,True),fill='#efd0ad');C.paste(im.resize(sz,Image.Resampling.LANCZOS),(X,145))
  c.text((28,145+h+18),'Native CPU geometry/detail crop, not gameplay. No collision, placement or near changes.',font=F(21),fill='#e6ad76')
  C.save(P/'03-flight-dive-pier-detail.jpg',quality=93,optimize=True,subsampling=0)
photos=[dict(file=q.name,sha256=hashlib.sha256(q.read_bytes()).hexdigest(),dimensions=Image.open(q).size) for q in sorted(P.glob('*.jpg'))]
(P/'raster-receipt.json').write_text(json.dumps(dict(resolution=[1280,800],renderMode='FrontSide native source geometry CPU raster matched within each recorded current-pinned camera pose; proxy stock palette and lighting, not live renderer',results=result,photos=photos),indent=2)+'\n')
print(json.dumps({k:{a:b for a,b in v.items() if a!='sourceCameraTrace'} for k,v in result.items()},indent=2))
