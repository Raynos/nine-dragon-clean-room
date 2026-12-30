"""Hold complete exact source faces for optional runtime pilot only; never modify frozen worker inputs."""
import pathlib,json,gzip,hashlib,sys
P,RAW,OUT=map(pathlib.Path,sys.argv[1:4]);paths=[pathlib.Path(x) for x in sys.argv[4:]]
H=set();sources=[]
for path in paths:
 x=json.load(open(path))
 hits={(v['owner'],v['cell'],v['face']) for r in x['rows'] for v in r['failedFaces']};H|=hits;sources.append({'file':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'failedExactFaces':sorted(hits)})
raw=RAW/'placements.json.gz';a=json.load(gzip.open(raw));seen=set();changes=[]
for x in a:
 f=x['source'];k=(f['piece'],f['cell'],f['face'])
 if k in H:
  assert x['pockets'] and not x.get('geometryHeld') and not x.get('screenGeometryHeld'),k
  x['screenGeometryHeld']=True;x['H20RuntimeOnlyScreenHold']=True;seen.add(k);changes.append({'piece':k[0],'cell':k[1],'face':k[2],'priorPhysicalPockets':len(x['pockets']),'reason':'Current selected native CPU source first-hit guard screen hold'})
assert seen==H
out=OUT/'placements.json.gz';out.write_bytes(gzip.compress(json.dumps(a,separators=(',',':')).encode(),mtime=0))
(P/'runtime-screen-holds-receipt.json').write_text(json.dumps({'sourcePin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','originalMergedH19PlacementsSHA256':hashlib.sha256(raw.read_bytes()).hexdigest(),'effectiveRuntimeOnlyPlacementsSHA256':hashlib.sha256(out.read_bytes()).hexdigest(),'screenReceipts':sources,'heldPhysicalFaces':len(seen),'priorPhysicalPocketsHeld':sum(x['priorPhysicalPockets'] for x in changes),'holds':changes,'scope':'Optional H20 native runtime-only adapter complete original stock face fallback at current selected subset CPU guard sample failures. H19 frozen models/placements not modified, no new GLBs.'},indent=2)+'\n')
print('runtime hold faces',len(seen),'pockets',sum(x['priorPhysicalPockets'] for x in changes))
