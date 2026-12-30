from pathlib import Path
import gzip,json,math,numpy as np,collections
P=Path(__file__).parent
prior=json.load(open('nd2-v31-hour17-root/publish/68-lens-native-source-receipt.json'));adv=json.load(open('nd2-v31-hour20-root/publish/recorded-view-audit/source-receipt.json'))
by={r['id']:r['source']for z in (prior,adv)for r in z['lenses']}; advIDs={r['id']for r in adv['lenses']}
D=json.load(gzip.open(P/'placements.json.gz')); Q=json.load(gzip.open('nd2-v31-hour21-opaque-queue/exact-opaque-owner-queue.json.gz'))['ready'];rows={r['piece']:r for r in Q};S=json.load(open(P/'model-selection.json'))
total=collections.Counter();per=collections.defaultdict(collections.Counter)
for r in D:
 for ob in rows[r['piece']]['firstHitObservations']:
  total[ob['lens']]+=ob['pixels'];per[r['group']][ob['lens']]+=ob['pixels']
out=[]
chosen=[k for k,n in total.most_common() if k not in advIDs][:4]+[k for k,n in total.most_common() if k in advIDs][:2]
for id in chosen:
 s=by[id];source=s['source'];q={'id':id,'eye':s['eye'],'target':s['at'],'hero':s['hero'],'fov':source['fov'],'source':source,'rankSourcePin':prior['nativeInfo']['source'],'scope':('Recorded advisory eye, historical proxy hero, current base geometry.' if id in advIDs else 'Exact previously verified authored/recorded source camera; re-evaluated on current native city, not a full gameplay capture.')}
 for k in ['quat','up']:
  if k in source:q[k]=source[k]
 out.append(q)
# actual broad first-hit verified exact stock reaim, choose strongest per each selected broad group
for g in sorted({r['group']for r in D if not rows[r['piece']]['firstHitObservations']}):
 ps={r['piece'] for r in D if r['group']==g};cc=[(sum(n for p,n in c['stockFirstHitByOwner'].items() if p in ps),k,c)for k,c in S['freshStockReaimReceipts'].items()]
 n,k,c=max(cc,key=lambda a:a[0]);assert n>=100
 if any(x.get('eye')==c['eye'] and x.get('target')==c['at'] and x.get('fov')==c['fov'] for x in out):continue
 out.append({'id':f'inspection-{c["authoredSourceEye"].replace("/","-")}-{g}','eye':c['eye'],'target':c['at'],'hero':c['hero'],'fov':c['fov'],'sourceEyeLens':c['authoredSourceEye'],'sourceGroup':g,'scope':'Exact prior authored source eye and current stock first-hit reaim proof, not gameplay.'})
# one strongest representative per design where ranked; use actual camera eye source.
for family in S['families']:
 r=[x for x in D if x['design']==family['name'] and rows[x['piece']]['firstHitObservations']]
 if not r:continue
 rank=max(r,key=lambda x:rows[x['piece']]['firstHitClearWall']);g=rank['group'];lens=rows[rank['piece']]['firstHitObservations'][0]['lens'];s=by[lens];target=np.array(rank['center']);dist=np.linalg.norm(target-np.array(s['eye']));radius=np.linalg.norm(rank['half']);fov=min(38,max(4,math.degrees(2*math.atan(radius/dist))*1.7));rid=f'inspection-{lens.replace("/","-")}-{g}'
 if any(x['id']==rid for x in out):continue
 out.append({'id':rid,'eye':s['eye'],'target':target.tolist(),'hero':s['hero'],'fov':fov,'sourceEyeLens':lens,'sourceGroup':g,'scope':('Recorded advisory source eye and historical proxy hero, reaimed at actual original owner.' if lens in advIDs else 'Exact prior source eye/hero, reaimed/narrowed original owner group; not original gameplay composition.')})
(P/'source-routes.json').write_text(json.dumps(out,indent=2)+'\n');print(len(out),[(r['id'],round(r['fov'],2))for r in out])
