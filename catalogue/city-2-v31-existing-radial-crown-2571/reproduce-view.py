import pathlib,subprocess,json,sys,os
P,W=map(pathlib.Path,sys.argv[1:3]);checkout,packed,mode,lens,Wsize,Hsize=sys.argv[3:]
env={**os.environ,'ND2_W':Wsize,'ND2_H':Hsize,'OPENBLAS_NUM_THREADS':'1'}
subprocess.run(['node','--experimental-transform-types',str(P/'extract.mjs'),checkout,packed,str(P),str(W),str(P/'source-owner-queue.json.gz'),str(P/'lenses.json'),mode,lens],env=env,check=True)
subprocess.run(['python',str(P/'append-candidate.py'),str(P),str(W)],env=env,check=True)
d=json.load(open(W/'camera.json'));args=[str(W/'raster'),str(W/'scene.bin')];tail=[str(v)for v in [d['W'],d['H'],*d['eye'],*d['at'],d['fov'],*d['author'].get('up',[0,1,0])]]
subprocess.run(args+[str(W/'stock.bin')]+tail,check=True);subprocess.run(args+[str(W/'trial.bin')]+tail,env={**env,'ND2_RASTER_TRIAL_LIST':str(W/'geometry-ids.txt')},check=True)
(W/'scene.bin').unlink()
if mode=='bank':
 subprocess.run(['python',str(P/'bank-review.py'),str(P),str(W)],env=env,check=True)
 subprocess.run(['python',str(P/'compose-bank-review.py'),str(P),str(W)],env=env,check=True)
else:
 subprocess.run(['python',str(P/'shade.py'),str(P),str(W)],env=env,check=True)
 (P/'wide-2000ms-receipt.json').write_bytes((P/'source-lens-receipt.json').read_bytes())
subprocess.run(['python',str(P/'check-held-screen.py'),str(P),str(W)],env=env,check=True)
(P/('current-'+lens.split('/')[-1]+'-camera.json')).write_bytes((W/'camera.json').read_bytes())
for f in ['stock.bin','trial.bin']: (W/f).unlink()
