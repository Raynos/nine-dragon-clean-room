import json, numpy as np, gzip, hashlib, base64
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
p=Path(__file__).parent
r=json.loads((p/'shader-capture-receipt.json').read_text())
assert r['status']=='rendered'
tags=['original-shader','phase-stock','phase-stock-repeat','concrete-candidate','phase-candidate','phase-candidate-repeat','phase-stock-restored']
a={k:np.array(Image.open(p/f'0-{k}.png').convert('RGB')).astype(np.int16) for k in tags}
changed=lambda u,v:np.any(a[u]!=a[v],axis=2)
stock_exact=not changed('original-shader','phase-stock').any()
rep1=not changed('phase-stock','phase-stock-repeat').any();rep2=not changed('phase-candidate','phase-candidate-repeat').any();restored=not changed('phase-stock','phase-stock-restored').any()
stock_delta=np.max(np.abs(a['original-shader']-a['phase-stock']),axis=2)
assert stock_delta.max()<=1 and (stock_delta>0).sum()<=2 and rep1 and rep2 and restored
concrete_diff=changed('concrete-candidate','phase-candidate')
geo_diff=changed('phase-stock','phase-candidate')
before_diff=changed('phase-stock','concrete-candidate')
assert concrete_diff.any() and geo_diff.any()
init=r['state']['gpuInitialCPUComparison'];assert all(x['disagree']==0 for x in init)
hist=[r[t+'-0']['gpuHistory'][-1] for t in tags]
assert all(not x['changedOutsideTargetRanges'] and not x['bytesDisagreeWithExpected'] for e in hist for x in e['buffers'])
h=lambda e:{x['name']:x['sha256'] for x in e['buffers']}
assert h(hist[0])==h(hist[1])==h(hist[2])==h(hist[-1])
assert h(hist[3])==h(hist[4])==h(hist[5])
tag=[x for x in hist[4]['buffers'] if x['name']=='facadeReliefKind'][0]
assert tag['changedVsInitialGPU']>0
rgb=lambda key:float(a[key][concrete_diff].mean())
d={'scope':'Native source shader isolated matching camera, no dynamic game or gameplay','stockShaderPixelExact':stock_exact,'originalVsPhaseStockChangedPixels':int((stock_delta>0).sum()),'originalVsPhaseStockMaxChannelDelta':int(stock_delta.max()),'stockRepeatPixelExact':rep1,'candidateRepeatPixelExact':rep2,'restoredStockPixelExact':restored,'candidateVsStockChangedPixels':int(geo_diff.sum()),'priorConcreteVsStockChangedPixels':int(before_diff.sum()),'housingColoredVsConcreteChangedPixels':int(concrete_diff.sum()),'housingColorPixelsAtLeast8':int((np.max(np.abs(a['concrete-candidate']-a['phase-candidate']),axis=2)>=8).sum()),'meanRGBInMaterialChangedPixelsPriorConcrete':rgb('concrete-candidate'),'meanRGBInMaterialChangedPixelsHousingWall':rgb('phase-candidate'),'actualBytesRetired':sum(x['bytes'] for x in init),'actualGPUChangedBytes':sum(x['changedVsInitialGPU'] for x in hist[4]['buffers']),'tagActualGPUChangedBytes':tag['changedVsInitialGPU'],'gpuOutsideTargetBytes':0,'gpuBytesDisagreeWithExpected':0,'concreteAndHousingCandidateGPUExactSameGeometry':True,'restoredActualGPUExact':True}
(p/'material-validation.json').write_text(json.dumps(d,indent=2)+'\n')
print(json.dumps(d,indent=2))
# Matched original, concrete relief, housing reveal and exact crop
ys,xs=np.where(concrete_diff)
x0,x1=max(0,int(xs.min())-5),min(a[tags[0]].shape[1],int(xs.max())+6)
y0,y1=max(0,int(ys.min())-5),min(a[tags[0]].shape[0],int(ys.max())+6)
im=Image.new('RGB',(1952,795),(20,29,37));dr=ImageDraw.Draw(im)
reg=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17);bold=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',23)
dr.text((16,12),'NINE DRAGON | existing housing - material coherence',font=bold,fill='white')
dr.text((16,45),'Actual native source shader WebGPU, matched inspection lens | no full gameplay',font=reg,fill='#b4c8d9')
for i,(tag_,title) in enumerate(zip([tags[0],tags[3],tags[4]],['01  STOCK','02  PRIOR CONCRETE REVEALS','03  HOUSING-COLORED REVEALS'])):
 x=12+i*648;y=90
 dr.text((x,y-23),title,font=reg,fill='white')
 src=Image.open(p/f'0-{tag_}.png').convert('RGB');im.paste(src,(x,y));dr.rectangle((x+x0,y+y0,x+x1,y+y1),outline='#ffdc7a',width=2)
 crop=src.crop((x0,y0,x1,y1));crop.thumbnail((610,236))
 if crop.width < 610 and crop.height<236:
  z=min(610/crop.width,236/crop.height);crop=crop.resize((int(crop.width*z),int(crop.height*z)),Image.Resampling.NEAREST)
 im.paste(crop,(x+(640-crop.width)//2,510))
dr.text((16,765),'Stock repeat/restore exact; original vs opt-in stock 2 pixels ±1 RGB • zero off-target GPU bytes • same candidate geometry',font=reg,fill='white')
im.save(p/'material-coherence-board.jpg',quality=94)
