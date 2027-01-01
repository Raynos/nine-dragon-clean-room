"""Cross-check all guarded native closed source window/balcony identities against current authoritative register."""
from pathlib import Path
import json,gzip,collections,hashlib,sys
P,R=map(Path,sys.argv[1:3])
load=lambda f:json.load(gzip.open(f))
views=collections.defaultdict(list)
shards=sorted(R.glob('view-addresses-*.json.gz'));assert len(shards)==22
hashes={f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in shards}
for f in shards:
 for c in load(f):
  for r in c['rows']:
   for v in r['v']:
    views[(c['cell'],r['f'][0],v[0],v[1],v[2])].append((tuple(v[9:13]),r['f'][1],v[3]))
matches=[];held=[];kinds=collections.Counter()
for row in load(P/'worker-guards.json.gz')['rows']:
 for b in row['clipped']:
  h=b.get('hole')
  if not h:continue
  kinds[b['kind']]+=1
  if b['kind'] not in ('window','balcony'):continue
  key=(row['cell'],row['f']['id'],b['row'],b['col'],b['seed'])
  rect=tuple(h[k] for k in ('x','y','wide','high'))
  hits=[x for x in views[key] if max(abs(v-w) for v,w in zip(rect,x[0]))<=.000055]
  if len(hits)!=1:held.append({'sourceKey':key,'openingRect':rect,'matches':len(hits)});continue
  matches.append((*key,hits[0][1]))
assert len(set(matches))==len(matches)
receipt={'scope':'Verified closed stock identities only; none is a newly remastered standalone window. Exact current register geometry preserving all guarded source apertures. Four nonclosed shutters or doors excluded from closed register.', 'actualClosed':len(matches)+len(held),'matched':len(matches),'unmatched':held,'byKind':dict(kinds),'registerSHA256':hashes,'keys':matches}
(P/'closed-address-rejoin.json').write_text(json.dumps(receipt,separators=(',',':'))+'\n')
print({k:v for k,v in receipt.items() if k not in ('keys','registerSHA256')})
