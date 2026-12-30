from pathlib import Path
import json, gzip, sys, collections, numpy as np
P=Path(sys.argv[1]);W=Path(sys.argv[2]);d=json.load(gzip.open(P/'native-faces.json.gz'));rows=d['targets'];fits=json.load(gzip.open(P/'placements.json.gz'));queue=json.load(open(P/'input-owner-queue.json'))['ranked'];lens=json.load(open(P/'source-lens-receipt.json'))
key=lambda r:(r['piece'],r['row'],r['cell'],*r['center'],*r['half'])
K={key(r) for r in rows}; q={key(r):r for r in queue};assert len(q)==124 and K<=q.keys()
coverage=[r for k,r in q.items() if k in K]
assert all(not r['nearCell'] and not r['possibleCards90'] and not r['possibleCards130'] and not r['skyline'] for r in coverage)
counts=collections.defaultdict(lambda:dict(queuedRows=0,eligibleRows=0,queuedPixels=0,eligiblePixels=0,eligibleWallPixels=0,sourceVisibleFirstHitPixels=0,geometryFaces=0,geometryAreaM2=0.))
for k,r in q.items():
 x=counts[r['paint']];x['queuedRows']+=1;x['queuedPixels']+=r['pixels']
 if k in K:x['eligibleRows']+=1;x['eligiblePixels']+=r['pixels'];x['eligibleWallPixels']+=r['wallPixels']
a=np.memmap(W/'stock.bin',dtype='float32',mode='r',shape=(600,960,12));b=np.memmap(W/'trial.bin',dtype='float32',mode='r',shape=(600,960,12));ids=np.rint(a[:,:,11]).astype(int);tid=np.rint(b[:,:,11]).astype(int);sel=ids>=0
assert not (sel & (a[:,:,10]!=0)).any() and not ((tid>=0)&(b[:,:,10]!=0)).any()
for i,n in zip(*np.unique(ids[sel],return_counts=True)):
 r=rows[i];counts[r['paint']['as']]['sourceVisibleFirstHitPixels']+=int(n)
for r,d in zip(rows,fits):
 assert key(r)==key(d['source']) and r['activePieceIndex']==d['source']['activePieceIndex'] and r['face']==d['source']['face']
 x=counts[r['paint']['as']];x['geometryFaces']+=bool(d['pockets']);x['geometryAreaM2']+=sum((c-a)*(e-b)*d['areaM2'] for a,b,c,e in d['pockets'])
assert sum(x['sourceVisibleFirstHitPixels'] for x in counts.values())==sum(x['eligibleWallPixels'] for x in counts.values())==lens['stockTargetVisiblePixels']==17133
for x in counts.values():
 assert x['sourceVisibleFirstHitPixels']==x['eligibleWallPixels']
old=json.load(gzip.open(sys.argv[3]))['targets']
assert not K.intersection(key(r) for r in old)
out=dict(source=json.load(open(P/'source-receipt.json'))['source'],queuedRows=len(q),exactMatchedRows=124,eligibleRows=len(K),eligibleStablePieces=len({r['piece'] for r in rows}),eligibleFaces=len(rows),queueBroadPixels=sum(r['pixels'] for r in queue),eligibleBroadPixels=sum(r['pixels'] for r in coverage),eligibleWallPixels=sum(r['wallPixels'] for r in coverage),allSourceFirstVisibleEligibleWallPixelsExactlyMatched=True,priorHour6OwnerOverlap=0,nearStreamTargetPixels=0,skylineOrCardPossibleCovers=0,designsByPaint=counts,scope='Remaining queue exact signature matching, actual current native source coarse raster at 960x600. No gameplay claim. Five slab and five phase-home rows held rather than applying wrong surface rules.')
(P/'source-coverage-receipt.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out,indent=2))
