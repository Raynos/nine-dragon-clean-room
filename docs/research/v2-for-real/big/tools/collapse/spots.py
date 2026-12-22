"""Spots from the present game, rebuilt from its own lists, and what becomes of them.   python spots.py canyon|rail|flats|square"""
import sys, builtins, functools, numpy as np, core, film, game_city
print = functools.partial(builtins.print, flush=True)
from build import Build
def stats(c, r, m): return f"{int((r.fell[m] >= 0).sum())} of {int(m.sum())} blocks fall"
def canyon():
    b = game_city.city('mega', name='the present streets'); c = core.City(b.d); r = core.Run(c, log=lambda s: None, max_rounds=500).go(); mass = np.array([p['id'][0] == 'm' and p['kind'] == 'shell' for p in c.pieces])[c.pc]; street = ~mass & ~c.isground
    r.fell[mass] = -1; only = street | (mass & (c.pos[:, 2] < -20) & (np.abs(c.pos[:, 0]) < 140) & (c.pos[:, 1] < 420)); k = np.isin(c.kinds, ['slab', 'stair']); d = np.bincount(c.pc, r.fell >= 0, len(c.pieces)) > 0; print('decks and stairs that lose any part', int((d & k).sum()), 'of', int(k.sum()), stats(c, r, street))
    film.still(r, 'out/spot-canyon-load.jpg', 'load', (1280, 720), ['the present streets, by load'], only=street, eye=(70, 205, 150), look=(-15, 222, 0), fov=50)
    p, s = film.film(r, 'out/spot-canyon.mp4', seconds=10, only=only, keep=street, eye=(60, 330, 190), look=(-10, 225, 0), fov=50); film.sheet(s, 'out/spot-canyon.jpg')
RAILS = ['decks', 'ground', 'portals']
RAIL = ('track', 'pier', 'arm', 'hanger', 'leg', 'cross')
def rail():
    """The railway three ways: on the present decks; with solid ground under every pier; and with the one-sided piers swapped for portals."""
    for kind in RAILS:
        b = game_city.city('mega', name={'decks': 'railway on the present decks', 'ground': 'railway piers put on solid ground', 'portals': 'railway on two-legged portals'}[kind])
        if kind != 'decks':
            keep = [p for p in b.d['pieces'] if p['id'].startswith('track') or p['kind'] == 'ground']; g = game_city.json.load(open('out/game.json')); B = Build('x'); B.d['pieces'] = keep; ts = sorted([dict(q, hang=0) for q in g['piers']]+[dict(q, hang=1) for q in g['hangers']], key=lambda q: q['s'])
            if kind == 'portals': ts += [dict(s=0, hang=0, x=q[0], z=q[2], rx=q[0], ry=q[1], rz=q[2], base=q[1]-14) for q in (g['track'][49], g['track'][51])]      # two piers inside the sharp bend
            if kind == 'portals': [p.update(size=[2.4, 1.26], live=8) for p in keep if p['id'].startswith('track')]
            for i, q in enumerate(ts):
                off = np.array([q['x']-q['rx'], 0, q['z']-q['rz']]); far = np.linalg.norm(off); top = q['ry']-1.87; c0 = np.array([q['rx'], 0, q['rz']])
                def leg(n, x, z, base, w=.96, pad=4.5): B.add('ground', f'rock.{n}', mat='rock', foot=(x, 0, z), size=(pad+1, base-1.2, pad+1), firm=True); B.add('foundation', f'pad.{n}', foot=(x, base-1.2, z), size=(pad, 1.2, pad), anchor=True); B.add('column', f'leg{n}', foot=(x, base, z), size=(w, top-base, w))
                if q['hang']:
                    if kind == 'ground': B.add('ground', f'top.{i}', mat='rock', foot=(q['x'], q['top'], q['z']), size=(8, 10, 8), firm=True); b.d.setdefault('joints', []).append(dict(a=f'hanger{i}', b=f'top.{i}', type='anchor')); B.add('column', f'hanger{i}', mat='steel', foot=(q['x'], q['ry']-2.4, q['z']), size=(.44, q['top']-q['ry']+2.4, .56)); B.add('beam', f'arm{i}', mat='steel', **{'from': tuple(np.array([q['x'], top, q['z']])), 'to': (q['rx'], top, q['rz'])}, size=(.71, .42)); B.add('ground', f'prop.{i}', mat='rock', foot=(q['x'], 0, q['z']+14*np.sign(off[2])), size=(20, q['top']+10, 20))
                    else: leg(i, q['rx'], q['rz'], top-12, 1.9)
                elif far < 1: leg(i, q['x'], q['z'], q['base'], 1.1 if kind == 'ground' else 1.9)
                elif kind == 'ground': leg(i, q['x'], q['z'], q['base']); d = -off/far; B.add('beam', f'arm{i}', mat='steel', **{'from': tuple(np.array([q['x'], top, q['z']])-.4*d), 'to': tuple(c0+[0, top, 0]+.5*d)}, size=(.99, .61))
                else:
                    d = off/far; w = 3.4
                    B.add('ground', f'rock.{i}', mat='rock', foot=(q['rx'], 0, q['rz']), size=(abs(d[0])*2*w+5, q['base']-1.2, abs(d[2])*2*w+5), firm=True)
                    for e in (-1, 1): x, z = q['rx']+e*w*d[0], q['rz']+e*w*d[2]; B.add('foundation', f'pad.{i}.{e}', foot=(x, q['base']-1.2, z), size=(3.4, 1.2, 3.4)); B.add('column', f'leg{i}.{e}', foot=(x, q['base'], z), size=(.9, top-1.5-q['base'], 1.1))
                    B.add('beam', f'cross{i}', **{'from': tuple(c0+[0, top, 0]-d*(w+.45)), 'to': tuple(c0+[0, top, 0]+d*(w+.45))}, size=(1.9, 1.5))
            b.d['pieces'] = keep
        c = core.City(b.d); r = core.Run(c, log=lambda s: None, max_rounds=500).go(); pid = [p['id'] for p in c.pieces]; t = np.array([i.startswith(RAIL) for i in pid])[c.pc]; print(b.d['name'], stats(c, r, t)); k = np.array([i.startswith(('pad', 'top', 'rock', 'prop')) for i in pid])[c.pc] if kind != 'decks' else np.isin(c.bkind, [c.kid['slab'], c.kid['stair']])
        hot = sorted((q for q in r.report() if q['id'].startswith(RAIL)), key=lambda q: -q['load'])[:9]; print('   ', [(q['id'], q['load'], q['limit'], q['reason'][:22]) for q in hot])
        p, s = film.film(r, f'out/spot-rail-{kind}.mp4', seconds=9, only=t | k, keep=t, eye=(70, 300, 95), look=(0, 252, 0), fov=50); film.sheet(s, f'out/spot-rail-{kind}.jpg')
def flats():
    b = game_city.city('mega', streets=False, name='the building mass over the streets'); c = core.City(b.d); r = core.Run(c, log=lambda s: None, max_rounds=500).go(); print(r.summary()); only = ~c.isground & (c.pos[:, 1] > 150) & (c.pos[:, 0] > -160) & (c.pos[:, 0] < 130) & (c.pos[:, 2] < 125) & (c.pos[:, 2] > -90)
    np.save('out/flats.npy', r.fell); p, s = film.film(r, 'out/spot-flats.mp4', seconds=12, only=only, eye=(-60, 640, 560), look=(-20, 330, 20), fov=42); film.sheet(s, 'out/spot-flats.jpg')
def square():
    """One present deck, The Square, 50 x 32 m, half a metre thick, 60 m above the channel: as it is, and made sound."""
    for good in (0, 1):
        b = Build('the Square as the roof of a market hall' if good else 'the Square as drawn today', base=-10, edge=150); b.rock(0, 0, 300, 300, 0, 'rock'); b.house('west', -45, 1, 0, 36, 90, 40); b.house('east', 45, 1, 0, 36, 90, 40); y = 40
        if good:
            b.house('hall', 0, 1, 0, 48, 25.4, 30, group='hall')
            for i in range(7):
                for k in range(5): b.add('column', f'col{i}{k}', foot=((i-3)*7.8, 26.4, (k-2)*7.3), size=(.8, 13.2, .8), group='hall')
            b.add('slab', 'square', top=(0, y, 0), size=(50, .4, 32), group='hall')
        else:
            b.add('slab', 'square', top=(0, y, 0), size=(50, .5, 32)); b.add('slab', 'lower', top=(6, y-12, 10), size=(28, .5, 14)); b.add('stair', 'flight', **{'from': (6, y-12, 14), 'to': (-14, y, 14)}, size=(4, .5))
        c = core.City(b.d); r = core.Run(c, log=lambda s: None).go(); print(b.d['name'], r.summary()['fell'], 'fall, hardest', round(r.summary()['hardest'], 2)); p, s = film.film(r, f'out/spot-square-{"stands" if good else "falls"}.mp4', seconds=8, eye=(46, 62, 105), look=(0, 28, 0), fov=45); film.sheet(s, f'out/spot-square-{"stands" if good else "falls"}.jpg')
        if good:
            r = core.Run(c, log=lambda s: None, blast=((-7.8, 32, 14.6), 14)).go(); s_ = r.summary(); print('blast', s_['blown'], s_['fell'], round(s_['share'], 3)); p, s = film.film(r, 'out/spot-square-blast.mp4', seconds=8, eye=(46, 62, 105), look=(0, 28, 0), fov=45); film.sheet(s, 'out/spot-square-blast.jpg')
if __name__ == '__main__': [globals()[n]() for n in sys.argv[1:]]
