import json,gzip,pathlib,collections
P=pathlib.Path(__file__).parent;S=json.load(open(P/'model-selection.json'));F=json.load(gzip.open(P/'placements.json.gz'));L={r['id']:r['source']for r in json.load(open('nd2-v31-hour17-root/publish/68-lens-native-source-receipt.json'))['lenses']};ps={r['piece']for r in F};out=[]
# Actual original authored/recorded poses, no proxy hero in this H22 proof.
sourceEyes=collections.Counter()
for r in S['freshStockFirstHitByOwner'].values():sourceEyes[r['sourceLens']]+=r['combined']
for l,n in sourceEyes.most_common(6):
 if l not in L:continue
 s=L[l];raw=s['source'];q={'id':l,'eye':s['eye'],'target':s['at'],'hero':s['hero'],'fov':raw['fov'],'source':raw,'scope':'Actual previous source camera eye/target/FOV/hero; matched current native geometry CPU, not gameplay.'}
 for z in ('quat','up'):
  if z in raw:q[z]=raw[z]
 out.append(q)
# Exact prior current stock reaim receipts re-use same eye, at, hero, FOV, no invented camera.
# Add strongest fresh receipt per model family, deduplicate if same camera covers many.
used=set()
for family in S['families']:
 owners=set(family['owners']);best=None
 for k,r in S['freshStockReaimReceipts'].items():
  n=sum(r['stockFirstHitByOwner'].get(p,0)+r['stockFirstHitLowerByOwner'].get(p,0)for p in owners)
  if best is None or n>best[0]:best=(n,k,r)
 n,k,r=best;assert n>=100
 if k in used:continue
 used.add(k);q={'id':'inspection-'+r['authoredSourceEye'].replace('/','-')+'-'+k.split('stock-')[-1],'eye':r['eye'],'target':r['at'],'hero':r['hero'],'fov':r['fov'],'sourceEyeLens':r['authoredSourceEye'],'stockReceipt':k,'scope':'Exact previous source eye/hero with current stock first-hit validated reaim/narrowed FOV, not gameplay or original composition.'};out.append(q)
(P/'source-routes.json').write_text(json.dumps(out,indent=2)+'\n');print(len(out),[r['id']for r in out])
