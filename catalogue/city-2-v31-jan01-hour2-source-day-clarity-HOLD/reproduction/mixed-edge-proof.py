from pathlib import Path
import sys,json,numpy as np
p=Path(sys.argv[1]);r=json.load(open(p/'native-day-guard-validation.json'));h,w=r['actualSourceRawPassNativeResolution'][1],r['actualSourceRawPassNativeResolution'][0]
a=np.fromfile(p/'stock-a.rgba16f','<f2').reshape(h,w,4);audit=np.fromfile(p/'audit.rgba16f','<f2').reshape(a.shape);eligible=(audit[:,:,0]>=128)&(audit[:,:,2]>=128);water=(audit[:,:,3]<1)&(audit[:,:,2]>=128)
controls=['stock-b','noop','restored','restored-after-audit'];candidates=['moderate','strong'];outs={}
for tag in controls+candidates+['strong-repeat']:
 x=np.fromfile(p/(tag+'.rgba16f'),'<f2').reshape(a.shape);baseline=np.fromfile(p/'strong.rgba16f','<f2').reshape(a.shape) if tag=='strong-repeat' else a
 changed=np.any(baseline.view('<u2')!=x.view('<u2'),axis=2)&~eligible
 coords=[]
 for y,z in zip(*np.where(changed)):
  coord={'x':int(z),'y':int(y),'exactAuditMarkerRGBA16F':audit[y,z].astype(float).tolist(),'isActualNativeWaterSample':bool(water[y,z]),'rawSourceBaseline':baseline[y,z].astype(float).tolist(),'actualRawCompared':x[y,z].astype(float).tolist()}
  coords.append(coord)
 outs[tag]={'count':len(coords),'actualWaterMarkedCount':sum(c['isActualNativeWaterSample'] for c in coords),'allChangedExactProtectedMixedNearFarMarker':[0,768,1024,1]==coords[0]['exactAuditMarkerRGBA16F'] and all(c['exactAuditMarkerRGBA16F']==[0,768,1024,1] for c in coords) if coords else True,'coords':coords}
j={'status':'HOLD_STRICT_FULL_AND_STATIC','scope':'Actual native original source Day pre-film 4x MSAA resolved half-float. Residual protected mixed edge changes reproducible in identical stock controls. Actual native water alpha marker rejects residual water attribution. No arbitrary epsilon or edge exclusion, no production promotion.','nativeWaterCoveragePixels':int(water.sum()),'offEligibleExactChangedPixels':outs}
(p/'mixed-edge-proof.json').write_text(json.dumps(j,indent=2)+'\n')
print({k:(v['count'],v['actualWaterMarkedCount'],v['allChangedExactProtectedMixedNearFarMarker']) for k,v in outs.items()})
