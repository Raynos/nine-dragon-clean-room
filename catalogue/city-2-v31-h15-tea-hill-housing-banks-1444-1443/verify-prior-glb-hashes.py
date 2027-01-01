"""Compare actual current binary/normalized meshes against H10-H14 verified model rows."""
import json,pathlib,sys,hashlib
P,ROOT=map(pathlib.Path,sys.argv[1:3]);our=json.load(open(P/'glb-independent-normalized.json'))['1444-1443-worker']['files']
prev=[];inputs={}
for h in range(10,15):
 f=ROOT/f'nd2-v31-hour{h}-root/publish/glb-independent.json'
 d=json.load(open(f));inputs[str(f)]=hashlib.sha256(f.read_bytes()).hexdigest()
 prev.extend([r for k,v in d.items() if k!='_audit' for r in v['files']])
a={r['normalized_geometry_sha256'] for r in our};b={r['sha256'] for r in our};x={r['normalized_geometry_sha256'] for r in prev};y={r['sha256'] for r in prev}
assert len(a)==len(b)==len(our) and not a&x and not b&y
(P/'glb-prior-nondup-receipt.json').write_text(json.dumps({'newUnique':len(our),'priorHour10to14VerifiedRows':len(prev),'priorUniqueGeometry':len(x),'priorUniqueBinary':len(y),'overlapGeometry':[],'overlapBinary':[],'inputs':inputs},indent=2)+'\n')
print('Nonoverlapping',len(our),'current models versus',len(prev),'historical verified rows')
