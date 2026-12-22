"""Very large input. big.py frames N FLOORS | houses N | pile N"""
import time
from probe import *
import scale
kind, n = sys.argv[1], int(sys.argv[2])
if kind == 'frames': d = scale.frames(n, int(sys.argv[3])).d
elif kind == 'houses':
    k = int(n**.5)+1; b = Build('many', edge=k*10); b.rock(0, 0, k*10, k*10, 0, 'rock'); [b.add('shell', f'h{i}', foot=((i % k-k/2+.5)*10, 0, (i//k-k/2+.5)*10), size=(7, 6, 7), group=f'h{i}') for i in range(n)]; d = b.d
else: b = flat('pile'); [b.add('column', f'c{i}', foot=(0, 0, 0), size=(1, 5, 1), group='g') for i in range(n)]; d = b.d
t = time.time(); c = core.City(d); t1 = time.time(); r = core.Run(c, log=quiet).go(); t2 = time.time(); r.report(); t3 = time.time(); r.odd(); t4 = time.time(); core.near_miss(c, r); t5 = time.time(); s = r.summary()
import resource; print(f"{kind} {n}: {len(c.pieces)} pieces, {c.nb} blocks, {c.nj} joints | read {t1-t:.1f} s, solve {t2-t1:.1f} s, report {t3-t2:.1f} s, odd {t4-t3:.1f} s, near miss {t5-t4:.1f} s | fell {s['fell']} hardest {100*s['hardest']:.0f}% | {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1e9:.1f} GB", flush=True)
