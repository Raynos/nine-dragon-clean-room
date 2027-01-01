from pathlib import Path
import json,sys,subprocess,gzip,hashlib
G=Path(sys.argv[1]);P=Path(sys.argv[2]);source=Path('/tmp/nd2-h19-main');pin='76438c94347052e73e1384f053cf29a1f3a42646'
assert subprocess.check_output(['git','-C',str(source),'rev-parse','HEAD'],text=True).strip()==pin
pre=json.load(open(G/'source-preflight.json'));sourceRows={r['path']:r for r in pre['rows']};modules=json.load(open(G/'dist/source-modules.json'));assert len(modules)==37
rows=[]
for name in sorted(sourceRows):
 b=(G/'source'/name).read_bytes();h=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest();want=subprocess.check_output(['git','-C',str(source),'rev-parse',pin+':'+name],text=True).strip();assert h==want==sourceRows[name]['blob'];a=None
 if name.endswith('.woff2'):
  assets=list((G/'dist/assets').glob(Path(name).stem+'-*.woff2'));assert len(assets)==1 and assets[0].read_bytes()==b;a=assets[0].name
 rows.append({'path':name,'currentGit':want,'mirrorBlob':h,'actualCompiledModule':name in modules,'actualBundledAsset':a})
assert sum(r['actualCompiledModule'] for r in rows)==37
sets=[]
for key,filename in [('archive','whole-preview-data.json.gz'),('city','whole-preview-city-2668.json.gz'),('harbour','whole-preview-harbour-2619.json.gz')]:
 file=P/filename
 if not file.exists():continue
 data=file.read_bytes();assert (G/'dist'/filename).read_bytes()==data
 r=json.load(open(P/(filename.removesuffix('.json.gz')+'-receipt.json')));raw=gzip.decompress(data);assert hashlib.sha256(raw).hexdigest()==r['dataSHA256'];d=json.loads(raw);assert d['nativeInfo']['source']==pin
 sets.append({'mode':key,'previewPackedSHA256':hashlib.sha256(data).hexdigest(),'previewJSONSHA256':r['dataSHA256'],'previewOwners':d['accepted'],'previewCells':len(d['rows']),'previewTargetCells':[q['id'] for q in d['rows'] if q['changed']],'camera':d['camera'],'inspection':d['inspection'],'held':d['held']})
three=json.load(open(G/'node_modules/three/package.json'));vite=json.load(open(G/'node_modules/vite/package.json'))
receipt={'currentSourcePin':pin,'compiledTrackedModules':37,'matchedCurrentModules':37,'matchedTrackedAssets':3,'actualRows':rows,'threeVersion':three['version'],'viteVersion':vite['version'],'sets':sets,'distAssetHashes':{str(p.relative_to(G/'dist')):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((G/'dist').rglob('*')) if p.is_file()},'scope':'Exact current source Vite compile and exact frozen native data copies. No GPU/Chrome or gameplay proof.'}
(G/'prepared-compile-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
for d in sets:
 (G/('compiled-source-module-revalidation-'+d['mode']+'.json')).write_text(json.dumps({**receipt,**d},indent=2)+'\n')
print('compiled current source',receipt['compiledTrackedModules'],'sets',[(x['mode'],x['previewOwners'],x['previewCells']) for x in sets])
