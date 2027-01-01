"""Actual static generic paper, moon, boat, brass and hearth positive-volume attachment checks."""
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
for k,r in enumerate(env['M']['models']):
 T,N,_=env['parse'](r);P=prepare(T,N);rows=[]
 if k==0:
  for i,x in enumerate(np.linspace(-13.65,13.65,9)):
   for j,z in enumerate([-2.76,-1.39,0.,1.39,2.76]):
    large=j==2;rad=1.35+.16*(i%3)/2 if large else .70+.22*((i*4+j*3)%5)/4;y=5.65+3.25+.26*math.sin(i*1.32+j*.7)+(.75 if large else 0);xx=x+.20*math.sin(j*2.0+i)+(.64 if j%2 else -.24)
    rows.append(overlap(P,'paper bird body intersects its own static suspension wire',[xx,y+.105*rad-.010,z],[['swallow_large_paper','swallow_white_paper','swallow_blue_edge','swallow_rose_edge'],['span_bamboo_dark']]))
    rows.append(overlap(P,'paper bird actual suspension wire intersects connected overhead timber rail',[xx,10.969,z],[['trestle_darkwood'],['span_bamboo_dark']]))
 elif k==1:
  for i,x in enumerate([-12.,-8.,-4.,0.,4.,8.,12.]):
   for s in [-1,0,1]:
    if s==0:xx=x;zz=0.;rx=1.07+.19*(i%3);ry=rx;y=5.43+.12*(i%2)
    else:xx=x+.28*s;zz=s*2.95;rx=.55+.08*((i+s)%3);ry=rx*1.14;y=5.86
    rows.append(overlap(P,'paper lantern closed body intersects its own metal hanging socket',[xx,y+ry*.96,zz],[['moon_luminous_paper'],['moon_gold_socket']]))
    rows.append(overlap(P,'metal hanging socket intersects the actual connected static cane suspension',[xx,min(y+ry+.10,7.09),zz],[['moon_gold_socket'],['moon_cane_rib']]))
    rows.append(overlap(P,'paper-moon cane suspension intersects actual connected longitudinal support',[xx,max(7.055,(y+ry+.08+7.10)/2) if y+ry+.08>7.055 else 7.055,zz],[['moon_cane_rib'],['dark_steel']]))
 elif k==2:
  for x in [-2.85,2.85]:
   b=float(np.interp(x,[-7.62,-6.82,-5.30,-3.64,-1.82,0,1.84,3.65,5.27,6.75,7.75],[1.50,1.16,1.00,.90,.87,.85,.89,.95,1.12,1.36,1.65]))
   rows.append(overlap(P,'closed hollow wooden boat hull physically intersects actual grounded timber resting beam',[x,b+.048,0],[['boat_plank_honey','boat_deep_lacquer','boat_indigo_hull','boat_ochre_hull','boat_timber_trim'],['trestle_darkwood']]))
  rows.append(overlap(P,'wooden boat mast physically intersects actual interior open-well deck',[.012,1.335,.015],[['boat_deep_lacquer'],['boat_plank_honey']]))
 elif k==3:
  for x in [-10.7,0,10.7]:
   for z in [-1.25,1.25]:rows.append(overlap(P,'real transverse timber bridge intersects the adjacent mineral landing quay',[x,.15,z],[['trestle_darkwood'],['return_paved_ochre','return_tan_mineral']]))
  rows.append(overlap(P,'raised visitor stair arrival landing intersects actual elevated overlook gallery',[-4.77,3.68,-3.80],[['return_paved_ochre'],['return_tan_mineral']]))
 else:
  for z in [-5.65,-1.9,1.90,5.65]:
   for j in range(5):
    x=-3.20+j*1.60;rows.append(overlap(P,'actual suspended woven washing cloth intersects continuous upper support beam',[x,5.10,z+.022],[['hearth_washing_cream','hearth_washing_red','hearth_washing_blue'],['hearth_dark_timber']]))
 good=all(v['pass']for v in rows);print(r['file'],sum(v['pass']for v in rows),len(rows),flush=True)
 for v in rows:
  if not v['pass']:print('FAILED',v,flush=True)
 allrows.append({'file':r['file'],'actualModelSHA256':r['sha256'],'actualPositiveVolumeWitnesses':len(rows),'actualPositiveVolumeWitnessesPassed':sum(v['pass']for v in rows),'results':rows})
Q={'scope':'Actual independent static geometry positive-volume closed primitive attachment witnesses at freely chosen generic local positions; no engineering, original source placement, navigation, heat, boat or gameplay simulation claim.','actualModelCount':5,'actualClosedComponentOverlapWitnesses':sum(v['actualPositiveVolumeWitnesses']for v in allrows),'actualClosedComponentOverlapWitnessesPassed':sum(v['actualPositiveVolumeWitnessesPassed']for v in allrows),'models':allrows}
Q['status']='PASS'if Q['actualClosedComponentOverlapWitnesses']==Q['actualClosedComponentOverlapWitnessesPassed']else'HOLD';(D/'landmark-attachment-validation.json').write_text(json.dumps(Q,indent=2)+'\n');assert Q['status']=='PASS'
