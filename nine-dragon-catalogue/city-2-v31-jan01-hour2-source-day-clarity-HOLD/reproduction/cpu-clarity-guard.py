import numpy as np,base64,gzip,json,hashlib,math
from pathlib import Path
sha=lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
src=Path('source/pages/city/day.ts')
dayhash=sha(src)
def sm(a,b,x):
 t=np.clip((x-a)/(b-a),0,1)
 return t*t*(3-2*t)
def family(kind):
 return np.where((kind>=64)&(kind<=80),1,np.where(np.isin(kind,[1,16,17,21]),.88,np.where(kind==4,.82,np.where(np.isin(kind,[19,25,27]),.65,0))))
def strength(mode,d,own,upright,kind,glow):
 return min(max(mode,0),.48)*sm(130,280,d)*(1-sm(590,820,d))*own*sm(.66,.48,upright)*family(kind)*(glow<=0)
def pass_stock(distance,height,kind,eyeoutside=0,own=1):
 haze,kept={'evening':((.001,.0085),.3),'noon':((.0006,.004),0)}[kind]
 thick=max(haze[0],haze[1]*2**(-max(height-120,0)/130))
 return kept*eyeoutside*own+(1-kept*eyeoutside*own)*math.exp(-max(distance-45,0)*thick)
def mixpass(p,w): return p+(1-p)*w
tests=[]
for name,k,d,own,ny,em,mode in [('zero-weight',64,350,1,0,0,0),('inside-rise',64,129,1,0,0,.46),('emissive',64,350,1,0,.2,.46),('roof',64,350,1,1,0,.46),('land-walk',4,350,1,1,0,.46),('shop',24,350,1,0,0,.46),('sign',20,350,1,0,0,.46),('room-wall',48,350,1,0,0,.46),('outside',64,350,0,0,0,.46),('horizon',64,821,1,0,0,.46),('unbounded-max',64,350,1,0,0,100)]:
 v=float(strength(mode,d,own,ny,k,em)); expected=.48 if name=='unbounded-max' else 0
 assert abs(v-expected)<1e-8,(name,v)
 tests.append({'name':name,'weight':v,'passed':True})
for name in ('evening','noon'):
 for y in (130,300,450):
  for d in range(45,821,25):
   p=pass_stock(d,y,name); a=mixpass(p,strength(.24,d,1,0,64,0));b=mixpass(p,strength(.46,d,1,0,64,0));assert 0<=p<=a<=b<=1
light=json.load(gzip.open('public/exact-source-light.json.gz'));lo=np.array(light['low']);hi=lo+np.array(light['n'])*light['cell'];half=(hi-lo)*.5;center=(hi+lo)*.5
rows=[]
for f in ['golden-tea-hill-context','golden-train-bridge-context','golden-whole-city','zone-golden-carp']:
 d=json.load(gzip.open(f'public/{f}.json.gz'));eye=np.array(d['camera']['eye']); total=near=0;potential=0;areas=0;family_stats={};near_tri=0;at_d=[]
 for row in d['rows']:
  x=row['stock'];p=np.frombuffer(base64.b64decode(x['pos']),'<f4').reshape(-1,3).astype(np.float64)+np.array(x['at']); idx=np.frombuffer(base64.b64decode(x['idx']),'<u4').reshape(-1,3)
  normal=np.frombuffer(base64.b64decode(x['nrm']),np.int8).reshape(-1,4)
  n=normal[idx];k=(n[:,:,3].astype(np.uint8)&127);kind=k[:,0]; exact=np.all(k==kind[:,None],axis=1)
  t=p[idx];centroid=t.mean(axis=1);dist=np.linalg.norm(centroid-eye,axis=1);own=1-sm(0,8,np.max(np.abs(centroid-center)-half,axis=1))
  ny=np.max(np.abs(n[:,:,1].astype(float))/127,axis=1)
  area=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)/2
  total+=len(idx)
  if row.get('near'):
   near+=len(idx);continue
  v=strength(.46,dist,own,ny,kind,np.zeros(len(idx)));mask=(v>0)&exact&(area>0)
  potential+=int(mask.sum());areas+=float(area[mask].sum());at_d.extend(dist[mask].tolist())
  for fam in np.unique(kind[mask]):
   q=mask&(kind==fam);st=family_stats.setdefault(int(fam),{'triangles':0,'areaM2':0.0,'medianPotentialWeight':[]});st['triangles']+=int(q.sum());st['areaM2']+=float(area[q].sum());st['medianPotentialWeight'].extend(v[q].tolist())
 for st in family_stats.values():st['medianPotentialWeight']=round(float(np.median(st['medianPotentialWeight'])),6);st['areaM2']=round(st['areaM2'],3)
 rows.append({'view':f,'sourceTriangles':total,'untouchedNearBaseTriangles':near,'allPotentialEligibleFarCentroidTriangles':potential,'potentialEligibleTriangleSurfaceAreaM2':round(areas,3),'spatialCentroidDistanceMMinMedianMax':[round(float(x),3) for x in (np.min(at_d),np.median(at_d),np.max(at_d))] if at_d else None,'kindBreakdown':family_stats,'scope':'Conservative centroid-level eligibility of exact original geometry. Does not prove visibility, per-fragment emissive rejection, nor actual native image effect; excludes source replacement districts.'})
samples=[{'hour':hour,'height':height,'distance':d,'sourceStockTransmission':round(pass_stock(d,height,hour),5),'moderateTransmission':round(mixpass(pass_stock(d,height,hour),strength(.24,d,1,0,64,0)),5),'strongTransmission':round(mixpass(pass_stock(d,height,hour),strength(.46,d,1,0,64,0)),5)} for hour in ('evening','noon') for height in (100,250,400) for d in (130,180,240,280,350,500,590,700,820)]
result={'sourcePin':'9354cb494088c0af2cf7a01f7832feefa5a6b6a3','sourceDaySHA256':dayhash,'patchSHA256':sha('day-far-clarity.patch'),'sourceSceneBounds':[lo.tolist(),hi.tolist()],'analyticalGuardTests':tests,'monotonicBoundTests':True,'cameraNativeGeometryAudit':rows,'nonburningStockTransmissionSamples':samples,'notYetGPUValidated':True,'scope':'CPU source-native geometry scan and analytical TSL-equivalent formula guard. No native capture yet; no visual or production proof.'}
Path('cpu-guard-receipt.json').write_text(json.dumps(result,indent=2)+'\n')
print([(x['view'],x['sourceTriangles'],x['untouchedNearBaseTriangles'],x['allPotentialEligibleFarCentroidTriangles'],x['potentialEligibleTriangleSurfaceAreaM2']) for x in rows])
