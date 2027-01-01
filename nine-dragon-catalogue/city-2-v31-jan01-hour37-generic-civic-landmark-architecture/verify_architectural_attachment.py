"""Actual static generic bell, mast, loft and hall positive-volume attachment checks."""
from pathlib import Path
import json,numpy as np,math
D=Path(__file__).resolve().parent;code=(D/'verify_art_roles.py').read_text();prefix=code[:code.index('results=[]\nfor k,r')];env={'__file__':str(D/'verify_art_roles.py')};exec(compile(prefix,str(D/'verify_art_roles.py'),'exec'),env)
def prepare(T,N):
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
 return parts,materials,lo,hi
def contains(tris,p):
 d=np.array([.751,.459,.474]);d/=np.linalg.norm(d);a=tris[:,0];e1=tris[:,1]-a;e2=tris[:,2]-a;h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);nz=np.abs(det)>1e-10;iv=np.divide(1,det,out=np.zeros_like(det),where=nz);s=p-a;u=np.einsum('ij,ij->i',s,h)*iv;q=np.cross(s,e1);v=np.einsum('ij,j->i',q,d)*iv;t=np.einsum('ij,ij->i',e2,q)*iv;ok=nz&(u>-1e-8)&(v>-1e-8)&(u+v<1+1e-8)&(t>1e-6);return len(np.unique(np.rint(t[ok]*1e6).astype('i8')))%2==1
def overlap(P,role,p,must):
 parts,materials,lo,hi=P;p=np.array(p,float);cand=np.flatnonzero(np.all(p>lo+.0001,axis=1)&np.all(p<hi-.0001,axis=1));matches=[int(i)for i in cand if contains(parts[i],p)]
 ok=len(matches)>=2 and all(any(set(materials[i])&set(a)for i in matches)for a in must)
 return {'role':role,'genericInteriorXYZ':p.tolist(),'actualSeparateClosedComponentsContainingPoint':len(matches),'actualMaterialsOfComponents':[materials[i]for i in matches],'pass':ok}
allrows=[]
for k,r in enumerate(env['M']['models'][:4]):
 T,N,_=env['parse'](r);P=prepare(T,N);rows=[]
 if k==0:
  angles=np.linspace(.10*math.pi,.90*math.pi,9)
  for a,b in zip(angles[:-1],angles[1:]):
   v=np.array([11.55*math.cos(a),7.48,11.55*math.sin(a)]);w=np.array([11.55*math.cos(b),7.48,11.55*math.sin(b)])
   for f in [.20,.50,.80]:
    c=v+(w-v)*f;c[1]=7.31
    rows.append(overlap(P,'small suspended bell upper hanger intersects actual timber frame',c,[['trestle_darkwood'],['bell_bronze_deep']]))
  rows.append(overlap(P,'great bell center cap to supporting bronze pole',[.035,7.08,0],[['bell_bronze_deep','bell_brass_warm'],['bell_green_patina']]))
  rows.append(overlap(P,'great bell center pole into roof crossbeam',[.035,8.22,0],[['trestle_darkwood'],['bell_green_patina']]))
 elif k==1:
  for y,r0 in [(7.0,4.35),(9.35,3.45),(11.65,2.52),(13.55,1.56)]:
   for t in np.linspace(0,2*math.pi,7,endpoint=False):
    rows.append(overlap(P,'memory hoop spoke actually intersects old timber mast',[.22*math.cos(t),y,.22*math.sin(t)],[['key_aged_shipwood','key_maritime_iron'],['key_maritime_iron']]))
    rows.append(overlap(P,'memory spoke intersects actual metal annular hoop',[(r0-.035)*math.cos(t),y,(r0-.035)*math.sin(t)],[['key_maritime_iron']]))
 elif k==2:
  for x in [-13.9,-9.,-6.0,-2.8,2.8,6.0,9.0,13.9]:
   # Original independent rear post extension and sloped rafter meet at shared positive volume.
   rows.append(overlap(P,'elevated rope-loft rear extension intersects sloping timber rafter',[x,6.25+3.70+.98*(4.76-.06)/5.29,4.76],[['rope_loft_dark'],['rope_loft_gold']]))
   rows.append(overlap(P,'sloped timber rafter intersects actual roof skin',[x,6.25+3.80+.93*4.76/5.37+.058*math.cos(x*math.pi*2/.48)-.075,4.76],[['rope_loft_gold'],['rope_loft_tin','key_roof_green']]))
 elif k==3:
  for x in [-5.45,0,5.45,10.9,16.3]:
   for side in [-1,1]:
    a=np.array([x,2.55,side*8.8]);b=np.array([x,4.32,side*(7.1-1.31)])
    rows.append(overlap(P,'machine hall gallery brace overlaps main grounded exterior post',(a*.985+b*.015).tolist(),[['firehall_green_steel']]))
    rows.append(overlap(P,'machine hall gallery brace overlaps actual cast gallery slab',(a*.02+b*.98).tolist(),[['firehall_green_steel'],['firehall_tan_cast']]))
 good=all(v['pass']for v in rows);print(r['file'],sum(v['pass']for v in rows),len(rows),flush=True)
 for v in rows:
  if not v['pass']:print('FAILED',v,flush=True)
 allrows.append({'file':r['file'],'actualModelSHA256':r['sha256'],'actualPositiveVolumeWitnesses':len(rows),'actualPositiveVolumeWitnessesPassed':sum(v['pass']for v in rows),'results':rows})
Q={'scope':'Actual independent static geometry positive-volume closed primitive attachment witnesses at freely chosen generic local positions; no engineering or original source placement/gameplay claim.','actualModelCount':4,'actualClosedComponentOverlapWitnesses':sum(v['actualPositiveVolumeWitnesses']for v in allrows),'actualClosedComponentOverlapWitnessesPassed':sum(v['actualPositiveVolumeWitnessesPassed']for v in allrows),'models':allrows}
Q['status']='PASS'if Q['actualClosedComponentOverlapWitnesses']==Q['actualClosedComponentOverlapWitnessesPassed']else'HOLD'
(D/'architectural-attachment-validation.json').write_text(json.dumps(Q,indent=2)+'\n');assert Q['status']=='PASS'
