#!/usr/bin/env python3
"""Verify candidate admission, stock attribute integrity, shader graph identity,
and source-equation guard receipts. No GPU claims."""
import json,sys,hashlib
from pathlib import Path
import numpy as np
P=Path(__file__).parent;raw=Path(sys.argv[1])
a=json.loads((raw/'baseline-shader.json').read_text());b=json.loads((raw/'candidate-shader.json').read_text());c=json.loads((P/'source-view-receipt.json').read_text())
rows=[]
for base in a['results']:
    match=[x for x in b['results'] if (x['phone'],x['reversed'])==(base['phone'],base['reversed'])]
    assert {x['mode'] for x in match}=={'','unknown','quiet','strong'}
    geom=['instanceCount','indexCount','geometryAttrs','indexHash','classes','material']
    for x in match:
        for key in geom:assert x[key]==base[key],(x['mode'],key)
        assert x['textureSamples']==base['textureSamples']
        assert x['derivativeCalls']==base['derivativeCalls']
        if x['mode'] in ('','unknown'):
            assert x['fragmentHash']==base['fragmentHash'] and x['vertexHash']==base['vertexHash']
        else: assert x['fragmentHash']!=base['fragmentHash']
        rows.append({'phone':x['phone'],'reversed':x['reversed'],'mode':x['mode'],'sameGeometry':True,'sameTextureAndDerivatives':True,'defaultExact':x['mode'] in ('','unknown'),'fragmentBytesDelta':x['fragmentBytes']-base['fragmentBytes'],'vertexBytesDelta':x['vertexBytes']-base['vertexBytes']})
guards=[]
for dev in ['desktop','phone']:
    arr=np.fromfile(raw/f'{dev}-attrs.bin',dtype='<f4').reshape(-1,12)
    # Packed stock row attributes, actual order (not synthetic buildings).
    _,cy,__,seed,d,h,w,pier,co,si,vel,part=arr.T
    base=cy-h*.5;tank=(base>=.5)&(part>=-.5)
    outer=(np.abs(pier+1)<=.001)&(part>=-1.5)&(part<=.5)
    eligible=outer&~tank&(h>20)
    exclusions={'quay_or_promenade':pier!=-1,'terminal':part<-1.5,'ferry':part>.5,'tank':tank,'short':h<=20}
    for key,excluded in exclusions.items():assert not np.any(eligible&excluded),key
    expected=next(x for x in a['results'] if x['phone']==(dev=='phone') and not x['reversed'])
    assert int(eligible.sum())==expected['classes']['eligible']
    assert len(arr)==expected['instanceCount']
    # Pure source-weight algebra coverage, not scene sample count.
    opaque=np.linspace(0,1,101)
    dist=np.array([600.,1200.,2200.,3000.])[:,None]
    through=np.exp(-dist/3420);extra=np.exp(-dist/4600)-through
    assert np.all(extra>0)
    # Transfers only opaque air fraction; total attenuation coefficients are
    # non-negative and sum to 1 even at maximum eligible strength.
    wall=(through+extra)*opaque;glass=through*(1-opaque);air=1-wall-glass
    assert np.min(air)>=0 and np.allclose(wall+glass+air,1)
    assert np.array_equal(wall[:,0],np.zeros(len(dist))) and np.array_equal(glass[:,0],through[:,0])
    guards.append({'device':dev,'actualSourceRows':len(arr),'eligibleRows':int(eligible.sum()),'excludedRows':int((~eligible).sum()),'attrArraySHA256':hashlib.sha256(arr.tobytes()).hexdigest(),'guardIntersections':{k:int(np.count_nonzero(eligible&v)) for k,v in exclusions.items()},'artGeometryChanges':0,'fullyGlazedAlgebraControl':True,'positiveConvexWeights':True,'throughAt2200m':float(through[2,0]),'strongOpaqueThroughAt2200m':float((through+extra)[2,0])})
views=[]
for x in c['views']:
    assert x['fullyExcludedPixels']==x['unchangedExcludedPixels']
    assert x['scopePixels']+x['unchangedOutsideScope']==x['totalPixels']
    assert x['changedFullFramePixels']<=x['scopePixels']
    assert x['expectedOpaqueDeltaMaxAbsError']<1e-6
    views.append({'lens':x['lens'],'device':x['device'],'hour':x['hour'],'eligible':x['scopePixels'],'changed':x['changedFullFramePixels'],'protected':x['unchangedOutsideScope']})
assert len(views)==8
(P/'verification.json').write_text(json.dumps({'stockDefaultAndUnknownExact':True,'geometryAttributeAndMaterialFlagsExact':True,'gpuTested':False,'compiledUniqueGLBs':0,'shaderVariants':rows,'allSourceInstanceGuards':guards,'viewGuards':views},indent=2)+'\n')
print(guards,views)
