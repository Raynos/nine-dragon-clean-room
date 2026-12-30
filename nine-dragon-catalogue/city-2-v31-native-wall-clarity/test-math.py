"""Independent stock-vs-clarity contrast decomposition with Float32 stress cases."""
from pathlib import Path
import numpy as np
import json
P=Path(__file__).parent
info=json.loads((P/'baked-light-receipt.json').read_text())
rng=np.random.default_rng(5150108)
N=250000
distance=rng.uniform(0,800,N).astype(np.float32)
height=rng.uniform(-30,550,N).astype(np.float32)
kind=rng.integers(0,128,N)
n=rng.uniform(-1,1,N).astype(np.float32)
own=rng.choice([0,.5,1],N,p=[.1,.1,.8]).astype(np.float32)
outside=rng.choice([0,.2,1],N,p=[.8,.1,.1]).astype(np.float32)
R=rng.uniform(0,4,(N,3)).astype(np.float32)
E=rng.uniform(0,4,(N,3)).astype(np.float32)*rng.choice([0,1],(N,1),p=[.55,.45]).astype(np.float32)
A=rng.uniform(0,2,(N,3)).astype(np.float32)
def smooth(a,b,q):
 t=np.clip((q-a)/(b-a),0,1).astype(np.float32)
 return t*t*(3-2*t)
def mix(a,b,t):return a+(b-a)*t
def test(hour,factor):
 q=info['HOURS'][hour];O=R+E
 thick=np.maximum(q['haze'][0],q['haze'][1]*np.exp(-np.log(2)*np.maximum(height-120,0)/130)).astype(np.float32)
 P0=mix(q['kept']*outside*own,1,np.exp(-np.maximum(distance-45,0)*thick))
 burn=smooth(1,3,np.max(O,axis=-1))*q['rows'][2]
 T=mix(P0,np.sqrt(P0),burn)
 stock=A+(O-A)*T[:,None]
 active=(kind>=64)&(kind<=80)&(np.abs(n)<=.6)&(distance>90)&(own==1)&(outside==0)
 trial=np.exp(-np.maximum(distance-45,0)*thick*(1-smooth(90,180,distance)*(1-factor))).astype(np.float32)
 delta=np.zeros_like(T);delta[active]=(trial[active]-P0[active])*(1-burn[active])
 candidate=stock.copy();candidate[active]+=(O-E-A)[active]*delta[active,None]
 reconstructed=R*(T+delta)[:,None]+E*T[:,None]+A*(1-T-delta)[:,None]
 # Float32 rounding, not exact arithmetic equality after reassociation.
 err=float(np.max(np.abs(candidate-reconstructed)))
 assert err<4e-6,err
 assert delta.min()>=-2e-7;assert (T+delta).max()<=1+2e-7;assert candidate.min()>=-2e-7
 assert np.array_equal(stock[~active],candidate[~active]);assert np.array_equal(stock[burn==1],candidate[burn==1])
 return {'hour':hour,'factor':factor,'randomCases':N,'eligibleCases':int(active.sum()),'nonzeroDelta':int(np.count_nonzero(delta)),'maxDecompositionErrorFloat32':err,'maxWeightSum':float((T+delta).max()),'nearExact':bool(np.array_equal(stock[distance<=90],candidate[distance<=90])),'excludedExact':bool(np.array_equal(stock[~active],candidate[~active])),'fullBurnExact':bool(np.array_equal(stock[burn==1],candidate[burn==1])),'minimumRGB':float(candidate.min())}
out=[test(h,f) for h in ['evening','noon'] for f in [.84,.72]]
(P/'math-receipt.json').write_text(json.dumps({'tests':out,'proof':'Stock = A*(1-T)+R*T+E*T. Candidate = stock+(R-A)*delta. Equivalently A*(1-T-delta)+R*(T+delta)+E*T; unchanged explicit emission coefficient T. Delta = (trial-pass)*(1-burn) <= (1-pass)*(1-burn) <= 1-T. This is pregrade, fixed input radiance only.'},indent=2)+'\n')
print(out)
