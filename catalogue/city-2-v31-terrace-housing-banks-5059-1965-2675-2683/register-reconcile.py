"""Independent current exact worker guard to closed address register join; count addresses protected, not remastered."""
import json,gzip,collections,pathlib,sys,hashlib
P,REG,prior=map(pathlib.Path,sys.argv[1:4])
views=collections.defaultdict(list)
inputs={}
for f in sorted(REG.glob('view-addresses-*.json.gz')):
 inputs[f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
 for c in json.load(gzip.open(f)):
  for row in c['rows']:
   for v in row['v']:
    key=(c['cell'],row['f'][0],v[0],v[1],v[2])
    views[key].append((tuple(v[9:13]),row['f'][1],v[3],tuple(str(o[1]) for o in row['o'])))
result={};orphans=[]
for row in json.load(gzip.open(P/'worker-guards.json.gz'))['rows']:
 for b in row['clipped']:
  h=b['hole'];
  if not h:continue
  key=(row['cell'],row['f']['id'],b['row'],b['col'],b['seed'])
  rect=tuple(h[k] for k in ['x','y','wide','high'])
  hits=[x for x in views[key] if max(abs(v-w) for v,w in zip(rect,x[0]))<=0.000055]
  if len(hits)!=1:
   assert b['kind'] not in ('window','balcony'),(key,b['kind'],hits)
   orphans.append((key,b['kind']))
   continue
  assert b['kind'] in ('window','balcony'),(key,b['kind'])
  result[(*key,hits[0][1])]=dict(originalOwner=row['owner'],closedKind=hits[0][2],aperture=rect)
assert len(inputs)==22
old={tuple(x) for x in json.load(gzip.open(prior))['guardedClosedAddresses']}
out={'sourceCommit':json.load(open(REG/'register-summary.json'))['sourceCommit'],'workerGuardSHA256':hashlib.sha256((P/'worker-guards.json.gz').read_bytes()).hexdigest(),'currentRegisterShardsSHA256':inputs,'exactClosedAddressGuards':len(result),'previouslyInGuardSet':len(set(result)&old),'newClosedAddressGuardsVsH10':len(set(result)-old),'nonClosedApertures':len(orphans),'scope':'Exact existing closed address guard identities; no claim of remastering or replacing these window models. Full actual original worker hole, fixture and passage union retained.'}
(P/'guarded-closed-addresses.json.gz').write_bytes(gzip.compress(json.dumps([[k,v] for k,v in sorted(result.items())],separators=(',',':')).encode(),compresslevel=9))
(P/'current-register-guard-receipt.json').write_text(json.dumps(out,indent=2)+'\n')
print(out)
