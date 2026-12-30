"""Build exact nominal painted aperture mask proxy, run native mesh CPU depth rasterizer."""
import gzip,json,math,numpy as np,pathlib,subprocess,sys
P,W=map(pathlib.Path,sys.argv[1:3]);R=json.load(open(P/'route-render-manifest.json'))['route'];src=json.load(gzip.open(P/'source-native.json.gz'));a=[];i=[];rgba=[]
for f in src['targets'][0]['fronts']:
 ang=math.radians(f['turn']);c,s=math.cos(ang),math.sin(ang);x,y,z=f['at']
 for w in f['nominalWindows']:
  l,b,r,t=w['rect'];n=len(a);color=[.021+h*w['light']*.18 for h in w['hue']]+[1]
  a.extend([[x+u*c+s*.004,y+v,z-u*s+c*.004] for u,v in [(l,b),(r,b),(r,t),(l,t)]])
  i.extend([n,n+1,n+2,n,n+2,n+3]);rgba.extend([color]*4)
for name,val,tp in [('pos',a,np.float32),('idx',i,np.uint32),('rgba',rgba,np.float32)]:np.array(val,dtype=tp).tofile(W/('route-windows-'+name+'.bin'))
# Planar alternate equivalent native arrays (optional for independent CPU comparison).
d=json.load(gzip.open(P/'planar-native-shape.json.gz'));np.array(d['attrs']['position']['array'],dtype=np.float32).tofile(W/'route-planar-pos.bin');np.array(d['index'],dtype=np.uint32).tofile(W/'route-planar-idx.bin');q=np.array(d['attrs']['aTint']['array'],dtype=np.float32).reshape(-1,4);q[:,:3]/=127.5;q[:,3]=1;q.tofile(W/'route-planar-rgba.bin')
bin=W/'native_raster';subprocess.run(['g++','-O3','-std=c++17',str(P/'raster.cpp'),'-o',str(bin)],check=True)
result=subprocess.check_output([str(bin),str(W),*map(str,R['eyes']),*map(str,R['target']),str(R['fov'])],text=True);print(result)
(P/'raster-receipt.json').write_text(json.dumps({'source':src['source'],'scope':'Deterministic 2x supersampled CPU raster, exact extracted native Cell triangle arrays plus nominal aperture proxy and candidate Shape arrays. Color and light diagnostic only. No live game renderer/shader; no full dressed game/cover filtering.','sourceFOV':R['fov'],'resolutionSupersample':[2560,1600],'observedWinnerCounts':result.splitlines()},indent=2)+'\n')
