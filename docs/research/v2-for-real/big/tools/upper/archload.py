import sys,os,collections,copy,math; sys.path.insert(0,os.getcwd()); sys.argv=['x']
import careful as C, numpy as np
T,core=C.T,C.core
sel=[copy.deepcopy(q) for q in T.pick('u.bridgeS*,u.bridgeN*,u.studio*,u.gate*,u.stall*,arch')]; mine=[q for q in sel if q['id'].startswith('u.')]
d,_=T.export(sel,'x'); ids={q['id'] for q in mine}; c=T.City(d,log=lambda *a:None)
w=collections.Counter(); side=collections.Counter(); g=collections.Counter(); nm=collections.Counter()
print([a for a in dir(c) if len(a)<8][:80])
W=c.W if hasattr(c,'W') else None
for p in d['pieces']:
    if p['id'].split('#')[0] not in ids or p['kind']=='ground': continue
    K=core.KIND[p['kind']]; m=p.get('mat',K['mat']); rho=p.get('weight',(core.SHELL if p['kind']=='shell' else core.MAT)[m]['rho']); live=p.get('live',K['live'])
    if 'from' in p: a,b=np.array(p['from']),np.array(p['to']); L=np.linalg.norm(b-a); v=L*p['size'][0]*p['size'][1]; ar=L*p['size'][0]; x=(a[0]+b[0])/2; z=(a[2]+b[2])/2; lx=abs(b[0]-a[0])
    else: x,y,z=p['mid']; v=p['size'][0]*p['size'][1]*p['size'][2]; ar=p['size'][0]*p['size'][2]; t=math.radians(p.get('yaw',0)); lx=abs(p['size'][0]*math.cos(t))+abs(p['size'][2]*math.sin(t))
    F=v*rho+ar*live; g[''.join(ch for ch in p['id'].split('.')[1] if not ch.isdigit())]+=F
    for q in range(20): w[int((x-lx/2+lx*(q+.5)/20+188)//10)]+=F/20; side[int((x-lx/2+lx*(q+.5)/20+188)//10),z>-61]+=F/20
print('total MN',round(sum(w.values())/1000,1),{k:round(v/1000,1) for k,v in g.items()})
for k in sorted(w): print(f'x {k*10-188:5d} to {k*10-178:5d}: {w[k]/1000:6.2f} MN = {w[k]/10:6.0f} kN/m, north {side[k,False]/1000:.2f} south {side[k,True]/1000:.2f}')
P={q['id']:q for q in T.PC}
print('near the west pier:')
for q in T.PC:
    if q['id'].startswith('u.') and abs(q['c'][0]+175)<q['size'][0]/2+q['size'][2]/2+3 and abs(q['c'][2]+61)<max(q['size'][0],q['size'][2])/2+3 and q['c'][1]+q['size'][1]/2>74.5 and q['c'][1]-q['size'][1]/2<90: print('  ',q['id'],q['kind'],np.round(q['c'],1).tolist(),np.round(q['size'],1).tolist(),round(q['yaw']))
