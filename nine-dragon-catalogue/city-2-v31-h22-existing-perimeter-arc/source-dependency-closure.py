import pathlib,sys,json,subprocess,hashlib
P=pathlib.Path(sys.argv[1]);R=pathlib.Path(sys.argv[2]);pin='854c5ef61bb0f3c9c8b8d782481c63d98c72c081'
assert subprocess.check_output(['git','-C',str(R),'rev-parse','HEAD'],text=True).strip()==pin
union={}
for p in [P/'source-receipt.json',P/'worker-receipt.json',P/'native-stock-source-receipt.json',P/'native-phase-validation.json',*P.glob('*-source-preflight.json')]:
 r=json.load(open(p))
 for k in ('sourceBlobHashes','sourceHashes'):
  for path,h in r.get(k,{}).items():
   if path in union:assert union[path]==h,(path,h,union[path])
   union[path]=h
r=json.load(open(P/'shader-source-mirror-proof.json'))
for a in r['rows']:
 b=subprocess.check_output(['git','-C',str(R),'show',pin+':'+a['path']]);assert hashlib.sha256(b).hexdigest()==a['sha256']
 h=hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
 if a['path']in union:assert union[a['path']]==h
 union[a['path']]=h
paths={x:h for x,h in sorted(union.items())}
items=subprocess.check_output(['git','-C',str(R),'ls-tree','-r',pin],text=True).splitlines();tree={x.split('\t',1)[1]:x.split('\t',1)[0].split()[-1]for x in items}
assert all(tree.get(p)==h for p,h in paths.items())
(P/'source-dependency-closure.json').write_text(json.dumps({'sourcePin':pin,'verifiedExactGitBlobPaths':len(paths),'scope':'Actual source loaded native stock, worker/camera, Cells/Whole CPU proof and private source shader mirror original file closure. Not unrelated complete game or GPU runtime. Future source compare against current main and fail closed for any changed path.','paths':paths},indent=2)+'\n')
print(len(paths),'actual original Git blob paths exact')
