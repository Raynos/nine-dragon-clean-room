"""Sample the decoded native packed roof support at the nine actual anchors.
Only the coarse context, no game physics. Preview epsilon is <8 mm.
"""
import json,sys,numpy as np
from pathlib import Path
ctx=Path(sys.argv[1]); cat=Path(sys.argv[2])
c=json.loads(ctx.read_text());d=json.loads(cat.read_text())
P=np.array(c['pos']).reshape(-1,3);I=np.array(c['index']).reshape(-1,3)
A,B,C=P[I[:,0]],P[I[:,1]],P[I[:,2]]
a=A[:,[0,2]]; b=B[:,[0,2]]-a; c2=C[:,[0,2]]-a
den=b[:,0]*c2[:,1]-b[:,1]*c2[:,0]; ok=np.abs(den)>1e-9; den[~ok]=1
proof=[]
for r in d['reports']:
 _,x,y,z,yaw,n,*_=r['row'];loc=np.array([x,y,z])-d['context']['origin'];t=loc[[0,2]]-a
 u=(t[:,0]*c2[:,1]-t[:,1]*c2[:,0])/den
 v=(b[:,0]*t[:,1]-b[:,1]*t[:,0])/den
 Y=A[:,1]+u*(B[:,1]-A[:,1])+v*(C[:,1]-A[:,1]); hit=ok&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1.000001)&(Y<=loc[1]+.2)&(Y>=loc[1]-.2)
 heights=Y[hit]
 proof.append({'currentIndex':r['currentIndex'],'rowAnchorWorldXYZ':[x,y,z],'coarseRoofSurfaceHeightWorldM':float(heights.max()+d['context']['origin'][1]) if len(heights) else None,'within2cm':bool(len(heights) and abs(heights.max()-loc[1])<.02),'scope':'native coarse source mesh, with preview-only coplanar draw offset <8 mm'})
assert all(r['within2cm'] for r in proof), proof
d['supportRayReceipt']=proof
cat.write_text(json.dumps(d,indent=2)+'\n')
print(json.dumps(proof,indent=2))
