"""The steel grating over the black mouth, fully blocked, holding back 3 m of water."""
from lid import core
for seat,k in ((0,1),(1.5,1),(1.5,2),(3,1),(3,2)):
    F=-240.; P=[dict(id='floor',kind='ground',mat='rock',foot=[0,F-14,0],size=[80,14,50])]
    for s in (-1,1): P.append(dict(id=f'bank{s}',kind='ground',mat='rock',foot=[s*24,F,0],size=[14,51.5,50]))
    for i in range(5): P.append(dict(id=f'beam{i}',kind='beam',mat='steel',**{'from':[-18.5,-186,(i-2)*5.],'to':[18.5,-186,(i-2)*5.]},size=[.6,2.5],weight=(78*.35+30*5/(.6*2.5))*k,live=0))
    for q in P:
        if q['id'].startswith('beam') and seat: q['from'][0]-=seat; q['to'][0]+=seat
    c=core.City(dict(name='grating',units='m, kN',base=F-14,wind=0,edge=250,pieces=P,joints=[]),log=lambda *a:None); r=core.Run(c,daf=1.0).go(); f=r.first; i=f['use'].argmax(); print(core.WHY.get(int(f['why'][i])),end=' '); print('GRATING blocked, 3 m of water, extra seat',seat,'x',k,'fell',r.summary()['fell'],'hardest joint',round(float(f['use'].max()),2),'cut',round(float(f['cut'].max()),2))
