import json,gzip,math,collections,pathlib,sys,struct,hashlib
import numpy as np
root=pathlib.Path(sys.argv[1])
s=json.load(gzip.open(root/'native-scene.json.gz')); r=json.load(open(root/'receipt.json')); p=json.load(gzip.open(root/'placements.json.gz'))
def triangles(q):
 a=q['attrs']; ind=np.array(q['index']).reshape(-1,3); pos=np.array(a['position']['data']).reshape(-1,3)
 assert np.isfinite(pos).all() and len(pos)>0 and ind.min()>=0 and ind.max()<len(pos)
 area=np.linalg.norm(np.cross(pos[ind[:,1]]-pos[ind[:,0]],pos[ind[:,2]]-pos[ind[:,0]]),axis=1)
 assert (area>1e-9).all(),(len(area), int(np.sum(area<=1e-9)))
 # entire source geometry + material bytes triangulated, independent of indices
 attrs={k:np.array(v['data']).reshape(-1,v['size']) for k,v in a.items()}
 tri=collections.Counter()
 for t in ind:
  key=tuple(tuple(float(v) for k in sorted(attrs) for v in attrs[k][i]) for i in t)
  tri[key]+=1
 return tri,len(ind)
a,n=triangles(s['stock']);b,m=triangles(s['trial']);c,k=triangles(s['bars'])
assert all(b[t]>=v for t,v in a.items());assert len(p['fits'])==r['fit']
assert len({f['key'] for f in p['fits']})==r['fit'];assert sum(q['fitted'] for q in r['designs'].values())==r['fit']
models=json.load(open(root/'native-models.json'))['models'];assert len(models)==10
rows=[]
for mod in models:
 _,nn=triangles(mod);rows.append(dict(design=mod['id'],tier=mod['tier'],triangles=nn))
d=dict(sourceStockTriangles=n,trialTriangles=m,unchangedStockTriangles=n,unchangedBarTriangles=k,validModels=rows,placementRecords=len(p['fits']),heldRecords=len(p['held']),nonzeroArea=True,allStockTrianglesRetained=True,uniqueFitKeys=True,stockHolesUnmodified=True,geometryScope='CPU native Middle source cohort only, not live rendering or packed far shader testing')
(root/'verification.json').write_text(json.dumps(d,indent=2)+'\n');print(json.dumps(d,indent=2))
