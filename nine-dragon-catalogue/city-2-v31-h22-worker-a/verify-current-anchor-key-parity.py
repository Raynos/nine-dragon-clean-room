import hashlib,json,gzip,sys,collections
from pathlib import Path
P=Path(sys.argv[1]);planned={x['source']['piece']:x for x in json.load(gzip.open(P/'selected-current-anchor-plan.json.gz'))}
rows=collections.defaultdict(list)
for k,v in json.load(gzip.open(P/'guarded-closed-addresses.json.gz')):
 rows[v['originalOwner']].append([k[0],k[1],k[5],*k[2:5]])
owner=[]
for x,p in planned.items():
 keys=sorted(rows[x]);s=hashlib.sha256(json.dumps(keys,separators=(',',':')).encode()).hexdigest();assert s==p['rawClosedKeysSHA256'] and len(keys)==p['allRawClosedExactKeys'],(x,s,p['rawClosedKeysSHA256'],len(keys),p['allRawClosedExactKeys'])
 owner.append({'piece':x,'closedKeys':len(keys),'actualCurrentExactKeysSHA256':s,'queuedAssociationHashExact':True})
(P/'prior-plan-actual-closed-key-parity.json').write_text(json.dumps({'source':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','exactOwnerKeySetParity':len(owner),'actualCurrentClosedKeySum':sum(x['closedKeys']for x in owner),'ownerChecks':owner},indent=2))
