"""python pincase.py : small cases with a known answer for pins() in teststand.py, the rule that stops a run whose pins hold like clamps.
A deck held by nothing but its end must fall. Where the tester lets it stand, pins() must refuse it."""
import os, sys, json, tempfile
sys.dont_write_bytecode=True; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE]; import quick
def cases():
    rock=dict(id='rock',kind='ground',mat='rock',mid=[-10.,-20.,0.],size=[20.,80.,40.],yaw=0); deck=lambda k,cell:dict(id='deck',group='deck',kind=k,mat='rc',cell=cell,**({'mid':[3.,9.,0.],'size':[6.,2.,3.],'yaw':0} if k=='slab' else {'from':[0.,10.,0.],'to':[6.,10.,0.],'size':[3.,2.]}))
    J=[dict(a='deck',b='rock',type='pin')]
    for k in ('slab','bridge','beam','truss','stair'):
        for nm,cell,bad in (('one block',[9,9,9],False),('two deep, one wide',[3,1.,9],True),('one deep, two wide',[3,9,1.5],False),('two deep, two wide',[3,1.,1.5],True)): yield f'{k} end in rock, {nm}',[rock,deck(k,cell)],J,bad
    yield 'the same, rock marked firm',[dict(rock,firm=True),deck('slab',[3,1.,1.5])],J,False
    foot=dict(id='foot',kind='ground',mat='rock',mid=[1.,-32.,0.],size=[2.,40.,8.],yaw=0); wall=dict(id='wall',group='wall',kind='wall',mat='rc',mid=[.5,0.,0.],size=[1.,24.,6.],yaw=0,cell=[9,8,9]); yield 'a wall tied to the rock at three heights',[rock,foot,wall],[dict(a='wall',b='rock',type='pin')],False
if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        quick.build(tmp,'none'); os.chdir(tmp+'/city'); sys.path[:0]=[tmp+'/city']; os.environ.setdefault('COLLAPSE',os.path.join(os.path.dirname(HERE),'collapse')); sys.argv=['x']; import teststand as T, core; wrong=0
        for nm,P,J,bad in cases():
            c=T.City(json.loads(json.dumps(dict(name='x',units='m, kN',base=-60,wind=0.,edge=250,pieces=P,joints=J))),log=lambda *a:None); got=T.pins(c); s=core.Run(c,log=lambda *a:None).go().summary(); ok=bool(got)==bad; wrong+=not ok
            print('right' if ok else 'WRONG',f'| {nm}: {"refused" if got else "let through"}; tied {len(T.pins.tied)}; the tester lets fall {s["fell"]} of {s["of"]}')
        os.chdir(HERE); print('all right' if not wrong else f'{wrong} WRONG')
