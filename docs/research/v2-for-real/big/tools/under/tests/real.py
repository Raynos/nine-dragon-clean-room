"""The three things that keep the secret and hold up the bottom, at the frozen skeleton's sizes.
lid: deck top -185 over the slot, 34 m wide where the stair is cut, 28 m after. hall: the load of 11 m of rock and 120 kPa of homes or water.
bars: steel beams across the open mouth, carrying people and wreckage, 5 kPa."""
import lid, whole, nave
from lid import core
for span in ():
    for cell in (4.,2.6):
        for k in (1,2,3): lid.tell(f'LID top -185, slot {span:.0f} m, blocks {cell}, x{k}',top=-185.,span=span,rib=(4.,3.),rise=9.,cell=cell,k=k)
for load,nm in ():
    whole.use(2.5)
    for k in (1,2): nave.tell(f'HALL deck 6, piers 3.6 every 8.5, {nm}, x{k}',deck=6.,pier=3.6,along=8.5,water=load,k=k)
for d in (2.,2.4):
    for k in (1,2,3):
        F=-240.; P=[dict(id='floor',kind='ground',mat='rock',foot=[0,F-14,0],size=[90,14,50])]
        for s in (-1,1): P.append(dict(id=f'bank{s}',kind='ground',mat='rock',foot=[s*25,F,0],size=[16,54-d,50]))
        for i in range(5): P.append(dict(id=f'beam{i}',kind='bridge',mat='steel',**{'from':[-19.5,-186,(i-2)*4.],'to':[19.5,-186,(i-2)*4.]},size=[.5,d],weight=(78*.35+(5+1.5)*4/(.5*d))*k,live=0))
        c=core.City(dict(name='bars',units='m, kN',base=F-14,wind=0,edge=250,pieces=P,joints=[]),log=lambda *a:None); r=core.Run(c,daf=1.0).go(); f=r.first; i=f['use'].argmax(); n=[c.pieces[int(c.pc[b])]['id'] for b in (int(c.ja[i]),int(c.jb[i]))]
        print(f"BARS beams 34 m long, {d} m deep, x{k}  fell {r.summary()['fell']}  hardest joint {f['use'][i]:.2f} ({core.WHY.get(int(f['why'][i]))}, {n}) hardest cut {f['cut'].max():.2f}")
