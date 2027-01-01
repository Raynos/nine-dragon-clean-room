"""Conservative local source-box sightline audit from three actual authored eyes.
Not full-city visibility, no dynamic masks, terrain, live near renderer or GPU."""
import pathlib,json,gzip,sys,math
import numpy as np
p=pathlib.Path(sys.argv[1]);d=json.load(gzip.open(p/'source-native.json.gz'));f=json.load(gzip.open(p/'placements.json.gz'))
eyes={'v3/market':[5.6,228.6,87.4],'v3/terrace':[240.4,425.1,-17.7],'v3/flight':[126.3,216.8,89.8]}
boxes=[r for r in d['rows'] if r['far'] and not r.get('inside') and str(r['piece'])!='21879']
def matrix(q):
 x,y,z,w=(q[k] for k in ('x','y','z','w'));return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
Rs=np.asarray([matrix(r['rot']) for r in boxes]);cs=np.asarray([r['center'] for r in boxes]);hs=np.asarray([r['half'] for r in boxes])
records={}
for name,eye in eyes.items():
 eye=np.asarray(eye);d0=np.einsum('nij,nj->ni',Rs.transpose(0,2,1),eye-cs)
 results=[]
 for q in f['fits']:
  ang=math.radians(q['turn']);co,si=math.cos(ang),math.sin(ang);normal=np.array([si,0,co]);u=np.array([co,0,-si]);ay=np.array([0,1,0]);v=q['parts'][0];c0=(np.asarray(v['lo'])+np.asarray(v['hi']))*.5;point=np.asarray(q['at'])+u*c0[0]+ay*c0[1]+normal*v['hi'][2];delta=point-eye
  if float(-delta@normal)<=0:continue
  ray=np.einsum('nij,j->ni',Rs.transpose(0,2,1),delta)
  # Slab test in native local axes, t in [0,1). Hulls conservatively hidden by their OBB.
  parallel=np.abs(ray)<1e-10; invalid=np.any(parallel & (np.abs(d0)>hs),axis=1)
  with np.errstate(divide='ignore',invalid='ignore'):
   a=(-hs-d0)/ray;b=(hs-d0)/ray
  mn=np.where(parallel,-np.inf,np.minimum(a,b));mx=np.where(parallel,np.inf,np.maximum(a,b))
  enter=np.max(mn,axis=1);exit=np.min(mx,axis=1);mask=(~invalid)&(exit>=np.maximum(enter,0))&(enter<1-.02/np.linalg.norm(delta))
  blockers=np.where(mask)[0].tolist()
  results.append({'face':q['front'],'design':q['design'],'bay':q['bay'],'point':point.tolist(),'locallyClear':not blockers,'firstBlocker':None if not blockers else boxes[min(blockers,key=lambda j:max(0,enter[j]))]['row']})
 records[name]={'facingModuleSampleCount':len(results),'localClear':sum(a['locallyClear'] for a in results),'samples':results}
receipt={'source':d['source'],'sourceStablePiece':'21879','localFarBoxCount':len(boxes),'scope':'One actual mount surface sample per facing module from three original source eyes; excludes source host, all nearby source far boxes tested with conservative OBB hulls. No terrain, distant foreground, near/district/story mask or live visibility claim.','eyes':records}
(p/'local-exposure.json').write_text(json.dumps(receipt,indent=2)+'\n')
print({k:{j:v[j] for j in ('facingModuleSampleCount','localClear')} for k,v in records.items()})
