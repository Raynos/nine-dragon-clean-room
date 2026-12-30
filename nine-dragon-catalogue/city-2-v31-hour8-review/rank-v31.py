import pathlib,json,csv,collections,gzip,sys,hashlib
p=pathlib.Path(sys.argv[1]);old=pathlib.Path(sys.argv[2]);o=p/'publish'
history={r['source_key']:r for r in csv.DictReader(open(old/'publish/top100-ranked-work-order.csv'))}
by=collections.defaultdict(lambda:dict(clearFar=0,clearAll=0,total=0,near=0,coverRisk=0,skyline=0,wallFar=0,lenses={},rows=set(),farRows=set()))
for f in sorted((p/'area/output').glob('*.json')):
 d=json.load(open(f));lens=d['source']['id'];assert d['pin']=='5d502e81f370f7e6b195d766661a28ebf1cf45f9'
 for a in d['ranked']:
  k=a['key'];q=by[k];rec=dict(clearFar=0,clearAll=0,near=0,total=0,coverRisk=0,skyline=0,wallFar=0)
  for r in a['rows']:
   count=r['pixels'];keys=(r['cell'],r['row'],r['piece'],tuple(r['center']),tuple(r['half']))
   q['rows'].add(keys);rec['total']+=count;rec['near']+=count*bool(r['nearCell']);rec['coverRisk']+=count*bool(r['possibleCards130']);rec['skyline']+=count*bool(r['skyline'])
   clear=not(r['possibleCards130'] or r['skyline']);rec['clearAll']+=count*clear
   if clear and not r['nearCell']:rec['clearFar']+=count;rec['wallFar']+=r['wallPixels'];q['farRows'].add(keys)
  for a,b in rec.items():q[a]+=b
  q['lenses'][lens]=rec
status={
 'group:2664':('hour8 109 existing source pieces; five distinct bank profiles; not installed','GPU validation of fitted source bank'),
 'group:2640':('hour8 67 source fragments; shared five bank relief designs; not installed','GPU validation of fitted source bank'),
 'group:2665':('hour8 103 source fragments; shared five bank relief designs; not installed','GPU validation of fitted source bank'),
 'group:5062':('hour8 276 existing source pieces; five distinct profiles; not installed','GPU validation of fitted station road bank'),
 'group:201':('hour8 source open-web truss candidate; not installed','validate opacity/actual cover/near before integration'),
 'group:187':('hour8 source open-web truss candidate; not installed','validate opacity/actual cover/near before integration'),
 'group:6833':('hour8 source open-web truss candidate; not installed','validate opacity/actual cover/near before integration'),
 'group:17':('hour8 fitted lattice profile, near-state guard; not installed','validate actual FAR admission and cutout/near transition'),
 'group:18':('hour8 fitted lattice profile, held camera when partial near; not installed','validate complete piece FAR admission and cutout/near transition'),
 'group:185':('hour8 held: actual 272 closed addresses on 16 source registered faces','preserve aperture; window-safe opaque material only'),
}
extra=o/'final-status.json'
if extra.exists():status.update(json.load(open(extra)))
ranked=[]
for i,k in enumerate(sorted(by,key=lambda k:(-by[k]['clearFar'],-by[k]['clearAll'],-by[k]['total'],k)),1):
 q=by[k]; prior=history.get(k,{})
 st,mv=status.get(k,(prior.get('candidate_progress_not_installation','uncommissioned by this batch; check cumulative art'),prior.get('next_move','inspect exact source and choose repeated architecture family')))
 if q['coverRisk'] and k not in status:mv='verify actual card cover and near state first'
 ranked.append(dict(rank=i,source_key=k,clearFarSamples=q['clearFar'],clearAllSamples=q['clearAll'],allSamples=q['total'],nearSamples=q['near'],coverRiskSamples=q['coverRisk'],skylineSamples=q['skyline'],wallFarSamples=q['wallFar'],distinctExactRows=len(q['rows']),distinctClearFarRows=len(q['farRows']),candidate_progress_not_installation=st,next_move=mv,lenses=q['lenses']))
data=dict(pin='5d502e81f370f7e6b195d766661a28ebf1cf45f9',lenses=8,rasterSamples=8*960*600,rankedKeys=len(ranked),scope='FrontSide first-hit native packed city triangles; 5 current authored settled lenses + 3 actual archived v08 gameplay camera trace samples at fixed reprojected 960x600. Stock native cells only, no live dressing; >=90m and broad area >=30m². Conservative 130m possible card covers and skyline exclusion. Far-clear = no possible cover and not near-stream cell. No installed/art-gameplay claim. Each pixel sample counted on its own lens, not unique physical assets.',ranked=ranked)
(o/'frontside-eight-lens-rank.json.gz').write_bytes(gzip.compress(json.dumps(data,separators=(',',':')).encode(),mtime=0))
with open(o/'top100-ranked-work-order.csv','w') as f:
 keys=[k for k in ranked[0] if k!='lenses'];w=csv.DictWriter(f,fieldnames=keys);w.writeheader();w.writerows({k:x[k] for k in keys} for x in ranked[:100])
print('groups',len(ranked));print([(x['source_key'],x['clearFarSamples'],x['distinctClearFarRows']) for x in ranked[:20]])
