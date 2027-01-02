from pathlib import Path
import hashlib,json,numpy as np
from generate import boat,scrap,OUT
from coach import coach

def pieces(m,name):return [p for p in m.parts if p[0]==name]
def extent(ps):
 v=np.concatenate([p[1] for p in ps]);return np.array([v.min(0),v.max(0)])
def verify():
 r=[]
 for fn in [boat,scrap,coach]:
  m=fn();E=extent(m.parts);record={"model":m.name,"assetSHA256":hashlib.sha256((OUT/(m.name+'.glb')).read_bytes()).hexdigest(),"localBounds":E.tolist(),"visualOnly":True}
  if fn==boat:
   assert E[0,1]>-.901 and E[0,1]<-.899 and E[1,0]-E[0,0]<1.55 and E[1,2]-E[0,2]<4.9
   H=pieces(m,'smooth curved reed canopy individual thick woven mat field');assert len(H)>0
   record['nominalHullAndCanopyEnvelopeMeters']=[4.8,1.5,1.62];record['actualCurvedCanopyPieces']=len(H)
  elif fn==scrap:
   assert -.004<=E[0,1]<=.004
   tops=[p for p in m.parts if p[0] in ('flat upper climb step rusty bale','cabinet flat climb top pressed plate','flat upper climb step circular boiler end lid','flat upper climb step stacked tyre steel plate')]
   if len(tops)!=11:
    print('STEP_ROLE_MATCH',[(p[0],float(p[1][:,1].max())) for p in m.parts if 'step' in p[0] and 'flat' in p[0]]);assert False
   actual=sorted(float(p[1][:,1].max()) for p in tops);assert np.max(np.abs(np.asarray(actual)-np.arange(1,12)*.9))<.001
   W=pieces(m,'smooth cast wheel six broad continuously tapered cast spoke');assert len(W)==6
   plate=pieces(m,'actual flat circular lookout standing plate');assert len(plate)==1 and abs(float(plate[0][1][:,1].max())-10)<1e-5
   record['actualStepTopHeightsMeters']=actual;record['flywheelSpokes']=len(W);record['lookoutPlateTopMeters']=10
  else:
   assert abs(E[0,1]+1.15)<1e-5
   windows=pieces(m,'individual recessed warm coach glazing');assert len(windows)==24
   axles=pieces(m,'solid railway axle');assert len(axles)==4
   roof=pieces(m,'individual flat aged roof metal panel sheet');assert len(roof)==26 and np.max([float(p[1][:,1].max()) for p in roof])<=2.90001
   vent=pieces(m,'individual low roof vent metal grate slat');assert len(vent)==27
   record['actualWindowGlazing']=len(windows);record['actualAxles']=len(axles);record['roofPanelTopMeters']=float(max(p[1][:,1].max() for p in roof));record['actualVentGrilleSlats']=len(vent)
  r.append(record)
 (Path(__file__).parent/'visual-local-role-geometry-proof.json').write_text(json.dumps(r,indent=2)+'\n');print('PASS local geometry role and envelopes; no integration/collision claim')
if __name__=='__main__':verify()
