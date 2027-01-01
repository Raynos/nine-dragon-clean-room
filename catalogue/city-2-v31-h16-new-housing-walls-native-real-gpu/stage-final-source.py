"""Use independently extracted current native source arrays (pre-screen fits) for frozen
candidate rejoin. Final geometry topology can differ, stock source signature must match exactly.
The actual native adapter independently checks bytes again against live Cells.make."""
import pathlib,sys,json,gzip,hashlib
S,M=map(pathlib.Path,sys.argv[1:3])
load=lambda p:json.load(gzip.open(p))
old=load(S/'current-housing-source.json.gz');rece=json.load(open(S/'source-receipt.json'));assert rece['nativeInfo']['source']=='7b8b3eaf09dc262ff3538e605e7c3244a37980ab'
fit=load(M/'placements.json.gz')
wanted={}
for r in fit:
 s=r['source']
 if s['paint']['as']<64 or s['paint']['as']>80 or not r['pockets'] or r.get('geometryHeld') or r.get('screenGeometryHeld'):continue
 key=(s['piece'],s['cell'],s['row']);wanted[key]=s
out=[];missing=set(wanted)
for s in old:
 key=(s['piece'],s['cell'],s['nth'])
 if key not in wanted:continue
 f=wanted[key]
 assert s['nativeHash']==f['meshHash'] and s['center']==f['center'] and s['half']==f['half'] and s['paint']==f['paint'] and (s['rot'] or {'x':0,'y':0,'z':0,'w':1})==(f['rot'] or {'x':0,'y':0,'z':0,'w':1}) and s['pieceIndex']==f['activePieceIndex'],key
 out.append(s);missing.remove(key)
# Exact source extraction can hold split/missing owners; preserve rather than guessing.
oldHeld={x['key']:x for x in rece.get('held',[])}
assert all(':'.join(map(str,k)) in oldHeld for k in missing), missing
(M/'current-housing-source.json.gz').write_bytes(gzip.compress(json.dumps(out,separators=(',',':')).encode(),mtime=0))
rece.update(count=len(out),held=[oldHeld[':'.join(map(str,k))] for k in sorted(missing)],scope='Exact current H16 native source stock arrays independently extracted before screen hold; final worker source signatures rejoined byte/provenance exact; actual native Cells.make and Whole arrays revalidated in current test.',priorExactSourceSHA256=hashlib.sha256((S/'current-housing-source.json.gz').read_bytes()).hexdigest(),finalPlacementsSHA256=hashlib.sha256((M/'placements.json.gz').read_bytes()).hexdigest())
(M/'source-receipt.json').write_text(json.dumps(rece,indent=2)+'\n')
print('final admitted source',len(out),'held',len(missing))
