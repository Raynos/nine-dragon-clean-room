"""Actual standalone GLB bracket and roof-stringer volumetric overlap checks; no engineering claims."""
from pathlib import Path
import json,numpy as np
D=Path(__file__).resolve().parent;code=(D/'verify_art_roles.py').read_text();prefix=code[:code.index('results=[]\nfor k,r')];env={'__file__':str(D/'verify_art_roles.py')};exec(compile(prefix,str(D/'verify_art_roles.py'),'exec'),env)
r=env['M']['models'][4];T,N,_=env['parse'](r);T=T[N=='stop_rib_steel'];Q=np.rint(T*1e5).astype('i8');parents=np.arange(len(T));seen={}
def find(i):
 while parents[i]!=i:parents[i]=parents[parents[i]];i=int(parents[i])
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
parts=[T[g]for g in groups.values()];lo=np.array([p.reshape(-1,3).min(0)for p in parts]);hi=np.array([p.reshape(-1,3).max(0)for p in parts])
def contains(tris,p):
 d=np.array([.751,.459,.474]);d/=np.linalg.norm(d);a=tris[:,0];e1=tris[:,1]-a;e2=tris[:,2]-a;h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);nz=np.abs(det)>1e-10;iv=np.divide(1,det,out=np.zeros_like(det),where=nz);s=p-a;u=np.einsum('ij,ij->i',s,h)*iv;q=np.cross(s,e1);v=np.einsum('ij,j->i',q,d)*iv;t=np.einsum('ij,ij->i',e2,q)*iv;ok=nz&(u>-1e-8)&(v>-1e-8)&(u+v<1+1e-8)&(t>1e-6);return len(np.unique(np.rint(t[ok]*1e6).astype('i8')))%2==1
rows=[]
for x in np.linspace(-14.6,14.6,6):
 for s in (-1,1):
  for role,point in [('awning bracket-to-main-pier',[x+.018,5.10,s*6.30]),('awning bracket-to-front crossbar',[x+.018,5.08,s*9.49]),('elevated stringer post-to-crossrib',[x+.018,7.37,s*3.22]),('elevated stringer post-to-high stringer',[x+.018,9.16,s*3.22])]:
   p=np.array(point);cand=np.flatnonzero(np.all(p>lo+.0001,axis=1)&np.all(p<hi-.0001,axis=1));matches=[int(i)for i in cand if contains(parts[i],p)];assert len(matches)>=2,(role,p,matches,cand.tolist());rows.append({'genericRole':role,'genericAttachmentInteriorXYZ':p.tolist(),'separateClosedComponentsContainingWitness':len(matches)})
Q={'scope':'Actual standalone static generic model interior point witnesses of positive overlap between two separate closed original visual art primitives. Not structural engineering or source-fit.','status':'PASS','actualModelSHA256':r['sha256'],'actualClosedComponentAttachmentWitnesses':len(rows),'results':rows};assert len(rows)==48;(D/'transfer-bracket-attachment-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print('PASS',len(rows),r['sha256'])
