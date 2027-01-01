import gzip,json,hashlib,collections,sys
from pathlib import Path
P=Path(__file__).resolve().parent;R=Path(sys.argv[1]);files=['crop-current-original-addresses.json.gz','carp-current-original-addresses.json.gz'];expect={f:json.load(gzip.open(P/f)) for f in files};selected=set(x['piece'] for a in expect.values() for x in a);actual=collections.defaultdict(list);parts=[];ambiguity=0
for p in sorted(R.glob('view-addresses-*.json.gz')):
 parts.append({'file':p.name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
 for cell in json.load(gzip.open(p)):
  for row in cell['rows']:
   so=[x for x in row['o'] if str(x[1]) in selected]
   if not so:continue
   if len(so)!=1 or len(row['o'])!=1:ambiguity+=1;continue
   x=so[0];owner=str(x[1]);actual[owner].append({'piece':owner,'group':str(x[0]),'cell':cell['cell'],'faceID':row['f'][0],'ordinal':row['f'][1],'closedViews':[[[cell['cell'],row['f'][0],row['f'][1],v[0],v[1],v[2]],v[3],v[9:13]] for v in row['v'] if not v[13]]})
assert ambiguity==0
result=[]
for f,records in expect.items():
 ids=set(x['piece'] for x in records);canonical=lambda a:sorted(a,key=lambda x:json.dumps([x['cell'],x['faceID'],x['ordinal']]))
 selectedActual=[x for k in ids for x in actual[k]];assert canonical(records)==canonical(selectedActual),f
 assert all(x['group']!='0' for x in records)
 keys=[tuple(v[0]) for a in records for v in a['closedViews']];assert len(keys)==len(set(keys))
 result.append({'file':f,'exactHousingOwners':len(ids),'originalSourceFronts':len(records),'originalClosedNonWalkAddresses':len(keys),'ambiguous':0,'group0TargetOwners':0})
out={'scope':'Independent exact current same-pin native worker face/closed address key/family/aperture rejoin; no actual rendered pixel-window proof or new windows. Group0 omitted from all selected source mask owners.','pin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','sourceRegisterParts':parts,'results':result,'crossScopeOwnersOverlap':len(set(x['piece'] for x in expect[files[0]])&set(x['piece'] for x in expect[files[1]]))}
(P/'current-exact-address-proof.json').write_text(json.dumps(out,indent=2));print(result,out['crossScopeOwnersOverlap'],len(parts))
