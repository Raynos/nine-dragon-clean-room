"""Local review lens (not runtime) first-hit OBB diagnostic for the large grey wall that dominates group5053 side comparison.
Identifies exact source rows to investigate next, not proof of gameplay admission."""
import pathlib,gzip,json,sys,math,collections,numpy as np
P=pathlib.Path(sys.argv[1]);src=json.load(gzip.open(P/'native-stock.json.gz'))
eye=np.array([180.,275.,2.]);target=np.array([73.,170.,-103.]);f=target-eye;f/=np.linalg.norm(f);right=np.cross(f,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,f)
W,H=960,1104;focal=H/2/math.tan(math.radians(55/2))
rows=[r for r in src['rows'] if r['far'] and (str(r['group'])=='5053' or (r['center'][1]+r['half'][1]>100 and r['center'][1]-r['half'][1]<260 and math.hypot(r['center'][0]-73,r['center'][2]+103)<22))]
cent=np.array([r['center'] for r in rows]);half=np.array([r['half'] for r in rows]);qq=np.array([[r['rot'][k] for k in 'xyzw'] for r in rows]);x,y,z,w=qq.T
matrix=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]).transpose(2,0,1)
o=np.einsum('nij,ni->nj',matrix,eye-cent)
samples=[];scores=collections.Counter()
for px in range(374,640,12):
 for py in range(115,970,12):
  d=f+right*(px+.5-W/2)/focal+up*(H/2-py-.5)/focal;d/=np.linalg.norm(d)
  dd=np.einsum('nij,i->nj',matrix,d);dd=np.where(abs(dd)<1e-12,1e-12,dd);a=(-half-o)/dd;b=(half-o)/dd;lo=np.max(np.minimum(a,b),axis=1);hi=np.min(np.maximum(a,b),axis=1);rang=np.where((hi>=lo)&(hi>0),np.maximum(lo,0),np.inf)
  i=int(np.argmin(rang))
  if rang[i]==np.inf:continue
  r=rows[i];hits=(r['group'],r['piece'],r['row'])
  scores[hits]+=1
rec=[]
for (group,piece,row),n in scores.most_common(20):
 r=next(q for q in rows if (q['group'],q['piece'],q['row'])==(group,piece,row))
 rec.append(dict(coarseSamples=n,group=group,piece=piece,row=row,cell=r['cell'],paint=r['paint'],center=r['center'],half=r['half'],hullApproximation=bool(r['hull'])))
out={'scope':'Re-aimed local review source geometry OBB first hit (not exact mesh for any hull rows; not game camera/live visibility). The largest grey silhouette faces may be adjacent source owners worth prioritizing before these slim support rows.','lens':{'eye':eye.tolist(),'target':target.tolist(),'fov':55,'aspect':W/H},'samples':len(range(374,640,12))*len(range(115,970,12)),'hitCounts':rec}
(P/'neighbor-priority.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
