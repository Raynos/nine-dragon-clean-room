"""Read the completed H21 worker packages without modifying their data.
Prioritize whole groups with exact live screen coverage; no prior-source fallback."""
import gzip,json,hashlib,sys,pathlib,collections
P=pathlib.Path(sys.argv[1])
paths=[pathlib.Path(x) for x in sys.argv[2:]]
load=lambda p:json.load(gzip.open(p))
writes=lambda f,x:(P/f).write_bytes(gzip.compress(json.dumps(x,separators=(',',':')).encode(),mtime=0))
fits=[];guards=[];closed=[];queue=[];receipts=[]
for B in paths:
 f=load(B/'placements.json.gz')
 g=load(B/'worker-guards.json.gz')
 z=load(B/'guarded-closed-addresses.json.gz')
 q=load(B/'source-owner-queue.json.gz')
 # All four faces of chosen exact owner are retained. Geometry rejected for source/global mask stays stock.
 fits.extend(f);guards.extend(g['rows']);closed.extend(z);queue.extend(q)
 receipts.append({'package':B.parent.name,'hashes':{k:hashlib.sha256((B/k).read_bytes()).hexdigest() for k in ('placements.json.gz','worker-guards.json.gz','guarded-closed-addresses.json.gz','source-owner-queue.json.gz')},'faces':len(f),'closed':len(z),'owners':len(q)})
fk=lambda x:(str(x['source']['piece']),x['source']['cell'],x['source']['row'],x['source']['face'])
qk=lambda x:(str(x['piece']),x['cell'],x['row'])
assert len(set(map(fk,fits)))==len(fits);assert len(set(map(qk,queue)))==len(queue)
writes('placements.json.gz',fits);writes('worker-guards.json.gz',{'rows':guards});writes('source-owner-queue.json.gz',queue);writes('guarded-closed-addresses.json.gz',closed)
(P/'merged-source-receipt.json').write_text(json.dumps(receipts,indent=2)+'\n')
print('merging packages',len(paths),'fits',len(fits),'owners',len(queue),'addresses',len(closed))
