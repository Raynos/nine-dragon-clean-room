"""Only factual raw frame comparisons; never substitutes for strict render receipt/mask/restoration proof."""
import pathlib,json,hashlib
from PIL import Image
import numpy as np
D=pathlib.Path(__file__).parent/'golden-square-from-above-capture'
tags=['cold-stock','stock-a','stock-b','stock-c','noop','h19','candidate','candidate-repeat','restored-a','restored-b']
a={t:np.asarray(Image.open(D/(t+'.png')).convert('RGB'),dtype=np.int16) for t in tags if (D/(t+'.png')).exists()}
def compare(x,y):
 d=np.abs(a[x]-a[y]).max(2);ys,xs=np.where(d)
 return {'pixels':int(len(xs)),'atLeast8':int((d>=8).sum()),'max':int(d.max(initial=0)),'coordinatesIfSmall':[[int(m),int(n)] for n,m in zip(ys,xs)] if len(xs)<=16 else None}
pairs=[('cold-stock','stock-a'),('stock-a','stock-b'),('stock-a','stock-c'),('stock-a','noop'),('stock-b','stock-c'),('stock-b','noop'),('cold-stock','stock-b'),('stock-a','h19'),('noop','candidate'),('h19','candidate'),('candidate','candidate-repeat'),('stock-a','restored-a'),('stock-a','restored-b'),('stock-b','restored-a'),('stock-b','restored-b')]
out={'scope':'Unpromoted actual software WebGPU raw diagnostic; no substitute for full strict GPU receipt and exact projected target-mask guard; original A stock frame one-pixel nondeterminism independently established; no game or installed outcome.','rawFrames':{t:{'sha256':hashlib.sha256((D/(t+'.png')).read_bytes()).hexdigest(),'size':list(a[t].shape)} for t in a},'missingFrames':[t for t in tags if t not in a],'comparisons':{x+'__'+y:compare(x,y) for x,y in pairs if x in a and y in a},'promotion':False}
(D/'raw-hold-controls.json').write_text(json.dumps(out,indent=2));print(json.dumps(out,indent=2))
