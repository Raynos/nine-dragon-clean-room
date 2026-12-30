import json,subprocess,os
d=json.load(open('work/camera.json'))
args=[str(d['W']),str(d['H']),*map(str,d['eye']),*map(str,d['at']),str(d['fov'])]
e={**os.environ,'ND2_CAMERA_UP':','.join(map(str,d['up']))}
subprocess.run(['work/raster','work/scene.bin','work/stock.bin',*args],env=e,check=True)
subprocess.run(['work/raster','work/scene.bin','work/trial.bin',*args],env={**e,'ND2_RASTER_TRIAL_LIST':'work/geometry-ids.txt'},check=True)
