"""Independent owner match against every currently pinned source register row."""
import sys,json,gzip,hashlib,pathlib
p,reg=map(pathlib.Path,sys.argv[1:3]);owners={r['piece'] for r in json.load(gzip.open(p/'v31-far-art-pilot-data.json.gz'))['cells']}
full=set();aperture=set();count=0;views=0;hashes={}
for f in sorted(reg.glob('view-addresses-*.json.gz')):
 hashes[f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
 for cell in json.load(gzip.open(f)):
  for r in cell['rows']:
   count+=1;views+=len(r['v'])
   for owner in r['o']:
    full.add(str(owner[1]))
    if r['v']:aperture.add(str(owner[1]))
assert len(hashes)==22 and count==44493 and views>180000
assert not owners&full and not owners&aperture
d={'pin':'43c4aa16b63fff490a1ce5b805fa2e0a1005720e','registerFiles':hashes,'registerFrontRows':count,'privateApertureRows':views,'sourceStableOwnerCount':len(owners),'frontOwnerIntersectionCount':0,'privateApertureOwnerIntersectionCount':0,'scope':'Exact source stable owner IDs compared with all current worker register source-owner entries and private aperture-bearing face owners; native archive worker scan is independent.'}
(p/'current-register-proof.json').write_text(json.dumps(d,indent=2)+'\n')
print(count,views,len(owners),len(full),len(aperture))
