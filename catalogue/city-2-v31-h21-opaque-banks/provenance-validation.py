"""Recheck current source register parity, current native queue and all manifold meshes independently."""
import json,gzip,csv,hashlib,sys,pathlib,collections,struct,numpy as np
P=pathlib.Path(sys.argv[1]);REG=pathlib.Path(sys.argv[2]);OLD=pathlib.Path(sys.argv[3]);ROOT=pathlib.Path(sys.argv[4]);LEDGER=pathlib.Path(sys.argv[5]);fit=json.load(gzip.open(P/'placements.json.gz'));owner={r['piece'] for r in fit}
assert len(owner)==len(fit) and len(owner)>0
ledger=json.load(gzip.open(LEDGER))['rows'];lby=collections.defaultdict(list)
for r in ledger:lby[(r['piece'],r['cell'],r['nativeMeshHash'])].append(r)
for r in fit:
 native=lby[(r['piece'],r['cell'],r['nativeHash'])];assert len(native)==1
 native=native[0]
 assert native['row']==r['row'] and native['pieceIndex']==r['pieceIndex']
 for k in ('center','half','rot','paint'):assert native[k]==r[k]
 assert native['far'] and native['phone'] and not any((native['near'],native['inside'],native['hull'],native['staticSkyline'],native['since'],native['was']))

cumulative=json.load(gzip.open(ROOT/'candidate-native-coverage.json.gz'))
legacy=json.load(gzip.open(ROOT/'prior-selected-owner-holds.json.gz'))
for k in ('exact','heldOnly','physicalOnly'):
 assert not owner&{str(r[0]) for r in cumulative[k]},k
assert not owner&{str(r) for r in legacy}
held=json.load(gzip.open(P/'held-native-rows.json.gz'));assert not ({r["piece"] for r in held}&owner)
assert all(r['piece'] not in owner for r in held)
qroot=pathlib.Path('nd2-v31-hour21-opaque-queue')
queue=json.load(gzip.open(qroot/'exact-opaque-owner-queue.json.gz'))['ready'];by={(r['piece'],r['group'],r['cell'],r['nativeHash']):r for r in queue}
selection=json.load(open(P/'model-selection.json'));visibility=selection['freshStockFirstHitByOwner']
housing=json.load(gzip.open(pathlib.Path('nd2-v31-hour21-housing-scale-preflight/eligible-whole-housing-queue.json.gz')))
assert not owner&{r['source']['piece'] for r in housing}
for r in fit:
 q=by[(r['piece'],r['group'],r['cell'],r['nativeHash'])]
 assert not q['materialHold']
 assert q['firstHitObservations'] or visibility.get(r['piece'],0)>=100
 assert r['center']==q['center'] and r['half']==q['half'] and r['rot']==q['rot'] and q['paint']==r['paint']
rowmatches=[];hashes={};currentParity={}
for f in sorted(REG.glob('view-addresses-*.json.gz')):
 h=hashlib.sha256(f.read_bytes()).hexdigest();o=OLD/f.name;assert o.exists();currentParity[f.name]=(h==hashlib.sha256(o.read_bytes()).hexdigest());hashes[f.name]=h
 for c in json.load(gzip.open(f)):
  for row in c['rows']:
   for a in row['o']:
    if str(a[1]) in owner:rowmatches.append([c.get('id'),row.get('face'),str(a[1])])
assert len(hashes)==22 and not rowmatches,rowmatches
f=REG/'face-register.csv.gz'
fronts=[r for r in csv.DictReader(gzip.open(f,'rt')) if r['source_piece'] in owner];assert not fronts,fronts
compare={'face-register.csv.gz':hashlib.sha256(f.read_bytes()).hexdigest()};currentParity['face-register.csv.gz']=compare['face-register.csv.gz']==hashlib.sha256((OLD/'face-register.csv.gz').read_bytes()).hexdigest()
# Independent welded edge incidence and direction; each closed manifold edge
# occurs exactly twice, one forward and one reverse, with positive volume.
checks=[]
for m in json.load(open(P/'representatives.json')):
 raw=(P/m['file']).read_bytes();jlen=struct.unpack('<I',raw[12:16])[0];g=json.loads(raw[20:20+jlen]);B=raw[28+jlen:]
 def a(i):
  k=g['accessors'][i];v=g['bufferViews'][k['bufferView']];n=1 if k['type']=='SCALAR' else 3
  return np.frombuffer(B,{5126:'<f4',5125:'<u4'}[k['componentType']],k['count']*n,v['byteOffset']+k.get('byteOffset',0)).reshape(-1,n)
 faces=[]
 for prim in g['meshes'][0]['primitives']:
  faces.append(a(prim['attributes']['POSITION'])[a(prim['indices']).reshape(-1,3)])
 T=np.concatenate(faces).astype(float);directed=collections.Counter()
 for t in T:
  v=[tuple(v) for v in np.round(t,6)]
  for i in range(3):directed[(v[i],v[(i+1)%3])]+=1
 assert all(c==1 and directed[(b,a)]==1 for (a,b),c in directed.items()),m['file']
 volume=np.einsum('ij,ij->i',T[:,0],np.cross(T[:,1],T[:,2])).sum()/6
 assert volume>0
 checks.append(dict(model=m['file'],uniqueUndirectedWeldedEdges=len(directed)//2,nonManifoldEdges=0,negativeOrDegenerateVolume=False,closedVolumeM3=float(volume),triangles=len(T)))
receipt={'wholeSplitHeldNativeRows':len(held),'wholeSplitHeldOwners':sorted({r['piece'] for r in held}),'rootSourceCommit':json.load(open(P/'source-native-receipt.json'))['source'],'selectedStableOwners':len(owner),'exactResidualQueueRows':len(fit),'priorCoverageOverlap':0,'closedWorkerAddresses':len(rowmatches),'matchAnyWorkerFront':len(fronts),'currentRegisterFileHashes':hashes,'currentRegisterFaceSHA':compare,'priorRegisterByteParity':currentParity,'currentPhysicalLedgerSHA256':hashlib.sha256(LEDGER.read_bytes()).hexdigest(),'independentCurrentPhysicalRows':len(fit),'manifoldChecks':checks}
(P/'provenance-validation.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2))
