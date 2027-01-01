"""H23 independent strict raw/pre-tone/derived actual source native ring geometry replay verifier.
No threshold relaxation, no actual H22 hardware-MSAA hold clearance.
"""
import pathlib,sys,json,gzip,hashlib,numpy as np
from PIL import Image,ImageDraw,ImageFont
P=pathlib.Path(__file__).resolve().parent;name=sys.argv[1];scale=int(sys.argv[2]);D=pathlib.Path(sys.argv[3])
r=json.load(open(P/f'{name}-fixed-source-receipt.json'));cfg=r['scales'][str(scale)];maskFile=P/cfg['allMasksFile'];assert hashlib.sha256(maskFile.read_bytes()).hexdigest()==cfg['allMasksSHA256']
Q=np.load(maskFile);W,H=cfg['rawSize'];dw,dh=cfg['derivedSize'];assert [W,H]==[dw*scale,dh*scale]
rawMask=Q['fixtureInteriorUnion'];derivedMask=Q['derivedFixtureInteriorUnion'];assert rawMask.shape==(H,W)and derivedMask.shape==(dh,dw)
assert hashlib.sha256(rawMask.astype('u1').tobytes()).hexdigest()==cfg['rawFixtureMaskSHA256']
assert hashlib.sha256(derivedMask.astype('u1').tobytes()).hexdigest()==cfg['derivedFixtureMaskSHA256']
assert np.array_equal(derivedMask,rawMask.reshape(dh,scale,dw,scale).all(axis=(1,3)))
tags=['cold-stock','stock-a','stock-b','stock-c','optional-stock-no-depth','optional-stock-depth','candidate-no-depth-a','candidate-no-depth-b','candidate-depth-a','candidate-depth-b','restored-stock-depth','restored-original-a','restored-original-b']
receipt=json.load(open(D/'shader-capture-receipt.json' if(D/'shader-capture-receipt.json').exists()else D/'shader-capture-incremental.json'));s=receipt.get('state',{})
out={'sourcePin':r['sourcePin'],'scope':'Actual frozen H22 current source native group0 ring geometry with fixed single-sample authored viewport. Raw CDP native raster and same-render raw RGBA16F archive independently verified; deterministic linear RGBA box-mean/CPU ACES RGB diagnostic is derived, not native screenshot. Prior H22 hardware-MSAA strict holds unchanged. No gameplay or full game renderer claim.','lens':name,'fixedScale':scale,'rawSize':[W,H],'derivedSize':[dw,dh],'viewOffset':r['viewOffset'],'sourceOwnerCount':r['sourceOwnerCount'],'sourceCurrentCPUProof':cfg,'heldPriorHardwareMSAAUnchanged':True,'actualComplete':False,'strictThisFixedSourcePolicyPass':False,'presentation':'HOLD'}
a={};resolved={};linSha={};derivedSha={};rgbSha={};fixtureHash={};history={};errors=[];cache={}
def digest(x):return hashlib.sha256(x).hexdigest()
def cpu_resolve(raw,width,height,scale):
 x=np.frombuffer(raw,'<f2').astype(np.float64).reshape(height,width,4);assert np.isfinite(x).all()
 assert width%scale==0 and height%scale==0
 # Explicit row-major addition (same exact H22 fixed source resolve).
 h,w=height//scale,width//scale;acc=np.zeros((h,w,4),np.float64)
 for yy in range(scale):
  for xx in range(scale):acc+=x[yy::scale,xx::scale,:]
 y=(acc/(scale*scale)).astype('<f4')
 z=y[:,:,:3].astype(np.float64)*(1.05/.6);R,G,B=z[:,:,0],z[:,:,1],z[:,:,2]
 fit=lambda x:(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081)
 rr=fit(.59719*R+.35458*G+.04823*B);gg=fit(.07600*R+.90834*G+.01566*B);bb=fit(.02840*R+.13383*G+.83777*B)
 t=np.stack([1.60475*rr-.53108*gg-.07367*bb,-.10208*rr+1.10813*gg-.00605*bb,-.00327*rr-.07276*gg+1.07602*bb],2);t=np.clip(t,0,1)
 q=np.where(t<=.0031308,12.92*t,1.055*np.power(t,1/2.4)-.055);rgb=np.floor(np.clip(q,0,1)*255+.5).astype('u1')
 return y,rgb
# Independent raw file, same-render pre-tone readback and CPU display bytes.
imageHashes={x['name']:x['sha256']for x in receipt.get('images',[])}
for t in tags:
 if t not in receipt or not(D/(t+'.png')).exists():continue
 try:
  p=D/(t+'.png');assert digest(p.read_bytes())==imageHashes[p.name];x=np.array(Image.open(p).convert('RGB'),dtype=np.int16);assert x.shape==(H,W,3);a[t]=x
  frame=receipt[t];l=frame['linear'];assert l['format']=='rgba16float'and l['bytes']==H*W*8 and l['rawFixtureInteriorPixels']==int(rawMask.sum())
  z=D/l['rawGzipFile'];assert digest(z.read_bytes())==l['rawGzipSHA256'];raw=gzip.decompress(z.read_bytes());assert len(raw)==H*W*8 and digest(raw)==l['sha256']
  rr=l['resolve'];assert rr['scale']==scale and [rr['displayWidth'],rr['displayHeight']]==[dw,dh] and rr['derivedFixtureInteriorPixels']==int(derivedMask.sum())
  if l['sha256']not in cache:
   y,rgb=cpu_resolve(raw,W,H,scale)
   cache[l['sha256']]=(digest(y.tobytes()),digest(rgb.tobytes()),digest(np.frombuffer(raw,'<u2').reshape(H,W,4)[rawMask].tobytes()),digest(y[derivedMask].tobytes()),digest(rgb[derivedMask].tobytes()),rgb)
  lh,rh,fl,dl,dr,rgb=cache[l['sha256']]
  assert lh==rr['linearSha256'] and rh==rr['rgbSha256'],'independent CPU fixed display byte/hash mismatch'
  assert fl==l['rawFixtureLinearSHA256'] and dl==rr['derivedFixtureLinearSHA256'] and dr==rr['derivedFixtureRGBSHA256'],'original source fixture interior pre-tone/display hash mismatch'
  rb=(D/rr['rgbFile']).read_bytes();assert len(rb)==dw*dh*3 and digest(rb)==rh and rb==rgb.tobytes()
  resolved[t]=rgb.astype(np.int16);linSha[t]=l['sha256'];derivedSha[t]=lh;rgbSha[t]=rh;fixtureHash[t]=(fl,dl,dr)
  Image.fromarray(rgb).save(D/(t+'.derived-box-display.png'))
  history[t]=frame['gpu']
 except Exception as e:errors.append(f'{t}: {type(e).__name__}: {e}')
complete=receipt.get('status')=='rendered'and set(a)==set(tags)==set(resolved)==set(history)and not errors
gpuInitial={x['name']:x for x in s.get('gpuInitialCPUComparison',[])}
gpuAll=bool(gpuInitial) and s.get('backend')=='WebGPU' and s.get('pin')==r['sourcePin'] and s.get('originalSourceDataSHA256')==r['inputRawSourceSHA256'] and s.get('wholeRetired') and s.get('contextRetired') and s.get('fixtureInteriorMaskSHA256')==cfg['rawFixtureMaskSHA256'] and s.get('derivedFixtureInteriorMaskSHA256')==cfg['derivedFixtureMaskSHA256'] and bool(s.get('pipelineSamples'))and all(x==1 for x in s['pipelineSamples'])and s.get('hardwareMSAA')is False and all(x['disagree']==0 for x in gpuInitial.values())and not receipt.get('events')and not s.get('errors')
initialHashes={k:v['sha256']for k,v in gpuInitial.items()}
gctx={k:v for k,v in initialHashes.items()if k.startswith('context/')};gtgt={k:v for k,v in initialHashes.items()if k.startswith('target/')}
gpuAll=bool(gpuAll and gctx and gtgt)
stockTags={t for t in tags if not t.startswith('candidate-')};candidateTags=set(tags)-stockTags;candHashes=[]
for t,frames in history.items():
 h={q['name']:q['sha256']for q in frames};f={q['name']:q for q in frames}
 ok=h.keys()==initialHashes.keys()and all(q['bytesDisagreeWithExpected']==0 and q['changedOutsideTargetRanges']==0 and q['bytes']==gpuInitial[q['name']]['bytes']for q in frames)
 ok=ok and all(h[k]==v and not f[k]['changedVsInitialGPU'] for k,v in gctx.items())
 if t in stockTags:ok=ok and h==initialHashes and all(q['changedVsInitialGPU']==0 for q in frames)
 else:candHashes.append(h);ok=ok and any(h[k]!=v for k,v in gtgt.items())
 ok=ok and bool(receipt[t]['wholeRetired']and receipt[t]['contextRetired'])
 gpuAll=gpuAll and ok
if candHashes:gpuAll=gpuAll and all(candHashes[0]==h for h in candHashes)
else:gpuAll=False
gpuAll=bool(gpuAll and complete)
def metrics(delta):
 return {'pixelsChanged':int((delta!=0).sum()),'atLeast8':int((delta>=8).sum()),'max':int(delta.max(initial=0))}
def compare(u,v,support='owner'):
 if u not in a or v not in a or u not in resolved or v not in resolved:return None
 d=np.max(abs(a[u]-a[v]),2);dd=np.max(abs(resolved[u]-resolved[v]),2)
 M=Q[support+'Support'];MD=Q['derived'+support[0].upper()+support[1:]+'Support']
 out={'nativeRaw':metrics(d),'derivedDisplay':metrics(dd),'nativeOffTarget':metrics(d[~M]),'derivedOffTarget':metrics(dd[~MD]),'nativePreToneExact':linSha[u]==linSha[v],'derivedLinearExact':derivedSha[u]==derivedSha[v],'derivedRGBExact':rgbSha[u]==rgbSha[v],'rawFixturePreToneExact':fixtureHash[u][0]==fixtureHash[v][0],'derivedFixtureLinearExact':fixtureHash[u][1]==fixtureHash[v][1],'derivedFixtureRGBExact':fixtureHash[u][2]==fixtureHash[v][2]}
 for key in ('actualHoleInterior','actualFixtureInterior','nominalInterior','fixtureInteriorUnion'):
  m=Q[key];md=Q['derived'+key[0].upper()+key[1:]]
  out[key]={'rawPixels':int(m.sum()),'rawDifference':metrics(d[m]),'derivedPixels':int(md.sum()),'derivedDifference':metrics(dd[md])}
 return out
controls=[('cold-stock','stock-a'),('stock-a','stock-b'),('stock-a','stock-c'),('stock-a','optional-stock-no-depth'),('stock-a','optional-stock-depth'),('candidate-no-depth-a','candidate-no-depth-b'),('candidate-depth-a','candidate-depth-b'),('stock-a','restored-stock-depth'),('stock-a','restored-original-a'),('stock-a','restored-original-b'),('restored-original-a','restored-original-b')]
C={}
for u,v in controls:
 x=compare(u,v)
 if x is not None:C[u+'__'+v]=x
def exact(x):
 return bool(x and x['nativeRaw']['pixelsChanged']==0 and x['derivedDisplay']['pixelsChanged']==0 and x['nativePreToneExact']and x['derivedLinearExact']and x['derivedRGBExact'])
allControlsExact=all(exact(C.get(u+'__'+v))for u,v in controls)
main=compare('optional-stock-depth','candidate-depth-a');geom=compare('optional-stock-no-depth','candidate-no-depth-a');depth=compare('candidate-no-depth-a','candidate-depth-a','depth')
def noOutside(x):return bool(x and x['nativeOffTarget']['pixelsChanged']==0 and x['derivedOffTarget']['pixelsChanged']==0)
def fixtureExact(x):
 return bool(x and x['fixtureInteriorUnion']['rawDifference']['pixelsChanged']==0 and x['fixtureInteriorUnion']['derivedDifference']['pixelsChanged']==0 and x['rawFixturePreToneExact']and x['derivedFixtureLinearExact']and x['derivedFixtureRGBExact'])
# Retain the existing ring >=100 meaningful threshold at actual native/raw and same base-size derived display.
# No relaxation of existing exact repeat/restore. H22 fixed-policy stronger zero off-target/stock/no-op all channels.
impact=bool(main and main['nativeRaw']['atLeast8']>=100 and main['derivedDisplay']['atLeast8']>=100)
gate=bool(complete and gpuAll and cfg['strictCPUProtectedAndOffTargetZero'] and allControlsExact and impact and all(noOutside(x)and fixtureExact(x)for x in (main,geom,depth)))
out.update({'actualComplete':complete,'errors':errors,'availableFrames':list(a),'missingFrames':[t for t in tags if t not in a],'actualGPUExactStockCandidateAndContextRestored':gpuAll,'initialActualGPUBytes':sum(x['bytes']for x in gpuInitial.values()),'initialContextGPUBytes':sum(x['bytes']for x in gpuInitial.values()if x['name'].startswith('context/')),'actualGPUIntendedChangedBytes':sum(x['changedVsInitialGPU']for x in history.get('candidate-depth-a',[])),'allStrictRawPreToneDerivedControlsExact':allControlsExact,'controls':C,'candidateVsOptionalStockDepth':main,'candidateGeometryNoDepthVsOptionalStock':geom,'physicalDepthOnly':depth,'actualFixtureRGBAndPreToneInteriorsExact':all(fixtureExact(x)for x in(main,geom,depth)),'actualOffTargetRawAndDerivedZero':all(noOutside(x)for x in(main,geom,depth)),'meaningfulImpactThresholdSameH22AtLeast8RGBPixels':100,'meaningfulImpactRawAndDerived':impact,'strictThisFixedSourcePolicyPass':gate,'presentation':'PASS (this fixed single sample policy only)'if gate else'HOLD'})
def board(native=True):
 A=a if native else resolved
 if 'stock-a'not in A or 'candidate-depth-a'not in A:return None
 hh,ww=A['stock-a'].shape[:2];b=Image.new('RGB',(2*(ww+18)+18,hh+148),'#14212a');d=ImageDraw.Draw(b);font='/usr/share/fonts/truetype/dejavu/DejaVuSans';f=ImageFont.truetype(font+'.ttf',19);bf=ImageFont.truetype(font+'-Bold.ttf',26)
 d.text((18,10),f'NINE DRAGON H23 | EXISTING RING SOURCE | '+('FIXED SAMPLE PASS' if gate else 'STRICT HOLD'),font=bf,fill='#edf2ed')
 d.text((18,45),f"{name.upper()} · exact current source authored crop · "+('actual raw native WebGPU single-sample'if native else'derived deterministic linear box display (raw separate)'),font=f,fill='#b2cad0')
 for i,t in enumerate(('stock-a','candidate-depth-a')):
  x=18+i*(ww+18);d.text((x,86),'01 ORIGINAL SOURCE STOCK'if i==0 else'02 EXISTING SOURCE RING GEOMETRY '+('PASS'if gate else'HOLD'),font=f,fill='#e7cd98'if i else '#edf2ed');b.paste(Image.fromarray(A[t].astype('u1')),(x,115))
 d.text((18,hh+120),'Same exact source geometry bank/camera/light; no new skyline. Native source subset, not gameplay. Prior hardware-MSAA hold remains.',font=f,fill='#b2cad0')
 dest=D/(('native-raw'if native else'derived-display')+('-PASS.jpg'if gate else'-HOLD.jpg'));b.save(dest,quality=93,subsampling=0,optimize=True);return {'file':dest.name,'sha256':digest(dest.read_bytes())}
out['boards']=[x for x in (board(True),board(False))if x]
(D/'gpu-validation.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({k:v for k,v in out.items()if k not in ('controls','sourceCurrentCPUProof')},indent=2))
