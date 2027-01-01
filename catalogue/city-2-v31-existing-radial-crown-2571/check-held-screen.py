import json,sys
from pathlib import Path
import numpy as np
P,W=map(Path,sys.argv[1:3]); info=json.load(open(W/'camera.json'));h,w=info['H'],info['W']
A=np.fromfile(W/'stock.bin',dtype=np.float32).reshape(h,w,12); B=np.fromfile(W/'trial.bin',dtype=np.float32).reshape(h,w,12)
out={}
for paint,descr in [(25,'glass'),(80,'worker-shell'),(18,'roof-tone')]:
 m=(np.rint(A[:,:,6]).astype(int)==paint)&(A[:,:,11]<0)
 # Native triangles and face attributes on previously visible unselected sources must be exact.
 eq=np.all(A[m]==B[m],axis=1)
 out[descr]={'stockVisiblePixels':int(m.sum()),'unchangedFullNativePixelFields':int(eq.sum())}
 assert eq.all(),(paint,int((~eq).sum()))
out['scope']='All unselected stock first-hit native raster samples of these tones remain bit-exact; this includes entire source glass, worker-shell and roof owners, no live glass shader claim.'
(P/('held-screen-'+info['source'].split('/')[-1]+'-receipt.json')).write_text(json.dumps(out,indent=2)+'\n');print(out)
