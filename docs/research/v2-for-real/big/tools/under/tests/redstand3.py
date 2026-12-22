from redstand import *
for cell in (5.,3.4,2.6):
    print('blocks of',cell)
    for nm,k in (('24 long, feet 3 m',dict(L=24.,key=3.)),('24 long, feet 5 m',dict(L=24.,key=5.)),('30 long, feet 3 m',dict(L=30.,key=3.)),('30 long, feet 5 m, 2.2 m end wall',dict(L=30.,key=5.,wall=2.2))): 
        for p in (43,60,86): go(nm,p,(27,33),D=14.,H=29.,cell=cell,**k)
