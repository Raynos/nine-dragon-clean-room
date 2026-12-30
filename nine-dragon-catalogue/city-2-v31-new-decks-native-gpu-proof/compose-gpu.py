from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,pathlib
p=pathlib.Path(__file__).parent
files=['stock-native-shader.png','stock-repeat-native-shader.png','candidate-native-shader.png','candidate-repeat-native-shader.png','stock-restored-native-shader.png']
a,b,c,d,e=[np.array(Image.open(p/x).convert('RGB')) for x in files];assert a.shape==b.shape==c.shape==d.shape==e.shape
assert np.array_equal(a,b) and np.array_equal(c,d) and np.array_equal(a,e)
z=np.abs(a.astype('int16')-c);mask=np.any(z>0,axis=-1);hi8=z.max(-1)>=8;y,x=np.nonzero(mask);rc=json.load(open(p/'shader-capture-receipt.json'))
assert rc['status']=='rendered' and rc['state']['backend']=='WebGPU' and rc['state']['wholeTickReturned'] is True and not rc['events']
hist=rc['restoredState']['gpuHistory'];actual_candidates=[f for f in hist if f['mode']=='candidate'];actual_restore=hist[-1];assert actual_restore['mode']=='stock'
def sum_field(f,k):return sum(b[k] for b in f['buffers'])
assert all(sum_field(f,'bytesDisagreeWithExpected')==0 and sum_field(f,'changedOutsideTargetRanges')==0 for f in hist)
assert sum_field(actual_restore,'changedVsInitialGPU')==0
changed=sum_field(actual_candidates[0],'changedVsInitialGPU');assert changed>0 and all(sum_field(f,'changedVsInitialGPU')==changed for f in actual_candidates)
r={'sourcePin':rc['state']['pin'],'softwareBackend':rc['state']['backend'],'pixels':[a.shape[1],a.shape[0]],'stockRepeatPixelsChanged':0,'candidateRepeatPixelsChanged':0,'restoredStockPixelsChanged':0,'candidateAnyRGBChanged':int(mask.sum()),'candidateRGB8Changed':int(hi8.sum()),'candidateDiffBoundingRect':[int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)],'actualWholeRetiredBytes':sum(f['byteLength'] for f in rc['state']['cpuBeforeRetire']),'actualGPUChangedBytes':changed,'actualGPUBytesOutsideCandidateRangesChanged':0,'actualGPUExpectedMismatchBytes':0,'restoredGPUBytesChanged':0,'candidateSourceOwners':41,'candidateSourceCells':2,'sourceGeometryCells':len(rc['state']['cells']),'scope':'Actual current native Whole GPU retirement, direct GPU buffer re-add/readback & source cityWalls core screenshot. Selected exact source cells, simplified lighting and no district dressing or gameplay.'}
(p/'pixel-and-gpu-validation.json').write_text(json.dumps(r,indent=2)+'\n')
# select two non-overlapping strongest 220x100 actual pixel regions, for honest crops
def cropmax(m,w=260,h=130): 
 s=np.pad(m.astype(np.int64),((1,0),(1,0))).cumsum(0).cumsum(1)
 ss=s[h:,w:]-s[:-h,w:]-s[h:,:-w]+s[:-h,:-w];yy,xx=np.unravel_index(np.argmax(ss),ss.shape);return int(xx),int(yy),int(xx+w),int(yy+h)
box=cropmax(hi8)
W,H=1980,1180;im=Image.new('RGB',(W,H),'#111921');d0=ImageDraw.Draw(im)
def font(sz,b=False):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',sz)
d0.text((28,18),'H13 NEW DECK MODELS  •  REAL NATIVE SOFTWARE WEBGPU',font=font(38,True),fill='#f2e9dc')
d0.text((28,70),'31efbef  |  actual native Whole GPU retirement and byte-exact re-add  |  41 existing group 894 opaque deck fits',font=font(24),fill='#b8d3df')
d0.text((28,109),'Actual source cityWalls core, selected stock native FAR cells, simplified lighting. Not complete game / district dressing.',font=font(23),fill='#ecc98f')
for i,arr in enumerate([a,c]):
 xx=28+i*976;d0.text((xx,152),['01  STOCK NATIVE FAR MESH','02  H13 SOURCE-FIT DECK / FASCIA / SOFFIT MODELS'][i],font=font(25,True),fill='#e8e8e3')
 im.paste(Image.fromarray(arr),(xx,191))
 d0.text((xx,801),'Strongest changed region: actual 960×600 source capture crop (enlarged)',font=font(20),fill='#bdd9e4')
 crop=Image.fromarray(arr).crop(box);im.paste(crop.resize((520,260),Image.Resampling.NEAREST),(xx,836))
d0.text((28,1107),f'Actual GPU reads: {changed:,} candidate bytes changed, 0 unexpected.  {int(mask.sum()):,} visible RGB differences.',font=font(23,True),fill='#eee3d1')
d0.text((28,1143),'Stock and candidate repeated frames, restored stock frame and restored GPU bytes all exact.',font=font(22),fill='#bdd9e4')
im.save(p/'matched-h13-platforms-native-gpu.jpg',quality=94)
print(json.dumps(r,indent=2))
