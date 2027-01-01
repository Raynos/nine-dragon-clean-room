import pathlib,json,gzip,sys,collections,math,hashlib
P,REG=map(pathlib.Path,sys.argv[1:3]);rows=json.load(gzip.open(P/'source-archive-faces.json.gz'));mapped=json.load(gzip.open(P/'optional-corrected-guard-mapping.json.gz'));adm=json.load(gzip.open(P/'actual-worker-admission.json.gz'))
priorKeys=set(tuple(k) for r in rows for k in r['prior']['currentClosedAddressKeys']);assert len(priorKeys)==555
actualKeys=set(); shardHashes={};targetFaces={(r['prior']['cell'],r['prior']['face']) for r in rows}
for f in sorted(REG.glob('view-addresses-*.json.gz')):
 shardHashes[f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
 for c in json.load(gzip.open(f)):
  for r in c['rows']:
   if (c['cell'],r['f'][0]) not in targetFaces:continue
   for v in r['v']:actualKeys.add((c['cell'],r['f'][0],v[0],v[1],v[2],r['f'][1]))
assert len(shardHashes)==22
assert actualKeys==priorKeys,(len(actualKeys),len(priorKeys),len(actualKeys-priorKeys),len(priorKeys-actualKeys))
assert len(rows)==len(mapped)==54
mcheck=collections.Counter();keysByOwner=collections.defaultdict(set)
for r,m in zip(rows,mapped):
 assert m['owner']==r['prior']['owner'] and m['archivedFace']==r['prior']['face']
 if m['owner']=='3390':assert not m.get('optionalSafe');mcheck['heldParentFaces']+=1;continue
 assert m['optionalSafe'];f=r['raw'];F=m['correctedFace'];k=F['wide']/f['wide'];assert math.isclose(k,m['horizontalScale'],abs_tol=1e-10)
 # actual mapped face should fit exact float32 source bounding box, matching native plane orientation.
 N=(math.sin(math.radians(F['turn'])),math.cos(math.radians(F['turn'])))
 T=(math.cos(math.radians(F['turn'])),-math.sin(math.radians(F['turn'])))
 c=[m['sourceNative']['currentBox'][q] for q in ('x','y','z')]
 xyz=F['at']
 plane=(xyz[0]-c[0])*N[0]+(xyz[2]-c[2])*N[1]
 assert abs(plane-F['deep']/2)<1e-5,(m['owner'],m['archivedFace'],plane,F['deep'])
 assert abs((xyz[0]-c[0])*T[0]+(xyz[2]-c[2])*T[1]+F['wide']/2)<1e-5
 assert abs(xyz[1]+F['high']/2-c[1])<1e-5
 # Validate raw preserve complete archived identity and all semantic fields, changing only geometrical x/width.
 old=f['bays'];new=m['correctedRaw'];assert len(old)==len(new)
 for a,b in zip(old,new):
  for field in ('row','col','seed','dice','fill','walk','deep','shadeFrom','sheltered','shortHall','reveal','insetCounter','y','high'):
   assert a.get(field)==b.get(field),(m['owner'],field)
  for field in ('x','wide'):assert math.isclose(b[field],a[field]*k,abs_tol=1e-8)
  assert bool(a.get('hole'))==bool(b.get('hole'))
  if a.get('hole'):
   for field in ('x','wide'):assert math.isclose(b['hole'][field],a['hole'][field]*k,abs_tol=1e-8)
   for field in ('y','high'):assert a['hole'][field]==b['hole'][field]
  assert len(a['hung'])==len(b['hung'])
  for u,v in zip(a['hung'],b['hung']):
   for field in set(u)-{'x','wide'}:assert u[field]==v[field]
   for field in ('x','wide'):assert math.isclose(v[field],u[field]*k,abs_tol=1e-8)
   mcheck['rawFixtureIdentityChecks']+=1
  mcheck['rawBayIdentityChecks']+=1
 for g in m['closedGuards']:
  K=(m['cell'],m['archivedFace'],g['row'],g['col'],g['seed'],r['prior']['ordinal'])
  assert K in actualKeys and K not in keysByOwner[m['owner']];keysByOwner[m['owner']].add(K)
  # Corrected world corners exactly on optional new plane and inside corrected horizontal envelope.
  for x,y,z in g['correctedWorldCorners']:
   a=x-xyz[0];b=z-xyz[2];px=a*T[0]+b*T[1]
   assert abs(a*N[0]+b*N[1])<=1e-6
   assert -1e-6<=px<=F['wide']+1e-6 and xyz[1]-1e-6<=y<=xyz[1]+F['high']+1e-6
  mcheck['correctedClosedWorldGuards']+=1;mcheck['correctedWorldCorners']+=4
 mcheck['optionalFaces']+=1
 assert m['clippedOriginal']==m['clippedCorrected']
 assert m['closedOriginal']==m['closedCorrected']
 mcheck['clippedBayIdentityChecks']+=m['clippedCorrected'];mcheck['clippedFixtureIdentityChecks']+=len(m['correctedFixtureGuards'])
 assert all(x in m['sourceNative'] for x in ('nth','name','currentBox'))
sets={s['mode']:s for s in adm['scenarios']}
assert len(sets['stock-no-covers']['admitted'])==790 and len(sets['dragon-gate-ready']['admitted'])==0
assert len(sets['all-open-card-covers']['admitted'])==0
assert len(sets['skyline-only']['admitted'])==790
covered=adm['actual'];assert all(any('dragon-gate' in b['covers'] for b in x['solids'] if not b['box'].get('since')) for x in covered)
assert sum(map(len,keysByOwner.values()))==530 and len(keysByOwner)==13
other=priorKeys-set.union(*keysByOwner.values());assert len(other)==25
result={'sourcePin':json.load(open(REG/'register-summary.json'))['sourceCommit'],'archiveAllRawClosedIdentitiesRejoined':len(actualKeys),'archiveCurrentRegisterShardCount':len(shardHashes),'archiveKeysSameAsH17':True,'activeDragonGateReadyWorkerBays':0,'stockNoCoverActualWorkerBays':790,'allCurrentSelectedSourcePiecesCoveredByDragonGate':len(covered),'optionalOwners':len(keysByOwner),'checks':dict(mcheck),'heldClosedParent3390':len(other),'heldOriginalKeys':sorted(other),'optionalGuardRegisterIdentities':{k:sorted(v) for k,v in keysByOwner.items()},'registerSHA256':shardHashes,'scope':'Exact current archived raw addresses, transformed candidate optional guard coordinates and real worker admission independently reconciled. No active geometry or worker modification.'}
(P/'independent-optional-mapping-validation.json').write_text(json.dumps(result,indent=2)+'\n');print({k:v for k,v in result.items() if k not in ['heldOriginalKeys','optionalGuardRegisterIdentities','registerSHA256']})
