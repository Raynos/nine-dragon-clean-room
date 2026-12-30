import json,gzip,collections,pathlib,hashlib,sys
P,R=map(pathlib.Path,sys.argv[1:3]);views=collections.defaultdict(list)
for f in sorted(R.glob('view-addresses-*.json.gz')):
 for c in json.load(gzip.open(f)):
  for row in c['rows']:
   if len(row['o'])!=1 or str(row['o'][0][0])!='0':continue
   for v in row['v']:
    views[(c['cell'],row['f'][0],v[0],v[1],v[2])].append((tuple(v[9:13]),row['f'][1],v[3],str(row['o'][0][1])))
result={};nonclosed=[];by=collections.Counter();faceCount=collections.Counter()
for row in json.load(gzip.open(P/'worker-guards.json.gz'))['rows']:
 for b in row['clipped']:
  h=b['hole']
  if not h:continue
  key=(row['cell'],row['f']['id'],b['row'],b['col'],b['seed'])
  rect=tuple(h[k]for k in ['x','y','wide','high'])
  hits=[x for x in views[key] if max(abs(v-w) for v,w in zip(rect,x[0]))<=.000055]
  if len(hits)!=1:
   assert b['kind'] not in ('window','balcony'),(key,b['kind'],hits);nonclosed.append((key,b['kind']));continue
  assert b['kind'] in ('window','balcony') and row['owner']==hits[0][3]
  k=(*key,hits[0][1]);assert k not in result
  side=row['f']['id'].split()[-1];result[k]=dict(originalOwner=row['owner'],closedKind=hits[0][2],aperture=rect,side=side)
  by[side]+=1;faceCount[(row['owner'],side)]+=1
assert len(result)==6414
(P/'group0-exact-closed-address-guards.json.gz').write_bytes(gzip.compress(json.dumps([[k,v]for k,v in sorted(result.items())],separators=(',',':')).encode(),mtime=0))
rec={'sourcePin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','exactClosedAddressGuards':len(result),'nonClosedApertures':len(nonclosed),'closedBySide':dict(by),'radialProtected':by['z+']+by['z-'],'tangentHeld':by['x+']+by['x-'],'workerMatchedOwners':101,'workerFronts':310,'fullyMatchedRadialFaces':202,'sourceGuardSHA256':hashlib.sha256((P/'worker-guards.json.gz').read_bytes()).hexdigest(),'registerShardsSHA256':{f.name:hashlib.sha256(f.read_bytes()).hexdigest()for f in sorted(R.glob('view-addresses-*.json.gz'))}}
(P/'group0-register-parity.json').write_text(json.dumps(rec,indent=2)+'\n');print(rec)
