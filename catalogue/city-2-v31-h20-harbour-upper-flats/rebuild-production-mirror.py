"""Current H20 read-only exact source review build.
Usage: python rebuild-production-mirror.py REPO EMPTY_WORK NODE_MODULES [recommended|strict]
"""
import sys,pathlib,json,hashlib,subprocess,shutil
p=pathlib.Path(__file__).resolve().parent;repo,w,modules=map(pathlib.Path,sys.argv[1:4]);policy=sys.argv[4] if len(sys.argv)>4 else 'recommended';assert policy in ('recommended','strict');assert not w.exists() or not any(w.iterdir());w.mkdir(parents=True,exist_ok=True)
meta=json.load(open(p/'source-delta.json'));pin=meta['sourcePin']
for row in meta['sourceParityAll22']:
 path=row['path'];raw=subprocess.check_output(['git','-C',str(repo),'show',pin+':'+path]);assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==row['currentGit']
 dest=w/'source'/path;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(raw)
shutil.copyfile(p/'harbour-policy-rebase-draft.ts',w/'source/src/look/light/harbour-combined.ts')
for name in ['preview.mjs','capture.mjs','capture-chunk-safe.mjs','verify-and-compose.py','verify-strict-control.py','motion-reproject.py','verify-cpu.mjs','index.html','vite.config.mjs','dark-grade-exact.ts','merge-capture-chunks.py']:shutil.copyfile(p/name,w/name)
hook=(p/'hooks.mjs').read_text().replace("'/tmp/nd2-h18-main'",repr(str(repo.resolve())));(w/'hooks.mjs').write_text(hook)
(w/'public').mkdir();shutil.copyfile(p/'current-native-stock-register.json.gz',w/'public/stock-source.json.gz');shutil.copyfile(p/('source-selection-receipt.json' if policy=='recommended' else 'strict-control-config.json'),w/'public/config.json')
for tier in ('desktop','phone'):shutil.copyfile(p/(tier+'-pavement.bin.gz'),w/'public'/(tier+'-pavement.bin.gz'))
(w/'node_modules').symlink_to(modules.resolve(),target_is_directory=True);print(w)
