"""Source-eye local OBB diagnostic only. These are not whole-city or live visibility tests."""
import numpy as np,json,gzip,math,pathlib,sys,collections
out=pathlib.Path(sys.argv[1]);d=json.load(gzip.open(out/'source-native.json.gz'));fit=json.load(gzip.open(out/'placements.json.gz'))
eyes={'21788':('v3/canyon',[3.8,281,132]),'21893':('v3/terrace',[240.4,425.1,-17.7])}
def rotmat(q):
 x,y,z,w=(q[k] for k in ('x','y','z','w'))
 return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def localRay(eye,target,rows):
 ray=target-eye;dist=np.linalg.norm(ray);ray/=dist
 best=dist
 for r in rows:
  R=rotmat(r['rot']);e=R.T@(eye-np.array(r['center']));dr=R.T@ray;h=np.array(r['half']);l=0.;u=best
  for k in range(3):
   if abs(dr[k])<1e-10:
    if abs(e[k])>h[k]:break
    continue
   a=(-h[k]-e[k])/dr[k];b=(h[k]-e[k])/dr[k];l=max(l,min(a,b));u=min(u,max(a,b))
   if l>u:break
  else:
   if l<best-.03:best=l
 return best>=dist-.03,best
record=[]
for host in d['targets']:
 piece=host['piece'];desc,eye=eyes[piece];eye=np.array(eye);faces={f['id']:f for f in host['fronts']};local=[r for r in d['rows'] if r['far'] and not r['inside'] and r['piece']!=piece];pats=[]
 for p in fit['accepted']:
  if p['piece']!=piece:continue
  l,b,u,t=p['rect'];a=math.radians(p['turn']);n=np.array([math.sin(a),0,math.cos(a)]);xaxis=np.array([math.cos(a),0,-math.sin(a)])
  target=np.array(p['at'])+xaxis*p['w']/2+np.array([0,p['h']/2,0])+n*p['depth']
  facing=float(np.dot(eye-target,n))>0
  clear,distance=localRay(eye,target,local) if facing else (False,None)
  pats.append({'family':p['id'],'front':p['front'],'rect':p['rect'],'facing':facing,'clearLocalOBB':bool(clear),'candidateCenter':target.tolist(),'nearestLocalHit':distance})
 record.append({'piece':piece,'sourceEye':desc,'eye':eye.tolist(),'rowsTested':len(local),'placementCenters':len(pats),'frontFacing':sum(x['facing'] for x in pats),'clearLocalOBBCenters':sum(x['clearLocalOBB'] for x in pats),'proof':pats})
r={'scope':'Source-eye ray to each candidate center against extracted surrounding native stock eligible OBBs (no source host, no full city or terrain; conservative hull OBB); visibility, camera pitch/angle, current residency and masking not proven','targets':record}
(out/'local-visibility-receipt.json').write_text(json.dumps(r,indent=2)+'\n')
for c in record:print({k:v for k,v in c.items() if k!='proof'})
