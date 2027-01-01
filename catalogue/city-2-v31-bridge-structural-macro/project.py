"""Actual authored golden/bridges source lens. Project candidate face/pocket envelopes (not occlusion proof)."""
import numpy as np,gzip,json,math,pathlib,sys,subprocess,hashlib
p=pathlib.Path(sys.argv[1]);pin=pathlib.Path(sys.argv[2])
current=subprocess.check_output(['git','-C',str(pin),'show','HEAD:tools/media/shots/golden.js'])
assert b"[-55, 150, 60], [-40, 140, -120], { fov: 54" in current
eyes=np.array([-55.,150.,60.]);target=np.array([-40.,140.,-120.]);F=target-eyes;F/=np.linalg.norm(F);R=np.cross(F,[0,1,0]);R/=np.linalg.norm(R);U=np.cross(R,F);focal=760/2/math.tan(math.radians(54/2))
def at(p):
 d=np.array(p)-eyes;z=d@F
 return [610+d@R*focal/z,380-d@U*focal/z]
allfaces=[];spans=[];major=[]
for r in json.load(gzip.open(p/'faces-proof.json.gz')):
 C=np.array(r['corners']);n=np.array(r['normal'])
 if np.dot(eyes-C.mean(0),n)<=0:continue
 if r['piece'] not in ('383','486','487'):continue
 Cpx=np.array([at(c) for c in C]);faceSpan=np.ptp(Cpx,axis=0)
 rd=dict(piece=r['piece'],row=r['row'],cell=r['cell'],face=r['face'],fullScreenBounds_px=[Cpx.min(0).tolist(),Cpx.max(0).tolist()],faceSpan_px=faceSpan.tolist(),pockets=[])
 for a,b,c,d in r['pockets']:
  Q=[C[0]+(C[1]-C[0])*u+(C[3]-C[0])*v for u,v in [(a,b),(c,b),(c,d),(a,d)]]
  P=np.array([at(q) for q in Q]);span=np.ptp(P,axis=0);spans.append(float(min(span)));rd['pockets'].append(span.tolist())
 # Project broad 12.8m material tiers and 1.15m course bands in current native face plane.
 for m in (1.15,2.6,12.8):
  center=C.mean(0);right=(C[1]-C[0])/r['width'];Q=[center+v*np.array([0,1,0]) for v in (-m/2,m/2)]
  major.append(dict(piece=r['piece'],face=r['face'],bandMeters=m,verticalPixelSpan=abs(at(Q[0])[1]-at(Q[1])[1])))
 allfaces.append(rd)
receipt=dict(sourceCommit=subprocess.check_output(['git','-C',str(pin),'rev-parse','HEAD'],text=True).strip(),camera='golden/bridges',cameraSourceSHA=hashlib.sha256(current).hexdigest(),eye=eyes.tolist(),target=target.tolist(),verticalFov=54,width=1220,height=760,visibleOrientedFaceBounds=allfaces,projectedOutwardFacingPockets=len(spans),minSpanStatistics_px={k:float(v) for k,v in zip(('min','median','max'),(min(spans),np.median(spans),max(spans)))},pocketsUnder1_5Pixel=sum(v<1.5 for v in spans),materialBandSpans=major,scope='Exact authored lens and native face projection; no depth test/foreground occlusion/live scene shader proof. Priority is broad material mass bands; finer geometry only model demonstration.')
(p/'project-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(receipt['minSpanStatistics_px'],receipt['pocketsUnder1_5Pixel'],len(spans))
