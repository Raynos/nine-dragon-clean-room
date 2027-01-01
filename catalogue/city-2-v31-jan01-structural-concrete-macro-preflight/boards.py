from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, json, csv
p=Path('/tmp/nd2-concrete-root');out=Path('nd2-jan01-root/concrete');W,H=960,600
r=[]
for name in ['golden-train-bridge','golden-tea-hill','zone-golden-carp','golden-whole-city']:
 a=np.fromfile(p/(name+'-stock.rgb'),dtype=np.uint8).reshape(H,W,3);b=np.fromfile(p/(name+'-candidate.rgb'),dtype=np.uint8).reshape(H,W,3);m=np.fromfile(p/(name+'-mask.raw'),dtype=np.uint8).reshape(H,W)>0
 d=np.max(np.abs(a.astype(int)-b.astype(int)),axis=2); assert not np.any(d[~m]);vis=list(csv.DictReader((p/(name+'-visible.csv')).open()));rec={'lens':name,'selectedStockPixels':int(m.sum()),'changed':int((d>0).sum()),'significant':int((d>=8).sum()),'offMask':int((d[~m]>0).sum()),'visibleExactOwners':len(vis)};r.append(rec)
 canvas=Image.new('RGB',(1960,740),(17,27,36));dr=ImageDraw.Draw(canvas);f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26);s=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
 dr.text((18,10),'EXISTING CITY — LARGE CONCRETE STRUCTURAL BANDS',font=f,fill=(232,241,248));dr.text((18,44),f'{name} · same original source eye/FOV · CPU native geometry material proxy, NOT gameplay',font=s,fill=(174,195,208));dr.text((18,75),'01 EXISTING SOURCE PALETTE PROXY',font=s,fill=(226,236,242));dr.text((982,75),'02 CANDIDATE CAST-POUR AND PILASTER RHYTHM',font=s,fill=(226,236,242));canvas.paste(Image.fromarray(a),(18,105));canvas.paste(Image.fromarray(b),(982,105));dr.text((18,711),f'{rec["selectedStockPixels"]:,} original first-hit selected pixels · {rec["significant"]:,} changed ≥8/255 · zero off-mask · original geometry unchanged',font=s,fill=(236,213,151));canvas.save(out/(name+'-cpu-compare.jpg'),quality=90)
(out/'cpu-visible-receipt.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
