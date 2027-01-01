"""Associate current native register closed window addresses to exact whole source owner mask; not visual equivalence proof."""
import json,gzip,hashlib,pathlib,sys,collections
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(sys.argv[1]);d=json.load(open(P/'macro-extraction-receipt.json'))
owners={x['piece']:x for l in d['lenses'] for x in l['admitted'] if x['paint']>=64}; lenses=collections.defaultdict(set)
for l in d['lenses']:
 for a in l['admitted']:
  if a['paint']>=64:lenses[a['piece']].add(l['name'])
parts=[];found=collections.Counter();alladdr={};ambiguous=0
for f in sorted(R.glob('view-addresses-*.json.gz')):
 parts.append({'file':f.name,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
 for cell in json.load(gzip.open(f)):
  for row in cell['rows']:
   cand=[str(o[1]) for o in row['o'] if str(o[1]) in owners]
   if not cand:continue
   if len(row['o'])!=1 or len(cand)!=1:ambiguous+=len(row['v']);continue
   k=cand[0];assert str(row['o'][0][0])==owners[k]['group'];found[k]+=1
   for v in row['v']:
    if v[13]:continue
    key=(cell['cell'],row['f'][0],row['f'][1],v[0],v[1],v[2]);assert key not in alladdr
    alladdr[key]={'sourceOwner':k,'lenses':sorted(lenses[k]),'family':v[3],'aperture':v[9:13]}
cnt=collections.Counter(n for x in alladdr.values() for n in x['lenses'])
rec={'scope':'Exact current worker register closed non-walk view addresses on unambiguous selected housing/backwall source owners. Original associated window addresses only, not installed windows, actual rendered pixel equivalence, or geometry-remaster count. Whole-city queue-only scope included in unique count; per-lens counts overlap.','sourcePin':d['nativeInfo']['source'],'selectedHousingOwners':len(owners),'ownersWithMatchedRegisterFaces':len(found),'matchedUnambiguousFaces':sum(found.values()),'ambiguousFaceViewRowsHeld':ambiguous,'uniqueClosedNonWalkReadAddresses':len(alladdr),'byLens':dict(cnt),'byFamily':dict(collections.Counter(x['family'] for x in alladdr.values())),'currentRegisterParts':parts}
(P/'current-window-scope-receipt.json').write_text(json.dumps(rec,indent=2)+'\n')
(P/'current-window-scope-addresses.json.gz').write_bytes(gzip.compress(json.dumps([[list(k),v] for k,v in alladdr.items()]).encode(),mtime=0))
print({k:v for k,v in rec.items() if k!='currentRegisterParts'})
