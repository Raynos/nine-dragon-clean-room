"""how far the real rock lies behind each prop's end, at the height of its foot (m)"""
import teststand as T, math, collections
from kit import ground
R=collections.defaultdict(list)
for q in T.PC:
    if q.get('pend'): a=math.radians(q['yaw']); L=q['size'][0]; tx,tz=math.cos(a),-math.sin(a); x,_,z=q['c']; y=q['c'][1]; p=lambda e:(x+tx*(L/2+e),z+tz*(L/2+e)); k='wall props '+q['id'].split('.')[1]
    elif q['id'].endswith('.prop') and q.get('raw'): b=q['raw'][0]; (x0,y,z0),(x1,_,z1)=b['from'],b['to']; l=math.hypot(x1-x0,z1-z0); p=lambda e:(x0-(x1-x0)/l*e,z0-(z1-z0)/l*e); k='strut props '+q['id'].split('.')[1]
    else: continue
    e=-1.
    while e<8 and float(ground(*p(e+.1)))<y: e+=.1
    R[k].append(e)
for k,v in sorted(R.items()): v.sort(); print(k.ljust(22),len(v),'median %.1f  nine in ten under %.1f  most %.1f  over half a metre: %d'%(v[len(v)//2],v[int(len(v)*.9)],v[-1],sum(e>.5 for e in v)))
