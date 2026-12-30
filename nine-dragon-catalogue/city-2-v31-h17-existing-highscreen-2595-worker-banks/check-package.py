"""Final H17 package validation. Parse real model bytes, exact receipts and current camera output."""
import gzip,hashlib,json,sys
from pathlib import Path
from PIL import Image
p=Path(sys.argv[1] if len(sys.argv)>1 else '.')
fit=json.load(open(p/'fit-receipt.json'))
cov=json.load(open(p/'coverage-receipt.json'))
rep=json.load(open(p/'whole-owner-independent-validation.json'))
reg=json.load(open(p/'current-register-guard-receipt.json'))
rank=json.load(open(p/'current-rank-join-receipt.json'))
assert cov['exactSourceMeshHashRejoins']==25 and cov['actualMappedOwners']<=25
assert rank['currentExactResidualNativeMatches']==25 and rank['priorSelectedOrHeld']==0
assert reg['exactClosedAddressGuards']==1657 and reg['previouslyInGuardSet']==0
assert rep['validatedActualWholeOwnerGLBs']==len(rep['models'])==len(list(p.glob('*.glb')))
assert len(rep['models'])>=1
for m in rep['models']:
 b=(p/m['file']).read_bytes()
 assert hashlib.sha256(b).hexdigest()==m['fileSHA256'] and m['closedManifold'] and m['Euler']==2 and m['stockTopBottomTrianglesExact']==4
assert fit['source']['source']=='d00d9d57cf9b2e4a14218855803c5b120889d070'
rows=[]
for n in ['still-pool','low-bridge','dive-9000ms','tea-hill','wide-3000ms','carp-on-cables','own-window','wide-6000ms']:
 r=json.load(open(p/(n+'-receipt.json')))
 assert r['guardGeometryMismatches']==r['guardLampMismatches']==r['guardRGBSubstantialChanged']==r['offTargetNativePositionMismatches']==r['offTargetRGBMismatches']==0
 assert r['guardRGBBitExact']==r['exactGuardScreenPixels']
 rows.append({'camera':r['source'],'significantPixels':r['fullFrameSignificantChangePixels'],'inwardGeometryPixels':r['recessGeomPixels'],'protectedPixels':r['exactGuardScreenPixels'],'offTargetPixels':r['offTargetNativePositionAndRGBBitExactPixels']})
for n in ['isolated-2595-receipt.json','isolated-2647-receipt.json']:
 r=json.load(open(p/n));assert r['guardChanged']==r['offTargetNativePositionMismatches']==r['offTargetRGBMismatches']==0
 rows.append({'camera':r['source'],'significantPixels':r['changedPixels'],'inwardGeometryPixels':r['geometryPixels'],'protectedPixels':r['protectedPixelCount'],'offTargetPixels':r['offTargetNativePositionAndRGBBitExactPixels']})
for f in p.glob('*.jpg'):
 with Image.open(f) as i:i.verify()
for f in p.glob('*.json.gz'):
 with gzip.open(f) as a:json.load(a)
mfiles={str(f.relative_to(p)):{'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'bytes':f.stat().st_size} for f in sorted(p.iterdir()) if f.is_file() and f.name!='package-manifest.json'}
rec={'files':mfiles,'fileCountExcludingManifest':len(mfiles),'bytesExcludingManifest':sum(r['bytes'] for r in mfiles.values()),'cameraReceipts':rows,'scope':'Exact published bytes/GLBs, source guards and ten final CPU lens receipts checked. No live gameplay claim.'}
(p/'package-manifest.json').write_text(json.dumps(rec,indent=2)+'\n')
print(json.dumps({'fileCount':len(mfiles)+1,'cameraReceipts':rows},indent=2))
