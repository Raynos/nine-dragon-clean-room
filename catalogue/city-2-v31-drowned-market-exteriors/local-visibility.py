"""Conservative local headless ray inspection, not a game camera or full-city/terrain proof.
Actual packed source OBBs (including hull envelope) from the extracted bounded source area."""
import gzip,json,sys,pathlib,math,numpy as np
from collections import Counter,defaultdict
p=pathlib.Path(sys.argv[1]);d=json.load(gzip.open(p/'source-native.json.gz')); f=json.load(gzip.open(p/'placements.json.gz'));rows=[r for r in d['rows'] if r['far'] and not r['inside']]
cent=np.array([r['center'] for r in rows]);half=np.array([r['half'] for r in rows])
def rot(q):
 x,y,z,w=(q[k] for k in ('x','y','z','w'))
 return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
R=np.stack([rot(r['rot']) for r in rows]);rt=np.transpose(R,(0,2,1));piece=np.array([r['piece'] or '' for r in rows]);rowIds=np.array([r['row'] or -1 for r in rows])
def frontWorld(rec,u,v,z):
 a=math.radians(rec['turn']);c,s=math.cos(a),math.sin(a);return np.array([rec['at'][0]+u*c+z*s,rec['at'][1]+v,rec['at'][2]-u*s+z*c])
by=defaultdict(list)
for rec in f['fits']:by[rec['front']].append(rec)
receipt={}
for eye in [np.array([191,146,215]),np.array([177,128,198]),np.array([125,143,213]),np.array([175,119,187]),np.array([88,137,210])]:
 oo=np.einsum('nij,nj->ni',rt,eye-cent);inside=np.all(np.abs(oo)<half-.001,axis=1)
 results=[]
 for fr,rr in by.items():
  # sample actual candidate module at approximate face centre, not a synthetic wall.
  p0=rr[len(rr)//2];q=p0['parts'][0];u=(q['lo'][0]+q['hi'][0])/2;v=(q['lo'][1]+q['hi'][1])/2;endpoint=frontWorld(p0,u,v,q['hi'][2])
  n=frontWorld(p0,u,v,1)-frontWorld(p0,u,v,0)
  if np.dot(eye-endpoint,n)<=.004:continue
  dd=endpoint-eye;dist=np.linalg.norm(dd)
  if dist<1:continue
  direction=dd/dist;vv=np.einsum('nij,j->ni',rt,direction)
  good=np.all(np.abs(oo)<=half+1e-8+1e8*np.abs(vv),axis=1)
  parallel=np.abs(vv)<1e-9; good &= ~np.any(parallel & (np.abs(oo)>half+1e-7),axis=1)
  vv=np.where(parallel,1.,vv);a=(-half-oo)/vv;b=(half-oo)/vv
  lo=np.max(np.where(parallel,-np.inf,np.minimum(a,b)),axis=1);hi=np.min(np.where(parallel,np.inf,np.maximum(a,b)),axis=1)
  # The target's own stock wall is allowed behind the candidate endpoint only.
  mask=good&(hi>=np.maximum(0,lo))&(lo<dist-.11)&(hi>0)&(piece!=p0['piece'])
  candidates=np.where(mask)[0]
  hit=None if not len(candidates) else int(candidates[np.argmin(np.maximum(lo[candidates],0))])
  results.append({'front':fr,'piece':p0['piece'],'distanceM':round(dist,3),'unobstructedLocalOBB':hit is None,'firstBlockerRow':None if hit is None else rows[hit]['row']})
 result={'eye':eye.tolist(),'insideLocalFarBoxCount':int(inside.sum()),'frontFacingSamples':len(results),'localOBBClear':sum(r['unobstructedLocalOBB'] for r in results),'examples':results[:6]}
 receipt[','.join(map(str,eye.tolist()))]=result
 print(result)
(p/'local-visibility-receipt.json').write_text(json.dumps({'scope':'No game camera, no renderer, no terrain. Actual packed nearby stock OBB envelope ray checks; hull bounds conservative; untested omitted city and live masks may alter visibility. Local stock comparison photo remains disclosed isolated.', 'source':d['source'],'eligibleNearbyRows':len(rows),'rays':receipt},indent=2)+'\n')
