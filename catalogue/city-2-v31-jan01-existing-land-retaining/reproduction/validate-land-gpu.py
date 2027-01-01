from pathlib import Path
import numpy as np
from PIL import Image
import hashlib,json,sys
p=Path(sys.argv[1]);out=p/'actual-land-validation.json'
rec=json.loads((p/'shader-capture-receipt.json').read_text());images={x['name']:x for x in rec.get('images',[])}
def frame(n):
 f=p/(n+'.png');b=f.read_bytes();assert hashlib.sha256(b).hexdigest()==images[f.name]['sha256'];return np.asarray(Image.open(f).convert('RGB')).astype(np.int16)
def rgb(n):
 f=p/(n+'.resolved.rgb');b=f.read_bytes();q=rec[n]['linear']['resolve'];assert hashlib.sha256(b).hexdigest()==q['rgbSha256'];return np.frombuffer(b,dtype=np.uint8).reshape(q['displayHeight'],q['displayWidth'],3).astype(np.int16)
def diff(a,b):
 d=np.abs(a-b).max(axis=2);return {'changed':int((d>0).sum()),'significant8':int((d>=8).sum()),'peak':int(d.max())}
def same(a,b):
 return diff(frame(a),frame(b)),diff(rgb(a),rgb(b)), rec[a]['linear']['sha256']==rec[b]['linear']['sha256'],rec[a]['linear']['resolve']['linearSha256']==rec[b]['linear']['resolve']['linearSha256']
stock='stock-a'
raw0=frame(stock);res0=rgb(stock);g=frame('guard-a');eligible=(g[:,:,1]>=248)&(g[:,:,1]>g[:,:,0]+15)&(g[:,:,1]>g[:,:,2]+40);protected=(g[:,:,0]>=250)&(g[:,:,2]>=250)&(g[:,:,1]>=160)&(g[:,:,1]<=180);assert eligible.any() and protected.any()
scale=rec['state']['fixedScale'];eh,ew=res0.shape[:2];support=eligible.reshape(eh,scale,ew,scale).any(axis=(1,3));prsupport=protected.reshape(eh,scale,ew,scale).all(axis=(1,3))
controls={};
for n in ['stock-b','retaining-noop','restored-a','restored-b']:controls[n]=same(stock,n)
controls['guard-b']=same('guard-a','guard-b')
variantNames=[n for n in ['retaining-a','retaining-b'] if n+'.png' in images]
for n in variantNames:controls[n+'-repeat']=same(n,n+'-repeat')
controlPass=all(not a['changed'] and not b['changed'] and c and d for a,b,c,d in controls.values())
actualHashes=rec['state']['gpuInitial'];cpuHashes=rec['state']['cpuInitial'];gpuExact=actualHashes==cpuHashes and all(rec[n]['actual']==actualHashes for n in images if False) # names include png; below exact modes:
gpuExact=actualHashes==cpuHashes and all(rec[n]['actual']==actualHashes and rec[n]['retired'] for n in [x[:-4] for x in images])
variants={}
for n in variantNames:
 a=frame(n);b=rgb(n);dr=np.abs(a-raw0).max(axis=2);dd=np.abs(b-res0).max(axis=2)
 variants[n]={'raw':diff(a,raw0),'derived':diff(b,res0),'rawOutsideEligibleChanged':int(((dr>0)&~eligible).sum()),'rawOutsideEligibleSignificant':int(((dr>=8)&~eligible).sum()),'rawProtectedChanged':int(((dr>0)&protected).sum()),'derivedOutsideEligibleSupportChanged':int(((dd>0)&~support).sum()),'derivedOutsideEligibleSupportSignificant':int(((dd>=8)&~support).sum()),'derivedProtectedChanged':int(((dd>0)&prsupport).sum())}
 variants[n]['strictPass']=bool(controlPass and gpuExact and variants[n]['rawOutsideEligibleChanged']==0 and variants[n]['rawProtectedChanged']==0 and variants[n]['derivedOutsideEligibleSupportChanged']==0 and variants[n]['derivedProtectedChanged']==0 and variants[n]['raw']['significant8']>=1000)
result={'scope':'Actual source-native current Whole/Joined render subset at unchanged authored camera, simplified lights, not game integration. Fixed single-sample 1280×800 raw output, same frame RGBA16F, deterministic derived 640×400. Independent guard raster is exact source shader predicates on identical geometry, bright green eligible, magenta original protected, blue outside selected source steep terrain. All raw diff outside exact eligible guard must be zero; derived may only differ where >=1 source sample belongs to eligible. Geometry/source bank bytes bit-exact every frame. No tolerance relaxation.','runtimeStatus':rec['status'],'sourcePin':rec['state']['pin'],'lens':rec['state']['lens'],'actualFrames':len(images),'guardEligibleRaw':int(eligible.sum()),'guardProtectedRaw':int(protected.sum()),'derivedEligibleSupport':int(support.sum()),'derivedAllProtected':int(prsupport.sum()),'stockControlPass':controlPass,'controls':controls,'gpuOriginalAndTagExact':gpuExact,'gpuBytes':sum(x['bytes'] for x in actualHashes.values()),'gpuOriginalBytes':sum(x['bytes'] for n,x in actualHashes.items() if 'retainingLand' not in n),'pipelineSamples':sorted(set(rec['state']['pipelineSamples'])),'variants':variants}
out.write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
