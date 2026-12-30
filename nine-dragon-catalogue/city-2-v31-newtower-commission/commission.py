#!/usr/bin/env python3
"""Join current exact original New Tower far fragments to worker pane addresses and source-camera ranking."""
import csv,gzip,json,collections,pathlib,sys,math,hashlib
root=pathlib.Path(sys.argv[1]); out=root/'publish'
q=json.load(gzip.open(root/'tower-queue/newtower-source-queue.json.gz','rt'))
rows=q['rows']; bypiece={str(x['piece']):x for x in rows}
assert len(rows)==len(bypiece)==576
assert len({x['key'] for x in rows})==576
reg=root/'register'; summary=json.load(open(reg/'register-summary.json'))
groups={x['id']:x for x in json.load(gzip.open(reg/'groups.json.gz','rt'))}
native=json.load(open(root/'tower-queue/newtower-source-receipt.json'))
assert native['nativeInfo']['source']==summary['sourceCommit']
# Worker faces matched to exact stable housing identity; preserves all closed pane keys.
faces={}; fBy=collections.defaultdict(list)
with gzip.open(reg/'face-register.csv.gz','rt') as f:
 for r in csv.DictReader(f):
  if r['source_group']!='2700':continue
  k=(r['cell'],r['face'],int(r['ordinal']))
  assert r['source_match']=='unique' and k not in faces
  faces[k]=r; faces[k]['addresses']=[]
  fBy[r['source_piece']].append(k)
addresses={}; metadata=collections.Counter()
for f in sorted(reg.glob('view-addresses-*.json.gz')):
 for cell in json.load(gzip.open(f,'rt')):
  for fr in cell['rows']:
   k=(cell['cell'],fr['f'][0],fr['f'][1])
   if k not in faces: continue
   a=[]
   for v in fr['v']:
    addr=k+tuple(v[:3]); assert addr not in addresses
    addresses[addr]=faces[k]['source_piece'];a.append(v)
    metadata[v[3]]+=1
   assert len(a)==int(faces[k]['private_views'])
   faces[k]['addresses']=a
assert len(faces)==1106 and len(addresses)==11629==groups['2700']['windowViews']
nonHousing=[f for f in faces.values() if f['source_piece'] not in bypiece]
assert len(nonHousing)==36 and sum(len(f['addresses']) for f in nonHousing)==224
assert len(set(bypiece)-set(fBy))==36
(out/'newtower-unjoined-worker-sibling-faces.json.gz').write_bytes(gzip.compress(json.dumps(nonHousing,separators=(',',':')).encode(),mtime=0))
# Camera first-depth broad samples are not judged game-visible.
per=collections.defaultdict(dict); lens_ids=[]
for file in sorted((root/'area'/'output').glob('*.json')):
 d=json.load(open(file));assert d['pin']==summary['sourceCommit']
 lid=d['source']['id'];lens_ids.append(lid)
 for g in d['ranked']:
  if g['key']!='group:2700':continue
  for r in g['rows']:
   piece=str(r['piece']);owner=bypiece[piece];assert owner['cell']==r['cell'] and owner['row']==r['row'] and owner['center']==r['center'] and owner['half']==r['half']
   assert r['paint']==owner['paint']['as']
   assert lid not in per[piece]
   per[piece][lid]={'pixels':r['pixels'],'wallPixels':r['wallPixels'],'nearCell':r['nearCell'],'possibleCards130':r['possibleCards130'],'skyline':r['skyline']}
def sector(y):return 'lower' if y<325 else 'middle' if y<400 else 'upper'
ledger=[]; totals={}
for piece,r in bypiece.items():
 y=r['center'][1]; s=sector(y)
 fs=[faces[x] for x in fBy[piece]]; v=sum(len(x['addresses']) for x in fs)
 pp=per.get(piece,{})
 a=totals.setdefault(s,dict(owners=0,workerFaces=0,closedViews=0,sourceFacadeAreaM2=0,positiveAuthoredLensOwners=0,authoredFirstHitPixels=0,farNoCoverPixels=0,coverageByLens=collections.Counter()))
 a['owners']+=1;a['workerFaces']+=len(fs);a['closedViews']+=v;a['sourceFacadeAreaM2']+=sum(float(f['wide'])*float(f['high']) for f in fs)
 a['positiveAuthoredLensOwners']+=bool(pp);a['authoredFirstHitPixels']+=sum(x['pixels'] for x in pp.values())
 a['farNoCoverPixels']+=sum(x['pixels'] for x in pp.values() if not(x['nearCell'] or x['possibleCards130'] or x['skyline']))
 a['coverageByLens'].update({lid:x['pixels'] for lid,x in pp.items()})
 ledger.append(dict(owner=r,sector=s,closedViews=v,workerFaces=[dict(face=[f['cell'],f['face'],int(f['ordinal'])],dimensions=[float(f['wide']),float(f['high'])],addresses=f['addresses'],card=f['card_location_cue']) for f in fs],authoredSourceFirstHit=pp,rankScore=sum(x['pixels'] for x in pp.values() if not(x['nearCell'] or x['possibleCards130'] or x['skyline'])),status='commissioned; candidate renderer/model evidence separately tracked, not installed or live verified'))
ledger.sort(key=lambda a:(-a['rankScore'], -a['closedViews'], int(a['owner']['piece'])))
assert sum(x['closedViews'] for x in ledger)==11405
result=dict(sourcePin=summary['sourceCommit'],release=native['nativeInfo']['releaseSHA256'],housingRows=576,allGroupWorkerFaces=len(faces),allGroupClosedViews=len(addresses),directlyMatchedHousingWorkers=1070,directlyMatchedHousingClosedViews=11405,directlyMatchedHousingOwners=540,nonHousingSiblingWorkerFaces=36,nonHousingSiblingClosedViews=224,housingOwnersWithoutDirectWorkerFace=36,viewKinds=metadata,observedLenses=lens_ids,sectorTotals=totals,uniqueVisibleOwners=len(per),scope='Matched source worker address register and authored stock CPU visibility; coverage counts are sample sums across cameras, not unique windows, installed remasters or gameplay.')
(out/'newtower-commission-summary.json').write_text(json.dumps(result,indent=2)+'\n')
(out/'newtower-commission-ledger.json.gz').write_bytes(gzip.compress(json.dumps(ledger,separators=(',',':')).encode(),mtime=0))
with open(out/'newtower-owner-priority.csv','w') as f:
 w=csv.writer(f);w.writerow(['rank','stable_piece','active_piece_index','cell','native_row','height','sector','faces','closed_views','far_clear_source_samples','lens_count','status'])
 for i,x in enumerate(ledger,1):
  r=x['owner'];w.writerow([i,r['piece'],r['pieceIndex'],r['cell'],r['row'],r['center'][1],x['sector'],len(x['workerFaces']),x['closedViews'],x['rankScore'],len(x['authoredSourceFirstHit']),x['status']])
print(json.dumps(result,indent=2))
