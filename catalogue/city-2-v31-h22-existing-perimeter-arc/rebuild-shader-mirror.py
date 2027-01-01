"""Rebuild private exact current source mirror for actual future H22 capture; no GPU."""
import pathlib,sys,json,hashlib,subprocess,shutil
P=pathlib.Path(__file__).resolve().parent;R,W,M=map(pathlib.Path,sys.argv[1:4]);assert not W.exists()or not any(W.iterdir());W.mkdir(parents=True,exist_ok=True)
r=json.load(open(P/'shader-source-mirror-proof.json'));assert subprocess.check_output(['git','-C',str(R),'rev-parse','HEAD'],text=True).strip()==r['sourcePin']
for a in r['rows']:
 p=W/'source'/a['path'];b=subprocess.check_output(['git','-C',str(R),'show',r['sourcePin']+':'+a['path']]);assert hashlib.sha256(b).hexdigest()==a['sha256'];p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
for f in ('preview.mjs','index.html','vite.config.mjs'):shutil.copyfile(P/f,W/f)
(W/'node_modules').symlink_to(M.resolve(),target_is_directory=True);(W/'source/node_modules').symlink_to(M.resolve(),target_is_directory=True)
print('Exact mirror rebuilt',len(r['rows']),'files',W)
