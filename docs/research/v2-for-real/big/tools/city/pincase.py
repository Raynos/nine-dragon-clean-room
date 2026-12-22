"""python pincase.py : small cases for pins() and ends() in teststand.py, the rule that stops a run whose pins hold like clamps.
A deck held by nothing but one end must fall. Where the tester leaves it standing, the rule must refuse it; that is the whole test. Refusing one that falls anyway is allowed: it is on the safe side.
The decks at one end only are the cases of the tester's maker, word for word: rock 300 x 300 with its top at 0, no wind, a deck 3 m wide and 2 m thick with its top at 12, held at x 0 by a wall (A), by rock (B) or across the seam of two walls (C). cell = [3, deep, wide], 99 = uncut.
Then what must pass: ordinary bridges on two walls, ends that are cast on purpose, firm rock, a wall tied to the rock at three heights. Those must also STAND, or the case itself is wrong: once all of this hung in the air, everything fell, and every answer looked right."""
import os, sys, json, tempfile
sys.dont_write_bytecode=True; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE]; import quick
G=dict(id='ground',kind='ground',mat='rock',mid=[0.,-20.,0.],size=[300.,40.,300.],yaw=0); box=lambda id,foot,size,**k:dict(dict(id=id,group='a',kind='wall',mat='rc',mid=[foot[0],foot[1]+size[1]/2,foot[2]],size=list(size),yaw=0,cell=[99,99,99]),**k)
HELD=dict(A=[box('wall',(-3,0,0),(6,20,8))],B=[dict(id='cliff',kind='ground',mat='rock',mid=[-20.,-10.,0.],size=[40.,60.,40.],yaw=0)],C=[box('low',(-3,0,0),(6,11,8)),box('high',(-3,11,0),(6,9,8))])
def deck(k,L,cell,x0=0.,y=12.):
    return dict(id='deck',group='b',kind=k,cell=cell,**(dict(mat='rc',mid=[x0+L/2,y-1,0.],size=[float(L),2.,3.],yaw=0) if k=='slab' else {'from':[x0,y,0.],'to':[x0+L,y,0.],'size':[3.,2.]}))
def cases():
    """name, pieces, joints, must it pass?"""
    foot=[dict(a=q,b='ground',type='anchor') for q in ('wall','low')]
    for k in ('bridge','truss','stair','beam','slab'):
        for h,L in (('A',6),('B',3),('B',6),('C',6)):
            J=[f for f in foot if any(q['id']==f['a'] for q in HELD[h])]+([dict(a='deck',b=q['id'],type='pin') for q in HELD[h]] if k in ('beam','slab') and h!='B' else [])
            for d,w in ((99,99),(99,1.),(1.,99),(1.,1.))+(((.5,99),(.5,1.)) if h=='A' else ()): yield f'{h} {k} {L} m, cut {d:g} x {w:g}',[G,*HELD[h],deck(k,L,[3,d,w])],J,False
        ends=[box('wall',(-1,0,0),(2,10,8)),box('wall2',(13,0,0),(2,10,8))]; F=[dict(a=q['id'],b='ground',type='anchor') for q in ends]
        yield f'{k} on two walls, 1 m on each, cut 1 x 1',[G,*ends,deck(k,14,[3,1.,1.],-1.)],F+[dict(a='deck',b=q['id'],type='pin') for q in ends],True
        yield f'{k} on two walls, held on one and loose on the other',[G,*ends,deck(k,14,[3,1.,1.],-1.)],F+[dict(a='deck',b='wall',type='pin'),dict(a='deck',b='wall2',type='rest')],True
        yield f'A {k} 6 m, cut 1 x 1, written fixed',[G,*HELD['A'],deck(k,6,[3,1.,1.])],[foot[0],dict(a='deck',b='wall',type='fixed')],True
        yield f'C {k} 6 m, cut 1 x 1, written fixed to both',[G,*HELD['C'],deck(k,6,[3,1.,1.])],[foot[1],*(dict(a='deck',b=q,type='fixed') for q in ('low','high'))],True
    yield 'B slab in rock marked firm',[G,dict(HELD['B'][0],firm=True),deck('slab',3,[3,1.,1.])],[],True
    yield 'a wall tied to the rock at three heights',[G,*HELD['B'],box('lining',(.5,0,0),(1.,18.,6.),cell=[9,6,9])],[dict(a='lining',b='cliff',type='pin')],True
if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        quick.build(tmp,'none'); os.chdir(tmp+'/city'); sys.path[:0]=[tmp+'/city']; os.environ.setdefault('COLLAPSE',os.path.join(os.path.dirname(HERE),'collapse')); sys.argv=['x']; import teststand as T, core; wrong=n=strict=0; full='-v' in sys.orig_argv
        for nm,P,J,must in cases():
            c=T.City(json.loads(json.dumps(dict(name='x',units='m, kN',base=-40,wind=0.,edge=250,pieces=P,joints=J))),log=lambda *a:None); got=T.pins(c)+T.ends(c); r=core.Run(c,log=lambda *a:None,debris=False).go() if 'debris' in core.Run.__init__.__code__.co_varnames else core.Run(c,log=lambda *a:None).go(); i=next((q for q,p in enumerate(c.pieces) if p['id']=='deck'),None); falls=r.summary()['fell']>0
            bad=(bool(got) or falls) if must else (not falls and not got); wrong+=bad; n+=1; strict+=bool(got) and falls and not must
            if bad or full: print('WRONG' if bad else 'right',f'| {nm}: {"refused" if got else "let through"}; {"falls" if falls else "stands"}',got[:1])
        os.chdir(HERE); print(f'{n} cases, {wrong} wrong; {strict} refused that would have fallen anyway')
