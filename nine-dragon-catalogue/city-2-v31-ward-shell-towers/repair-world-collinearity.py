"""Repair two almost-collinear proxy pocket corner arrangements using strictly inset pockets.
No guard coverage is weakened. Each side only shrinks inwards; original exact outer corners are unchanged.
The repair is deterministic for actual current native face IDs and is followed by constrained triangulation and screen checks.
"""
from pathlib import Path
import gzip,json,sys,numpy as np
p=Path(sys.argv[1]);a=json.load(gzip.open(p/'placements.json.gz'));receipt=[]
for r in a:
 if r['id'] not in (8,9):continue
 C=np.array(r['corners']);L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0]);bounds=[]
 for k,(u,v,s,t) in enumerate(r['pockets']):
  # distinct deterministic small inset avoids exact collinear diagonal across three separate pockets
  e=.012+(k+1)**2*.00043;f=.018+(k+1)**2*.00067
  x=[u+e/L,v+f/H,s-(e+.003)/L,t-(f+.005)/H]
  assert x[0]>u and x[1]>v and x[2]<s and x[3]<t and x[0]<x[2] and x[1]<x[3]
  bounds.append(x)
 receipt.append({'faceID':r['id'],'sourcePiece':r['source']['piece'],'oldPocketCount':len(r['pockets']),'insetPocketCount':len(bounds),'oldAreaM2':sum((s-u)*(t-v)*L*H for u,v,s,t in r['pockets']),'repairedAreaM2':sum((s-u)*(t-v)*L*H for u,v,s,t in bounds)})
 r['pockets']=bounds
(p/'placements.json.gz').write_bytes(gzip.compress(json.dumps(a,separators=(',',':')).encode(),compresslevel=9))
(p/'world-collinearity-repair.json').write_text(json.dumps({'scope':'Two exact source faces had a near-collinear pocket plane triangle collapsing after Float32 world transform. All pocket rectangles only shrink. Retriangulation and final independent world/local tests mandatory.','repairs':receipt},indent=2)+'\n')
