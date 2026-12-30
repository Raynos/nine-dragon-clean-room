"""Native source geometry pair: read exact group-only stock/trial software raster.
Shared shader proxy, source-position layout. No full-game screenshots."""
from pathlib import Path
import sys,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
P,W=map(Path,sys.argv[1:3])
s=(P/'shade.py').read_text()
# evaluate exact same source proxy functions, not a newly invented illustration
exec(s[:s.index('A=preview(info')])
A=preview(info,'stock');B=preview(info,'trial')
stock,stock_id,mask,flat,stockpos,seen0,lamp0=A;trial,trial_id,mask1,flat1,trialpos,seen1,lamp1=B
scope=stock_id>=0;same=stock_id==trial_id;guard=mask&scope;diff=np.abs(stock.astype('int16')-trial.astype('int16'))
changed=np.any(diff>=8,axis=2);delta=np.linalg.norm(stockpos-trialpos,axis=2)
bad=guard&(~same|(delta>.003)|~flat1|np.any(diff>0,axis=2)|np.any(abs(lamp0-lamp1)>.00001,axis=2))
(W/'bad-bank-geometry-ids.json').write_text(json.dumps(np.unique(stock_id[bad]).astype(int).tolist()))
outside=(stock_id<0)&(trial_id<0);assert not (np.any(diff>0,axis=2)&outside).any();assert np.array_equal(stockpos[outside],trialpos[outside]),'off-target native position mismatch'
# Bank-only model review can see behind actual foreground bridge; source camera preserved.
rec={'source':info['source'],'sourceOwnerVisiblePixels':int(scope.sum()),'candidateOwnerVisiblePixels':int((trial_id>=0).sum()),'protectedPixelCount':int(guard.sum()),'guardChanged':int(bad.sum()),'changedPixels':int(changed.sum()),'geometryPixels':int((scope&same&(delta>.004)).sum()),'offTargetNativePositionAndRGBBitExactPixels':int(outside.sum()),'offTargetNativePositionMismatches':0,'offTargetRGBMismatches':0,'scope':info['scope']}
(P/('isolated-'+info['source'].split('-')[-1]+'-receipt.json')).write_text(json.dumps(rec,indent=2)+'\n')
# For any geometry guard failure no photo; parent retains actual full-source receipts.
assert not bad.any(),rec
group=info['source'].split('-')[-1]
for name,im in [('stock',stock),('trial',trial)]:
 Image.fromarray(im).save(W/f'isolated-{group}-{name}.png')
print(rec)
