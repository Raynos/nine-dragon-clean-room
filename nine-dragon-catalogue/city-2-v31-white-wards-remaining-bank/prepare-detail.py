import json,gzip,pathlib,numpy as np,sys
from PIL import Image
p=pathlib.Path(sys.argv[1]);w=pathlib.Path(sys.argv[2]);reps=json.load(open(p/'representatives.json'));rows=json.load(gzip.open(p/'placements.json.gz'))
for r in reps:
 a=next(q for q in rows if q['source']==r['source'] and q['design']==r['design']);i=a['id'];d=np.load(w/f'face-{i:03}.npz')
 for k in ('stock','trial'):Image.fromarray(np.rint(np.clip(d[k]+d['lamp'],0,1)**(1/2.2)*255).astype(np.uint8),'RGB').save(w/f'detail-{i}-{k}.png')
