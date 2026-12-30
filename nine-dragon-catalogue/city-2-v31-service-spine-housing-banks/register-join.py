"""Independently rejoin exact current closed aperture identities to full worker register."""
from pathlib import Path
import gzip,json,sys,collections,hashlib
P,R=map(Path,sys.argv[1:3]);d=json.load(gzip.open(P/'worker-guards.json.gz'))
target=collections.defaultdict(list)
for r in d['rows']:
 for b in r['clipped']:
  if b['kind'] in ('window','balcony') and b['hole']:
   key=(r['cell'],r['f']['id'],b['row'],b['col'],b['seed'])
   target[key].append((b['hole']['x'],b['hole']['y'],b['hole']['wide'],b['hole']['high']))
assert len(target)==d['receipt']['actualClosed']==sum(len(v) for v in target.values())
hits=set();mismatches=[];shards=[]
for f in sorted(R.glob('view-addresses-*.json.gz')):
 raw=gzip.decompress(f.read_bytes());shards.append((f.name,hashlib.sha256(raw).hexdigest()))
 for cell in json.loads(raw):
  for row in cell['rows']:
   for v in row['v']:
    k=(cell['cell'],row['f'][0],v[0],v[1],v[2]);matches=target.get(k)
    if not matches:continue
    assert len(matches)==1
    if max(abs(a-b) for a,b in zip(v[9:13],matches[0]))<=.000055:hits.add(k)
    else:mismatches.append(k)
assert len(shards)==22
assert hits==set(target) and not mismatches,(len(hits),len(target),mismatches[:10])
rec={'currentPin':d['receipt']['pin'],'protectedSourceClosedAddresses':len(target),'exactCurrentRegisterMatches':len(hits),'currentRegisterShards':shards,'coordinatesToleranceM':.000055,'scope':'Original stock closed aperture identities, not individually remodeled panes. Current worker register exact rejoin.'}
(P/'register-join-receipt.json').write_text(json.dumps(rec,indent=2)+'\n');print(len(hits),'exact current closed identities')
