"""Do the two blocks beside Red Door stand when it hits them?  Local frame: x along the block, z into the hill, y up from the street."""
_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
import sys; sys.dont_write_bytecode=True; sys.path.insert(0,(_ROOT+'/collapse'))
import core, numpy as np
class Hit(core.Run):
    push=0.; band=(0,0); face=1; who='party'
    def loads(self):
        f=super().loads(); c=self.c
        if not hasattr(self,'_ix'): nm=np.array([c.pieces[p]['id'] for p in c.pc]); lo,hi=self.band; self._ix=np.flatnonzero((nm==self.who)&(c.pos[:,1]+c.half[:,1]>lo)&(c.pos[:,1]-c.half[:,1]<hi))
        ix=self._ix[self.alive[self._ix]]; f[0,ix,0]+=self.face*self.push/max(1,len(ix)); return f
def model(L,D,H,wall=1.4,mat='mega',key=0.,row=0,cell=5.,behind=False):
    P=[dict(id='rock',kind='ground',mat='rock',mid=[0,-10,0],size=[300,20,60])]; J=[]
    P+=[dict(id='raft',kind='foundation',group='a',mid=[0,1-key/2,0],size=[L+.6,2+key,D+.6]),dict(id='homes',kind='shell',mat=mat,group='a',mid=[wall/2,2+H/2,0],size=[L-wall,H,D],cell=[cell]*3),dict(id='party',kind='wall',group='a',mid=[-L/2+wall/2,2+H/2,0],size=[wall,H,D],cell=[9,cell,cell])]
    if key: P[0]=dict(id='rock',kind='ground',mat='rock',mid=[0,-10-key/2,0],size=[300,20-key,60]); P+=[dict(id=f'rock{e}',kind='ground',mat='rock',mid=[e*(150+(L+.6)/2),-10,0],size=[300,20,60]) for e in (-1,1)]; J+=[dict(a='raft',b=f'rock{e}',type='rest') for e in (1,)]
    for q in range(row):
        x=L/2+.05+20*q+10; h=H*(.9 if q==0 else .75); P+=[dict(id=f'r{q}',kind='shell',mat='rc',group=f'r{q}',mid=[x,2+h/2,0],size=[19.95,h,D],cell=[cell]*3),dict(id=f'rf{q}',kind='foundation',group=f'r{q}',mid=[x,1,0],size=[19.95,2,D])]; J.append(dict(a='homes' if q==0 else f'r{q-1}',b=f'r{q}',type='rest'))
    if behind: P.append(dict(id='hill',kind='ground',mat='rock',mid=[L/2+15.05,H/2-10,0],size=[30,H+20,40])); J.append(dict(a='homes',b='hill',type='rest'))
    return dict(name='n',units='m, kN',base=-20,wind=.2,edge=250,pieces=P,joints=J)
def go(name,push,band,**k):
    c=core.City(model(**k),log=lambda *a:None); r=Hit(c,daf=1.,log=lambda *a:None); r.push=push*1000.; r.band=band; r.go(); s=r.summary(); why=sorted({(q['id'],q['limit']) for q in r.report() if q['fell']>0}); use=max([q['load'] for q in r.report() if q['load'] is not None] or [0]); print(f"  {name}: push {push} MN -> fell {s['fell']} of {s['of']} blocks, hardest worked {use:.0f}%",why[:3],c.err[:2],flush=True); return s['fell']
if __name__=='__main__':
    for cell in (5.,3.4):
        print('LOW neighbour, west: 24 x 14 x 31 m, hit at its top edge; blocks of',cell)
        for nm,k in (('alone',dict()),('feet 3 m into the rock',dict(key=3.)),('two houses behind it',dict(row=2)),('both',dict(row=2,key=3.))):
            for p in (18,40,72): go(nm,p,(27,33),L=24.,D=14.,H=29.,cell=cell,**k)
        print('TALL neighbour, east: 16 x 12 x 56 m, hit near 49 m; the hill stands behind it')
        for nm,k in (('alone',dict()),('against the hill',dict(behind=True)),('against the hill, feet 3 m in',dict(behind=True,key=3.))):
            for p in (6,28,67): go(nm,p,(45,51),L=16.,D=12.,H=54.,cell=cell,**k)
