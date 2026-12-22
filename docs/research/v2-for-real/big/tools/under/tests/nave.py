"""The First Station's long hall as a nave: two rows of piers carry a concrete deck, the deck carries 14 m or less of rock and the river.
The rock over the deck counts only as weight."""
_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
import sys, json, math
sys.dont_write_bytecode=True; sys.path.insert(0,(_ROOT+'/collapse'))
import core, numpy as np
F=-246.
def model(span=34.,rows=(6.5,15.6),along=8.5,bays=4,pier=3.2,deck=4.,crown=-203.,bed=-186.,water=12.,k=1.,lose=None,pad=5.):
    L=along*bays; top=crown+deck; P=[dict(id='floor',kind='ground',mat='rock',foot=[0,F-14,0],size=[120,14,L+60])]
    for s in (-1,1): P.append(dict(id=f'bank{s}',kind='ground',mat='rock',foot=[s*(span/2+20.4),F,0],size=[40,bed-F,L+60]))        # rock each side, not touching
    w=(bed-top)*26+water*10
    P.append(dict(id='deck',kind='slab',mat='rc',mid=[0,crown+deck/2,0],size=[span,deck,L],group='st',weight=24.5*k,live=w*k,cell=[5,99,5]))
    for i in range(bays):
        for s in [q*r for r in rows for q in (-1,1)]:
            if lose and (i,s) in lose: continue
            z=-L/2+along*(i+.5); P.append(dict(id=f'pier{s}.{i}',kind='column',mat='rc',mid=[s,(F+1.5+crown)/2,z],size=[pier,crown-F-1.5,pier],group='st',weight=24.5*k)); P.append(dict(id=f'pad{s}.{i}',kind='foundation',mat='rc',foot=[s,F,z],size=[min(pad,4.6),1.5,pad],group='st'))
    return dict(name='station nave',units='m, kN',base=F-14,wind=0,edge=250,pieces=P,joints=[]),dict(load=w,pier=(w+deck*24.5)*k*along*(rows[0]+(rows[1]-rows[0])/2))
def tell(nm,**k):
    m,h=model(**k); c=core.City(m,log=lambda *a:None); r=core.Run(c,daf=1.0).go(); s=r.summary(); f=r.first; i=f['use'].argmax(); a=int(c.ja[i]),int(c.jb[i]); n=[c.pieces[int(c.pc[b])]['id'] for b in a]
    print(f"{nm:44s} {'FALLS' if s['fell'] else 'stands'}  hardest joint {f['use'][i]:.2f} ({core.WHY.get(int(f['why'][i]))}, {n[0]} on {n[1]}), hardest cut {f['cut'].max():.2f}; pier by hand {h['pier']/k.get('pier',3.2)**2/26800:.2f}",flush=True)
if __name__=='__main__':
    for d,al,p in ():
        for k in (1,2,3): tell(f'deck {d:.0f} m, piers {p} m every {al} m, flood x{k}',deck=d,pier=p,k=k,along=al)
    tell('10 m apart, one middle pier gone, x1',deck=5.,along=10.,lose=[(1,6.5)]); tell('10 m apart, one middle pier gone, x2',deck=5.,along=10.,lose=[(1,6.5)],k=2)
