"""Public package smoke test: independent final model/guard/camera receipts and exact published payload hashes."""
import json,gzip,hashlib,sys
from pathlib import Path
from PIL import Image
p=Path(sys.argv[1] if len(sys.argv)>1 else '.');fit=json.load(open(p/'fit-receipt.json'));cov=json.load(open(p/'coverage-receipt.json'));rep=json.load(open(p/'whole-owner-independent-validation.json'));reg=json.load(open(p/'current-register-guard-receipt.json'))
assert cov['exactSourceMeshHashRejoins']==48 and cov['actualMappedOwners']==45 and cov['geometryOwners']==39
assert rep['validatedActualWholeOwnerGLBs']==10 and rep['triangles']==1496
assert reg['exactClosedAddressGuards']==669 and reg['previouslyInGuardSet']==0
assert fit['retainedGeometryFaces']==65 and fit['screenGeometryHolds']==20 and fit['retainedPockets']==307
assert fit['addedOutwardTriangles']==7248
for m in rep['models']:
 b=(p/m['file']).read_bytes();assert hashlib.sha256(b).hexdigest()==m['fileSHA256'];assert m['closedManifold'] and m['Euler']==2
assert len(list(p.glob('*.glb')))==10
rows=[]
for n in ['whole-city','tea-hill','masks']:
 r=json.load(open(p/(n+'-receipt.json')))
 assert r['guardGeometryMismatches']==r['guardLampMismatches']==r['guardRGBSubstantialChanged']==r['offTargetNativePositionMismatches']==r['offTargetRGBMismatches']==0
 assert r['guardRGBBitExact']==r['exactGuardScreenPixels']
 rows.append({'camera':r['source'],'significantPixels':r['fullFrameSignificantChangePixels'],'inwardGeometryPixels':r['recessGeomPixels'],'protectedPixels':r['exactGuardScreenPixels'],'offTargetPixels':r['offTargetNativePositionAndRGBBitExactPixels']})
for n in ['isolated-5052-receipt.json','isolated-zoom-5052-receipt.json']:
 r=json.load(open(p/n));assert r['guardChanged']==r['offTargetNativePositionMismatches']==r['offTargetRGBMismatches']==0
 rows.append({'camera':r['source'],'significantPixels':r['changedPixels'],'inwardGeometryPixels':r['geometryPixels'],'protectedPixels':r['protectedPixelCount'],'offTargetPixels':r['offTargetNativePositionAndRGBBitExactPixels']})
for f in p.glob('*.jpg'):
 with Image.open(f) as i:i.verify()
for f in p.glob('*.json.gz'):
 with gzip.open(f) as a:json.load(a)
mfiles={str(f.relative_to(p)):{'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'bytes':f.stat().st_size} for f in sorted(p.iterdir()) if f.is_file() and f.name!='package-manifest.json'}
rec={'files':mfiles,'fileCountExcludingManifest':len(mfiles),'bytesExcludingManifest':sum(r['bytes'] for r in mfiles.values()),'cameraReceipts':rows,'scope':'Exact published file, model, source, guard and all five final matched CPU lens receipts checked. No live gameplay claim.'}
(p/'package-manifest.json').write_text(json.dumps(rec,indent=2)+'\n');print(json.dumps({'fileCount':len(mfiles)+1,'cameraReceipts':rows},indent=2))
