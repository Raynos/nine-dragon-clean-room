import pathlib,json,gzip,sys,collections
import numpy as np
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2])
data=json.load(gzip.open(P/'native-faces-all.json.gz'))
cam=json.load(open(W/'camera.json'))
pixels=np.fromfile(W/'stock.bin',np.float32).reshape(cam['H'],cam['W'],12)
ids=pixels[:,:,11].round().astype(int)
counts=collections.Counter(ids[ids>=0].tolist())
d=[]
for i,r in enumerate(data['targets']):
 # True exterior radial face, plus any visible source flank/inward face to cover all prominent surfaces.
 if r['face']==4 or counts[i]>=3:
  r['sourceId']=i;r['sourcePixels']=counts[i];d.append(r)
assert len({r['piece'] for r in d})==210
data['targets']=d
(P/'native-faces.json.gz').write_bytes(gzip.compress(json.dumps(data,separators=(',',':')).encode(),compresslevel=9))
print('selected',len(d),'faces, visible',sum(r['sourcePixels']>0 for r in d),'stock owner pixels',sum(counts.values()),'selected',sum(r['sourcePixels'] for r in d))
(P/'selection-receipt.json').write_text(json.dumps({'allFourFaces':840,'middleHousingOwners':210,'selectedFaces':len(d),'sourceVisibleSelectedFaces':sum(r['sourcePixels']>0 for r in d),'sourceVisibleOwnerPixels':sum(counts.values()),'selectedSourceVisiblePixels':sum(r['sourcePixels'] for r in d),'selection':'Every outward radial side plus exact source first-hit additional side faces with >=3 pixels; source-native CPU lens, no production.'},indent=2)+'\n')
