import pathlib,sys,json,hashlib,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import binary_dilation,uniform_filter
p=pathlib.Path(sys.argv[1]);cfg=json.load(open(p/'source-selection-receipt.json'));sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest();F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def f(s,b=False):return ImageFont.truetype(B if b else F,s)
results={};boards=[]
lenses=['above','south','above-motion','south-night','above-wet','cross-day','cross']
labels={'above':'ABOVE · ORIGINAL DAY SOURCE EYE','south':'SOUTH · ORIGINAL NOON SOURCE EYE','above-motion':'ABOVE · +0.004 RAD CAMERA YAW','south-night':'SOUTH · 22:00 FIXED NIGHT CONTROL','above-wet':'ABOVE · EXACT SOURCE WET TINT 1.25','cross-day':'CROSS · ORIGINAL WESTWARD SOURCE EYE, 14:00 DRY CONTROL','cross':'CROSS · ORIGINAL WESTWARD SOURCE EYE, 18:30 WET 0.85'}
for tier,count,select in [('desktop',7721,4702),('phone',4554,2654)]:
 q=p/tier;r=json.load(open(q/'shader-capture-receipt.json'));s=r['state'];assert r['status']=='rendered' and len(r['images'])==59 and not r['events'] and not s['errors'],(tier,r['status'],len(r['images']),r['events'],s['errors'])
 assert s['tier']==tier and s['backend']=='WebGPU' and s['geometry']['stockInstances']==s['geometry']['candidateInstances']==count and s['geometry']['triangles']==count*6
 assert len(s['geometry']['selectorIndices'])==select and s['geometry']['selectorIndices']==cfg[tier]['selectedIndices'] and len(s['gpuGeometry'])==9
 assert all(a['exactStockCandidate'] and a['exactSourceRegister'] for a in s['geometry']['attributes']) and all(a['available'] and a['exact'] for a in s['gpuGeometry'])
 assert s['context']['sourcePavementSharedInBothModes'] is True
 xe=s['context']['crossEngineIdentity'];assert xe['browserIndependentWaterfrontExact'] and xe['browserIndependentPavementExact'] and xe['nativeCPUPavementSHA256']==cfg[tier]['sourcePavementSHA256'] and xe['nativeCPUPreciseWaterfrontHash']==cfg[tier]['sourceWaterfrontPreciseLotHash'] and xe['actualBrowserPavementSHA256']==s['context']['sourcePavementSHA256'] and xe['actualBrowserPreciseWaterfrontHash']==s['context']['authoritativeLotHash']
 # Browser uses original stock map generated twice independently from stock code,
 # not a substituted texture. Any CPU-vs-browser byte delta is explicitly recorded;
 # require exact pavement fixture across engines for this source proof.
 assert xe['CPUOriginalPavementChangedBytes']==0,xe
 for imr in r['images']:assert sha(q/imr['name'])==imr['sha256']
 extra=0
 def im(id,k):return np.asarray(Image.open(q/(id+'-'+k+'.png')).convert('RGB')).astype(np.int16)
 def mask(id,k):
  a=im(id,k);assert set(np.unique(a).tolist())=={0,255};return a.max(2)>128
 def compare(a,b,m):
  D=np.abs(a-b).max(2);off=(D>0)&~m;out1=off&~binary_dilation(m,structure=np.ones((3,3),bool))
  result={'targetMaskPixels':int(m.sum()),'changedRGBPixels':int((D>0).sum()),'changedAtLeast8':int((D>=8).sum()),'offMaskAnyRGB':int(off.sum()),'offMaskMaxRGB':int(D[off].max()) if off.any() else 0,'outsideOnePixelAdjacencyAnyRGB':int(out1.sum()),'offMaskAtLeast8':int(((D>=8)&~m).sum())}
  assert not out1.any() and (not off.any() or D[off].max()<=1),result
  return result
 stats=[]
 for lens in lenses:
  A=im(lens,'stock');Both=im(lens,'candidate');M=mask(lens,'mask');RM=mask(lens,'roof-mask');assert not (RM&~M).any()
  assert np.array_equal(A,im(lens,'noop')) and np.array_equal(A,im(lens,'restored')) and np.array_equal(Both,im(lens,'candidate-repeat'))
  row={'lens':lens,'stockNoopRepeatRestoreExact':True,'combinedVsStock':compare(A,Both,M),'actualRoofMaskPixels':int(RM.sum())}
  if lens.startswith('cross'):
   PM=mask(lens,'podium-mask');FM=mask(lens,'upper-flats-mask')
   assert not (PM&M).any(),'new retail podium leaked into recommended source selector mask'
   assert not (FM&~M).any(),'source upper FLATS visible mask not contained by exact selected owner mask'
   D=np.max(np.abs(A-Both),2);outside=PM & (D>0) & ~binary_dilation(M,structure=np.ones((3,3),bool))
   assert not outside.any() and not ((D>=8)&PM).any(),'new original podium pixels changed beyond bounded grade neighbor'
   row.update(heldOriginalPodiumMaskPixels=int(PM.sum()),selectedOriginalUpperFlatsMaskPixels=int(FM.sum()),podiumAtLeast8Changes=0,podiumBeyondAdjacency=0)
  if lens in ('above','south'):
   Macro=im(lens,'macro-only');Roof=im(lens,'roof-only');assert np.array_equal(A,im(lens,'stock-repeat'))
   row.update(macroVsStock=compare(A,Macro,M),roofVsStock=compare(A,Roof,RM),combinedVsMacroOnly=compare(Macro,Both,RM),combinedVsRoofOnly=compare(Roof,Both,M))
  stats.append(row)
  # Unaltered matched source full frames and a crop showing existing roofs and façades.
  if (tier=='desktop' and lens in ('above','south','south-night','above-wet','cross-day','cross')) or (tier=='phone' and lens=='above'):
   c=row['combinedVsStock'];Y=np.where(M)[0];Y0=max(0,min(int(np.quantile(Y,.08))-8,350));Y1=600;H=766+Y1-Y0+74
   board=Image.new('RGB',(1984,H),'#141d23');draw=ImageDraw.Draw(board);draw.text((24,16),f'NINE DRAGON H20 — CURRENT SOURCE UPPER FLATS / PODIUM HOLD | {tier.upper()} TIER',font=f(32,True),fill='#e8f0f1')
   draw.text((24,58),f'{labels[lens]} · FULL-TIER MACRO FAÇADE + COHERENT ROOF FINISH',font=f(21),fill='#acc4cd')
   for i,img in enumerate([A,Both]):
    x=24+984*i;draw.text((x,96),'01 CURRENT ORIGINAL STOCK' if i==0 else '02 FULL-TIER MATERIAL CANDIDATE',font=f(24,True),fill='#edf2ed')
    I=Image.fromarray(img.astype(np.uint8));board.paste(I,(x,128));draw.rectangle((x,Y0+128,x+959,727),outline='#d9bf82',width=2)
    draw.text((x,738),'MATCHED EXACT SOURCE CITY STRIP',font=f(20,True),fill='#dbc992');board.paste(I.crop((0,Y0,960,Y1)),(x,766))
   draw.text((24,H-63),f"{select:,} existing eligible lot IDs · {c['changedRGBPixels']:,} changed RGB pixels ({c['changedAtLeast8']:,} ≥8) · {count:,} native parts unchanged",font=f(23,True),fill='#e4ca94')
   draw.text((24,H-32),'Actual source 854c5ef WebGPU subset · current pavement/terrain/harbour/dome · fixed grade, no playable foreground/clouds/hardware claim.',font=f(18),fill='#aac3ca')
   dest=p/f'matched-{tier}-{lens}.jpg';board.save(dest,quality=93,subsampling=0,optimize=True);boards.append({'file':dest.name,'sha256':sha(dest),'actualSourceCrop':[0,Y0,960,600]})
 results[tier]={'sourceInstances':count,'stockTriangles':count*6,'selectedExactSourceOwnerCount':select,'selectedExactUpperFlatsCount':sum(x['part']==-.625 for x in cfg[tier]['selectedRows']),'selectedGroundNonPodiumCount':sum(x['part']!=-.625 for x in cfg[tier]['selectedRows']),'selectedRetailPodiumCount':sum(x['part']==-.25 for x in cfg[tier]['selectedRows']),'nativeGeometryBytesMatchedActualGPU':sum(a['bytes'] for a in s['gpuGeometry']),'nativeCPUStockAndCandidateSourceAttributes':s['geometry']['attributes'],'actualGPUAttributeParity':s['gpuGeometry'],'selectorCPUAuditBytesNotShaderVertexBuffer':s['geometry']['selectorBytes'],'nativeContext':s['context'],'results':stats,'actualFrames':len(r['images'])+extra}
(p/'combined-validation.json').write_text(json.dumps({'scope':'Current actual source desktop and independent phone native opposite-bank draw plus original current pavement/terrain/harbour/dome, fixed grade; source-aware eligible original ground plus FLATS upper policy holding all PODIUM. Actual GPU whole and roof-only masks. Two original matched day source eyes plus previously untested original westward cross daylight control and exact recorded dusk/wet, motion/night/wet controls. No new geometry/model, full gameplay or hardware performance claim. Off-mask only immediate 1-LSB grade neighbor permitted; any larger or farther rejects.','results':results,'boards':boards},indent=2)+'\n')
print(json.dumps({k:v['results'] for k,v in results.items()},indent=2))
