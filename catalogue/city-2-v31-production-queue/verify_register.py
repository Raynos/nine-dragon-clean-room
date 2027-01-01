import pathlib,csv,gzip,json,sys,hashlib
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
p=root/'nd2-v31-hour5-root';reg=p/'register';pub=p/'publish'
housing=json.load(gzip.open(reg/'housing-blocks.json.gz','rt'))
faces=set();views=set();closed=0
with gzip.open(reg/'face-register.csv.gz','rt') as f:
 for r in csv.DictReader(f):
  k=(r['cell'],r['face'],int(r['ordinal']))
  assert k not in faces and float(r['wide'])>0 and float(r['high'])>0;faces.add(k)
  closed+=int(r['private_views'])
count=0
for f in sorted(reg.glob('view-addresses-*.json.gz')):
 for c in json.load(gzip.open(f,'rt')):
  for row in c['rows']:
   fk=(c['cell'],row['f'][0],row['f'][1]);assert fk in faces
   for v in row['v']:
    key=fk+tuple(v[:3]);assert key not in views
    views.add(key);count+=1
assert len(faces)==44493 and len(housing)==len({x[0] for x in housing})==8857 and len(views)==closed==count==186708
v=json.load(open(pub/'route-vista-groups.json'));lenses=json.load(open(pub/'route-lenses.json'))
assert len(lenses)==len(v['cameraReport'])==12 and v['rays']==9504==36*22*12
rank=v['rankedGroups'];assert len(rank)==46 and sum(x['positiveRows'] for x in rank)==238
assert len({x['group'] for x in rank})==46 and v['unmappedPositiveRows']==0
reval=json.load(open(pub/'register-revalidation.json'));assert reval['filesCompared']==30==reval['identicalFilesModuloPinAndDependencyCount'] and all(r['semanticIdentical'] for r in reval['files'])
print(json.dumps({'housingUniqueIDs':len(housing),'exactDistinctFaceKeys':len(faces),'distinctClosedWindowViewKeys':len(views),'viewShardFiles':len(list(reg.glob('view-addresses-*.json.gz'))),'routes':len(lenses),'coarseRays':v['rays'],'rankedRows':sum(x['positiveRows'] for x in rank),'rankedGroups':len(rank),'unmappedPositiveRows':v['unmappedPositiveRows'],'scope':'Independent address/cardinality and rank receipt validation; not runtime visibility, apartments or additional models.'},indent=2))
