import json,numpy as np,hashlib
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from pathlib import Path
p=Path(__file__).parent
tags=['original-shader','phase-stock','phase-stock-repeat','phase-candidate','phase-candidate-repeat','parent-projection','parent-blended','parent-blended-repeat','phase-stock-restored']
cases={}; pics={}
for lane,samples in [('no-aa',1),('msaa4',4)]:
 folder=p/lane;r=json.loads((folder/'shader-capture-receipt.json').read_text());assert r['status']=='rendered',r.get('error')
 a={t:np.array(Image.open(folder/f'0-{t}.png').convert('RGB')).astype(np.int16) for t in tags};pics[lane]=a
 changed=lambda u,v:np.any(a[u]!=a[v],axis=2)
 for u,v in [('phase-stock','phase-stock-repeat'),('phase-stock','phase-stock-restored'),('phase-candidate','phase-candidate-repeat'),('parent-blended','parent-blended-repeat')]:
  assert not changed(u,v).any(),(lane,u,v)
 hist=[r[t+'-0']['gpuHistory'][-1] for t in tags]
 init=r['state']['gpuInitialCPUComparison'];assert all(not x['disagree'] for x in init)
 assert all(not x['changedOutsideTargetRanges'] and not x['bytesDisagreeWithExpected'] for e in hist for x in e['buffers'])
 hashes=lambda e:{x['name']:x['sha256'] for x in e['buffers']}
 assert hashes(hist[0])==hashes(hist[1])==hashes(hist[2])==hashes(hist[-1])
 assert all(hashes(hist[3])==hashes(x) for x in hist[4:8]);assert hashes(hist[2])!=hashes(hist[3])
 pipeline=r['phase-stock-restored-0']['actualRenderPipelines'];assert all(x['count'] in [1,samples] for x in pipeline);assert any(x['count']==samples and 'MeshStandardNodeMaterial' in x['label'] for x in pipeline),pipeline
 # Changed-region mask is explicitly derived from stock vs candidate, excludes identical context.
 variants=['phase-candidate','parent-projection','parent-blended']
 diff=np.max(np.abs(a['phase-stock']-a['phase-candidate']),axis=2)
 mask=diff>=8
 for v in variants[1:]: mask|=np.max(np.abs(a['phase-stock']-a[v]),axis=2)>=8
 assert mask.any()
 ys,xs=np.where(mask);box=[max(0,int(xs.min())-8),max(0,int(ys.min())-8),min(a[tags[0]].shape[1],int(xs.max())+9),min(a[tags[0]].shape[0],int(ys.max())+9)]
 cases[lane]={'actualPipelineCounts':sorted(set(x['count'] for x in pipeline)),'camera':r['state']['camera'],'sampleCount':samples,'stockRepeatPixelExact':True,'candidateRepeatPixelExact':True,'parentBlendRepeatPixelExact':True,'restoredStockPixelExact':True,'stockGpuExact':True,'offTargetGPUBytes':0,'actualGPUBytesDisagreeWithExpected':0,'actualGPUBytesRetired':sum(x['bytes'] for x in init),'geometryHashCandidateVariantsIdentical':True,'gpuBytesChanged':sum(x['changedVsInitialGPU'] for x in hist[3]['buffers']),'targetUnionBox':box,'targetUnionMaskPx':int(mask.sum()),'originalVsPhaseStockChangedPixels':int(changed('original-shader','phase-stock').sum()),'comparisons':{}}
 for v in variants:
  dc=np.max(np.abs(a['phase-candidate']-a[v]),axis=2);ds=np.max(np.abs(a['phase-stock']-a[v]),axis=2)
  cases[lane]['comparisons'][v]={'vsStockChanged':int((ds>0).sum()),'vsStockAtLeast8':int((ds>=8).sum()),'vsCandidateChanged':int((dc>0).sum()),'vsCandidateAtLeast8':int((dc>=8).sum()),'materialChangedOutsideCandidateVsStockMask':int(((dc>0)&(~changed('phase-stock','phase-candidate'))).sum())}
  cm=changed('phase-stock','phase-candidate');dil=np.array(Image.fromarray(cm).convert('L').filter(ImageFilter.MaxFilter(3)))>0;out=cases[lane]['comparisons'][v];out['outsideMaskMaxChannelDelta']=int(dc[~cm].max());out['outsideOnePxDilationChanged']=int(((dc>0)&~dil).sum());out['outsideOnePxDilationMaxChannelDelta']=int(dc[~dil].max());assert out['outsideOnePxDilationChanged']==0
# Use same combined mask to compare local high-frequency energy across all samples and versions.
union=np.zeros_like(pics['no-aa']['phase-stock'][:,:,0],dtype=bool)
for a in pics.values():
 for v in ['phase-candidate','parent-projection','parent-blended']:
  union|=np.max(np.abs(a['phase-stock']-a[v]),axis=2)>=8
ys,xs=np.where(union); box=[max(0,int(xs.min())-8),max(0,int(ys.min())-8),min(union.shape[1],int(xs.max())+9),min(union.shape[0],int(ys.max())+9)]
# Laplacian within shared union mask, and total contrast between adjacent pixel residuals (relative to stock).
for lane,a in pics.items():
 for v in ['phase-stock','phase-candidate','parent-projection','parent-blended']:
  lum=lambda t:(a[t].astype(np.float64)@np.array([.2126,.7152,.0722]))
  g=lum(v)
  lap=np.abs(4*g[1:-1,1:-1]-g[2:,1:-1]-g[:-2,1:-1]-g[1:-1,2:]-g[1:-1,:-2])
  residual=g-lum('phase-stock')
  c=cases[lane]['comparisons'].setdefault(v,{})
  c['meanAbsoluteLaplacianLumaUnionMask']=float(lap[union[1:-1,1:-1]].mean())
  c['meanAbsoluteResidualLumaUnionMask']=float(np.abs(residual[union]).mean())
  c['meanAdjacentAbsResidualX']=float(np.abs(np.diff(residual,axis=1))[union[:,1:]&union[:,:-1]].mean())
  c['meanAdjacentAbsResidualY']=float(np.abs(np.diff(residual,axis=0))[union[1:,:]&union[:-1,:]].mean())
d={'scope':'actual matched native subset shader frames; not full gameplay. Local Laplacian/residual contrast is a diagnostic, not automatic visual-quality acceptance.','commonUnionMaskPx':int(union.sum()),'commonUnionBBox':box,'cases':cases}
hist=Path(__import__('sys').argv[1]) if len(__import__('sys').argv)>1 else None
if hist:
 proof={}
 for t in ['original-shader','phase-stock','phase-candidate']:
  a=np.asarray(Image.open(hist/f'0-{t}.png').convert('RGB'));b=np.asarray(Image.open(p/'no-aa'/f'0-{t}.png').convert('RGB'));proof[t]=int(np.any(a!=b,axis=2).sum())
 assert all(v==0 for v in proof.values());d['hour14NoAAPixelIdentity']=proof
(p/'housing-seam-gpu-validation.json').write_text(json.dumps(d,indent=2)+'\n')
# Actual 960x600 whole PNGs with matched enlarged point sample crop, never reconstructed.
W,H=960,600;board=Image.new('RGB',(2*(W+12)+12,2*890+126),(20,29,37));draw=ImageDraw.Draw(board)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24);b=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',35)
draw.text((20,10),'NINE DRAGON | existing housing recess seam test',font=b,fill='white');draw.text((20,52),'Exact source eye · actual WebGPU renders · candidate geometry fixed · not gameplay',font=f,fill='#b4c8d9')
for i,(lane,t,title) in enumerate([('msaa4','phase-stock','01   STOCK / 4× MSAA'),('no-aa','phase-candidate','02   RECTILINEAR / NO AA'),('msaa4','phase-candidate','03   RECTILINEAR / 4× MSAA'),('msaa4','parent-blended','04   PARENT NORMAL BLEND / 4× MSAA')]):
 x=12+(i%2)*(W+12);y=125+(i//2)*890
 draw.text((x,y-32),title,font=f,fill='white');src=Image.open(p/lane/f'0-{t}.png').convert('RGB');board.paste(src,(x,y));draw.rectangle((x+box[0],y+box[1],x+box[2],y+box[3]),outline='#ffdc7a',width=3)
 crop=src.crop(tuple(box));sc=min(940/crop.width,235/crop.height);crop=crop.resize((int(crop.width*sc),int(crop.height*sc)),Image.Resampling.NEAREST);board.paste(crop,(x+(W-crop.width)//2,y+618))
board.save(p/'housing-seam-actual-gpu.jpg',quality=94);board.thumbnail((1420,1420));board.save(p/'housing-seam-review.jpg',quality=93)
cw=(box[2]-box[0])*2;ch=(box[3]-box[1])*2
detail=Image.new('RGB',(2*(cw+12)+12,2*(ch+48)+96),(20,29,37));dr=ImageDraw.Draw(detail)
dr.text((15,8),'HOUSING SEAMS | actual WebGPU source-eye crop ×2',font=b,fill='white');dr.text((15,49),'Candidate geometry fixed · exact phase and windows · parent normal only on recesses',font=f,fill='#b4c8d9')
for j,(lane,t,title) in enumerate([('msaa4','phase-stock','01   STOCK / 4× MSAA'),('no-aa','phase-candidate','02   H14 / NO AA'),('msaa4','phase-candidate','03   SAME H14 / 4× MSAA'),('msaa4','parent-blended','04   PARENT NORMAL + 4× MSAA')]):
 x=12+(j%2)*(cw+12);y=100+(j//2)*(ch+48);dr.text((x,y-28),title,font=f,fill='white');im=Image.open(p/lane/f'0-{t}.png').crop(box).resize((cw,ch),Image.Resampling.NEAREST);detail.paste(im,(x,y))
detail.save(p/'housing-seam-detail-actual-gpu.jpg',quality=96)
print(json.dumps(d,indent=2))
