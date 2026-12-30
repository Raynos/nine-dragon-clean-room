"""Reconstruct camera pose from the committed harbour flight trace, retaining roll."""
from pathlib import Path
import numpy as np,csv,json,sys
routes,controls,out=map(Path,sys.argv[1:4])
r=json.load(open(routes)); prev={}
for x in csv.DictReader(open(controls)):
 view=x['view']; t=float(x['elapsed_ms'])
 if view not in ('wide','dive') or t-prev.get(view,-10000)<120: continue
 prev[view]=t
 eye=np.array([float(x['eye_'+a]) for a in 'xyz']);Q=np.array([float(x['q'+a]) for a in 'xyzw']); Q/=np.linalg.norm(Q)
 a,b,c,d=Q;M=np.array([[1-2*(b*b+c*c),2*(a*b-c*d),2*(a*c+b*d)],[2*(a*b+c*d),1-2*(a*a+c*c),2*(b*c-a*d)],[2*(a*c-b*d),2*(b*c+a*d),1-2*(a*a+b*b)]])
 r.append(dict(id='archive/'+view+'-'+str(round(t))+'ms',eye=eye.tolist(),target=(eye-30*M[:,2]).tolist(),hero={a:float(x[a]) for a in 'xyz'},fov=float(x['fov']),quat=Q.tolist(),up=M[:,1].tolist(),trace=x,scope='Current repository committed recorded game camera trace; source CPU visual diagnostic, not exact archived frame'))
out.write_text(json.dumps(r))
