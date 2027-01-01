from pathlib import Path
import gzip,json,math,numpy as np
P=Path(__file__).parent
prior=json.load(open('nd2-v31-hour16-root/publish/68-lens-native-source-receipt.json'))
by={r['id']:r['source'] for r in prior['lenses']}
D=json.load(gzip.open(P/'placements.json.gz'))
chosen=['golden/whole-city','harbour/wide-3000ms','archive/wide-2000ms','golden/mills']
out=[]
for id in chosen:
 s=by[id];source=s['source'];q={'id':id,'eye':s['eye'],'target':s['at'],'hero':s['hero'],'fov':source['fov'],'source':source,'rankSourcePin':prior['nativeInfo']['source'],'scope':'Exact previously verified authored/recorded source camera; re-evaluated on current native city, not a full gameplay capture.'}
 for k in ['quat','up']:
  if k in source:q[k]=source[k]
 out.append(q)
for lens,g in [('golden/whole-city','1060'),('golden/whole-city','2586'),('harbour/wide-3000ms','2829'),('archive/wide-2000ms','6831')]:
 s=by[lens];r=[x for x in D if x['group']==g];c=np.array([r['center'] for r in r]);h=np.array([r['half'] for r in r]);mn=(c-h).min(0);mx=(c+h).max(0);eye=np.asarray(s['eye']);target=(mn+mx)/2;dist=np.linalg.norm(target-eye);radius=np.linalg.norm((mx-mn)/2)
 fov=min(40,max(5,math.degrees(2*math.atan(radius/dist))*1.7))
 out.append({'id':f'inspection-{lens.replace("/","-")}-{g}','eye':s['eye'],'target':target.tolist(),'hero':s['hero'],'fov':fov,'sourceEyeLens':lens,'sourceGroup':g,'scope':'Exact previously verified source eye, re-aimed/narrowed diagnostic camera at actual source owner group; not original camera composition or gameplay.'})
(P/'source-routes.json').write_text(json.dumps(out,indent=2)+'\n')
print([(r['id'],r['fov']) for r in out])
