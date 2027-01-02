import json,sys,hashlib,pathlib,importlib.util
import numpy as np
R=pathlib.Path(__file__).resolve().parent;s=importlib.util.spec_from_file_location('V',R/'verify_actual_roof_joint_repair.py');V=importlib.util.module_from_spec(s);s.loader.exec_module(V)
original,candidate,receipt,output=sys.argv[1:];rec=json.load(open(receipt))
def cut(poly,a,b):
 if not len(poly):return []
 out=[];d=b-a
 for p,q in zip(poly,poly[1:]+poly[:1]):
  x=d[0]*(p[1]-a[1])-d[1]*(p[0]-a[0]);y=d[0]*(q[1]-a[1])-d[1]*(q[0]-a[0])
  if x>=-1e-10:out.append(p)
  if (x>=-1e-10)!=(y>=-1e-10):out.append(p+(q-p)*x/(x-y))
 return out
def overlap(a,b,n):
 axis=np.argmax(abs(n));ij=[j for j in range(3)if j!=axis];a=a[:,ij];b=b[:,ij]
 if np.linalg.det(np.column_stack((b[1]-b[0],b[2]-b[0])))<0:b=b[::-1]
 p=list(a)
 for j in range(3):p=cut(p,b[j],b[(j+1)%3])
 if len(p)<3:return 0.
 q=np.array(p);return abs(float(np.sum(q[:,0]*np.roll(q[:,1],-1)-q[:,1]*np.roll(q[:,0],-1))*.5/n[axis]))
def scan(f,side):
 data=V.decode(f);items=[(k,*v)for k,vs in data['data'].items()for v in vs];P=np.array([x[1]for x in items],dtype=float);N=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);N/=np.linalg.norm(N,axis=1,keepdims=True);off=(P[:,0]*N).sum(1);lo=P.min(1);hi=P.max(1);target={r[side+'FullKey'] for q in rec['components'] for r in q['triangleReceipts']}; seen=set();positive=[];pairs=0
 for i,item in enumerate(items):
  if item[0] not in target:continue
  mask=(N@N[i]>.999999)&(abs(off-off[i])<3e-5)&((hi>=lo[i]-1e-6)&(lo<=hi[i]+1e-6)).all(1);mask[i]=False
  for j in np.flatnonzero(mask):
   pair=tuple(sorted((i,int(j))))
   if pair in seen:continue
   seen.add(pair);pairs+=1;area=overlap(P[i],P[j],N[i])
   if area>1e-6:positive.append(dict(a=items[i][0],b=items[j][0],targetB=items[j][0]in target,materialA=items[i][4],materialB=items[j][4],areaM2=area))
 return dict(candidatePlanePairs=pairs,positiveOverlapPairs=len(positive),positiveAreaM2=sum(x['areaM2']for x in positive),targetToRetainedPositivePairs=sum(not x['targetB']for x in positive),overlaps=positive)
old=scan(original,'old');new=scan(candidate,'new');print({k:v for k,v in old.items()if k!='overlaps'},{k:v for k,v in new.items()if k!='overlaps'});pathlib.Path(output).write_text(json.dumps(dict(old=old,new=new),indent=2)+'\n')
assert new['positiveOverlapPairs']==0
