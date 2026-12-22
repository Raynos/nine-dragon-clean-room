"""plan.py x0 x1 z0 z1 y0 y1 [step]: a map in letters of what stands in a box of the city, seen from above. '.' free, '#' rock above y1, a letter for each kind of piece, named below."""
import sys
from under import *
x0,x1,z0,z1,y0,y1=map(float,sys.argv[1:7]); st=float(sys.argv[7]) if len(sys.argv)>7 else 2.; nx,nz=int((x1-x0)/st),int((z1-z0)/st); M=[['.']*nx for _ in range(nz)]; key={}
for k in range(nz):
    for i in range(nx):
        g=float(ground(x0+(i+.5)*st,z0+(k+.5)*st)); M[k][i]='#' if g>=y1-.5 else '+' if g>y0+1 else 'v' if g<y0-3 else '.'
for q in P:
    if q['c'][1]+q['size'][1]/2<y0 or q['c'][1]-q['size'][1]/2>y1: continue
    a=math.radians(q['yaw']); c,s=math.cos(a),math.sin(a); n=q['g'] if q['g'] else q['id'].split('.')[0]
    if q['id'].endswith('.floor') and q['g'] is None: continue
    for k in range(nz):
        dz=z0+(k+.5)*st-q['c'][2]
        if abs(dz)>max(q['size'][0],q['size'][2]): continue
        for i in range(nx):
            dx=x0+(i+.5)*st-q['c'][0]
            if abs(dx*c-dz*s)<q['size'][0]/2+.2 and abs(dx*s+dz*c)<q['size'][2]/2+.2: M[k][i]=key.setdefault(n,'ABCDEFGHIJKLMNOPQRSTUWXYZabcdefghijklmnopqrstuwxyz0123456789'[len(key)%60])
print(f'x {x0} to {x1}, one letter = {st} m, y {y0} to {y1}')
for k in range(nz): print(f'{z0+(k+.5)*st:7.0f} '+''.join(M[k]))
print(' '.join(f'{v}={k}' for k,v in key.items()))
