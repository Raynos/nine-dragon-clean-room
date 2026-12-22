"""How big a city can it take?  python scale.py plots floors [blast]"""
import sys, time, numpy as np, core
from build import Build
def frames(n, floors, solid=False):
    """n x n plots, 24 m apart, on terraces of rock 6 m high. Each is a frame of 9 columns a floor, 18 x 18 m, 3.6 m floors; bridges of 6 m every fifth floor."""
    b=Build(f'{n*n} frames of {floors} floors', base=-10, edge=n*12); P=b.d['pieces']; y=lambda i: 6*((i*3)//n)
    for i in range(3): i0,i1=[k for k in range(n) if (k*3)//n==i][0],[k for k in range(n) if (k*3)//n==i][-1]; x0,x1=(i0-n/2)*24,(i1+1-n/2)*24; P.append(dict(id=f'hill{i}',kind='ground',mat='rock',foot=[(x0+x1)/2,-10,0],size=[x1-x0,10+6*i,n*24]))
    for i in range(n):
        for j in range(n):
            x,z,g=(i+.5-n/2)*24,(j+.5-n/2)*24,y(i); q=f'{i}.{j}'; P.append(dict(id=f'r{q}',kind='foundation',foot=[x,g,z],size=[19,1.2,19],group=q)); h=g+1.2
            for f in range(floors):
                w=.9 if f<floors/3 else .75 if f<2*floors/3 else .55
                for a in (-8,0,8):
                    for c in (-8,0,8): P.append(dict(id=f'c{q}.{f}.{a}.{c}',kind='column',foot=[x+a,h,z+c],size=[w,3.2,w],group=q))
                P.append(dict(id=f's{q}.{f}',kind='slab',foot=[x,h+3.2,z],size=[18,.4,18],live=2,group=q)); h+=3.6
                if j and f%5==4: P.append(dict(id=f'b{q}.{f}',kind='bridge',**{'from':[x,h,z-9],'to':[x,h,z-15]},size=[3,.5]))
            P.append(dict(id=f'w1{q}',kind='wall',foot=[x+4,g+1.2,z+4.0],size=[6,3.6*floors-.4,.4],group=q)); P.append(dict(id=f'w2{q}',kind='wall',foot=[x-4,g+1.2,z-4],size=[.4,3.6*floors-.4,6],group=q))
    return b
def go(n, floors, blast=None):
    t=time.time(); b=frames(n,floors); t1=time.time(); c=core.City(b.d,log=print); t2=time.time(); r=core.Run(c,log=lambda s: print(s) if len(s)<400 else 0,blast=blast).go(); t3=time.time(); s=r.summary(); rep=time.time(); r.report(); rep=time.time()-rep
    import resource; gb=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1e9; print(f"{len(c.pieces)} pieces {c.nb} blocks {c.nj} joints | read {t2-t1:.1f} s, check {t3-t2:.1f} s in {len(r.history)} rounds, report {rep:.1f} s | memory at most {gb:.1f} GB | fell {s['fell']} ({100*s['share']:.2f}%) hardest {s['hardest']:.2f}", {k:round(v,1) for k,v in r.t.items()},flush=True); core.lib().solver_free(core.C.c_void_p(r.solver)) if r.solver else 0; return c,r
if __name__=='__main__':
    n,f=int(sys.argv[1]),int(sys.argv[2]); go(n,f); go(n,f,((-12,5,-3),8))
