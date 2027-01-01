"""Check source resource/actual shader modules across an observed newer Git pin."""
import pathlib,json,subprocess,sys
P=pathlib.Path(sys.argv[1]);R=sys.argv[2];new=sys.argv[3]
old='854c5ef61bb0f3c9c8b8d782481c63d98c72c081'
files={x['file']:x['sourceBlob'] for x in json.load(open(P/'compiled-source-module-revalidation.json'))['files']}
for src in ['source-receipt.json','native-phase-validation.json','whole-preview-data-receipt.json','farview-lifecycle-receipt.json']:
 files.update(json.load(open(P/src))['sourceHashes'])
files.update(json.load(open(P/'current-worker-front-receipt.json'))['sourceBlobHashes']);files.update(json.load(open(P/'worker-source-admission-receipt.json'))['sourceHashes'])
tree=lambda c:{x.split('\t',1)[1]:x.split('\t',1)[0].split()[2] for x in subprocess.check_output(['git','-C',R,'ls-tree','-r',c],text=True).splitlines()}
a=tree(old);b=tree(new);files.update({p:a[p] for p in ['tools/media/shots/golden.js','tools/media/shots/zone.js','src/actors/camera.ts','src/core/physics.ts']})
assert all(a.get(p)==h for p,h in files.items())
rows=[{'file':p,'pinned':h,'new':b.get(p),'same':h==b.get(p)} for p,h in sorted(files.items())];delta=[x for x in rows if not x['same']]
(P/'latest-source-parity-receipt.json').write_text(json.dumps({'pinned':old,'observedNewer':new,'allSourcePaths':len(rows),'matches':len(rows)-len(delta),'changed':delta,'paths':rows,'scope':'Exact current pinned native CPU extraction, worker guard, source camera code, compiled GPU shader/source/module/asset Git blob paths. No full gameplay.'},indent=2))
print('paths',len(rows),'changes',delta)
