"""The spots and the drawn blasts, sums only.   python nofilm.py rail|square|canyon|flats|knock"""
import sys, time, spots, film, knockfilms
film.film = lambda r, p, **k: (p, [None]*4); film.sheet = film.still = lambda *a, **k: None
for n in sys.argv[1:]:
    t = time.time()
    if n == 'knock':
        for m, (f, title, cam) in knockfilms.ALL.items(): b, at, R = f(); c = knockfilms.core.City(b.d); r = knockfilms.core.Run(c, log=lambda s: None, blast=(at, R)).go(); s = r.summary(); print(title, f"R {R}: blown {s['blown']}, fell {s['fell']} of {s['of']}, {100*s['share']:.1f}% of the volume, {s['rounds']} rounds")
    else: spots.__dict__[n]()
    print('%s %.0f s' % (n, time.time()-t), flush=True)
