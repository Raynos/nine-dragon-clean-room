"""Actual independent static carousel toy-and-roof attachment witnesses. No source or ride mechanics."""
from pathlib import Path
import json,numpy as np,math
D=Path(__file__).resolve().parent;code=(D/'verify_art_roles.py').read_text();prefix=code[:code.index('results=[]\nfor k,r')];env={'__file__':str(D/'verify_art_roles.py')};exec(compile(prefix,str(D/'verify_art_roles.py'),'exec'),env)
r=env['M']['models'][4];T,N,_=env['parse'](r)
Q=np.rint(T*1e5).astype('i8');parents=np.arange(len(T));seen={}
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
parts=[T[g]for g in groups.values()];materials=[sorted(set(N[g].tolist()))for g in groups.values()];lo=np.array([p.reshape(-1,3).min(0)for p in parts]);hi=np.array([p.reshape(-1,3).max(0)for p in parts])
def contains(tris,p):
 d=np.array([.751,.459,.474]);d/=np.linalg.norm(d);a=tris[:,0];e1=tris[:,1]-a;e2=tris[:,2]-a;h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);nz=np.abs(det)>1e-10;iv=np.divide(1,det,out=np.zeros_like(det),where=nz);s=p-a;u=np.einsum('ij,ij->i',s,h)*iv;q=np.cross(s,e1);v=np.einsum('ij,j->i',q,d)*iv;t=np.einsum('ij,ij->i',e2,q)*iv;ok=nz&(u>-1e-8)&(v>-1e-8)&(u+v<1+1e-8)&(t>1e-6);return len(np.unique(np.rint(t[ok]*1e6).astype('i8')))%2==1
def overlap(role,p,must):
 p=np.array(p,float);cand=np.flatnonzero(np.all(p>lo+.0001,axis=1)&np.all(p<hi-.0001,axis=1));matches=[int(i)for i in cand if contains(parts[i],p)];assert len(matches)>=2,(role,p,[materials[i]for i in matches],len(cand));assert all(any(set(materials[i])&set(a)for i in matches)for a in must),(role,p,[materials[i]for i in matches])
 return {'role':role,'genericInteriorXYZ':p.tolist(),'actualSeparateClosedComponentsContainingPoint':len(matches),'actualMaterialsOfComponents':[materials[i]for i in matches]}
rows=[]
for k in range(6):
 t=2*math.pi*(k+.20)/6;x,z=5.13*math.cos(t),5.13*math.sin(t)
 for role,y,ms in [('mounted animal toy intersects real support pole',2.10,[['ride_gold'],['ride_cream_gold','ride_white','ride_russet','ride_teal','ride_blue','ride_pink','ride_lapis']]),('same actual pole physically intersects overhead radial spoke',8.38,[['ride_gold'],['ride_wood_dark']])]:
  rows.append(overlap(role,[x+.012*math.cos(t),y,z+.012*math.sin(t)],ms))
 # Exact closed mounting pole bottom coincides with real turntable deck, support base datum flush.
 h=env['first'](T,N,[x,.80,z],[0,1,0],.30);assert h and abs(h['worldHit'][1]-.82)<.025
 rows.append({'role':'mounted pole base exact deck contact','genericXZ':[x,z],'actualFirstUpwardDeckBaseHit':h})
for t in np.linspace(0,2*math.pi,10,endpoint=False):
 x,z=8.20*math.cos(t),8.20*math.sin(t);rows.append(overlap('outer carousel eave post physically intersects radial roof rafter',[x+.01*math.cos(t),7.37,z+.01*math.sin(t)],[['ride_gold'],['ride_wood_dark']]))
Q={'scope':'Actual independent original source-neutral static visual carousel geometry. Positive-volume overlap witnesses for independently closed animal/support and canopy components and exact deck contact, not engineering, playable ride, simulation or source fit.','status':'PASS','actualModelSHA256':r['sha256'],'actualClosedComponentOverlapWitnesses':22,'actualDeckMountContactWitnesses':6,'results':rows};assert len(rows)==28;(D/'carousel-landmark-attachment-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print('PASS',len(rows),r['sha256'])
