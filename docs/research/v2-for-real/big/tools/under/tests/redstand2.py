from redstand import *
for cell in (5.,3.4,2.6):
    print('blocks of',cell)
    for nm,k in (('low, alone',dict()),('low, feet 3 m in rock',dict(key=3.))): 
        for p in (43,52): go(nm,p,(27,33),L=24.,D=14.,H=29.,cell=cell,**k)
    for nm,k in (('tall, hill behind, feet 3 m in',dict(behind=True,key=3.)),):
        for p in (31,37): go(nm,p,(45,51),L=16.,D=12.,H=54.,cell=cell,**k)
