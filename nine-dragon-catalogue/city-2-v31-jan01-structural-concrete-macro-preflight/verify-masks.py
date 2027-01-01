#!/usr/bin/env python3
from pathlib import Path
import gzip,json,base64,numpy as np,collections,hashlib
root=Path('/tmp/nd2-concrete-root/masks');src=Path('/tmp/nd2-concrete-root/masks-source/data');pub=Path('nd2-jan01-root/concrete')
def arr(s,t):return np.frombuffer(base64.b64decode(s),dtype=t)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
ledger=json.load(gzip.open('/tmp/nd2-resume-audit/current/expanded-ledger/current-native-ledger.json.gz'))['rows'];by=collections.defaultdict(list)
for q in ledger:by[(str(q['piece']),q['cell'])].append(q)
union=set();out=[];visunion=set()
for rec in json.loads((pub/'masks-source-mask-receipt.json').read_text()):
 n=rec['lens'];a=json.load(gzip.open(src/(n+'.json.gz')));b=json.load(gzip.open(root/(n+'.json.gz'))); assert a['nativeInfo']==b['nativeInfo'] and a['camera']==b['camera'];orig=0;tags=0;faces=0;area=0.;keys=set()
 for x,y in zip(a['rows'],b['rows']):
  assert x['stock']==y['stock'] and x['stockHash']==y['stockHash'] and x['stockRoom']==y['stockRoom'] and x['owners']==y['owners']
  for k in ['pos','nrm','idx','paint']:
   if x['stock'][k]:orig+=len(base64.b64decode(x['stock'][k]))
  if not y['concreteMacroTag']:continue
  mask=arr(y['concreteMacroTag'],'<f4');assert len(mask)==x['stockRoom']['vertices'] and np.all(np.isin(mask,[0,1]))
  idx=arr(x['stock']['idx'],'<u4').reshape(-1,3)
  tri=mask[idx];assert np.all((tri.sum(1)==0)|(tri.sum(1)==3))
  t=idx[tri.sum(1)==3];tags+=len(t)
  normal=arr(x['stock']['nrm'],'i1').reshape(-1,4);assert np.all((normal[t,3].astype(np.int16)&127)==16) and np.all(np.abs(normal[t,1].astype(int))<61)
  p=arr(x['stock']['pos'],'<f4').reshape(-1,3);area+=float(np.linalg.norm(np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]),axis=1).sum()/2)
  for o in x['owners']:
   start=o['nativeVertexOffset'];m=mask[start:start+24]
   if not m.any():continue
   k=str(o['piece']),x['id'];assert k not in keys and o['kind']==16 and str(o['group'])!='0'
   exact=[r for r in by[k] if r['paint']['as']==16 and r['was'] is None and r['far'] and r['phone'] and not(r['hull'] or r['near'] or r['staticSkyline'] or r['inside'])]
   assert len(exact)==1 and exact[0]['group']==str(o['group'])
   keys.add(k);union.add(k)
  assert mask[24*len(x['owners']):].sum()==0 # no LAND
  faces+=int(mask.sum()/4)
 assert tags==rec['taggedTriangles'];assert keys=={(str(q['piece']),q['cell']) for q in rec['owners'] if q['taggedTriangles']>0}
 import csv
 vs={int(q['owner']) for q in csv.DictReader((root/(n+'-visible.csv')).open())};visunion|=vs
 out.append({'lens':n,'originalGeometryBytesExact':orig,'taggedTriangles':tags,'taggedUprightFaces':faces,'scopeExactRows':len(keys),'scopeExactAreaM2':round(area,3),'cpuFirstHitUniqueOwnerIDs':len(vs),'sourceStockInputSha256':sha(src/(n+'.json.gz'))})
print(out);print('union exact row/cell',len(union),'fresh visible unique tagged IDs',len(visunion))
(pub/'independent-masks-verification.json').write_text(json.dumps({'scope':'Same source stock arrays byte exact; independent per-vertex concrete side tag verification; no land, moved geometry, noncode16, top or generated IDs; no near context or live integration claims. Area sums across different camera lenses are not unique physical coverage.','sourcePin':'9354cb494088c0af2cf7a01f7832feefa5a6b6a3','unionExactRows':len(union),'unionVisibleCPUOwnerIDs':len(visunion),'views':out},indent=2)+'\n')
