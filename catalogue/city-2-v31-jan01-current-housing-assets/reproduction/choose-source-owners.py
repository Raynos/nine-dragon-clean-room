from pathlib import Path
import json,gzip,collections,math
p=Path('/tmp/nd2-housing-rebuild/proof')
data=json.load(gzip.open(p/'eligible-native-ledger.json.gz')); rows=data['rows']
seen={int(i):v for i,v in json.load(open(p/'screen-positive.json'))['seen'].items()}
workers=json.load(gzip.open(p/'worker-guards.json.gz'))['rows']; count=collections.Counter(str(r['owner']) for r in workers)
# First select broad source blocks with confirmed screen demand, then all enough-pixel neighboring owners to create a continuous scene.
pool=[i for i,v in seen.items() if max(v.values())>=5 and rows[i]['area']>=60 and count[rows[i]['piece']]>=2]
def score(i):
 r=rows[i];v=seen[i];maxc=max(v.values());orig=max([n for l,n in v.items() if not l.startswith('reaim')]+[0])
 return maxc+orig*.55+min(160,r['area']*.075)+min(45,sum(v.values())*.06)
selected=sorted(pool,key=score,reverse=True)[:180]
# Add strongly visible actual normal authored view residents, including Whole City and Tea Hill, to preserve a broader coherent context.
for l in ['golden-tea-hill','golden-whole-city','golden-train-bridge','zone-low-bridge','golden-own-window']:
 more=sorted([i for i in pool if i not in selected and seen[i].get(l,0)>5],key=lambda i:seen[i].get(l,0),reverse=True)[:18]
 selected.extend(more)
src=[dict(rows[i],stockIndex=i,firstHitByLens=seen[i]) for i in selected]
# Distinct physical architectural programs on original envelope, not random palette swaps.
designs=[
('tower-mechanical-belt','Three-stage deep mechanical belt and central broad relief, tier emphasis', 'H',.39,1),
('arcade-long-gallery','Long gallery fascia with repeated shallow lintel rebates', 'H',.31,2),
('paired-vertical-piers','Twin deep shaft-like pilaster reveals separated by stock pier', 'V',.43,3),
('alternating-recessed-buttress','Alternating one-sided sloping buttress channels', 'V',.38,4),
('triple-portal-bays','Three recessed bays with descending lintel ledge', 'G',.41,5),
('cross-frame-mass','Cross-frame four rectangular bay recesses around untouched masonry cross', 'G',.38,6),
('stepped-plinth','Low broad stepped plinth recess, thick upper cap', 'H',.45,7),
('angled-rainscreen-sawtooth','Asymmetric sloping sectional rain-screen bay relief', 'V',.32,8),
('wide-terrace-coffer','Deep wide terrace coffers with exposed framing', 'H',.40,9),
('small-service-pier','Compact continuous service riser reveal, stock perimeter', 'V',.26,10),
('double-storey-band','Double floor bands with unequal stepped lip sections', 'H',.29,11),
('arched-stepped-panel','Stepped broad center coffer, asymmetric depth profile', 'G',.35,12),
('tripartite-rainscreen','Three strong vertical channels across safe wider blank spans', 'V',.34,13),
('staggered-bay-panels','Staggered four panel subdivision and stock horizontal seams', 'G',.32,14),
('stacked-facade-ledges','Offset upper and lower bands, stepped deep upper reveal', 'H',.34,15),
('slender-corner-drain','Long slender drainage cassettes; asymmetric bottom kick', 'V',.31,16),
('wide-foundation-panel','Broad lower heavy cast panels with beveled returns', 'H',.43,17),
('louver-riser-module','Segmented vertical tapered riser recesses with three-step border', 'V',.29,18),
('gallery-window-spandrel','Staggered horizontal twin lintels, asymmetrical inset framing', 'H',.30,19),
('offset-masonry-grid','Offset large masonry panels with interior saddle profile', 'G',.37,20),
('split-rail-deck','Horizontal split coffer, upper shallow and lower deep', 'H',.29,21),
('tall-insulated-cladding','Vertical paired tapering large cladding channels', 'V',.30,22),
('thin-service-slab','Thin shallow envelope broad horizontal utility channel', 'H',.24,23),
('compact-reinforced-cell','Three compact opaque cells with nonplanar stepped frames', 'G',.30,24),
('weathered-riser-bank','Deep vertical central riser with alternating bevel edges', 'V',.36,25),
('perimeter-panel-sleeve','Long nested horizontal sleeve relief with offset ribs','H',.32,26),
('heavy-structural-crown','Long stepped tower crown mechanical panel cassette','G',.42,27),
('split-shaft-utility','Vertically divided asymmetric continuous enclosed shaft panel','V',.36,28),
]
# Assign top morphology examples first, across broad/horiz/vertical constraints, then use coherent morphology/group mapping.
D=[]
for i,(name,desc,axis,depth,variant) in enumerate(designs):
 D.append({'name':f'{i+1:02d}-{name}','description':desc,'axis':axis,'depth':depth,'variant':variant})
# choose at least two suitable original owners per family, avoiding pure dimension variants
assigned={}
def merits(r,d):
 hx,hy,hz=r['half'];wide=max(hx,hz)*2;deep=min(hx,hz)*2;H=hy*2
 shape=(wide*1.15/H if d['axis']=='H' else H/wide if d['axis']=='V' else 1.2/(abs(math.log(max(.1,wide/H)))+.6))
 # broad family and taller tower emphasis; geometry types differentiated independent of dimensions.
 if d['variant'] in [1,7,17,27]:shape*=min(3,H/12)*min(2,wide/5)
 if d['variant'] in [10,16,23,24]:shape*=min(2,12/max(H,1))*min(2,5/wide)
 return shape*math.sqrt(r['area'])*(.6+min(2,max(r['firstHitByLens'].values())/150))
for d in D:
 rest=[r for r in src if r['piece'] not in assigned]
 rest.sort(key=lambda r:merits(r,d),reverse=True)
 for r in rest[:3]:assigned[r['piece']]=d
for r in src:
 if r['piece'] in assigned:continue
 # Coherent orientation/size class, with nearby source group preferred.
 peers=[v for rr,v in assigned.items() if next((a for a in src if a['piece']==rr),{}).get('group')==r['group']]
 choices=peers or D
 d=max(choices,key=lambda d:merits(r,d)*(1+(sum(map(ord,r['group']+d['name']))%7)*.015))
 assigned[r['piece']]=d
for r in src:r['design']=assigned[r['piece']]
(p/'selected.json.gz').write_bytes(gzip.compress(json.dumps({'nativeInfo':data['nativeInfo'],'rows':src,'designs':D},separators=(',',':')).encode(),mtime=0))
(p/'design-plan.json').write_text(json.dumps({'sourcePin':data['nativeInfo']['source'],'scope':'Exact native current original housing owners, selected by actual source first-hit screen counts, not standalone architecture. Geometry variants differ in topology, direction and depth profile; paint is secondary.','designs':D,'counts':dict(collections.Counter(r['design']['name'] for r in src))},indent=2))
print('owners',len(src),'families',len(set(r['design']['name'] for r in src)),'sum first hit maxima',sum(max(r['firstHitByLens'].values()) for r in src),'original area',sum(r['area'] for r in src));print('top current camera',[(l,sum(r['firstHitByLens'].get(l,0) for r in src)) for l in ['reaim-1427-golden-bridges','reaim-4972-golden-bridges','golden-whole-city','golden-tea-hill','reaim-445-zone-dragon-gate']])
