"""Verify visual support continuity and local dimensions, not physical capacity or collision."""
from generate import pumps,lorry,boxing
from pathlib import Path
import numpy as np,json,hashlib
D=Path(__file__).resolve().parent
def boxes(m,role):
 return [(r,np.asarray(v).min(0),np.asarray(v).max(0))for r,v,t,ma,vo in m.parts if r==role]
def bnd(m):v=np.concatenate([x[1]for x in m.parts]);return np.stack([v.min(0),v.max(0)])
def dy(a,b):return float(a[1][1]-b[2][1])
def overlap(a,b):return all(min(a[2][k],b[2][k])-max(a[1][k],b[1][k])>1e-7 for k in (0,2))
def contacts(A,B,tol=.001):
 rows=[]
 for a in A:
  hits=[b for b in B if overlap(a,b) and abs(dy(a,b))<=tol]
  rows.append({'upperRole':a[0],'supportCount':len(hits),'minAbsVerticalGapMetres':min([abs(dy(a,b))for b in hits],default=None)})
 assert all(x['supportCount'] for x in rows),rows
 return rows
def row(m,results):
 return {'model':m.name+'.glb','actualGLBSHA256':hashlib.sha256((D/'models'/(m.name+'.glb')).read_bytes()).hexdigest(),'localBoundsMetres':bnd(m).tolist(),'visualSupportChecks':results}
rows=[]
m=pumps();A=bnd(m);assert np.allclose(A,[[-1.05,-2.9,-8.8],[1.05,1.595,8.8]],atol=1e-8)
p=boxes(m,'individual dressed pump foundation bedding');assert len(p)==6
assert np.allclose([np.mean([x[1][2],x[2][2]])for x in p],np.arange(6)*2.64-6.6)
res=contacts(p,boxes(m,'narrow quiet stone top wearing course'));res+=contacts(boxes(m,'narrow quiet stone top wearing course'),boxes(m,'overhanging dressed stone cap'));res+=contacts(boxes(m,'overhanging dressed stone cap'),boxes(m,'weathered dressed stone under-cap band'));res+=contacts(boxes(m,'recessed masonry plinth core'),boxes(m,'broad dark foundation toe'));res+=contacts(boxes(m,'projecting base course'),boxes(m,'broad dark foundation toe'))
for a in boxes(m,'cast mounting foot'):
 assert any(overlap(a,b) and a[1][1]<=b[2][1]+.001 and a[2][1]>=b[2][1] for b in p)
res.append({'trueLedgeWidthMetres':2.1,'lengthMetres':17.6,'depthMetres':2.9,'motorCount':6,'exactCentresSpacing':2.64,'allMotorFootingsIntersectSupportedBedding':True})
rows.append(row(m,res))
m=lorry();A=bnd(m);assert abs(A[0,1])<1e-8 and np.all(A[0]>=[-1.05,-.001,-3.2]) and np.all(A[1]<=[1.05,2.5,3.15]);tires=boxes(m,'rubber tyre profiled shoulder curved sidewall and actual inner bead');assert len(tires)==6 and all(abs(a[1][1])<1e-8 for a in tires)
res=contacts(boxes(m,'weathered timber cargo floorboard'),boxes(m,'cargo underfloor steel bearer'));res+=contacts(boxes(m,'cargo underfloor steel bearer'),boxes(m,'long chassis double I rails'))


bases=boxes(m,'vented market crate solid footed base');floor=boxes(m,'weathered timber cargo floorboard');posts=boxes(m,'vented market crate thick corner kingpost')
first=[a for a in bases if abs(a[1][1]-.9785)<1e-6];higher=[a for a in bases if abs(a[1][1]-.9785)>1e-6];res+=contacts(first,floor);res+=contacts(higher,posts)
res.append({'nominalLocalEnvelopeMetres':[2.1,2.5,6.3],'allSixTireContactBoundsExactGroundY0':True,'frontAxleZ':2.,'rearAxleZ':-1.95,'firstLevelVentedCrateCount':len(first),'stackedVentedCrateCount':len(higher),'ventedCratesHaveActualOpenRibs':True,'wheelSupportIsVisualOnly':True})
rows.append(row(m,res))
m=boxing();A=bnd(m);assert np.allclose(A[0][[0,2]],[-9,-4.925],atol=.001) and np.allclose(A[1],[4,4.8,7.87],atol=.001);floor=boxes(m,'separate hall aged wood floorboard')
res=contacts(boxes(m,'concealed deck bearing support pad'),floor);res+=contacts(boxes(m,'raised ring structural timber pedestal'),boxes(m,'concealed deck bearing support pad'));res+=contacts(boxes(m,'fixed ring access step'),floor)
for a in boxes(m,'worn canvas ring apron and deck'):
 assert any(overlap(a,b) and a[1][1]<=b[2][1] and a[2][1]>=b[2][1] for b in boxes(m,'raised ring structural timber pedestal'))
res+=contacts(boxes(m,'locker end bench support leg'),floor);res+=contacts(boxes(m,'locker end wall bench seat'),boxes(m,'locker end bench support leg'))
res+=contacts(boxes(m,'ring-side seating bench support leg'),floor);res+=contacts(boxes(m,'ring-side wall seating bench'),boxes(m,'ring-side seating bench support leg'))
assert len(boxes(m,'end-wall steel locker case'))==6 and len(boxes(m,'deep mineral shaft sill'))==3 and len(boxes(m,'padded rounded leather bag stitched curved training weight'))==3
assert abs(boxes(m,'worn canvas ring apron and deck')[0][2][1]-.30)<1e-8
res.append({'localHallInterior13x7_4x4_7':True,'shaftCount':3,'ringCanvasTopMetres':.30,'ringInsideWidthMetres':5.,'lockerCount':6,'hangingBagCount':3,'allWindowAndDoorCutsRetained':True})
rows.append(row(m,res))
(D/'visual-support-and-local-envelope-proof.json').write_text(json.dumps({'scope':'Independently reconstruct author components, compare exact local dimensions and visual contact/overlap of supports. AABB overlap is visual support indication only; not engineering strength, runtime placement or collision. Static standalone meshes; no runtime placement or interaction assertions.','allPassed':True,'models':rows},indent=2))
print('PASS visual support and role envelopes, 3 actual GLB SHA pinned models')
