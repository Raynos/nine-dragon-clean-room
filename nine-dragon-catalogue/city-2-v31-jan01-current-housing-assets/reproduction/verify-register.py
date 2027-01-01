from pathlib import Path
import sys,json,gzip,collections,hashlib
P,REG,PRIOR=map(Path,sys.argv[1:4])
data=json.load(gzip.open(P/'guarded-closed-addresses.json.gz')); actual={tuple(k):v for k,v in data}; assert len(actual)==len(data)
views={}; hashes={}
for f in sorted(REG.glob('view-addresses-*.json.gz')):
 hashes[f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
 for c in json.load(gzip.open(f)):
  for row in c['rows']:
   for v in row['v']:
    key=(c['cell'],row['f'][0],v[0],v[1],v[2],row['f'][1])
    if key not in actual:continue
    val=(tuple(v[9:13]),v[3],tuple(str(o[1]) for o in row['o']))
    assert key not in views;views[key]=val
assert len(views)==len(actual),(len(views),len(actual))
ownerMatch=0;ownerUnmatched=[]
for k,v in actual.items():
 aperture,kind,owners=views[k]
 assert max(abs(a-b)for a,b in zip(aperture,v['aperture']))<=0.000055 and kind==v['closedKind'],(k,v,views[k])
 if owners==(v['originalOwner'],):ownerMatch+=1
 else:
  assert not owners,(k,v,views[k]);ownerUnmatched.append(k)
old={tuple(x)for x in json.load(gzip.open(PRIOR/'city-2-v31-h22-current-source-audit/candidate-native-coverage.json.gz'))['guardedClosedAddresses']}
old23={tuple(k)for k,v in json.load(gzip.open(PRIOR/'h23-guarded-addresses.json.gz'))}
assert not set(actual)&old and not set(actual)&old23
out={'sourceCommit':json.load(open(REG/'register-summary.json'))['sourceCommit'],'currentRegisterShardsSHA256':hashes,'exactClosedAddressGuards':len(actual),'registerUniqueOwnerMatched':ownerMatch,'registerOwnershipUnmatched':len(ownerUnmatched),'alreadyH22Protected':len(set(actual)&old),'alreadyH23Protected':len(set(actual)&old23),'novelVsH22H23':len(actual),'priorH22Keys':len(old),'priorH23Keys':len(old23),'scope':'Independent cross-join exact archive cell, face, ordinal, row, col, seed, rounded aperture bounds and closed kind to current 22 canonical full register shards. Unique original source ownership matches for 2,054; 26 canonical address keys have no register ownership, independently tagged only by current exact worker source guard; do not promote unknown register ownership. These are preserved original aperture identities, not individually remastered window assets.'}
(P/'independent-register-guard-receipt.json').write_text(json.dumps(out,indent=2)+'\n');print({k:v for k,v in out.items()if k!='currentRegisterShardsSHA256'})
