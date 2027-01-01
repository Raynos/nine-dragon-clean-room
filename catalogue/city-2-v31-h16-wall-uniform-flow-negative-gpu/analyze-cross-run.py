"""Compare identical source geometry/current camera across separately started WebGPU runs."""
import sys, pathlib, hashlib, json
from PIL import Image
import numpy as np
P,Q=map(pathlib.Path,sys.argv[1:3])
tags=['original-shader','phase-stock','phase-stock-repeat','phase-candidate-no-depth','phase-candidate','phase-candidate-repeat','phase-stock-restored']
def im(p,t):return np.array(Image.open(p/f'2-{t}.png').convert('RGB')).astype('i2')
A={t:im(P,t) for t in tags}
B={t:im(Q,t) for t in tags}
def compare(a,b):
 d=abs(a-b).max(2)
 return {'changed':int((d>0).sum()),'significant':int((d>=8).sum()),'maxDelta':int(d.max()),'aboveOnePositionsXY':[[int(x),int(y),int(d[y,x])] for y,x in np.argwhere(d>1)][:20]}
result={'parentOriginalRepeatAcrossBrowsers':compare(A['original-shader'],B['original-shader']),'parentOptInStockRepeat':compare(A['phase-stock'],A['phase-stock-repeat']),'parentCandidateRepeat':compare(A['phase-candidate'],A['phase-candidate-repeat']),'uniformOptInStockVsOriginal':compare(B['original-shader'],B['phase-stock']),'uniformOptInStockRepeat':compare(B['phase-stock'],B['phase-stock-repeat']),'uniformCandidateRepeat':compare(B['phase-candidate'],B['phase-candidate-repeat']),'uniformRestore':compare(B['phase-stock'],B['phase-stock-restored']),'crossRunStock':compare(A['phase-stock'],B['phase-stock']),'crossRunCandidate':compare(A['phase-candidate'],B['phase-candidate']),'crossRunGeometryOnly':compare(A['phase-candidate-no-depth'],B['phase-candidate-no-depth']),'scope':'Exactly same final native data and current Coffin authored source camera. Independent actual software WebGPU browser runs; only new tagged-result select TSL uniformFlow differs. Pixel comparisons are actual rendered outputs, not a claim of full runtime integration.'}
(Q/'cross-run-receipt.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
