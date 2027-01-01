import pathlib,json,gzip,collections,sys
r=pathlib.Path(sys.argv[1]);p=r/'publish';native=json.load(gzip.open(r/'current-native-ledger.json.gz'));by=collections.defaultdict(list)
for x in native['rows']:
 if x['far'] and x['phone'] and not x['inside'] and not x['hull'] and not x['since'] and not x['was'] and not x['near']:by[(str(x['piece']),x['cell'],x['row'],x['nativeMeshHash'])].append(x)
new={};unique=set();geom=set();holds=set();refs=0
for n in ['627-opaque','627-worker','212','212-worker','4931','structural','structural-189','2700','bonus-opaque']:
 d=r.parent/f'nd2-v31-hour12-{n}'/'publish';a=json.load(gzip.open(d/'placements.json.gz'));cur=set();gc=set();hc=set();missing=[]
 for x in a:
  s=x.get('source',x);h=s.get('meshHash',s.get('nativeMeshHash',s.get('nativeHash')));k=(str(s['piece']),s['cell'],s['row'],h)
  hits=[y for y in by[k] if y['center']==s['center'] and y['half']==s['half'] and y['paint']==s['paint'] and (y['rot'] or dict(x=0,y=0,z=0,w=1))==(s['rot'] or dict(x=0,y=0,z=0,w=1))]
  if len(hits)!=1:missing.append([k,len(hits)]);continue
  cur.add(k);refs+=1
  if not x.get('geometryHeld') and not x.get('screenGeometryHeld') and ('pockets' not in x or x['pockets']):gc.add(k)
  else:hc.add(k)
 assert not missing,(n,missing)
 assert not unique&cur,(n,unique&cur);unique|=cur;geom|=gc;holds|=hc
 new[n]={'references':len(a),'matchedReferences':len(a)-len(missing),'nativeRows':len(cur),'stableSourcePieces':len({x[0] for x in cur}),'geometryCandidateRows':len(gc),'geometryCandidateStablePieces':len({x[0] for x in gc}),'heldOnlyRows':len(hc-gc)}
new['_total']={'references':refs,'uniqueNativeRows':len(unique),'uniqueStablePieces':len({x[0] for x in unique}),'geometryCandidateRows':len(geom),'geometryCandidateStablePieces':len({x[0] for x in geom}),'heldOnlyRows':len(holds-geom),'scope':'Exact physical native mesh hash, cell and stable source plus current FAR/phone and uncut, no since. Alternate dormant cut rows identical hash are not counted.'}
(p/'hour12-native-fit-independent.json').write_text(json.dumps(new,indent=2)+'\n');print(json.dumps(new,indent=2))
