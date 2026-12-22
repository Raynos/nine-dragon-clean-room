import core, time
from build import Build
from core import City, Run
def flat(n): b=Build(n); b.rock(0,0,300,300,0,'rock'); return b
def test(b,at,R,**k):
    c=City(b.d,log=print); t=time.time(); r=Run(c,blast=(at,R),log=print,**k).go(); s=r.summary(); st=sum(1 for _ in [0]); print(f"== {c.name} R={R}: blown {s['blown']} fell {s['fell']} of {s['of']} ({100*s['share']:.0f}% of the volume) in {s['rounds']} rounds, cracked {s['cracked']}, {time.time()-t:.1f}s"); return r
for R in (6,9,12):
    b=flat('concrete block 30x60x30'); b.house('h',0,1,0,30,60,30); test(b,(15,4,15),R)
for R in (6,9):
    b=flat('walled city block 36x42x36 old concrete'); b.house('h',0,1,0,36,42,36,mat='rc_old'); test(b,(18,4,0),R)
b=flat('tower on four legs'); b.add('foundation','raft',foot=(0,0,0),size=(26,2,26),group='t')
for i,(x,z) in enumerate(((-9,-9),(9,-9),(9,9),(-9,9))): b.add('column',f'leg{i}',foot=(x,2,z),size=(3.2,14,3.2),group='t')
b.add('slab','transfer',top=(0,19,0),size=(24,3,24),group='t'); b.add('shell','body',foot=(0,19,0),size=(24,50,24),group='t'); 
r=test(b,(100,0,100),3); print([ (q['id'],q['load'],q['limit']) for q in r.report()[1:8]]); test(b,(-9,8,-9),6)
b=flat('street of six houses')
for i in range(6): b.house(f'h{i}',-50+20*i,1,0,16,[30,42,36,54,33,45][i],16)
for i in range(5): b.add('bridge',f'br{i}',**{'from':(-42.5+20*i,20,0),'to':(-37.5+20*i,20,0)},size=(3,.5))
test(b,(10,4,0),9)
