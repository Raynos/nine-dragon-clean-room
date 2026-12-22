"""Rules of thumb read off the tool: the biggest or smallest size that stands. 'works' = nothing over 60% of breaking; 'stands' = nothing falls."""
import json, sys, numpy as np, core
from build import Build
quiet = lambda s: None
def flat(mat='rock'): b = Build('t', edge=400); b.rock(0, 0, 700, 700, 0, mat); return b
def run(b, **k): c = core.City(b.d); r = core.Run(c, log=quiet, **k).go(); return r.summary()
def most(f, lo, hi, work, step):
    """Largest x that is fine."""
    ok = lambda s: s['fell'] == 0 and (s['hardest'] <= core.WORK if work else True)
    if not ok(run(f(lo))): return None
    while hi-lo > step: m = (lo+hi)/2; lo, hi = (m, hi) if ok(run(f(m))) else (lo, m)
    return lo
def least(f, lo, hi, work, step):
    """Smallest x that is fine, looked for upwards: bigger is not always better, a fat piece also weighs more."""
    x = lo
    while x <= hi:
        s = run(f(x))
        if s['fell'] == 0 and (s['hardest'] <= core.WORK if work else True): return x
        x += max(step, x*.06)
out = {}
def towers():
    def t(mat, w): return lambda h: (lambda b: (b.add('foundation', 'raft', foot=(0, 0, 0), size=(w*1.15, max(1.5, h/40), w*1.15), group='h', anchor=True), b.add('shell', 'h', mat=mat, foot=(0, max(1.5, h/40), 0), size=(w, h, w), group='h', cell=max(6, h/30)), b)[-1])(flat())
    for mat in ('rc', 'rc_old', 'mega'):
        for w in (10, 15, 20, 30, 40, 60): out[f'tower {mat} {w}'] = r = [most(t(mat, w), 6, 620, q, 2) for q in (1, 0)]; print('tower', mat, w, 'm wide: works to', r[0] and round(r[0]), 'breaks at', r[1] and round(r[1]), flush=True)
def spans():
    def br(kind, L, w): return lambda d: (lambda b: ([b.pier(f'p{s}', s*(L/2), 0, 0, 12, w=w+1, t=2, foot=6) for s in (-1, 1)], b.add(kind, 'span', **{'from': (-L/2-.8, 12+d, 0), 'to': (L/2+.8, 12+d, 0)}, size=(w, d)), b)[-1])(flat())
    for kind in ('bridge', 'truss'):
        for L in (8, 12, 18, 24, 36, 48, 60, 80): r = least(br(kind, L, 4), .15, 9, 1, .03); out[f'{kind} {L}'] = r; print(kind, L, 'm span, 4 m wide: depth', r and round(r, 2), 'span/depth', r and round(L/r), flush=True)
def slabs():
    def sl(L): return lambda t: (lambda b: (b.deck('d', 0, 8, 0, 3*L, 3*L, 0, 4, 4, t=t, col=.6, pad=2.6), b)[-1])(flat())
    for L in (4, 6, 8, 10): r = least(sl(L), .12, 1.5, 1, .02); out[f'slab {L}'] = r; print('slab on columns', L, 'm apart, 5 kPa crowd: thickness', r and round(r, 2), flush=True)
    def ca(L): return lambda t: (lambda b: (b.house('h', 0, 1, 0, 14, 30, 14), b.add('slab', 'o', top=(7+L/2, 16, 0), size=(L, t, 8), group='h'), b)[-1])(flat())
    for L in (1.5, 2, 3, 4, 6): r = least(ca(L), .12, 1.5, 1, .02); out[f'out {L}'] = r; print('slab hanging out', L, 'm: thickness', r and round(r, 2), flush=True)
    def co(H, n): return lambda w: (lambda b: (b.deck('d', 0, H, 0, 18, 18, 0, 4, 4, t=.4, col=w, pad=max(3, w+2)), b)[-1])(flat())
    for H in (6, 12, 20, 30, 40): r = least(co(H, 4), .2, 3, 1, .03); out[f'column {H}'] = r; print('16 columns', H, 'm tall under a deck: thickness', r and round(r, 2), 'height/thickness', r and round(H/r), flush=True)
def legs(n, w, H=50, top=3.0, W=24, leg=14):
    b = flat(); b.add('foundation', 'raft', foot=(0, 0, 0), size=(W+2, 2, W+2), group='t'); xs = np.linspace(-(W/2-w/2), W/2-w/2, n)
    pts = [(x, z) for x in xs for z in xs if n < 3 or abs(x) == xs[-1] or abs(z) == xs[-1]]
    for i, (x, z) in enumerate(pts): b.add('column', f'leg{i}', foot=(x, 2, z), size=(w, leg, w), group='t')
    b.add('slab', 'transfer', top=(0, 2+leg+top, 0), size=(W, top, W), group='t', links=True); b.add('shell', 'body', foot=(0, 2+leg+top, 0), size=(W, H, W), group='t'); return b, len(pts)
def knock():
    for n, w in ((2, 3.2), (3, 2.4), (3, 3.2), (4, 1.8), (4, 2.4), (5, 1.6), (5, 2.2)):
        b, k = legs(n, w); a = run(b); res = []
        for R in (4, 6, 9): b, k = legs(n, w); s = run(b, blast=((-12+w/2, 9, -12+w/2), R)); res.append((R, s['blown'], round(100*s['share'], 1)))
        out[f'legs {k} {w}'] = [a['hardest'], res]; print(k, 'legs', w, 'm: whole building at', round(100*a['hardest']), '% ; blast radius, blocks blown, % lost:', res, flush=True)
    for mat, W, H in (('rc', 30, 60), ('rc_old', 36, 42), ('rc', 16, 60), ('brick', 14, 15)):
        res = []
        for R in (3, 6, 9, 12, 15):
            b = flat(); b.house('h', 0, 1, 0, W, H, W, mat=mat); s = run(b, blast=((W/2, 4, W/2), R)); res.append((R, s['blown'], round(100*s['share'], 1)))
        out[f'block {mat} {W}'] = res; print('solid block', mat, W, 'x', H, 'blast at corner:', res, flush=True)
if __name__ == '__main__': [globals()[n]() for n in (sys.argv[1:] or ['towers', 'spans', 'slabs', 'knock'])]; json.dump(out, open('out/sizes.json', 'w'), indent=1, default=float)
