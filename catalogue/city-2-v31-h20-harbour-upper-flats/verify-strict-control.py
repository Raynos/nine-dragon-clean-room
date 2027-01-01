"""Current stock vs strict ground-only vs recommended upper-flats hold.
Actual source WebGPU subset; no geometry or gameplay claims."""
import pathlib,sys,json,hashlib,numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import binary_dilation,uniform_filter
p=pathlib.Path(sys.argv[1]);cfg=json.load(open(p/'strict-control-config.json'));recfg=json.load(open(p/'source-selection-receipt.json'));F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def f(s,b=False):return ImageFont.truetype(B if b else F,s)
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
out={}
for tier,count,strictN,recN in [('desktop',7721,4569,4702),('phone',4554,2521,2654)]:
 q=p/('strict-'+tier);r=json.load(open(q/'shader-capture-receipt.json'));s=r['state'];rr=json.load(open(p/tier/'shader-capture-receipt.json'));sr=rr['state'];assert r['status']=='rendered' and len(r['images'])==18 and not r['events'] and not s['errors']
 assert s['tier']==tier and s['backend']=='WebGPU' and s['geometry']['stockInstances']==s['geometry']['candidateInstances']==count and s['geometry']['triangles']==count*6
 assert s['geometry']['selectorIndices']==cfg[tier]['selectedIndices'] and len(s['geometry']['selectorIndices'])==strictN
 assert sr['geometry']['selectorIndices']==recfg[tier]['selectedIndices'] and len(sr['geometry']['selectorIndices'])==recN
 assert s['geometry']['attributes']==sr['geometry']['attributes'] and s['gpuGeometry']==sr['gpuGeometry'] and s['context']==sr['context']
 assert s['geometry']['nativeDrawContract']==sr['geometry']['nativeDrawContract'];assert all(x['exact'] and x['available'] for x in s['gpuGeometry'])
 for row in r['images']:assert sha(q/row['name'])==row['sha256']
 def im(folder,lens,k):return np.asarray(Image.open(folder/(lens+'-'+k+'.png')).convert('RGB')).astype(np.int16)
 def mask(folder,lens,k):
  a=im(folder,lens,k);assert set(np.unique(a).tolist())=={0,255};return a.max(2)>128
 rows=[]
 for lens in ['cross-day','cross']:
  A=im(q,lens,'stock');S=im(q,lens,'candidate');R=im(p/tier,lens,'candidate');assert np.array_equal(A,im(p/tier,lens,'stock'))
  assert np.array_equal(A,im(q,lens,'noop')) and np.array_equal(A,im(q,lens,'restored')) and np.array_equal(S,im(q,lens,'candidate-repeat'))
  SM=mask(q,lens,'mask');SRM=mask(q,lens,'roof-mask');RM=mask(p/tier,lens,'mask');PM=mask(q,lens,'podium-mask');FM=mask(q,lens,'upper-flats-mask')
  assert np.array_equal(PM,mask(p/tier,lens,'podium-mask')) and np.array_equal(FM,mask(p/tier,lens,'upper-flats-mask'))
  assert not (SM&FM).any() and not (RM&PM).any() and not (FM&~RM).any() and (SM&PM).any() and not (SRM&~SM).any()
  def compare(a,b,m):
   D=np.max(abs(a-b),2);off=(D>0)&~m;outside=off&~binary_dilation(m,np.ones((3,3),bool));assert not outside.any() and (not off.any() or D[off].max()<=1)
   return {'changedRGB':int((D>0).sum()),'atLeast8':int((D>=8).sum()),'offMaskRGB':int(off.sum()),'offMaskMaxLSB':int(D[off].max()) if off.any() else 0,'outsideAdjacency':int(outside.sum())}
  dS=np.max(abs(A-S),2);dR=np.max(abs(A-R),2)
  row={'lens':lens,'strictSelectedPixels':int(SM.sum()),'recommendedSelectedPixels':int(RM.sum()),'visibleOriginalPodiumPixels':int(PM.sum()),'strictSelectedPodiumPixels':int((PM&SM).sum()),'recommendedSelectedPodiumPixels':0,'visibleOriginalUpperFlatsPixels':int(FM.sum()),'strictSelectedUpperFlatsPixels':0,'recommendedSelectedUpperFlatsPixels':int(FM.sum()),'strictPodiumAtLeast8':int(((dS>=8)&PM).sum()),'recommendedPodiumAtLeast8':int(((dR>=8)&PM).sum()),'strictUpperFlatsAtLeast8':int(((dS>=8)&FM).sum()),'recommendedUpperFlatsAtLeast8':int(((dR>=8)&FM).sum()),'strictVsStock':compare(A,S,SM),'recommendedVsStock':compare(A,R,RM),'strictVsRecommended':compare(S,R,SM|RM),'stockIdenticalCurrentBothPolicies':True,'strictNoopRepeatRestoreExact':True,'partMasksIdenticalBothPolicies':True}
  rows.append(row)
  if lens=='cross-day':
   D=np.max(abs(R-S),2);score=uniform_filter(((D>=8)&(FM|PM)).astype(float),size=(190,320),mode='constant');cy,cx=np.unravel_index(score.argmax(),score.shape);x=max(0,min(960-320,int(cx)-160));y=max(0,min(600-190,int(cy)-95));box=(x,y,x+320,y+190)
   board=Image.new('RGB',(2944,1176),'#111d24');draw=ImageDraw.Draw(board);draw.text((24,16),'NINE DRAGON H20 — STRICT GROUND CONTROL VS UPPER-FLAT / PODIUM HOLD',font=f(37,True),fill='#f2f0e8')
   draw.text((24,66),f'{tier.upper()} SOURCE TIER · 854c5ef · EXACT CURRENT WESTWARD SOURCE EYE · SAME ORIGINAL SOURCE GEOMETRY, LIGHT AND PAVEMENT',font=f(24),fill='#aacbd0')
   titles=['01 ORIGINAL CURRENT STOCK','02 STRICT H19 GROUND-ONLY','03 RECOMMENDED UPPER / HOLD PODIUM']
   for i,(z,title) in enumerate(zip([A,S,R],titles)):
    xx=24+976*i;draw.text((xx,108),title,font=f(23,True),fill='#e0edf1');I=Image.fromarray(z.astype('uint8'));board.paste(I,(xx,145));draw.rectangle((xx+x,145+y,xx+x+319,145+y+189),outline='#d8bb73',width=2);draw.text((xx,757),'MATCHED SOURCE CROP ×2',font=f(20,True),fill='#dec687');board.paste(I.crop(box).resize((640,380),Image.Resampling.LANCZOS),(xx,786))
   draw.text((2000,1165),'',font=f(1))
   # Bottom note in unused right crop-side space; all image pixels source, labels separate.
   draw.text((24+976+654,793),f"Strict: {row['strictSelectedPodiumPixels']:,}\nretail podium px selected\n0 upper-flat px selected",font=f(17),fill='#c5bda9',spacing=5)
   draw.text((24+1952+654,793),f"Hold: 0 podium px selected\n{row['recommendedSelectedUpperFlatsPixels']:,} upper-flat px selected",font=f(17),fill='#d8dbb1',spacing=5)
   path=p/f'matched-strict-vs-upper-{tier}.jpg';board.save(path,quality=93,subsampling=0,optimize=True)
   row['comparisonPhoto']=path.name;row['photoSHA256']=sha(path);row['rawCrop']=list(box)
 out[tier]={'sourceParts':count,'strictEligibleSourceIndices':strictN,'recommendedEligibleSourceIndices':recN,'nativeGPUAttributesExact':True,'retailAndUpperMasksIndependentExact':True,'actualStrictFrames':len(r['images']),'results':rows}
(p/'strict-control-validation.json').write_text(json.dumps({'scope':'Actual exact current source native strict control and recommended upper policy; both use original current pavement, actual native GPU attributes and current source cameras; no new geometry or gameplay.', 'tiers':out},indent=2)+'\n');print(json.dumps(out,indent=2))
