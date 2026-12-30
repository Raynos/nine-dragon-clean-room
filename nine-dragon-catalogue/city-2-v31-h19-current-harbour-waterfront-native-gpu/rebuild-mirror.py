"""Read-only current H19 review mirror. Usage: python rebuild-mirror.py REPO EMPTY_WORK NODE_MODULES."""
import sys,pathlib,json,hashlib,subprocess,shutil
p=pathlib.Path(__file__).resolve().parent;repo,w,node_modules=map(pathlib.Path,sys.argv[1:4]);assert not w.exists() or not any(w.iterdir());w.mkdir(parents=True,exist_ok=True)
meta=json.load(open(p/'compiled-source-verification.json'));pin=meta['sourcePin']
for row in meta['sourceParityAll21']:
 path=row['path'];raw=subprocess.check_output(['git','-C',str(repo),'show',pin+':'+path]);assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==row['currentGit']
 dest=w/'source'/path;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(raw)
shutil.copyfile(p/'harbour-combined.ts',w/'source/src/look/light/harbour-combined.ts')
for name in ['preview.mjs','capture.mjs','verify-and-compose.py','motion-reproject.py','verify-cpu.mjs','index.html','vite.config.mjs','dark-grade-exact.ts']:shutil.copyfile(p/name,w/name)
hook=(p/'hooks.mjs').read_text().replace("'/tmp/nd2-h18-main'",repr(str(repo.resolve())));(w/'hooks.mjs').write_text(hook)
(w/'public').mkdir();shutil.copyfile(p/'current-stock-source.json.gz',w/'public/stock-source.json.gz');shutil.copyfile(p/'source-selection-receipt.json',w/'public/config.json')
for tier in ('desktop','phone'):shutil.copyfile(p/(tier+'-pavement.bin.gz'),w/'public'/(tier+'-pavement.bin.gz'))
(w/'node_modules').symlink_to(node_modules.resolve(),target_is_directory=True)
print(w)
