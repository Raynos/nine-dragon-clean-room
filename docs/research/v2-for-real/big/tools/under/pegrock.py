"""how much rock there really is behind every beam let into a cliff, read from the ground file: pegrock.py [out.json]
behind: metres of rock straight on from the cliff face at the height of the beam, up to 40. over: metres of rock above the middle of the bedded part."""
import sys,json,math,collections
from under import *
rows=[]
for q in P:
    if not q.get('peg'): continue
    x,y,z=q['c']; L=q['size'][0]; a=math.radians(q['yaw']); tx,tz=math.cos(a),-math.sin(a); g=q['peg']; fx,fz=x-tx*(L/2-g),z-tz*(L/2-g)      # the point where the beam meets the face
    start=next((k*.25 for k in range(0,17) if ground(fx-tx*k*.25,fz-tz*k*.25)>=y),None)
    if start is None: rows.append((q['id'],round(y),0.,0.,99.)); continue
    k=start
    while k<40 and ground(fx-tx*k,fz-tz*k)>=y: k+=.25
    rows.append((q['id'],round(y),round(k-start,2),round(float(ground(fx-tx*g/2,fz-tz*g/2))-y,1),round(start,2)))
fam=collections.defaultdict(list)
for r in rows: fam[r[0].split('.')[1].rstrip('0123456789')].append(r)
print(len(rows),'beams let into rock')
for f,r in sorted(fam.items()):
    b=sorted(v[2] for v in r); print(f'{f:10s} {len(r):4d} beams, rock behind: least {b[0]:.1f}, a tenth have less than {b[len(b)//10]:.1f}, half less than {b[len(b)//2]:.1f}; under 4 m: {sum(v<4 for v in b)}, under 8 m: {sum(v<8 for v in b)}; face more than half a metre away: {sum(v[4]>.5 for v in r)}')
    for v in sorted(r,key=lambda v:v[2])[:3]: print('      ',v)
if len(sys.argv)>1: json.dump(rows,open(sys.argv[1],'w'))
