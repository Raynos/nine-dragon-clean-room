import json,numpy as np,hashlib,sys
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
p=Path(__file__).parent
r=json.loads((p/'shader-capture-receipt.json').read_text());assert r['status']=='rendered'
tags=['original-shader','phase-stock','phase-stock-repeat','folded-candidate','folded-repeat','phase-candidate','phase-candidate-repeat','phase-stock-restored']
cases=[];boards=[]
for k in range(2):
 a={t:np.array(Image.open(p/f'{k}-{t}.png').convert('RGB')).astype(np.int16) for t in tags}
 changed=lambda u,v:np.any(a[u]!=a[v],axis=2)
 original=np.max(np.abs(a['original-shader']-a['phase-stock']),axis=2)
 assert not changed('phase-stock','phase-stock-repeat').any() and not changed('folded-candidate','folded-repeat').any() and not changed('phase-candidate','phase-candidate-repeat').any() and not changed('phase-stock','phase-stock-restored').any()
 diff=changed('folded-candidate','phase-candidate');stockdiff=changed('phase-stock','phase-candidate')
 assert diff.any() and stockdiff.any()
 init=r['state']['gpuInitialCPUComparison'];assert all(x['disagree']==0 for x in init)
 hist=[r[t+'-'+str(k)]['gpuHistory'][-1] for t in tags]
 assert all(not x['changedOutsideTargetRanges'] and not x['bytesDisagreeWithExpected'] for e in hist for x in e['buffers'])
 hashes=lambda e:{x['name']:x['sha256'] for x in e['buffers']}
 assert hashes(hist[0])==hashes(hist[1])==hashes(hist[2])==hashes(hist[-1]);assert hashes(hist[3])==hashes(hist[4]);assert hashes(hist[5])==hashes(hist[6]);assert hashes(hist[3])!=hashes(hist[5])
 cases.append({'lens':k,'pixels':int(diff.size),'originalVsPhaseStockChangedPixels':int((original>0).sum()),'originalVsPhaseStockMaxChannelDelta':int(original.max()),'stockAndBothCandidateRepeatExact':True,'restoredStockPixelExact':True,'rectilinearVsStockChangedPixels':int(stockdiff.sum()),'foldedVsStockChangedPixels':int(changed('phase-stock','folded-candidate').sum()),'rectilinearVsFoldedChangedPixels':int(diff.sum()),'rectilinearVsFoldedAtLeast8':int((np.max(np.abs(a['folded-candidate']-a['phase-candidate']),axis=2)>=8).sum()),'actualGPUBytesRetired':sum(x['bytes'] for x in init),'foldedGPUChangedBytes':sum(x['changedVsInitialGPU'] for x in hist[3]['buffers']),'rectilinearGPUChangedBytes':sum(x['changedVsInitialGPU'] for x in hist[5]['buffers']),'offTargetGPUBytes':0,'actualGPUBytesDisagreeWithExpected':0,'restoredGPUExact':True})
 ys,xs=np.where(diff);x0,x1=max(0,int(xs.min())-6),min(a[tags[0]].shape[1],int(xs.max())+7);y0,y1=max(0,int(ys.min())-6),min(a[tags[0]].shape[0],int(ys.max())+7)
 W=960;H=600
 board=Image.new('RGB',(3*(W+12)+12,1020),(20,29,37));d=ImageDraw.Draw(board)
 f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',23);b=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',31)
 d.text((16,10),f'NINE DRAGON | existing housing geometry | matched inspection {k+1}',font=b,fill='white')
 d.text((16,49),'Actual native source WebGPU shader, coherent weathered housing material on both candidates | not full gameplay',font=f,fill='#b4c8d9')
 for j,(t,title) in enumerate(zip([tags[0],tags[3],tags[5]],['01   STOCK','02   PRIOR FOLDED RELIEF','03   SHALLOW RECTILINEAR RELIEF'])):
  x=12+j*(W+12);y=114;d.text((x,y-32),title,font=f,fill='white')
  src=Image.open(p/f'{k}-{t}.png').convert('RGB');board.paste(src,(x,y));d.rectangle((x+x0,y+y0,x+x1,y+y1),outline='#ffdc7a',width=3)
  crop=src.crop((x0,y0,x1,y1));sc=min(940/crop.width,235/crop.height);crop=crop.resize((int(crop.width*sc),int(crop.height*sc)),Image.Resampling.NEAREST);board.paste(crop,(x+(W-crop.width)//2,730))
 d.text((16,983),f'{int(diff.sum()):,} pixels differ from folded relief | both candidate repeats and stock restore exact | no GPU bytes outside target slots',font=f,fill='white')
 board.save(p/f'{k}-rectilinear-actual-gpu.jpg',quality=94)
 dsmall=board.copy();dsmall.thumbnail((1400,900));dsmall.save(p/f'{k}-rectilinear-review.jpg',quality=92)
(p/'rectilinear-gpu-validation.json').write_text(json.dumps({'scope':'Exact same native source geometry surrounding two candidate profiles, actual GPU, simplified matched source shader; not gameplay','cases':cases},indent=2)+'\n')
print(json.dumps(cases,indent=2))
