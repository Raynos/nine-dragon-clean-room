"""Independent accepted-placement and strict nominal/current worker aperture re-check."""
import gzip,json,sys,pathlib,collections,math,hashlib
import numpy as np
p=pathlib.Path(sys.argv[1]);d=json.load(gzip.open(p/'source-native.json.gz'));s=json.load(gzip.open(p/'placements.json.gz'));n=json.load(gzip.open(p/'native-scene.json.gz'));nom=json.load(open(p/'nominal-mask.json'))
assert d['source']=='f6f01b61ee46d57aac18016778f1f1360eb7de68'
h=d['targets'][0];native=h['rows'][0];assert str(native['piece'])=='21879' and native['row']==260582 and native['pieceIndex']==21733 and native['cell']=='0,4,5'
assert native['center']==[-224.882,277.45,115.494] and native['half']==[7.4,27.45,5.75]
assert d['cuts']==289 and d['approaches']==334
fs={f['id']:f for f in h['fronts']};actual=far=0
def overlap(a,b):return min(a[2],b[2])-max(a[0],b[0])>1e-6 and min(a[3],b[3])-max(a[1],b[1])>1e-6
for x in s['fits']:
 f=fs[x['front']];assert x['strictNominalPaintClear']
 assert x['sourceCenter']==native['center'] and x['sourceHalf']==native['half'] and x['sourcePieceIndex']==native['pieceIndex']
 for q in x['parts']:
  rect=[*q['lo'][:2],*q['hi'][:2]]
  for b in f['bays']:
   if 'hole' not in b:continue
   hh=b['hole'];a=[b['x']+hh['x'], b['y']+hh['y'],b['x']+hh['x']+hh['wide'],b['y']+hh['y']+hh['high']]
   assert not overlap(a,rect);actual+=1
  for r in nom[x['front']]['hazards']:assert not overlap(r[:4],rect);far+=1
verts=np.asarray(n['rows'][0]['position']).reshape(-1,3); idx=np.asarray(n['rows'][0]['index']).reshape(-1,3)
assert np.isfinite(verts).all() and idx.min()>=0 and idx.max()<len(verts)
tri=verts[idx];areas=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)*.5
assert np.all(areas>1e-10)
closed=sum(b['fill']['is'] in ('window','balcony') and 'hole'in b for f in fs.values() for b in f['bays']);assert closed==282
receipt={'source':d['source'],'sourceAnchor':native,'actualApertureComparisons':actual,'nominalMaskComparisons':far,'closedWindowBalconyViews':closed,'allExistingApertures':sum('hole'in b for f in fs.values() for b in f['bays']),'vertices':len(verts),'triangles':len(idx),'minimumTriangleAreaM2':float(areas.min()),'addedPacked20Vertex4IndexByteEstimate':int(len(verts)*20+idx.size*4),'note':'No claim of compatible Whole buffer/format or live performance. Native Shape has distinct vertex attributes; use exact capacity+format and draw lifecycle in integrator.'}
(p/'independent-verification.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2))
