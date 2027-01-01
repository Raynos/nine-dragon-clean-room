"""Compare actual GPU color at CPU-derived exact source protected guard pixel centres.
Interior was eroded 2px to exclude uncertain MSAA edges; no full source shader aperture guarantee.
"""
import pathlib,sys,json,hashlib
import numpy as np
from PIL import Image
P=pathlib.Path(sys.argv[1]);base=json.load(open(P/'actual-source-guard-mask-rederive-receipt.json'));assert base['sameH22H23StockRawAndMaskBytesExact']
rows=[]
for m in base['rows']:
 k=m['lens']; stock=P/f'{k}-phase-stock.png';candidate=P/f'{k}-phase-candidate.png';depthless=P/f'{k}-phase-candidate-no-depth.png'; orig=P/f'{k}-original-shader.png'
 if not stock.exists() or not candidate.exists():continue
 def im(f):return np.asarray(Image.open(f).convert('RGB')).astype(np.int16)
 a,b,c,d=map(im,[stock,candidate,depthless,orig]);deltas={'candidateVsStock':np.abs(a-b).max(2),'depthOnly':np.abs(c-b).max(2),'originalVsOptionalStock':np.abs(d-a).max(2)}
 rec={'lens':k}
 for title,key,hashkey,expected in [('fullCPUGuard','rawMaskFile','rawMaskHash','exactPriorGuardCount'),('interior2px','interiorMaskFile','interiorMaskHash','interiorGuardCount')]:
  p=P/m[key];assert hashlib.sha256(p.read_bytes()).hexdigest()==m[hashkey];mask=np.asarray(Image.open(p).convert('L'))>0;assert mask.shape==a.shape[:2] and mask.sum()==m[expected]
  rec[title]={'pixels':int(mask.sum()),'comparisons':{name:{'changed':int((delta[mask]>0).sum()),'significant8':int((delta[mask]>=8).sum()),'peakChannelDelta':int(delta[mask].max(initial=0))} for name,delta in deltas.items()}}
 rows.append(rec)
(P/'actual-source-guard-pixel-receipt.json').write_text(json.dumps({'scope':'Actual GPU RGB comparison over regenerated independently CPU-defined protected first-hit sample centre masks (exact prior raw checksums) and 2px eroded interior; approximate cross-raster screen projection, not full-game or exact source window shader identity. Significant interior mismatch prevents presentation; edge results reported separately.','rows':rows},indent=2)+'\n')
print(json.dumps(rows,indent=2))
