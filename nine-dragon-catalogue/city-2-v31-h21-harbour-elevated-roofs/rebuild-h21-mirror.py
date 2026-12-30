"""Read-only exact H21 CPU draft mirror: REPO EMPTY_WORK NODE_MODULES H20_PUBLISH."""
import pathlib,sys,json,hashlib,subprocess,shutil
p=pathlib.Path(__file__).resolve().parent;repo,w,modules,h20=map(pathlib.Path,sys.argv[1:5]);assert not w.exists() or not any(w.iterdir());w.mkdir(parents=True,exist_ok=True)
meta=json.load(open(p/'h21-source-verification.json'));pin=meta['sourcePin']
for r in meta['sourceParityAll22']:
 raw=subprocess.check_output(['git','-C',str(repo),'show',pin+':'+r['path']]);assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==r['currentGit']
 dest=w/'source'/r['path'];dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(raw)
prior=h20/'harbour-policy-rebase-draft.ts';assert hashlib.sha256(prior.read_bytes()).hexdigest()==meta['H20MaterialPriorSHA256']
shutil.copyfile(prior,w/'source/src/look/light/harbour-h20.ts')
draft=p/'harbour-structural-rebase-draft.ts';assert hashlib.sha256(draft.read_bytes()).hexdigest()==meta['H21DraftSHA256'];shutil.copyfile(draft,w/'source/src/look/light/harbour-h21.ts')
for src,dst in [('preview-h21-draft.mjs','preview.mjs'),('capture-h21-draft.mjs','capture.mjs'),('verify-h21-draft.py','verify-h21-draft.py')]:shutil.copyfile(p/src,w/dst)
for name in ['verify-h21-cpu.mjs','index.html','vite.config.mjs','dark-grade-exact.ts']:shutil.copyfile(p/name,w/name)
hook=(p/'hooks.mjs').read_text().replace("'/tmp/nd2-h18-main'",repr(str(repo.resolve())));(w/'hooks.mjs').write_text(hook)
(w/'public').mkdir();shutil.copyfile(h20/'current-native-stock-register.json.gz',w/'public/stock-source.json.gz');shutil.copyfile(p/'h21-config-draft.json',w/'public/config.json')
for tier in ('desktop','phone'):shutil.copyfile(h20/(tier+'-pavement.bin.gz'),w/'public'/(tier+'-pavement.bin.gz'))
(w/'node_modules').symlink_to(modules.resolve(),target_is_directory=True);print(w)
