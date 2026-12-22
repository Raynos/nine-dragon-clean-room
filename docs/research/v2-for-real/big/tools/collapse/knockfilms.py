"""Four blasts drawn: a tower on 4 legs, the same on 8, a solid block, a street joined by bridges.   python knockfilms.py [name ...]"""
import sys, functools, builtins, core, film, sizes
from build import Build
print = functools.partial(builtins.print, flush=True)
def street():
    b = sizes.flat()
    for i in range(6): b.house(f'h{i}', (i-2.5)*24, 1, 0, 15, 45, 18)
    for i in range(5):
        for y in (13, 28): b.add('bridge', f'br{i}.{y}', **{'from': ((i-2.5)*24+7.5, y, 0), 'to': ((i-1.5)*24-7.5, y, 0)}, size=(4, .6))
    return b, (-12, 5, 0), 9
def tower(n, w): b, k = sizes.legs(n, w); return b, (-12+w/2, 9, -12+w/2), 6
def block(): b = sizes.flat(); b.house('h', 0, 1, 0, 36, 42, 36, mat='rc_old'); return b, (18, 4, 18), 9
ALL = {'four': (lambda: tower(2, 3.2), 'tower on four legs', dict(turn=215, up=10, zoom=.9)), 'eight': (lambda: tower(3, 2.4), 'the same tower on eight legs', dict(turn=215, up=10, zoom=.9)), 'block': (block, 'walled-city block, 36 m wide', dict(turn=40, up=12, zoom=.9)), 'street': (street, 'six houses joined by bridges', dict(turn=20, up=16, zoom=1.5))}
if __name__ == '__main__':
    S = []
    for n in sys.argv[1:] or ALL:
        f, title, cam = ALL[n]; b, at, R = f(); b.d['name'] = title; c = core.City(b.d); r = core.Run(c, log=lambda s: None, blast=(at, R)).go(); s = r.summary(); print(title, f"R {R}: blown {s['blown']}, fell {s['fell']} of {s['of']}, {100*s['share']:.1f}% of the volume, {s['rounds']} rounds"); g = {}
        for q in r.report(): g.setdefault(next((p.get('group') for p in c.pieces if p['id'] == q['id']), '') or q['id'], []).append(q['fell'])
        print('   touched:', {k: round(max(v), 2) for k, v in g.items() if max(v) > 0}); p, sh = film.film(r, f'out/knock-{n}.mp4', seconds=8, fps=16, size=(800, 450), aa=1, **cam); S += [sh[0], sh[1], sh[3]]
        film.sheet(S, 'out/knock.jpg', cols=3, w=640)
