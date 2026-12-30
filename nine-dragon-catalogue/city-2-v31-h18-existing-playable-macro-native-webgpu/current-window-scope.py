"""Associate current native worker register addresses to selected whole source owners, without claiming visual protection or new windows."""
import json,gzip,hashlib,pathlib,sys,collections
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(sys.argv[1]);d=json.load(open(P/'macro-extraction-receipt.json'))
owners={x['piece']:x for l in d['lenses'] for x in l['admitted'] if x['paint']>=64}; lenses={x['piece']:l['name'] for l in d['lenses'] for x in l['admitted'] if x['paint']>=64}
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
    alladdr[key]={'sourceOwner':k,'lens':lenses[k],'family':v[3],'aperture':v[9:13]}
rec={'scope':'Exact current worker register closed non-walk view addresses on an unambiguous face belonging to selected housing/backwall source owner. Current source original window addresses only, not installed windows, candidate rendered pixel equivalence, or an actual geometry-remaster count. Multiple-owner faces held from this address count.','sourcePin':d['nativeInfo']['source'],'selectedHousingOwners':len(owners),'ownersWithMatchedRegisterFaces':len(found),'matchedUnambiguousFaces':sum(found.values()),'ambiguousFaceViewRowsHeld':ambiguous,'closedNonWalkReadAddresses':len(alladdr),'byLens':dict(collections.Counter(x['lens'] for x in alladdr.values())),'byFamily':dict(collections.Counter(x['family'] for x in alladdr.values())),'currentRegisterParts':parts}
(P/'current-window-scope-receipt.json').write_text(json.dumps(rec,indent=2)+'\n')
(P/'current-window-scope-addresses.json.gz').write_bytes(gzip.compress(json.dumps([[list(k),v] for k,v in alladdr.items()]).encode(),mtime=0))
print({k:v for k,v in rec.items() if k!='currentRegisterParts'})
