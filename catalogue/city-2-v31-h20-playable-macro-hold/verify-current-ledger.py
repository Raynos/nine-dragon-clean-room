"""Independent verification of exact current native source owner masks against root ledger."""
import json,gzip,pathlib,collections,hashlib,sys
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(sys.argv[1]);d=json.load(open(P/'macro-extraction-receipt.json'));ledger=json.load(gzip.open(R/'current-native-ledger.json.gz'))['rows'];M=collections.defaultdict(list)
for x in ledger:M[str(x['piece'])].append(x)
u={};lens=[]
for l in d['lenses']:
 for a in l['admitted']:
  matches=M[a['piece']];assert len(matches)==1,(a['piece'],len(matches))
  m=matches[0];assert m['cell']==a['cell'] and m['nativeMeshHash']==a['sourceHash'] and m['center']==a['center'] and m['half']==a['half'] and m['paint']['as']==a['paint'] and m['far'] and m['was'] is None
  u[a['piece']]=a
 lens.append({'lens':l['name'],'owners':len(l['admitted']),'sourceM2':l['sourceUprightM2'],'stockFarContextCells':sum(not x['target'] for x in l['rows']),'stockFarContextTriangles':sum(x['triangles'] for x in l['rows'] if not x['target']),'targetTriangles':sum(x['triangles'] for x in l['rows'] if x['target']),'sourceRankedWallSamples':l['sourceRankedWallSamples']})
rec={'pin':d['nativeInfo']['source'],'scope':'Independent current root native ledger exact whole owner/source native hash/OBB/paint rejoin. Source physical scope and ranked projected observations separated; no rendered macro pixel or new GLB claim.','currentLedgerSHA256':hashlib.sha256((R/'current-native-ledger.json.gz').read_bytes()).hexdigest(),'lens':lens,'uniqueOwnersIncludingCPUQueue':len(u),'uniqueUprightAreaM2':sum(a['area'] for a in u.values()),'housingOwners':sum(64<=a['paint']<=80 for a in u.values()),'renderReadyFullContextUniqueOwners':len({a['piece'] for l in d['lenses'] if not l.get('compactContext') for a in l['admitted']})}
(P/'current-root-ledger-parity.json').write_text(json.dumps(rec,indent=2)+'\n');print(rec)
