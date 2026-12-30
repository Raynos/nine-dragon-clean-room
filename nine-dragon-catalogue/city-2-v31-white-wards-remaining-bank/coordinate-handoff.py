from pathlib import Path
import gzip,json,sys,numpy as np
P=Path(sys.argv[1]);R=json.load(gzip.open(P/'native-faces.json.gz'))['targets'];F=json.load(gzip.open(P/'placements.json.gz'))
out=[];fractional=0
for d,f in zip(R,F):
 assert d['piece']==f['source']['piece'] and d['face']==f['source']['face']
 C=np.array(f['corners']);t=C[1]-C[0];length=t@t;v=np.array(f['vertices'])
 coords=d['coords'];u=np.array(f['uv'])[:,0];expected=coords[0]+u*(coords[1]-coords[0]);actual=coords[0]+((v-C[0])@t)/length*(coords[1]-coords[0])
 assert np.max(abs(expected-actual))<1e-5
 frac=int((abs(actual-np.rint(actual))>1e-5).sum());fractional+=frac
 out.append(dict(id=f['id'],source=f['source'],origin=C[0].tolist(),axis=t.tolist(),inverseAxisLengthSquared=1/length,coordinateSpan=coords,ownerByte=d['own'],fractionalVertices=frac,geometryChanged=bool(f['pockets'])))
(P/'native-coordinate-handoff.json').write_text(json.dumps(dict(scope='Continuous original native facade coordinate in float, analytically recovered by dot(position-origin, axis)*inverseAxisLengthSquared. Must not round candidate paint coordinates to bytes.',fractionalVertices=fractional,faces=out),indent=2)+'\n')
print('fractional coords needing continuous handoff',fractional)
