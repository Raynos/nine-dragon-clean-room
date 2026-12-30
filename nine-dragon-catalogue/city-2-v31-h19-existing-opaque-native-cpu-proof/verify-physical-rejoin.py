"""Independent exact stable physical row rejoin, preserving H19 current identity across H18 index drift."""
import sys,pathlib,json,gzip,hashlib,collections
P=pathlib.Path(sys.argv[1]);old=pathlib.Path(sys.argv[2]);ledger=pathlib.Path(sys.argv[3]);rows=json.load(gzip.open(ledger))['rows'];D=json.load(gzip.open(P/'current-opaque-source.json.gz'));F=json.load(gzip.open(old/'placements.json.gz'));H=json.load(open(P/'held-native-material-owners.json'))
by=collections.defaultdict(list)
for r in rows:by[(r['piece'],r['cell'],r['nativeMeshHash'])].append(r)
fmap={(r['piece'],r['cell'],r['nativeHash']):r for r in F};records=[]
for s in D:
 key=s['piece'],s['cell'],s['nativeHash'];a=by[key];assert len(a)==1;v=a[0];f=fmap[key];assert s['fit']==f
 assert v['row']==s['nth'] and v['pieceIndex']==s['pieceIndex']
 for k in ('center','half','paint','rot'):assert v[k]==s[k]==f[k]
 assert v['far'] and v['phone'] and not any([v['near'],v['inside'],v['hull'],v['staticSkyline'],v['was'],v['since']])
 records.append(dict(piece=s['piece'],cell=s['cell'],nativeHash=s['nativeHash'],previousRow=f['previousRow'],currentRow=s['nth'],previousPieceIndex=f['previousPieceIndex'],currentPieceIndex=s['pieceIndex'],oldRankRowDrift=s['nth']!=f['previousRow'],oldRankPieceIndexDrift=s['pieceIndex']!=f['previousPieceIndex'],physicalIdentityCurrentTrue=True))
assert len(D)==30 and len(H)==9 and len(F)==39
assert set(r['piece'] for r in D).isdisjoint(r['piece'] for r in H)
for h in H:
 a=by[h['piece'],h['cell'],h['nativeHash']];assert len(a)==1
 v=a[0];assert v['row']==h['nth'] and v['pieceIndex']==h['pieceIndex'] and v['paint']==h['paint'] and v['half']==h['half']
 assert h['paint']['as']==38 or h['paint']['as']==16 and (h['half'][1]*2<1.2 or h['piece']=='23741')
receipt={'sourcePin':json.load(open(P/'source-receipt.json'))['nativeInfo']['source'],'currentLedgerSHA256':hashlib.sha256(ledger.read_bytes()).hexdigest(),'frozenFitSHA256':hashlib.sha256((old/'placements.json.gz').read_bytes()).hexdigest(),'admittedExactPhysicalRows':len(records),'heldMaterialExactRows':len(H),'oldRankNthDrifts':sum(r['oldRankRowDrift'] for r in records),'oldRankPieceIndexDrifts':sum(r['oldRankPieceIndexDrift'] for r in records),'records':records}
assert receipt['currentLedgerSHA256']==json.load(open(P/'source-receipt.json'))['currentPhysicalLedgerSHA256']
(P/'physical-rejoin-validation.json').write_text(json.dumps(receipt,indent=2)+'\n')
print({k:v for k,v in receipt.items() if k!='records'})
