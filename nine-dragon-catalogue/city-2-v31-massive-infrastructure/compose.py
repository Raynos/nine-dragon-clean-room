"""Source-authored camera comparison, color proxy, exact target-owner pixel deltas."""
from PIL import Image,ImageDraw,ImageFont
import numpy as np
import pathlib,json,sys,hashlib
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2])
titleFont='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
bodyFont='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def F(sz,bold=False):return ImageFont.truetype(titleFont if bold else bodyFont,sz)
res={}
for scope in ('wide','inspection'):
 a=np.asarray(Image.open(W/(scope+'-stock.ppm'))).astype(np.int16)
 b=np.asarray(Image.open(W/(scope+'-candidate.ppm'))).astype(np.int16)
 s=np.fromfile(W/(scope+'-stock-owners.bin'),np.uint8).reshape(a.shape[:2]);t=np.fromfile(W/(scope+'-candidate-owners.bin'),np.uint8).reshape(a.shape[:2])
 diff=np.abs(a-b).max(2);mask=diff>=8
 r={'stockTargetPixels':int(np.count_nonzero(s)),'candidateTargetPixels':int(np.count_nonzero(t)),'totalPixels':int(s.size),'changedPixelsAtLeast8':int(mask.sum()),'fullFramePercentChangedAtLeast8':float(mask.mean()*100),'changedOutsideOwnerUnion':int(np.count_nonzero(mask&(s==0)&(t==0))),'changedByStockOwnerFamily':{str(i):int(np.count_nonzero((s==i)&mask)) for i in range(1,6)},'insideOwnerUnionChangedFraction':float(np.count_nonzero(mask&((s>0)|(t>0)))/np.count_nonzero((s>0)|(t>0)))}
 assert r['changedOutsideOwnerUnion']==0, r
 res[scope]=r
def board(filename,header,sub,scope):
 x0=40;w=1440;ih=900;dy=970;top=150;bottom=145
 canvas=Image.new('RGB',(w+2*x0,top+2*dy+bottom),(20,25,28));d=ImageDraw.Draw(canvas)
 d.text((x0,24),header,font=F(37,True),fill=(229,238,229));d.text((x0,82),sub,font=F(23),fill=(164,183,185))
 for i,(name,label) in enumerate([('stock','01   EXISTING SOURCE STRUCTURE'),('candidate','02   FIVE INWARD RELIEF SYSTEMS — 28 EXACT EXISTING FRAGMENTS')]):
  y=top+i*dy;d.rectangle((x0,y,x0+w,y+51),fill=(38,48,50));d.text((x0+16,y+10),label,font=F(24,True),fill=(231,238,228))
  im=Image.open(W/(scope+'-'+name+'.ppm')).convert('RGB').resize((w,ih),Image.Resampling.LANCZOS);canvas.paste(im,(x0,y+51));d.rectangle((x0,y+51,x0+w-1,y+51+ih-1),outline=(80,98,99),width=2)
 y=top+2*dy
 v=res[scope];d.text((x0,y+2),f"{v['changedPixelsAtLeast8']:,} changed pixels ({v['fullFramePercentChangedAtLeast8']:.2f}% of frame), exact owner-only changes.",font=F(24),fill=(211,220,218))
 d.text((x0,y+42),'Stock lattice aperture materials held; all upward triangles and boundaries retained.',font=F(22),fill=(211,220,218))
 d.text((x0,y+83),'Offline source-native model comparison; proxy colors only. Not gameplay or installed art.',font=F(22),fill=(233,169,105))
 canvas.save(P/filename,quality=91,optimize=True,subsampling=0)
board('01-source-train-bridge-infrastructure.jpg','GOLDEN / TRAIN BRIDGE — LEGACY CROSSING STRUCTURES','Authored source lens | 54° FOV | groups 8, 9 and 184 | current geometry pin 977ced6','wide')
board('02-source-structure-inspection.jpg','LEGACY CROSSING — STEEL AND CONCRETE RELIEF','Same game source eye, re-aimed inspection | original buildings and infrastructure only','inspection')
photos=[{'file':f,'sha256':hashlib.sha256((P/f).read_bytes()).hexdigest(),'dimensions':Image.open(P/f).size} for f in ('01-source-train-bridge-infrastructure.jpg','02-source-structure-inspection.jpg')]
receipt={'resolution':[1536,960],'sourceRoute':'golden/train-bridge','renderMode':'deterministic CPU depth raster using current native geometry and common approximate palette lighting/haze. Lattice stock box proxy is not actual cutout material and held unchanged; no actual game shader','results':res,'photos':photos}
(P/'raster-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(receipt,indent=2))
