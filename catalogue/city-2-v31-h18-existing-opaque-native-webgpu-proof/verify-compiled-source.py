"""Independently rejoin every Vite-compiled tracked source module to current Git bytes."""
from pathlib import Path
import json,sys,subprocess,gzip,hashlib
P=Path(sys.argv[1]);W=Path(sys.argv[2]);source=Path(sys.argv[3]);cpu=Path(sys.argv[4]);pin='deeb975c680333613f30cfe6c0f2aa09d0b401b5'
assert subprocess.check_output(['git','-C',str(source),'rev-parse','HEAD'],text=True).strip()==pin
actual_modules=json.load(open(W/'dist/source-modules.json'));prior=json.load(open(P/'source-preflight.json'));previous={r['path']:r for r in prior['rows']}
assert set(actual_modules)==set(previous) and len(actual_modules)==37
rows=[]
for n in actual_modules:
 b=(W/'source'/n).read_bytes();hash=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest();gitblob=subprocess.check_output(['git','-C',str(source),'rev-parse',pin+':'+n],text=True).strip();assert hash==gitblob==previous[n]['currentGit'];rows.append({'path':n,'currentGit':gitblob,'compiledActualBlob':hash,'priorH16Git':previous[n]['priorH16Git'],'allExact':True})
assets=[]
for n in ['src/look/letters/kai.woff2','src/look/letters/song.woff2','src/look/letters/LICENSES.txt']:
 b=(W/'source'/n).read_bytes();sha=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest();gitblob=subprocess.check_output(['git','-C',str(source),'rev-parse',pin+':'+n],text=True).strip();assert sha==gitblob
 if n.endswith('.woff2'):
  found=[x for x in (W/'dist/assets').glob(Path(n).stem+'-*.woff2')];assert len(found)==1 and found[0].read_bytes()==b;outname=found[0].name
 else:outname=None
 assets.append(dict(path=n,currentGit=gitblob,exactSourceBytes=True,compiledAsset=outname))
ref=(cpu/'whole-preview-data.json.gz').read_bytes();packed=(W/'dist/whole-preview-data.json.gz').read_bytes();assert packed==ref
r=json.load(open(cpu/'whole-preview-data-receipt.json'));raw=gzip.decompress(packed);assert hashlib.sha256(raw).hexdigest()==r['dataSHA256'];d=json.loads(raw);assert d['nativeInfo']['source']==pin and d['accepted']==14 and len(d['held'])==0 and len(d['rows'])==8 and sum(x['changed'] for x in d['rows'])==3
for key in ['camera','inspection']:assert d[key]==r[key]
three=json.load(open(W/'node_modules/three/package.json'));v=json.load(open(W/'node_modules/vite/package.json'))
receipt={'currentSourcePin':pin,'compiledSourceMode':'Byte-for-byte exact current source Git mirror. No source transforms. Actual Vite-compiled module set exact; actual compiled font binary assets match current source bytes. No GPU frame produced at this step.','compiledTrackedModules':len(rows),'matchedCurrentModules':len(rows),'actualRows':rows,'assetRows':assets,'previewPackedSHA256':hashlib.sha256(packed).hexdigest(),'previewJSONSHA256':r['dataSHA256'],'previewOwners':d['accepted'],'previewCells':len(d['rows']),'previewTargetCells':[x['id'] for x in d['rows'] if x['changed']],'camera':d['camera'],'inspection':d['inspection'],'threeVersion':three['version'],'viteVersion':v['version'],'distAssetHashes':{str(p.relative_to(W/'dist')):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((W/'dist').rglob('*')) if p.is_file()}}
(P/'compiled-source-module-revalidation.json').write_text(json.dumps(receipt,indent=2)+'\n');print({k:v for k,v in receipt.items() if k not in ('actualRows','assetRows','distAssetHashes','camera','inspection')})
