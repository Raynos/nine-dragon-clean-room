"""Actual independent static frost sculpture body-to-wave overlap checks; generic art geometry only."""
from pathlib import Path
import json,numpy as np,math
D=Path(__file__).resolve().parent;code=(D/'verify_art_roles.py').read_text();prefix=code[:code.index('results=[]\nfor k,r')];env={'__file__':str(D/'verify_art_roles.py')};exec(compile(prefix,str(D/'verify_art_roles.py'),'exec'),env)
r=env['M']['models'][3];T,N,_=env['parse'](r)
Q=np.rint(T*1e5).astype('i8');parents=np.arange(len(T));seen={}
def find(i):
 while parents[i]!=i:
  parents[i]=parents[parents[i]];i=int(parents[i])
 return i
def join(a,b):
 a,b=find(a),find(b)
 if a!=b:parents[b]=a
for i,t in enumerate(Q):
 for j in range(3):
  k=tuple(sorted([tuple(t[j]),tuple(t[(j+1)%3])]))
  if k in seen:join(i,seen[k])
  else:seen[k]=i
groups={}
for i in range(len(T)):groups.setdefault(find(i),[]).append(i)
body=[np.array(g)for g in groups.values()if len(g)==5920];waves=[np.array(g)for g in groups.values()if len(g)==494]
assert len(body)==1 and len(waves)==4,(len(body),len(waves),sorted([len(g)for g in groups.values()],reverse=True)[:10])
B=T[body[0]]
def contains(tris,p):
 # Strict interior odd parity using distinct positive intersection distances, not vertex-normal signs.
 d=np.array([.751,.459,.474]);d/=np.linalg.norm(d);a=tris[:,0];e1=tris[:,1]-a;e2=tris[:,2]-a;h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);nz=np.abs(det)>1e-10;iv=np.divide(1,det,out=np.zeros_like(det),where=nz);s=p-a;u=np.einsum('ij,ij->i',s,h)*iv;q=np.cross(s,e1);v=np.einsum('ij,j->i',q,d)*iv;t=np.einsum('ij,ij->i',e2,q)*iv;ok=nz&(u>-1e-8)&(v>-1e-8)&(u+v<1+1e-8)&(t>1e-6);return len(np.unique(np.rint(t[ok]*1e6).astype('i8')))%2==1
rows=[]
for t in [.20,.43,.68,.87]:
 x=(-4.55+9.3*t)*.91;z=3.40+(.30+.54*math.sin(math.pi*1.7*t))*.94;h=10.15+1.6*math.sin(math.pi*t)-4.55*t**1.52
 radius=(.57+1.22*math.sin(math.pi*t)**.74)*(1-.58*max(0,(t-.69)/.31));y=h-min(.50,radius*.35)
 p=np.array([x,y-.085,z])
 matches=[g for g in waves if contains(T[g],p)];assert len(matches)==1 and contains(B,p),(t,p,len(matches))
 # Bottom attachment true intersection with actual top island (find equal closed disc and test at y2.25).
 low=np.array([x,2.25,z]);assert contains(T[matches[0]],low)
 islands=[g for g in groups.values()if len(g)==288 and T[g][:,:,1].max()>2.29 and T[g][:,:,1].min()<2.27]
 assert any(contains(T[g],low)for g in islands),(t,low)
 rows.append({'genericActualAttachmentUpperWitnessXYZ':p.tolist(),'genericActualAttachmentLowerWitnessXYZ':low.tolist(),'insideIndependentBodyAndSweptWaveClosedMesh':True,'insideSweptWaveAndActualIslandClosedMesh':True})
Q={'scope':'Actual independent source-neutral static sculptural mesh volumetric overlap witnesses, not physical engineering/gameplay or source-fit.','status':'PASS','actualModelSHA256':r['sha256'],'actualClosedBodyTriangles':len(body[0]),'actualClosedWaveComponents':len(waves),'actualDoubleInsideAttachmentPairs':len(rows),'results':rows};(D/'frost-landmark-attachment-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print('PASS',len(rows),r['sha256'])
