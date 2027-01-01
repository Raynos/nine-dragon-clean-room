"""H16 to current H17 source-only revalidation. Compare full native row multiset
without collapsing duplicate (piece,cell,nth) cut fragments. Raw address census
and corrected active source geometry are intentionally independent."""
import gzip,json,pathlib,sys,collections,hashlib,math
O,N=map(pathlib.Path,sys.argv[1:3]);P=N/'publish'
load=lambda p:json.load(gzip.open(p) if p.suffix=='.gz' else open(p))
A=load(O/'current-native-ledger.json.gz');B=load(N/'current-native-ledger.json.gz')
oc=load(O/'current-native-receipt.json');nc=load(N/'current-native-receipt.json')
assert oc['nativeInfo']['source']=='7b8b3eaf09dc262ff3538e605e7c3244a37980ab'
assert nc['nativeInfo']['source']=='d00d9d57cf9b2e4a14218855803c5b120889d070'
key=lambda r:(str(r['piece']),r['cell'],r['row'],r['pieceIndex'])
canon=lambda r:json.dumps(r,sort_keys=True,separators=(',',':'))
assert len(A['rows'])==len(B['rows']) and all(key(x)==key(y) for x,y in zip(A['rows'],B['rows']))
assert len(A['pieces'])==len(B['pieces']) and all(str(x['piece'])==str(y['piece']) for x,y in zip(A['pieces'],B['pieces']))
fullA=collections.Counter(map(canon,A['rows']));fullB=collections.Counter(map(canon,B['rows']))
delta=[(x,y) for x,y in zip(A['rows'],B['rows']) if x!=y]
ids={str(x['piece']) for x,y in delta}
assert len(delta)==sum((fullA-fullB).values())==sum((fullB-fullA).values())
foot=load(N/'footprint-candidates.json')
assert ids=={r['rawID'] for r in foot['matchedRawHousing']}
pieceDelta=[(x,y) for x,y in zip(A['pieces'],B['pieces']) if x!=y]
assert ids=={str(x['piece']) for x,y in pieceDelta}
assert all(x['size']==[y['size'][2],y['size'][1],y['size'][0]] and x['center']==y['center'] and x['yaw']==y['yaw'] for x,y in pieceDelta)
assert all(x['far']==y['far'] and x['phone']==y['phone'] and x['near']==y['near'] and x['inside']==y['inside'] and x['hull']==y['hull'] and x['since']==y['since'] and x['staticSkyline']==y['staticSkyline'] for x,y in delta)
active=lambda r:r['far'] and r['phone'] and not r['near'] and not r['inside'] and not r['hull'] and not r.get('was') and not r.get('since')
assert sum(active(x) for x,y in delta)==14
pkey=lambda r:(str(r['piece']),r['cell'],r['row'])
ag=collections.defaultdict(list);bg=collections.defaultdict(list)
for r in A['rows']:ag[pkey(r)].append(r)
for r in B['rows']:bg[pkey(r)].append(r)
C=load(O/'publish/candidate-native-coverage.json.gz')
coverage={}
for k in ['exact','physicalOnly','heldOnly']:
 keys=[tuple(r) for r in C[k]]
 touched=[q for q in keys if q[0] in ids]
 exact=[q for q in keys if collections.Counter(map(canon,ag[q]))==collections.Counter(map(canon,bg[q])) and ag[q]]
 # Old candidate row tuple can name dormant variants; compare complete key multiset exact.
 assert len(set(keys))==len(keys)
 coverage[k]={'previousRows':len(keys),'allCurrentNativeKeyMultisetsExact':len(exact),'affectedByFootprintCorrection':len(touched),'affectedKeys':touched,'notCurrentExact':[q for q in keys if q not in set(exact)]}
 assert len(exact)==len(keys)
for k in ['housingExact','housingPhysicalOnly','housingHeldOnly']:
 touched=[x for x in C[k] if str(x) in ids]
 coverage[k]={'previousHousingIDs':len(C[k]),'affectedByFootprintCorrection':len(touched),'affectedIDs':touched}
# Every prior raw guard key is still present in the exact current raw source register.
keys={tuple(x) for x in C['guardedClosedAddresses']};found=set();touch=[];correctedFaces=[];rawViewsByOwner=collections.Counter()
oldPiece={str(o['piece']):o for o,n in pieceDelta};newPiece={str(n['piece']):n for o,n in pieceDelta}
def analyticSide(p,name):
 x,y,z=p['center'];hx,hy,hz=[v/2 for v in p['size']];yaw=math.radians(p['yaw'])
 axis=name[0];sign=1 if name[1]=='+' else -1
 assert axis in ('x','z') and name[1] in ('+','-'),name
 turn=yaw+(sign*math.pi/2 if axis=='x' else (0 if sign>0 else math.pi))
 off=hx if axis=='x' else hz;wide=2*(hz if axis=='x' else hx);nx=math.sin(turn);nz=math.cos(turn);tx=math.cos(turn);tz=-math.sin(turn)
 return {'at':[x+nx*off-tx*wide/2,y-hy,z+nz*off-tz*wide/2],'turnDeg':math.degrees(turn),'normal':[nx,0,nz],'tangent':[tx,0,tz],'wide':wide,'high':2*hy,'deep':2*off}
def dot(a,b):return sum(x*y for x,y in zip(a,b))
for file in sorted((N/'register').glob('view-addresses-*.json.gz')):
 for cell in load(file):
  for r in cell['rows']:
   owner={str(o[1]) for o in r['o']};corr=owner&ids
   for v in r['v']:
    k=(cell['cell'],r['f'][0],v[0],v[1],v[2],r['f'][1])
    if k in keys:
     assert k not in found;found.add(k)
     if corr:touch.append({'key':k,'correctedOwners':sorted(corr)})
    rawViewsByOwner.update(corr)
   if not corr:continue
   assert len(corr)==1 and len(owner)==1
   id=next(iter(corr));f=r['f'];side=f[0].split(' ')[-1]
   old=analyticSide(oldPiece[id],side);new=analyticSide(newPiece[id],side)
   actualAt=f[2:5];actualTurn=f[5];actualWide=f[6];actualHigh=f[7];before=f[8];actualDeep=f[9]
   oldShift=[x-y for x,y in zip(actualAt,old['at'])]
   newShift=[x-y for x,y in zip(actualAt,new['at'])]
   # Worker front archive still exactly matches old, physically stale orientation/extent under corrected current footprint.
   assert max(map(abs,oldShift))<.001 and abs(actualWide-old['wide'])<.001 and abs(actualHigh-old['high'])<.001 and abs(actualDeep-old['deep'])<.001 and abs((actualTurn-old['turnDeg']+180)%360-180)<.001
   plane=dot(newShift,new['normal']);tangent=dot(newShift,new['tangent'])
   assert abs(plane)>.25 and abs(actualWide-new['wide'])>.55
   correctedFaces.append({'owner':id,'cell':cell['cell'],'face':f[0],'ordinal':f[1],'sourceTurn':actualTurn,'rawBefore':before,'rawClosedAddresses':len(r['v']),'rawFaceAt':actualAt,'oldExpected':old,'currentExpected':new,'rawPlaneOffsetFromCorrectedM':round(plane,6),'rawTangentStartOffsetFromCorrectedM':round(tangent,6),'rawWideMinusCorrectedM':round(actualWide-new['wide'],6),'rawDeepMinusCorrectedM':round(actualDeep-new['deep'],6),'currentClosedAddressKeys':[ [cell['cell'],f[0],v[0],v[1],v[2],f[1]] for v in r['v'] ],'scope':'Raw archive still has old face plane; hold current source face fit until per-address mapped current guard geometry is proven.'})
assert found==keys
assert not touch
oldreg=load(O/'register/register-summary.json');newreg=load(N/'register/register-summary.json')
regfiles={}
for f in sorted((N/'register').iterdir()):
 if not f.is_file():continue
 old=O/'register'/f.name
 a=hashlib.sha256(old.read_bytes()).hexdigest() if old.exists() else None;b=hashlib.sha256(f.read_bytes()).hexdigest()
 regfiles[f.name]={'oldSHA256':a,'currentSHA256':b,'byteExact':a==b}
assert all(v['byteExact'] for k,v in regfiles.items() if k not in ('register-summary.json','sills.json','run.log'))
summary={'oldPin':oc['nativeInfo']['source'],'currentPin':nc['nativeInfo']['source'],'releaseSHA256':nc['nativeInfo']['releaseSHA256'],'sameRawRelease':oc['nativeInfo']['releaseSHA256']==nc['nativeInfo']['releaseSHA256'],'rawHouseIDs':newreg['housingBlocks'],'rawClosedAddressCount':newreg['privateViews'],'rawRegisterFaces':newreg['faces'],'allNativeTargetRows':len(B['rows']),'fullNativeMultisetExactRows':sum((fullA&fullB).values()),'nativeChangedRows':len(delta),'activeFARPhoneChangedRows':sum(active(x) for x,y in delta),'dormantCutHistoricalChangedRows':sum(bool(x.get('was')) and not x['far'] for x,y in delta),'exactRowCellPieceIndexIdentityDrift':0,'activeTargetPieces':len(B['pieces']),'activeChangedPieceIDs':sorted(ids),'newOrRemovedActivePieceIDs':0,'newTargetDescendants':foot['expandedTargetCount']-foot['baseTargetCount'],'coverage':coverage,'oldGuardAddresses':len(keys),'allPriorGuardKeysStillPresentRaw':len(found),'priorGuardAffectedByCorrectedOwner':len(touch),'rawWorkerFacesMatchedToOldPlaneButStaleCurrent':len(correctedFaces),'rawClosedAddressesOnCorrectedOwner':sum(r['rawClosedAddresses'] for r in correctedFaces),'correctedOwnersRawAddressCounts':dict(rawViewsByOwner),'rawPlaneOffsetMagnitudeM':sorted({abs(x['rawPlaneOffsetFromCorrectedM']) for x in correctedFaces}),'rawWidthShiftMagnitudeM':sorted({abs(x['rawWideMinusCorrectedM']) for x in correctedFaces}),'rawRegisterBytes':regfiles,'scope':'Full current target-native row arrays compared as multisets with stable identity; prior candidate and raw address register revalidation only. Raw counts unchanged. Corrected current source face physical guard mapping is not yet verified; hold these 14 owners/555 raw address projections before any new current fit. No new assets, gameplay or source changes.'}
(P/'source-lineage-delta.json').write_text(json.dumps(summary,indent=2)+'\n')
(P/'corrected-native-row-delta.json').write_text(json.dumps([{'key':key(x),'before':x,'after':y,'changedFields':[k for k in x if x[k]!=y[k]]} for x,y in delta],indent=2)+'\n')
(P/'corrected-active-piece-delta.json').write_text(json.dumps([{'before':x,'after':y} for x,y in pieceDelta],indent=2)+'\n')
(P/'corrected-raw-worker-plane-hold.json.gz').write_bytes(gzip.compress(json.dumps(correctedFaces,separators=(',',':')).encode(),mtime=0))
print(json.dumps({k:v for k,v in summary.items() if k!='rawRegisterBytes'},indent=2))
