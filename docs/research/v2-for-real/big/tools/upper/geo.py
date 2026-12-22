import sys; sys.dont_write_bytecode=True
from kit import *
for k,zs in (('W',range(-240,241,20)),('E',range(-240,241,20))):
    print(k,'z of foot | per street: lip x,z  | cliff foot (back) x,z')
    for z in zs:
        s=at_z(k,z); b=B[k]; r=[]
        for j in range(2,6):
            p=b.at(s,edge(k,s,j)); q=b.at(s,back(k,s,j)); r.append(f'{TOPS[k][j]:.0f}: ({p[0]:.0f},{p[1]:.0f})..({q[0]:.0f},{q[1]:.0f}) {back(k,s,j)-edge(k,s,j):.0f}')
        print(z,round(s),f'yaw {b.yaw(s):.0f}','| '.join(r))
import skeleton as K
print(len(STRIP),STRIP); print(PLACED)
for q in KEEP:
    if q[4]>12: print([q[0]]+[round(float(v),1) for v in q[1:]])
