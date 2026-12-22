"""The lid over the slot: concrete arches from rock to rock, a deck on them, three storeys of old homes on the deck.
One bay of three ribs. Weight and crowd are multiplied by k."""
_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
import sys, math, itertools
sys.dont_write_bytecode=True; sys.path.insert(0,(_ROOT+'/collapse'))
import core, numpy as np
def model(top=-181.,span=34.,rise=9.,gap=8.,rib=(3.,1.8),deck=1.2,homes=10.5,k=1.,floor=-240.,lose=None,cell=4.,girder=0.):
    F=floor; w,t=rib; n=3; L=gap*n; P=[dict(id='floor',kind='ground',mat='rock',foot=[0,F-14,0],size=[120,14,L+30])]; S=span+t; crown=top-deck-t/2-.0; sp=crown-rise
    for s in (-1,1):
        P.append(dict(id=f'bank{s}',kind='ground',mat='rock',foot=[s*(span/2+2.5+13),F,0],size=[26,top-deck-F,L+30])); P.append(dict(id=f'ledge{s}',kind='ground',mat='rock',foot=[s*(span/2+1.25),F,0],size=[2.5,(top-deck-girder if girder else sp-.2)-F,L+30]))
    P.append(dict(id='deck',kind='slab',mat='rc',mid=[0,top-deck/2,0],size=[span+4.6,deck,L],group='lid',weight=(24.5*deck+20*.5)/deck*k,live=5*k,cell=[cell,99,cell]))
    for i in range(n):
        z=(i-1)*gap
        if lose==i: continue
        if girder:
            P.append(dict(id=f'girder{i}',kind='wall',mat='rc',mid=[0,top-deck-girder/2,z],size=[span+4.6,girder,w],group='lid',weight=24.5*k,cell=[4,99,99])); continue
        P.append({'id':f'rib{i}','kind':'arch','mat':'rc','from':[-S/2-.4,sp,z],'to':[S/2+.4,sp,z],'rise':rise,'size':[w,t],'parts':12,'group':'lid','weight':24.5*k})
        for m in (1,2,3,4,8,9,10,11):
            u=m/12; x=-S/2-.4+(S+.8)*u; y=sp+4*rise*u*(1-u)+t/2*.9; h=top-deck-y
            if h>.3: P.append(dict(id=f'post{i}.{m}',kind='wall',mat='rc',mid=[x,y+h/2,z],size=[.8,h,w],group='lid',weight=24.5*k))
    if homes:
        for s in (-1,1): P.append(dict(id=f'homes{s}',kind='shell',mat='rc_old',foot=[s*10.5,top,0],size=[13,homes,L-1],group=f'h{s}',weight=5.2*k,live=0))
    return dict(name='lid',units='m, kN',base=F-14,wind=0,edge=250,pieces=P,joints=[])
def tell(nm,**kw):
    c=core.City(model(**kw),log=lambda *a:None); r=core.Run(c,daf=1.0).go(); s=r.summary(); f=r.first; i=f['use'].argmax(); a=[c.pieces[int(c.pc[b])]['id'] for b in (int(c.ja[i]),int(c.jb[i]))]
    print(f"{nm:44s} {'FALLS '+str(s['fell'])+' of '+str(s['of']) if s['fell'] else 'stands'}  hardest joint {f['use'][i]:.2f} ({core.WHY.get(int(f['why'][i]))}, {a[0]} on {a[1]}), hardest cut {f['cut'].max():.2f}",flush=True)
if __name__=='__main__':
    for nm,kw in (('arch, rib 3 x 2.4, rise 9',dict(rib=(3.,2.4))),('arch, rib 4 x 3, rise 9',dict(rib=(4.,3.))),('arch, rib 4 x 3, rise 7',dict(rib=(4.,3.),rise=7.)),('flat girders 3 m deep, 2 m wide',dict(girder=3.,rib=(2.,1.))),('flat girders 4 m deep, 2 m wide',dict(girder=4.,rib=(2.,1.)))):
        for cell in (4.,2.6):
            for k in (1,2,3): tell(f'{nm}, blocks {cell}, x{k}',k=k,cell=cell,**kw)
