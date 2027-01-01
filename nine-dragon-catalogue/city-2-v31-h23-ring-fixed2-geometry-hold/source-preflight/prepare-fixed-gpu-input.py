import pathlib,sys,json,hashlib,gzip,shutil,subprocess
P,F,D,MAIN=map(pathlib.Path,sys.argv[1:5]);name=sys.argv[5];scale=int(sys.argv[6]);r=json.load(open(P/f'{name}-fixed-source-receipt.json'));q=r['scales'][str(scale)];assert q['strictCPUProtectedAndOffTargetZero']
pin=r['sourcePin'];assert subprocess.check_output(['git','-C',str(MAIN),'rev-parse','HEAD'],text=True).strip()==pin,'Current source pin changed; do not run stale frozen source'
closure=json.load(open(F/'source-dependency-closure.json'));assert closure['sourcePin']==pin
tree={x.split('\t',1)[1]:x.split('\t',1)[0].split()[-1]for x in subprocess.check_output(['git','-C',str(MAIN),'ls-tree','-r',pin],text=True).splitlines()}
assert all(tree.get(p)==h for p,h in closure['paths'].items()),'Current original source dependency closure drift'
S=F/'replay-inputs'/name;src=S/'whole-preview-data.json.gz';assert hashlib.sha256(src.read_bytes()).hexdigest()==r['inputGzipSHA256'] and hashlib.sha256(gzip.decompress(src.read_bytes())).hexdigest()==r['inputRawSourceSHA256']
for a,b,sha in [(q['rawFixtureMaskFile'],'fixture-mask.raw.gz',q['rawFixtureMaskSHA256']),(q['derivedFixtureMaskFile'],'derived-fixture-mask.raw.gz',q['derivedFixtureMaskSHA256'])]:
 f=P/a;assert hashlib.sha256(gzip.decompress(f.read_bytes())).hexdigest()==sha;shutil.copyfile(f,D/b)
shutil.copyfile(src,D/'whole-preview-data.json.gz')
cfg={'sourcePin':pin,'lens':name,'scale':scale,'rawSize':q['rawSize'],'derivedSize':q['derivedSize'],'viewOffset':r['viewOffset'],'inputRawSourceSHA256':r['inputRawSourceSHA256'],'selectedOwnerCount':r['sourceOwnerCount'],'rawFixtureMaskSHA256':q['rawFixtureMaskSHA256'],'derivedFixtureMaskSHA256':q['derivedFixtureMaskSHA256'],'rawFixtureInteriorPixels':q['unionOriginalGuardInteriorPixels'],'derivedFixtureInteriorPixels':q['derivedFixtureInteriorPixels']}
(D/'fixed-config.json').write_text(json.dumps(cfg,indent=2)+'\n');print(json.dumps(cfg,indent=2))
