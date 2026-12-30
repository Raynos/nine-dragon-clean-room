from pathlib import Path
import gzip,json,math,numpy as np,collections
P=Path(__file__).parent
prior=json.load(open('nd2-v31-hour17-root/publish/68-lens-native-source-receipt.json'))
by={r['id']:r['source'] for r in prior['lenses']}
D=json.load(gzip.open(P/'placements.json.gz'))
Q=json.load(gzip.open(P/'source-native.json.gz'))
ranks={r['piece']:r['prior'] for r in Q['rows'] if r['prior']}
total=collections.Counter(); per=collections.defaultdict(collections.Counter)
for r in D:
 for ob in ranks[r['piece']]['observations']:
  if not ob['nearCell'] and not ob['possibleCards130']:
   total[ob['lens']]+=ob['pixels'];per[r['group']][ob['lens']]+=ob['pixels']
out=[]
for id in ['golden/whole-city','zone/low-bridge','golden/own-window','golden/train-bridge','archive/dive-9000ms','harbour/wide-6000ms']:
 s=by[id];source=s['source'];q={'id':id,'eye':s['eye'],'target':s['at'],'hero':s['hero'],'fov':source['fov'],'source':source,'rankSourcePin':prior['nativeInfo']['source'],'scope':'Exact previously verified authored/recorded source camera; re-evaluated on current native city, not a full gameplay capture.'}
 for k in ['quat','up']:
  if k in source:q[k]=source[k]
 out.append(q)
# Cover the large bridges/decks foremost; then strongest group left by source ray count.
for g in ['6575','6846','6842','631','188','63','1793','1802','5058','860','3244','3153','2598','1117','334','6780']:
 if g not in per:continue
 lens=per[g].most_common(1)[0][0];s=by[lens];r=[x for x in D if x['group']==g];c=np.array([r['center'] for r in r]);h=np.array([r['half'] for r in r]);mn=(c-h).min(0);mx=(c+h).max(0);eye=np.asarray(s['eye']);target=(mn+mx)/2;dist=np.linalg.norm(target-eye);radius=np.linalg.norm((mx-mn)/2)
 fov=min(40,max(4,math.degrees(2*math.atan(radius/dist))*1.65))
 out.append({'id':f'inspection-{lens.replace("/","-")}-{g}','eye':s['eye'],'target':target.tolist(),'hero':s['hero'],'fov':fov,'sourceEyeLens':lens,'sourceGroup':g,'scope':'Exact previously verified source eye, re-aimed/narrowed diagnostic camera at actual source owner group; not original camera composition or gameplay.'})
(P/'source-routes.json').write_text(json.dumps(out,indent=2)+'\n')
print([(r['id'],r['fov']) for r in out])
