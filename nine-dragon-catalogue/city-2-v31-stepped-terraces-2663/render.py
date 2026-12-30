import sys,json,subprocess,os,pathlib
P,W=map(pathlib.Path,sys.argv[1:3]);q=json.load(open(W/'camera.json'));env={**os.environ}
if q.get('up'):env['ND2_CAMERA_UP']=','.join(map(str,q['up']))
args=[str(q['W']),str(q['H']),*map(str,q['eye']),*map(str,q['at']),str(q['fov'])]
subprocess.run([str(W/'raster'),str(W/'scene.bin'),str(W/'stock.bin'),*args],env=env,check=True)
subprocess.run([str(W/'raster'),str(W/'scene.bin'),str(W/'trial.bin'),*args],env={**env,'ND2_RASTER_TRIAL_LIST':str(W/'geometry-ids.txt')},check=True)
