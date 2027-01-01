"""Projected AABB rectangle on each offline inspection view, not visible pixels."""
import math,json,sys,itertools
from pathlib import Path
import numpy as np
p=Path(sys.argv[1]); d=json.loads(p.read_text())
for name,v in d['inspectionViews'].items():
 eye=np.array(v['eyeWorldXYZ']);target=np.array(v['lookAtWorldXYZ']);z=(target-eye);z=z/np.linalg.norm(z);right=np.cross(z,[0,1,0]);right=right/np.linalg.norm(right);up=np.cross(right,z)
 w,h=v['resolution'];f=float(v['lensMm'])*w/36.
 rows=[]
 for r in d['reports']:
  k,x,y,z0,yaw,n,*_=r['row'];a=math.radians(yaw);ca,sa=math.cos(a),math.sin(a)
  lows,highs=r['localBounds'];coords=[]
  for q in itertools.product(*zip(lows,highs)):
   X=np.array([x+ca*q[0]+sa*q[2],y+q[1],z0-sa*q[0]+ca*q[2]])-eye;dep=np.dot(X,z)
   if dep<=0:continue
   coords.append([w*.5+np.dot(X,right)*f/dep,h*.5-np.dot(X,up)*f/dep])
  c=np.array(coords);lo=c.min(axis=0);hi=c.max(axis=0)
  rows.append(dict(currentIndex=r['currentIndex'],kind=r['kind'],projectedAABBpx=[round(float(x),1) for x in hi-lo],screenBox=[[round(float(x),1) for x in lo],[round(float(x),1) for x in hi]],inFrame=bool(lo[0]>=0 and lo[1]>=0 and hi[0]<=w and hi[1]<=h)))
 v['projectedCandidates']=rows
p.write_text(json.dumps(d,indent=2)+'\n')
