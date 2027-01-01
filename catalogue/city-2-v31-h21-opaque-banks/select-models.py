import gzip,json,pathlib,collections,sys
P=pathlib.Path(__file__).parent;W=pathlib.Path(sys.argv[1]);Q=pathlib.Path('nd2-v31-hour21-opaque-queue')
q=json.load(gzip.open(Q/'exact-opaque-owner-queue.json.gz'))['ready'];D=json.load(gzip.open(Q/'current-native-extraction.json.gz'));by={r['piece']:r for r in q}
# 18 distinct authored geometry profiles. Each model design has at least one exact current owner.
# Broad source IDs require fresh stock first-hit wall pixels; A/B current rank and advisory are exact source rejoined.
vis={};cameras={}
for f in W.glob('stock-*/stock-owner-visibility.json'):
 d=json.load(open(f));g=f.parent.name.split('-',1)[1];cameras[g]=d
 for p,n in d['stockFirstHitByOwner'].items():
  if int(n)>vis.get(p,0):vis[p]=int(n)
sets=[];used=set()
def add(profile,name,desc,rows):
 rows=[r for r in rows if r['piece']not in used and not r['materialHold']]
 if not rows:return
 used.update(r['piece']for r in rows);sets.append(dict(profile=profile,name=name,description=desc,owners=[r['piece']for r in rows]))
# Prioritize genuinely visible giant source structures. A broad group not visible remains held; no model count.
spec=[
('1674',0,'compression-pier-tapered-collar-and-breaks','Original ~60m pier; tiered inward core pockets, heavy capitals and three compression breaks'),
('6577',1,'tower-service-shaft-alternating-blade-bays','Original ~61m service shaft; staggered slender recessed shaft bays and full original caps'),
('6849',2,'stacked-shaft-segmented-service-spine','Original ~34m shaft with offset vertical service bays and restrained segmented collars'),
('1668',3,'shell-pier-forked-load-rhythm','Original 22.8m shell blade piers with alternating web rhythm and cap footing'),
('627',4,'deep-transfer-podium-inset-diagonal-coffers','Existing paired deep slabs with diagonal underframe coffer grid, intact source top'),
('5059',5,'slender-rectangular-pier-raked-web','Existing tall blade piers with raked load web, inset side pockets and intact source caps'),
('10',6,'round-plan-support-stepped-masonry-seams','Existing tall narrow original supports with tapered inward corner notches and staggered ring seams'),
('6176',7,'tall-thin-wall-pier-long-recess-spine','Existing tall narrow wall support with deep axial inset spine and coherent cap'),
('2627',8,'heavy-terrace-block-cruciform-bearings','Existing broad original slab with cross-shaped closed structural backing and stepped soffit'),
('1957',9,'wide-transfer-block-longitudinal-cassettes','Existing broad structural transfer, long inset fascia cassettes and twin lateral restraint bands'),
('2618',10,'service-core-three-tiered-plinth','Existing vertical service core with stepped lower plinth and alternating recessed fascia'),
('6576',11,'service-tower-split-capital-and-vertical-web','Existing tower support with asymmetric axial bay rhythm and restrained deep capitals')]
for g,pr,n,d in spec:
 rr=[r for r in q if r['group']==g and r['lane'][0]in 'CD' and vis.get(r['piece'],0)>=100]
 add(pr,n,d,rr)
# Exact prior source first-hit A.
for g,pr,n,d in [('301',12,'compact-pier-deep-staggered-bearing-panels','Existing compact structural support with intersecting closed bearing bands'),('2659',13,'broad-platform-heavy-lapped-bottom','Existing depth-rich structure with stepped original top/bottom perimeter and deep crossed load pockets'),('2068',14,'transfer-bay-offset-closed-coffer','Existing platform structure with offset diagonal closed bearing coffers'),('2696',15,'raised-transfer-podium-segmented-edge','Existing deep podium with segmented side bearing and closed transverse underframe')]:
 add(pr,n,d,[r for r in q if r['group']==g and r['lane'][0]=='A'])
# High cumulative observed source terrace banks. Separate topology profiles, not recolors or size copies.
B=[r for r in q if r['lane'][0]=='B']
banks=[
(16,'stacked-tin-terrace-radial-closed-bearing','Existing broad original 315x tin terrace banks with radial closed corrugation and retained top',lambda g:3140<=g<=3156),
(17,'narrow-housing-lap-rim-stepped-transverse','Existing narrow 319x housing terraces with stepped repeated edge and transverse closed ribs',lambda g:3190<=g<=3206),
(18,'mid-housing-terrace-chevron-diaphragms','Existing 316x terrace group with alternating chevron-pattern fascia and inward structural diaphragms',lambda g:3160<=g<=3189),
(19,'red-door-platform-interlocking-underside','Existing group807 original platforms with shallow interlocking underside and closed load-bearing fascia',lambda g:g==807),
(20,'temple-platform-sealed-staggered-joists','Existing group1227–1232 platforms with staggered closed joist bearing and alternating lower hat-channel pockets',lambda g:1227<=g<=1232),
(21,'exterior-platform-rim-arched-pockets','Existing group824–829 platforms with arched closed load fascia and restrained stepped edge',lambda g:824<=g<=829),
(22,'carp-high-terrace-closed-diamond-coffers','Existing group2534/2535 high platforms with diagonal closed diamond coffers',lambda g:g in (2534,2535)),
(23,'housing-flanking-slabs-folded-base-seam','Existing 340x–343x flanking terraces with folded soffit base seam and repeating closed recesses',lambda g:3400<=g<=3434),
(24,'double-depth-platform-stepped-load-bands','Existing group348/349 broad decks with stepped load bands and deep rib-backed underside',lambda g:g in (348,349)),
(25,'thick-ceramic-platform-closed-fascia-returns','Existing group1243–1252 ceramic/stone platform with alternating folded fascia returns',lambda g:1243<=g<=1252),
(26,'corrugated-edge-deck-alternating-rail','Existing wider residual source terrace, alternating rail recesses and local closed bearing patches',lambda g:0<=g<=7000)]
for pr,n,d,pred in banks:
 if len(sets)>=18:break
 rr=[r for r in B if pred(int(r['group'])) and not r['materialHold']]
 add(pr,n,d,rr[:5])
if len(sets)<12:raise ValueError(sets)
for i,x in enumerate(sets):x['name']=f'{i+1:02d}-'+x['name']
# Exact owner subset of frozen current Cells.solid/Cells.make. The source pin is unchanged.
rows=[r for r in D['rows'] if r['piece'] in used]
for r in rows:
 old=r['prior'];q0=by[r['piece']]
 if old['currentRank'] or old['advisoryRank']:r['prior']=old['currentRank'] or old['advisoryRank']
 else:r['prior']={**old,'clearFAR':vis[r['piece']],'scope':'fresh current stock same-eye reaim first-hit wall pixels'}
assert len(rows)==len(used)
data={**D,'rows':rows,'group':[r for r in D['group'] if r['id']in used]}
json.dump(data,gzip.open(P/'source-native.json.gz','wt'),separators=(',',':'))
(P/'source-native-receipt.json').write_text(json.dumps({**D['receipt'],'actualNativeRows':len(rows),'wholeOwnerCount':len(used),'selectionExactSourceRows':len(rows),'currentSourcePinUnchanged':True}))
(P/'model-selection.json').write_text(json.dumps({'families':sets,'freshStockReaimReceipts':cameras,'freshStockFirstHitByOwner':vis,'selectedOwners':len(used),'selectedModels':len(sets),'sourcePin':D['receipt']['source'],'scope':'Existing whole original owners only. Broad selected only if >=100 current stock same-eye reaim wall pixels. A/B exact current rank or recorded advisory rejoined. No code38/short16 native-material holds included.'},indent=2)+'\n')
print('selected',len(sets),len(used),'broad visible',vis)
