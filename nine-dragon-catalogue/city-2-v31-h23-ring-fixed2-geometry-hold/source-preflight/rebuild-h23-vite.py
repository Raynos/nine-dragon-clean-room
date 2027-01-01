"""CPU only. Rebuild exact H23 frozen actual source Vite harness without GPU."""
import pathlib,sys,json,hashlib,subprocess,shutil
P,F,W,MAIN,NODE=map(lambda x:pathlib.Path(x).resolve(),sys.argv[1:6]);W=W/'vite';W.mkdir(parents=True,exist_ok=True)
proof=json.load(open(F/'shader-source-mirror-proof.json'));pin=proof['sourcePin'];assert subprocess.check_output(['git','-C',str(MAIN),'rev-parse','HEAD'],text=True).strip()==pin
closure=json.load(open(F/'source-dependency-closure.json'));assert closure['sourcePin']==pin
tree={x.split('\t',1)[1]:x.split('\t',1)[0].split()[-1] for x in subprocess.check_output(['git','-C',str(MAIN),'ls-tree','-r',pin],text=True).splitlines()};assert all(tree.get(p)==h for p,h in closure['paths'].items())
for r in proof['rows']:
 data=subprocess.check_output(['git','-C',str(MAIN),'show',pin+':'+r['path']]);assert hashlib.sha256(data).hexdigest()==r['sha256'];q=W/'source'/r['path'];q.parent.mkdir(parents=True,exist_ok=True);q.write_bytes(data)
for n in ('preview.mjs','fixed-resolve-source.mjs','index.html','vite.config.mjs'):shutil.copyfile(P/n,W/n)
for n in (W/'node_modules',W/'source/node_modules'):
 if not n.exists():n.symlink_to(NODE,target_is_directory=True)
assert (W/'node_modules/.bin/vite').is_file()
subprocess.run([str(W/'node_modules/.bin/vite'),'build','--config',str(W/'vite.config.mjs')],cwd=W,check=True)
mods=json.load(open(W/'dist/source-modules.json'));rows={r['path']:r['sha256']for r in proof['rows']};assert all(x in rows for x in mods);print(f'{len(mods)} exact original compiled modules; no GPU')
