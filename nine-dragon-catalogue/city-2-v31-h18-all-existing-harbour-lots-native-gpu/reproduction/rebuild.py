"""Rebuild exact material trial mirror from stock Git main pin plus preserved patch.
Usage: python rebuild.py REPO CHECKOUT_WORK NODE_MODULES
Then run vite build from CHECKOUT_WORK and capture.mjs with CHROME path.
"""
import sys,pathlib,json,hashlib,subprocess,shutil,gzip
pub=pathlib.Path(__file__).resolve().parent.parent
repo,w,modules=map(pathlib.Path,sys.argv[1:4]);assert not w.exists() or not any(w.iterdir())
w.mkdir(parents=True,exist_ok=True)
meta=json.load(open(pub/'compiled-source-verification.json'));pin=meta['sourcePin']
for row in meta['sourceParityAll19']:
 path=row['path'];got=subprocess.check_output(['git','-C',str(repo),'show',pin+':'+path])
 assert hashlib.sha1(b'blob '+str(len(got)).encode()+b'\0'+got).hexdigest()==row['latestGit']
 dest=w/'source'/path;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(got)
# The source excerpt for darkGrade and source context interpolation are preserved
# in reviewed mirror; full source dependencies remain original current Git blobs.
shutil.copyfile(pub/'harbour-combined.ts',w/'source/src/look/light/harbour-combined.ts')
for file in ['preview.mjs','capture.mjs','index.html','vite.config.mjs','dark-grade-exact.ts']:shutil.copyfile(pub/file,w/file)
(w/'node_modules').symlink_to(modules.resolve(),target_is_directory=True)
(w/'public').mkdir()
shutil.copyfile(pub/'source-selection-receipt.json',w/'public/config.json')
shutil.copyfile(pub/'current-stock-source.json.gz',w/'public/stock-source.json.gz')
print('Exact current source mirror ready:',w)
