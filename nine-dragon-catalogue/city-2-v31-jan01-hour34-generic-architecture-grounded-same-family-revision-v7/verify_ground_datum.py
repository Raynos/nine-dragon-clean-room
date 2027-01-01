"""Independent actual generic GLB upward-bearing and stair-facing ray QA."""
from pathlib import Path
import json,numpy as np
D=Path(__file__).resolve().parent
code=(D/'verify_art_roles.py').read_text();base=code[:code.index('# Actual exported binary, generic coordinate checks')]
E={'__file__':str(D/'verify_art_roles.py')};exec(compile(base,str(D/'verify_art_roles.py'),'exec'),E)
roles=[(x,z)for x in [-15,-9,-3,3,9,15]for z in [-3.70,3.70]],[(x,z)for x in [-16,-10,-4,4,10,16]for z in [-4.7,0,4.7]],[(x,z)for x in [-7.6,0,8.2]for z in [-4.2,0,4.2]],[(x,z)for x in [-10,0,10]for z in [-4,0,4]]+[(x,-7.42)for x in [-8,0,8]],[(x,z)for x in [-11.5,11.5]for z in [-4.6,4.6]]+[(x,z)for x in [-7.3,-3.85]for z in [1.75,3.4]]+[(-.70,3.95),(2.,3.95),(-11.27,2.58)]
rows=[]
for i,r in enumerate(E['M']['models']):
 T,N,_=E['parse'](r);datum=min(T[:,:,1].flatten());assert abs(datum-[-.18,-.25,-.70,-.25,-.35][i])<.002
 hits=[]
 for x,z in roles[i]:
  h=E['first'](T,N,[x,datum-.10,z],[0,1,0],2.)
  good=bool(h and abs(h['worldHit'][1]-datum)<=.01);hits.append({'centerXZ':[x,z],'hit':h,'pass':good})
  assert good,(i,x,z,h)
 sideChecks=[]
 if i==2:
  for x in np.linspace(-6.1,3.1,13):
   for z,gy in [(-1.73,.04+(x+6.55)/10.10*2.98),(1.74,6.-(x+6.55)/10.10*2.98)]:
    for side in [-1,1]:
     h=E['first'](T,N,[float(x),gy-.31,z+side*1.48],[0,0,-side],.30)
     good=bool(h and h['material']=='stair_sage_cast' and abs(h['worldHit'][2]-(z+side*1.317))<.01);sideChecks.append({'pass':good,'hit':h});assert good,(x,z,gy,side,h)
 rows.append({'file':r['file'],'sha256':r['sha256'],'datumM':float(datum),'actualFootingChecks':hits,'actualContinuousStairExteriorFascia':sideChecks})
 print(r['file'],len(hits),'ground PASS',len(sideChecks),'fascia PASS')
Q={'status':'PASS','scope':'Actual exported static generic geometry common local visual datum and exterior stair-fascia tests; no source collision, structural engineering or gameplay claim.','groundDatumControls':sum(len(q['actualFootingChecks'])for q in rows),'sideFasciaControls':sum(len(q['actualContinuousStairExteriorFascia'])for q in rows),'models':rows};assert Q['groundDatumControls']==62;(D/'generic-ground-datum-validation.json').write_text(json.dumps(Q,indent=2)+'\n')
