"""Hash final matched source screenshots and assert all protected samples unchanged."""
import json,hashlib,sys
from pathlib import Path
from PIL import Image
P,W=map(Path,sys.argv[1:3]);rows=[];tags=['whole-city','train-bridge','wide-1500ms','wide-3000ms','station-road','isolated-2673','isolated-1739','isolated-5054','isolated-5055','isolated-5061']
for n in tags:
 r=json.load(open(P/(n+'-receipt.json')));bank=n.startswith('isolated');tag=('residual-'+n.split('-')[1]) if bank else n
 assert json.load(open(W/f'bad-context-{tag}.json'))==[]
 if bank:
  assert r['offTargetAnyRGBChange']==r['guardChanged']==0
  vals=[r[k] for k in ['sourceOwnerVisiblePixels','changedPixels','geometryPixels','protectedPixelCount']]
  photo='03-existing-residual-'+n.split('-')[1]+'-matched.jpg'
 else:
  assert all(r[k]==0 for k in ['changedOutsideTargetUnionAnyRGB','guardGeometryMismatches','guardLampMismatches','guardRGBSubstantialChanged'])
  assert r['guardRGBBitExact']==r['exactGuardScreenPixels']
  vals=[r[k] for k in ['stockTargetVisiblePixels','fullFrameSignificantChangePixels','recessGeomPixels','exactGuardScreenPixels']]
  photo=f'01-{n}-existing-banks.jpg' if vals[0] else None
 d=dict(lens=r['source'],targetVisible=vals[0],significantRGB=vals[1],geometry=vals[2],protectedExact=vals[3],offTargetAnyRGB=0,protectedFailures=0,receipt=n+'-receipt.json')
 if photo:
  f=P/photo;d['image']=dict(file=photo,sha256=hashlib.sha256(f.read_bytes()).hexdigest(),pixels=Image.open(f).size)
 rows.append(d)
f=P/'placements.json.gz';data=dict(sourceMain='e6e76aec36c285e6da5d4933d765d9896be32165',finalPlacementSHA256=hashlib.sha256(f.read_bytes()).hexdigest(),finalCameraCount=len(rows),scope='Source-stock CPU diagnostic only; five actual matched complete recorded/native lens frustums, five re-aimed same native source-eye isolated exact groups. Not GPU, dressed city or gameplay.',holdFaceIds=json.load(open(P/'final-hold-face-ids.json')),rows=rows)
(P/'visual-final-receipt.json').write_text(json.dumps(data,indent=2)+'\n')
print(json.dumps(data,indent=2))
