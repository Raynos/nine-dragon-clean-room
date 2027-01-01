import pathlib,json,csv,gzip,hashlib,collections,sys
R=pathlib.Path(__file__).resolve().parents[1]
A=pathlib.Path(sys.argv[1])
L=json.load(gzip.open(A/'current-native-ledger.json.gz'))
rank=json.load(gzip.open(A/'fresh-and-historical-current-source-owners.json.gz'))
priorRoof={str(x['owner'])for x in json.load(open(sys.argv[2]))['selectedOwners']}
prev=json.load(gzip.open(sys.argv[3])); prev=set(map(str,prev))
register=pathlib.Path(sys.argv[4])
record=collections.Counter(x['source_piece']for x in csv.DictReader(gzip.open(register,'rt')))
groups={'01-square-terrace-bank':['2322','2309'],'02-narrow-apron-deck':['43028'],'03-foundry-service-platform':['10831','10822'],'04-hanging-terrace-cap':['5383'],'05-tall-riveted-steel-shaft':['59217','59218','59171','59172'],'06-terminal-collar-shaft':['59219','59173'],'07-roof-truss-cross-girder':['59328'],'08-long-edge-channel':['59322','59316'],'09-braced-diagonal-box':['59401'],'10-train-bridge-splice-bar':['2555']}
selected=[]
for name,ids in groups.items():
 canon=None; targets=[]
 for id in ids:
  r=[x for x in L['rows']if x['piece']==id]; assert len(r)==1,(id,len(r)); x=r[0]
  hits=[t for t in rank if t['sourcePiece']==id and t['cell']==x['cell'] and t['row']==x['row'] and t['nativeMeshHash']==x['nativeMeshHash']]
  assert len(hits)==1 and hits[0]['status']=='not-previously-selected',(id,hits)
  hit=hits[0];assert max(t['score']for t in hit['observations'])>0 and x['far'] and x['phone'] and not x['near'] and not x['was'] and not x['inside'] and not x['hull'] and not x['since'] and not x['staticSkyline'] and x['paint']['as']in(18,19) and not record[id] and id not in priorRoof and id not in prev
  p=next(y for y in L['pieces']if y['piece']==id)
  if canon is None:canon=x
  assert all(abs(a-b)<1e-6 for a,b in zip(x['half'],canon['half'])) and x['paint']==canon['paint'],(id,x,canon)
  targets.append({'nativeRow':x,'originalPiece':p,'positiveObservations':hit['observations']})
 selected.append({'name':name,'canonical':ids[0],'targets':targets})
payload={'scope':'Source ranked fresh/H exact mesh and row match only; candidate placement per named canonical group. Current native full row bounds used, no arbitrary placement. Current closed aperture face-register zero intersections selected. Prior H23 roof material scope and prior H22 selected/held IDs excluded. Geometry not installed.','sourcePin':'9354cb494088c0af2cf7a01f7832feefa5a6b6a3','sourceLedgerSha256':hashlib.sha256((A/'current-native-ledger.json.gz').read_bytes()).hexdigest(),'currentRegisterSha256':hashlib.sha256(register.read_bytes()).hexdigest(),'rows':selected,'sourceModelCount':len(selected),'canonicalPhysicalPlacements':sum(len(g['targets'])for g in selected)}
(R/'source/selection.json').write_text(json.dumps(payload,indent=2))
print(payload['sourceModelCount'],payload['canonicalPhysicalPlacements'])
