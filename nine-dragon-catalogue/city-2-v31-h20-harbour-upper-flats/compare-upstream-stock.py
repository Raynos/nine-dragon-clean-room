"""Compare previous H19 actual stock with current H20 actual stock at same source camera/time/grade.
These are combined upstream source differences, NOT candidate material changes."""
import pathlib,sys,json,numpy as np
from PIL import Image
old,p=map(pathlib.Path,sys.argv[1:3]);out={}
for tier in ('desktop','phone'):
 rows=[]
 for lens in ('above','south','above-motion','south-night','above-wet','cross-day','cross'):
  a=(old/tier)/(lens+'-stock.png');b=p/tier/(lens+'-stock.png')
  A=np.asarray(Image.open(a).convert('RGB')).astype(np.int16);B=np.asarray(Image.open(b).convert('RGB')).astype(np.int16);D=np.abs(A-B).max(2)
  rows.append({'lens':lens,'upstreamStockOnlyChangedRGB':int((D>0).sum()),'upstreamStockOnlyChangedAtLeast8':int((D>=8).sum()),'upstreamStockOnlyMaxRGB':int(D.max())})
 out[tier]=rows
(p/'upstream-stock-delta.json').write_text(json.dumps({'scope':'Previous H19 source stock 76438c vs H20 latest actual current source stock 854c5ef, matched context. Combined upstream source differences; not authored candidate material effect. H20 material proof compares current source stock vs current candidate only.','tierResults':out},indent=2)+'\n')
print(json.dumps(out,indent=2))
