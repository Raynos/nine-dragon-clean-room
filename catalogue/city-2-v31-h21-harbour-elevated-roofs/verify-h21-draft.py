"""Future actual GPU proof for H21, no run in preflight.
RUN contains per-tier per-lens subdirs desktop-south, phone-south, etc, each exact receipt.
Use current source h21-config-draft.json copied to RUN/config.json.
"""
import pathlib,sys,json,hashlib,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import binary_dilation,uniform_filter
p=pathlib.Path(sys.argv[1]);cfg=json.load(open(p/'config.json'));out={}
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def f(n,b=False):return ImageFont.truetype(B if b else F,n)
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def compare(a,b,m):
 d=np.max(abs(a-b),2);off=(d>0)&~m;outside=off&~binary_dilation(m,np.ones((3,3),bool));assert not outside.any() and (not off.any() or d[off].max()<=1)
 return {'targetPixels':int(m.sum()),'changedRGB':int((d>0).sum()),'changedAtLeast8':int((d>=8).sum()),'offMaskRGB':int(off.sum()),'offMaskMaxLSB':int(d[off].max()) if off.any() else 0,'outsideOnePixelAdjacency':int(outside.sum())}
for tier,parts,n,new in [('desktop',7721,4702,1597),('phone',4554,2654,478)]:
 rows=[];first=None
 for q in sorted(p.glob(tier+'-*')):
  if not q.is_dir() or not (q/'shader-capture-receipt.json').exists():continue
  r=json.load(open(q/'shader-capture-receipt.json'));s=r['state'];assert r['status']=='rendered' and not r['events'] and not s['errors'] and s['backend']=='WebGPU' and s['tier']==tier
  g=s['geometry'];assert g['stockInstances']==g['candidateInstances']==parts and g['triangles']==parts*6 and len(g['selectorIndices'])==n and g['selectorIndices']==cfg[tier]['selectedIndices'] and len(g['elevatedSelectorIndices'])==new and g['elevatedSelectorIndices']==cfg[tier]['elevatedSelectedIndices']
  assert len(s['gpuGeometry'])==9 and all(x['available'] and x['exact'] for x in s['gpuGeometry']) and all(x['exactSourceRegister'] and x['exactStockCandidate'] for x in g['attributes'])
  xe=s['context']['crossEngineIdentity'];assert xe['browserIndependentWaterfrontExact'] and xe['browserIndependentPavementExact'] and xe['CPUOriginalPavementChangedBytes']==0 and xe['actualBrowserPavementSHA256']==cfg[tier]['sourcePavementSHA256']
  if first is None:first={k:s[k]for k in ('geometry','gpuGeometry','context')}
  else:assert first=={k:s[k]for k in first}
  lens=q.name[len(tier)+1:];control=any(k in lens for k in ('night','wet','motion'));assert len(r['images'])==(14 if control else 18)
  for a in r['images']:assert sha(q/a['name'])==a['sha256']
  def im(k):return np.asarray(Image.open(q/(lens+'-'+k+'.png')).convert('RGB')).astype(np.int16)
  def mask(k):
   a=im(k);assert set(np.unique(a)).issubset({0,255});return a.max(2)>128
  A=im('stock');H=im('h20');E=im('elevated-only');N=im('candidate');M=mask('elevated-mask');M20=mask('h20-mask');PM=mask('podium-mask')
  assert np.array_equal(A,im('stock-repeat')) and np.array_equal(A,im('alloff')) and np.array_equal(A,im('stock-restored'))
  assert np.array_equal(H,im('h20-repeat')) and np.array_equal(H,im('h21-zero')) and np.array_equal(H,im('h20-restored')) and np.array_equal(N,im('candidate-repeat'))
  assert not (M&M20).any() and not (M&PM).any()
  step=compare(H,N,M);iso=compare(A,E,M);base=compare(A,H,M20);combined=compare(E,N,M20)
  row={'lens':lens,'H21vsH20':step,'H21isolationVsStock':iso,'H20vsStock':base,'H21CombinedVsElevatedOnly':combined,'newMaskDisjointH20AndRetail':True,'stockAndH20AllNoopRepeatRestoreExact':True}
  if not control:
   plant,tower,hip,roof=[mask(x)for x in ('plant-mask','tower-mask','hip-mask','elevated-roof-mask')]
   assert np.array_equal(plant|tower|hip,M) and not ((plant&tower)|(plant&hip)|(tower&hip)).any() and not (roof&~M).any()
   d=np.max(abs(H-N),2);row['classProof']={name:{'actualMaskPixels':int(m.sum()),'changedAtLeast8':int(((d>=8)&m).sum())}for name,m in [('plant_room',plant),('raised_tower',tower),('hip_crown',hip),('new_elevated_roof',roof)]}
   row['significantNewMaskShare']=float(((d>=8)&M).sum()/max(1,M.sum()))
   # Actual source evidence: matched current before/after; slight crop x2, labeled.
   score=uniform_filter(((d>=8)&M).astype(float),size=(180,300),mode='constant');cy,cx=np.unravel_index(score.argmax(),score.shape);x=max(0,min(660,int(cx)-150));y=max(0,min(420,int(cy)-90));box=(x,y,x+300,y+180)
   board=Image.new('RGB',(1984,1160),'#12212a');draw=ImageDraw.Draw(board);draw.text((24,15),f'NINE DRAGON H21 — EXISTING SOURCE ELEVATED ARCHITECTURE | {tier.upper()} {lens.upper()}',font=f(27,True),fill='#eef1e7');draw.text((24,55),'Actual current H20 material baseline vs H21 structural arm; same current source geometry, light/pavement and camera.',font=f(20),fill='#c0d2d3')
   for i,(img,label) in enumerate([(H,'01 H20 CURRENT BASELINE'),(N,'02 H21 ELEVATED STRUCTURAL ARM')]):
    xx=24+984*i;draw.text((xx,95),label,font=f(23,True),fill='#edf5f0');I=Image.fromarray(img.astype('uint8'));board.paste(I,(xx,128));draw.rectangle((xx+x,128+y,xx+x+299,128+y+179),outline='#e4bc73',width=2);draw.text((xx,740),'MATCHED RAW SOURCE CROP ×2',font=f(20,True),fill='#e7d5a9');board.paste(I.crop(box).resize((600,360),Image.Resampling.LANCZOS),(xx,776))
   draw.text((24,1138),f'{int(M.sum()):,} newly eligible visible existing source pixels; {step["changedAtLeast8"]:,} significant · no authored geometry or full-game claim',font=f(18),fill='#b7c8ce')
   dest=p/f'matched-h21-{tier}-{lens}.jpg';board.save(dest,quality=93,subsampling=0,optimize=True);row['photo']=dest.name;row['photoSHA']=sha(dest);row['rawCrop']=list(box)
  rows.append(row)
 assert rows and {'south','cross-day'}.issubset({x['lens']for x in rows})
 out[tier]={'sourceGeometryCount':parts,'elevatedSourceRows':new,'originalGPUBytesMatched':sum(x['bytes']for x in first['gpuGeometry']),'sourceContext':first['context'],'results':rows}
(p/'h21-gpu-validation.json').write_text(json.dumps({'scope':'Actual current native source subset stock, current H20 baseline and independently gated H21 elevated structural candidate; no new buildings/geometry/gameplay/hardware proof.','tiers':out},indent=2)+'\n')
print(json.dumps(out,indent=2))
