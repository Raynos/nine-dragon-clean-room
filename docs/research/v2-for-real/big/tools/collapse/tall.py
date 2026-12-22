import core
from build import Build
def stepped(steps, base=0, mat='mega'):
    b=Build('x',edge=400); b.rock(0,0,700,700,0,'rock')
    if base: b.rock(0,0,200,200,base,'hill',bottom=0)
    w=steps[0][0]; b.add('foundation','raft',foot=(0,base,0),size=(w+6,6,w+6),group='t',anchor=True); y=base+6
    for i,(w,h,*m) in enumerate(steps): b.add('shell',f's{i}',mat=m[0] if m else mat,foot=(0,y,0),size=(w,h,w),group='t',cell=10); y+=h
    return b,y
for name,st,base,mat in (('stepped 90/70/50/30',[(90,140),(70,130),(50,120),(30,104)],0,'mega'),('stepped 110/80/55/35/20',[(110,120),(80,110),(55,110),(35,90),(20,64)],0,'mega'),('hill 200 + mega 60/40',[(60,130),(40,100),(25,64)],200,'mega'),('hill 250 + mega 50/35',[(50,120),(35,70),(20,50)],250,'mega'),('hill 300 + ordinary 40/25',[(40,90),(25,50)],300,'rc'),('hill 350 + ordinary 25',[(25,110)],350,'rc')):
    b,y=stepped(st,base,mat); c=core.City(b.d); r=core.Run(c,log=lambda s:None).go(); s=r.summary(); print(f"{name}: top {y} m, fell {s['fell']}, hardest {s['hardest']:.2f}")
