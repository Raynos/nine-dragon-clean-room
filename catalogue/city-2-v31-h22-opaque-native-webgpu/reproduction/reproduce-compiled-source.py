"""Reconstruct exact source-pinned H22 diagnostic compile, not a browser launch."""
from pathlib import Path
import argparse, subprocess, hashlib, json, shutil
A=argparse.ArgumentParser();A.add_argument('variant',choices=['original','indexed-retry']);A.add_argument('checkout',type=Path);A.add_argument('native_cpu_publish',type=Path);A.add_argument('node_modules',type=Path);A.add_argument('work',type=Path);a=A.parse_args()
P=Path(__file__).parent/('preflight'if a.variant=='original'else'preflight-indexed-retry');W=a.work.resolve();N=a.native_cpu_publish.resolve();src=a.checkout.resolve();pin='854c5ef61bb0f3c9c8b8d782481c63d98c72c081';receipt=json.load(open(P/'source-preflight.json'))
assert receipt['pin']==pin and subprocess.check_output(['git','-C',str(src),'rev-parse',pin],text=True).strip()==pin
assert not W.exists(),'Choose a fresh private scratch output directory'
(W/'source').mkdir(parents=True);(W/'public').mkdir()
for r in receipt['rows']:
 name=r['path'];data=subprocess.check_output(['git','-C',str(src),'show',pin+':'+name]);h=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest();assert h==r['blob'];p=W/'source'/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data)
for name in ['preview.mjs','index.html','source-preflight.json']:shutil.copyfile(P/name,W/name)
# Adapt private work-directory filter to current scratch only; no source code revision changes.
config=(P/'vite.config.mjs').read_text();old='/tmp/nd2-h22-opaque-native-gpu-work'if a.variant=='original'else'/tmp/nd2-h22-opaque-native-gpu-indexed-retry-work';assert old in config
(W/'vite.config.mjs').write_text(config.replace(old,str(W)))
(W/'node_modules').symlink_to(a.node_modules.resolve(),target_is_directory=True)
compileReceipt=json.load(open(P/'prepared-compile-receipt.json'))
for s in compileReceipt['sets']:
 mode=s['mode'];name='whole-preview-city-service-decks.json.gz'if mode=='service'else'whole-preview-city-tower-edge-support.json.gz'
 assert hashlib.sha256((N/name).read_bytes()).hexdigest()==s['previewPackedSHA256'];shutil.copyfile(N/name,W/'public'/name)
 name='mask-'+mode+'.json.gz';assert hashlib.sha256((P/name).read_bytes()).hexdigest()==s['maskPackedSHA256'];shutil.copyfile(P/name,W/'public'/name)
subprocess.check_call([str(W/'node_modules/.bin/vite'),'build'],cwd=W)
modules=json.load(open(W/'dist/source-modules.json'));assert len(modules)==37
for r in compileReceipt['actualRows']:
 name=r['path'];assert (name in modules)==r['actualCompiledModule']
 if r['actualBundledAsset']:
  assert (W/'dist/assets'/r['actualBundledAsset']).read_bytes()==(W/'source'/name).read_bytes()
print('Current exact source tracked modules',len(modules),'and original font/assets compiled; no browser launch.')
