import gzip,json,hashlib,collections,pathlib,sys
P,B,R=map(pathlib.Path,sys.argv[1:4])
def load(f):return json.load(gzip.open(f))
d=load(P/'housing-phase-data.json.gz');owners={str(s['piece']) for s in d['cells']};queue=load(B/'source-owner-queue.json.gz');fits=load(B/'placements.json.gz')
phase80=[r for r in queue if r['paint']['as']==80]
geomOwners={str(f['source']['piece']) for f in fits if f['pockets'] and not f.get('geometryHeld') and not f.get('screenGeometryHeld')}
assert owners<={str(r['piece']) for r in queue if 64<=r['paint']['as']<=80 and str(r['piece']) in geomOwners}
guardRows=[r for r in load(B/'worker-guards.json.gz')['rows'] if str(r['owner']) in owners]
assert {str(x['owner']) for x in guardRows}==owners
closed=[x for x in load(B/'guarded-closed-addresses.json.gz') if str(x[1]['originalOwner']) in owners]
S={tuple(x[0]):x[1] for x in closed};assert len(S)==len(closed)
# Re-derive current installed CityFronts/Passages directly using actual dressed native owner map.
# Packed static raw register may omit owner where raw source centroid differs, but exact runtime
# owner can be proved separately by unique nameOf/keyOf join across all current native pieces.
current=load(P/'current-worker-guards.json.gz')
def facekey(r):return (str(r['owner']),r['cell'],r['f']['id'])
directNames={str(x['owner']):x for x in current['receipt']['directNameReceipt']}
assert set(directNames)==owners and all(len(x['allCurrentNativePiecesWithKey'])==1 and str(x['allCurrentNativePiecesWithKey'][0]['piece'])==k for k,x in directNames.items())
liveRows={facekey(x):x for x in current['rows']};oldRows={facekey(x):x for x in guardRows};assert len(liveRows)==len(current['rows']) and len(oldRows)==len(guardRows)
assert set(liveRows)==set(oldRows)
for key,x in liveRows.items():
 y=oldRows[key]
 assert {a:b for a,b in x.items() if a!='sourceRow'}=={a:b for a,b in y.items() if a!='sourceRow'},key
direct={}
for row in current['rows']:
 for b in row['clipped']:
  if b['hole'] and b['kind'] in ('window','balcony'):
   key=(row['cell'],row['f']['id'],b['row'],b['col'],b['seed'])
   assert key not in direct
   direct[key]=dict(owner=str(row['owner']),aperture=tuple(b['hole'][k] for k in ('x','y','wide','high')),kind=b['kind'])
assert len(direct)==len(S)
views=collections.defaultdict(list);regHashes={}
for f in sorted(R.glob('view-addresses-*.json.gz')):
 regHashes[f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
 for cell in load(f):
  for row in cell['rows']:
   for v in row['v']:
    key=(cell['cell'],row['f'][0],v[0],v[1],v[2],row['f'][1])
    if key in S:views[key].append((tuple(v[9:13]),v[3],tuple(str(o[1]) for o in row['o'])))
assert len(regHashes)==22
rawOwnerPass=[]; rawOwnerAbsent=[]
for k,s in S.items():
 common=direct[k[:-1]]
 assert common['owner']==str(s['originalOwner']) and all(abs(v-w)<1e-10 for v,w in zip(s['aperture'],common['aperture'])) and s['closedKind'].startswith(common['kind']+'.'),(k,s,common)
 hits=[(a,kind,own) for a,kind,own in views[k] if max(abs(v-w) for v,w in zip(s['aperture'],a))<=.000055 and s['closedKind']==kind]
 assert len(hits)==1,(k,s,views[k])
 a,kind,own=hits[0]
 if str(s['originalOwner']) in own:rawOwnerPass.append(k)
 else:
  assert not own,(k,s,own)
  rawOwnerAbsent.append({'key':k,'directRuntimeOwner':str(s['originalOwner']),'rawRegisterOwners':own,'aperture':a,'kind':kind})
(P/'direct-guard-rejoin-receipt.json').write_text(json.dumps({'sourcePin':d['sourcePin'],'actualCurrentOwners':len(directNames),'allDirectRuntimeNameKeysUniqueAmongCurrentCityPieces':True,'actualCurrentFrontRecords':len(liveRows),'priorGuardRecordsExactExceptRowOrdinal':len(liveRows),'directRuntimeClosedAddressOwnersExact':len(direct),'rawRegisterClosedAddressAndApertureExact':len(S),'rawRegisterOwnerAndApertureExact':len(rawOwnerPass),'rawRegisterOwnerAbsentButUniqueCurrentRuntimeOwnerExact':len(rawOwnerAbsent),'rawOwnerAbsentRecords':rawOwnerAbsent,'currentRegisterShardSHA256':regHashes,'currentWorkerGuardsSHA256':hashlib.sha256((P/'current-worker-guards.json.gz').read_bytes()).hexdigest(),'scope':'All protected addresses exact current CityFronts and Passages data, exact direct dressed native whole owner unique globally by nameOf/keyOf. Raw register aperture and identity exact for all; raw owner association missing for some records, never silently trusted. No changed conflicting raw owner accepted.'},indent=2)+'\n')
rc=json.load(open(P/'packing-receipt.json'));f=[x for r in rc['records'] for x in r['perFace'] if not x['stockExact']]
receipt=dict(sourcePin=d['sourcePin'],acceptedExactOwners=len(owners),acceptedByNativePhase=dict(collections.Counter(str(s['paint']['as']) for s in d['cells'])),phase80Admitted=sum(str(r['piece']) in owners for r in phase80),phase80HeldAllOwners=sum(str(r['piece']) not in owners for r in phase80),phase80HeldWithPhysicalRelief=sum(str(r['piece']) in geomOwners and str(r['piece']) not in owners for r in phase80),phase64to79NoPhysicalReliefHeld=sum(64<=r['paint']['as']<=79 and str(r['piece']) not in geomOwners for r in queue),protectedCurrentClosedAddresses=len(S),rawRegisterOwnerAndApertureExact=len(rawOwnerPass),rawRegisterOwnerAbsentButUniqueCurrentRuntimeOwnerExact=len(rawOwnerAbsent),currentRuntimeFrontRecordsExact=len(liveRows),actualWorkerFronts=len(guardRows),actualWorkerHoles=sum(bool(b['hole']) for r in guardRows for b in r['clipped']),actualWorkerFixtures=sum(len(b['hung']) for r in guardRows for b in r['clipped']),actualWorkerWalk=sum(bool(b['walk']) for r in guardRows for b in r['clipped']),reliefFaces=len(f),reliefPockets=sum(x['pockets'] for x in f),exactActualTriangleGuardChecks=sum(x['actualReliefTriangleGuardChecks'] for x in f),barycentricSamples=sum(x['barycentricSamples'] for x in f),maxFloatPhaseError=max(x['maxFloatPhaseError'] for x in f),maxAnalyticPositionPhaseError=max(x['maxAnalyticPositionPhaseError'] for x in f),maxRoundedBytePhaseError=max(x['maxRoundedBytePhaseError'] for x in f),roundedByteBayMismatchSamples=sum(x['roundedByteBayMismatchSamples'] for x in f),guardSHA256=hashlib.sha256((B/'worker-guards.json.gz').read_bytes()).hexdigest(),placementsSHA256=hashlib.sha256((B/'placements.json.gz').read_bytes()).hexdigest(),scope='Current register independently rejoined for admitted exact original housing kind 64–79 and kind80 backwalls. True native phase semantics are distinct bare backwall 3.2m vs 3m housing, with effective source tag. Protected original addresses not newly installed windows; CPU geometry/phase only.')
(P/'guard-and-phase-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(receipt)
(P/'held-source-owners.json.gz').write_bytes(gzip.compress(json.dumps([{'piece':r['piece'],'cell':r['cell'],'phase':r['paint']['as'],'reason':'source fit not admitted (see current extraction holds / source geometry receipts); source unchanged'} for r in queue if str(r['piece']) not in owners]).encode(),mtime=0))
