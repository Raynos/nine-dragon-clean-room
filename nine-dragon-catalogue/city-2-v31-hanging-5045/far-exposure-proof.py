"""Cross-check actual current admission-aware raster hits at another authored lens against full native source candidates."""
import gzip,json,pathlib,sys
p=pathlib.Path(sys.argv[1]);rank=pathlib.Path(sys.argv[2])
d=json.load(gzip.open(rank));fits=json.load(gzip.open(p/'placements.json.gz'));mount=json.load(open(p/'mount-gate-receipt.json'));assert d['pin']==mount['pin']
f={(m['source']['cell'],m['source']['row'],m['source']['piece']):m for m in fits}
group=next(r for r in d['ranked'] if r['key']=='group:5045')
matched=[];held=[]
for r in group['rows']:
 k=r['cell'],r['row'],r['piece'];m=f.get(k)
 if not m:held.append(r);continue
 s=m['source']
 assert r['center']==s['center'] and r['half']==s['half'] and r['group']==s['group'] and r['paint']==s['paint']['as']
 assert not r['nearCell'] and not r['possibleCards130'] and not r['skyline']
 matched.append(dict(row=r,design=m['design'],stockGeometryHash=s['nativeHash']))
assert len(matched)==5 and sum(q['row']['pixels'] for q in matched)==316 and sum(q['pixels'] for q in held)==21
receipt=dict(pin=d['pin'],sourceCamera=d['source'],wholeGroupClearPixels=group['clear'],matchedFarRows=len(matched),matchedFarNativeSourcePixels=316,sourceFrameFraction=316/(960*600),heldSourcePixels=21,matchRows=matched,heldRows=held,scope='Exact current independent stock first-hit area ranking, real fixed Train Bridge lens at >=90m, verified far cell and possible district/skyline covers clear. Not live game. Fitted candidates are not rendered here; strict far gate is feasible for these five rows only in this source raster. Pixel count is stock surface, not changed candidate pixels.')
(p/'train-bridge-far-exposure.json').write_text(json.dumps(receipt,indent=2)+'\n')
print('Matched 5 exact candidate source far rows; 316 source pixels, 0 potential cover; 21 held')
