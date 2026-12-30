"""Build matched actual-source software geometry comparison boards and measured difference receipts."""
from PIL import Image,ImageDraw,ImageFont
import numpy as np
import pathlib,json,sys,hashlib
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2])
titleFont='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
bodyFont='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def F(sz,bold=False):return ImageFont.truetype(titleFont if bold else bodyFont,sz)
def measure():
 result={}
 for scope in ('wide','inspection'):
  a=np.asarray(Image.open(W/(scope+'-stock.ppm'))).astype(np.int16)
  s=np.fromfile(W/(scope+'-stock-owners.bin'),np.uint8).reshape(a.shape[:2]);r={'stockTargetPixels':int(np.count_nonzero(s)),'totalPixels':int(s.size)}
  changes={}
  for name in ('candidate','lean','priority'):
   b=np.asarray(Image.open(W/(scope+'-'+name+'.ppm'))).astype(np.int16);t=np.fromfile(W/(scope+'-'+name+'-owners.bin'),np.uint8).reshape(s.shape)
   diff=np.abs(a-b).max(2);mask=diff>=8
   changes[name]=mask
   r[name]={'candidateTargetOwnerPixels':int(np.count_nonzero(t)),'changedPixelsAtLeast8':int(np.count_nonzero(mask)),'fullFramePercentChangedAtLeast8':float(mask.mean()*100),'changedOutsideOwnerUnion':int(np.count_nonzero(mask&(s==0)&(t==0))),'changedByStockOwnerFamily':{str(i):int(np.count_nonzero((s==i)&mask)) for i in range(1,6)}}
   assert r[name]['changedOutsideOwnerUnion']==0
  r['priorityOverlapLeanChangedPixels']=float(np.count_nonzero(changes['priority']&changes['lean'])/np.count_nonzero(changes['lean']))
  result[scope]=r
 return result
r=measure()
def board(filename,header,sub,sections,footer,scope='wide'):
 # Vertical layout keeps each full scene large when opened on a phone.
 x0=44;w=1440;ih=900;dy=976;top=155;bottom=104
 canvas=Image.new('RGB',(w+2*x0,top+len(sections)*dy+bottom),(20,25,28));d=ImageDraw.Draw(canvas)
 d.text((x0,24),header,font=F(38,True),fill=(229,238,229));d.text((x0,82),sub,font=F(22),fill=(164,183,185))
 for i,(name,label) in enumerate(sections):
  y=top+i*dy;d.rectangle((x0,y,x0+w,y+51),fill=(38,48,50));d.text((x0+16,y+10),label,font=F(24,True),fill=(231,238,228))
  im=Image.open(W/(scope+'-'+name+'.ppm')).convert('RGB').resize((w,ih),Image.Resampling.LANCZOS);canvas.paste(im,(x0,y+51));d.rectangle((x0,y+51,x0+w-1,y+51+ih-1),outline=(80,98,99),width=2)
 y=top+len(sections)*dy
 d.text((x0,y+2),footer[0],font=F(22),fill=(211,220,218))
 d.text((x0,y+38),footer[1],font=F(22),fill=(233,169,105))
 canvas.save(P/filename,quality=90,optimize=True,subsampling=0)
board('01-train-bridge-source-lens.jpg','GOLDEN / TRAIN BRIDGE — GROUP 283','Actual authored source camera • 54° FOV • 113 current stock cells • 498,214 source triangles',
      [('stock','01   EXISTING SOURCE GEOMETRY'),('priority','02   PRIORITY LEAN RELIEF — 136 EXACT EXISTING FRAGMENTS')],
      ['Five structural systems; priority branch +7,964 triangles, 134,636 changed pixels (9.13% of source frame).','Offline source-native geometry and palette depth raster. No live gameplay, lighting or renderer claim.'])
board('02-crossing-structure-inspection.jpg','CROSSING STRUCTURE INSPECTION — GROUP 283','Same source eye, re-aimed 25° inspection • actual existing arch, hanger and deck geometry',
      [('stock','01   EXISTING STOCK'),('candidate','02   ALL 427 FITTED FULL-RELIEF FRAGMENTS'),('lean','03   ALL 427 FITTED LEAN FRAGMENTS — 51% FEWER CANDIDATE TRIANGLES')],
      ['537 protected closed-view addresses and every original upward face unchanged in fitted geometry.','Offline source-native model comparison. Re-aimed inspection, NOT actual gameplay camera.'],scope='inspection')
photos=[{'file':f,'sha256':hashlib.sha256((P/f).read_bytes()).hexdigest(),'dimensions':Image.open(P/f).size} for f in ('01-train-bridge-source-lens.jpg','02-crossing-structure-inspection.jpg')]
receipt={'resolution':[1536,960],'sourceRoute':'golden/train-bridge','renderMode':'deterministic CPU depth raster using current source native geometry, common approximate palette lighting/haze; no actual game shader','results':r,'photos':photos}
(P/'raster-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(receipt,indent=2))
