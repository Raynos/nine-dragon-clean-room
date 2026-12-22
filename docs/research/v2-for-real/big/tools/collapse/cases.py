"""Planted junk that must fall, and a sound twin of each that must stand."""
from build import Build


def flat(name, **k): b = Build(name, **k); b.rock(0, 0, 160, 160, 0, 'rock'); return b


def floating(good):
    b = flat('building on the ground' if good else 'floating building'); b.house('home', 0, 1 if good else 14, 0, 14, 24, 14); return b


def stair(good):
    b = flat('stair on both decks' if good else 'stair hanging from one deck'); b.deck('low', -14, 4.8, 0, 12, 10, 0, 3, 2); b.deck('high', 13, 12, 0, 12, 10, 0, 3, 2)
    if good: b.pier('mid', -.5, 0, 0, 8.1, w=2.6, t=.5, foot=2.5); b.add('stair', 'flight', **{'from': (-8, 4.8, 0), 'to': (-.5, 8.4, 0)}, size=(2.4, .3)); b.add('stair', 'flight2', **{'from': (-.5, 8.4, 0), 'to': (7, 12, 0)}, size=(2.4, .3))
    else: b.add('stair', 'flight', **{'from': (-4.5, 6.4, 0), 'to': (7, 12, 0)}, size=(2.4, .3))
    return b


def bridge(good):
    b = flat('bridge on piers' if good else 'long bridge with no piers')
    for s in (-1, 1): b.rock(s*70, 0, 20, 40, 20, f'cliff{s}', bottom=0); b.add('foundation', f'seat{s}', foot=(s*61, 20, 0), size=(3, 1.5, 7))
    if good:
        for i, x in enumerate((-36, -12, 12, 36)): b.pier(f'pier{i}', x, 0, 0, 21.5, w=5, t=1.4, foot=6)
        for i in range(5): b.add('bridge', f'span{i}', **{'from': (-60+24*i, 23, 0), 'to': (-36+24*i, 23, 0)}, size=(6, 1.5))
    else: b.add('bridge', 'span', **{'from': (-61.5, 23, 0), 'to': (61.5, 23, 0)}, size=(6, 1.5))
    return b


def topheavy(good):
    b = flat('tower wider at the bottom' if good else 'tower wider at the top'); lo, hi = (36, 14) if good else (14, 42)
    b.house('base', 0, 1, 0, lo, 36, lo, group='tower'); b.add('shell', 'head', foot=(0, 37, 0), size=(hi, 48, hi), group='tower'); return b


def onecolumn(good):
    b = flat('deck on sixteen columns' if good else 'deck on one thin column'); n = 4 if good else 1; b.deck('deck', 0, 12, 0, 18, 18, 0, n, n, t=.4, col=.7, pad=2.5); return b


RING = [(-12, -12), (-4, -12), (4, -12), (12, -12), (12, -4), (12, 4), (12, 12), (4, 12), (-4, 12), (-12, 12), (-12, 4), (-12, -4)]


def loop(good):
    b = flat('ring of decks with legs' if good else 'ring of decks that hold up only each other')
    for i, (x, z, w, d) in enumerate(((0, -12, 30, 6), (12, 0, 6, 18), (0, 12, 30, 6), (-12, 0, 6, 18))): b.add('slab', f'side{i}', top=(x, 15, z), size=(w, .5, d), group='ring')
    for i, (x, z) in enumerate(RING): b.add('column', f'post{i}', foot=(x, 15, z), size=(.5, 4, .5), group='ring')
    for i, (x, z, w, d) in enumerate(((0, -12, 26, 3), (0, 12, 26, 3), (-12, 0, 3, 21), (12, 0, 3, 21))): b.add('slab', f'roof{i}', top=(x, 19.35, z), size=(w, .35, d), group='ring', live=2)
    if good:
        for i, (x, z) in enumerate(RING): b.add('foundation', f'pad{i}', foot=(x, 0, z), size=(2, .8, 2), group='ring'); b.add('column', f'leg{i}', foot=(x, .8, z), size=(.7, 13.7, .7), group='ring')
    return b


def fillcut(good):
    b = flat('made ground behind a wall' if good else 'made ground cut upright with no wall'); b.rock(-20, 0, 40, 40, 8, 'fill', mat='fill', bottom=0)
    if good: b.add('foundation', 'toe', foot=(2, 0, 0), size=(6, 2, 40), group='wall'); b.d['pieces'][1]['foot'] = [-21, 0, 0]; b.d['pieces'][1]['size'] = [40, 8, 40]; b.add('retaining', 'wall', foot=(-.4, 2, 0), size=(1.2, 6, 40), group='wall')
    b.add('ground', 'back', mat='rock', foot=(-50 if not good else -51, 0, 0), size=(20, 8, 40)); b.add('ground', 'n', mat='rock', foot=(-20 if not good else -21, 0, -25), size=(40, 8, 10)); b.add('ground', 's', mat='rock', foot=(-20 if not good else -21, 0, 25), size=(40, 8, 10))
    b.house('home', -14 if not good else -15, 8, 0, 9, 6, 9, mat='timber', footing=False); return b


def pencils(good):
    b = flat('four thin towers tied together' if good else 'one thin tower alone'); H = 120; s = 9
    for i, (x, z) in enumerate(((-9, -9), (9, -9), (9, 9), (-9, 9)) if good else ((0, 0),)): b.house(f't{i}', x, 1, z, s, H, s)
    if good:
        for y in range(20, 121, 20):
            for i, (x, z, w, d) in enumerate(((0, -9, 9, 8), (9, 0, 8, 9), (0, 9, 9, 8), (-9, 0, 8, 9))): n = b.add('truss', f'tie{y}.{i}', mid=(x, y, z), size=(w, 6, d), group=f't{i}'); b.join(n, f't{i}', 'fixed'); b.join(n, f't{(i+1) % 4}', 'fixed')
    return b


def arch(good):
    b = flat('stone arch between rock banks' if good else 'stone arch on thin posts')
    if good:
        for s in (-1, 1): b.rock(s*22.2, 0, 20, 14, 10, f'bank{s}', bottom=0); b.rock(s*11.6, 0, 1.2, 14, 5.7, f'ledge{s}', bottom=0)      # a seat cut in the rock for each foot
        b.add('arch', 'arch', mat='stone', **{'from': (-12, 6, 0), 'to': (12, 6, 0)}, rise=6, size=(5, 1.1))
    else:
        for s in (-1, 1): b.add('column', f'post{s}', foot=(s*12, 0, 0), size=(1, 6, 5))
        b.add('arch', 'arch', mat='stone', **{'from': (-12, 6, 0), 'to': (12, 6, 0)}, rise=6, size=(5, 1.1))
    return b


def balcony(good):
    b = flat('balcony two metres out' if good else 'slab fourteen metres out'); b.house('home', 0, 1, 0, 14, 30, 14); w = 2 if good else 14; b.add('slab', 'out', top=(7+w/2, 16, 0), size=(w, .3, 8), group='home'); return b


def softground(good):
    b = flat('tower on caissons down to rock' if good else 'tower on made ground'); b.rock(0, 0, 60, 60, 12, 'fill', mat='fill', bottom=0)
    for i, (x, z, w, d) in enumerate(((-35, 0, 10, 80), (35, 0, 10, 80), (0, -35, 60, 10), (0, 35, 60, 10))): b.rock(x, z, w, d, 12, f'bank{i}', bottom=0)
    if good:
        for i in (-6, 0, 6):
            for k in (-6, 0, 6): b.add('foundation', f'caisson{i}.{k}', foot=(i, 0, k), size=(2.6, 12, 2.6), group='tower')
    b.house('tower', 0, 13, 0, 18, 60, 18); return b


def stilts(good):
    b = flat('stilt house on a cliff' if good else 'stilt house on two posts'); b.rock(-15, 0, 30, 40, 12, 'cliff', bottom=0)
    for i, (x, z) in enumerate([(x, z) for x in (1.2, 4.2) for z in (-4, 0, 4)] if good else [(4.2, -4), (4.2, 4)]): b.add('foundation', f'pad{i}', foot=(x, 0, z), size=(1, .5, 1), group='h'); b.add('column', f'post{i}', mat='timber', foot=(x, .5, z), size=(.28, 11.2, .28) if good else (.1, 11.2, .1), group='h', cell=1.4)
    if good:
        for i, x in enumerate((1.2, 4.2)): b.add('beam', f'tie{i}', mat='timber', mid=(x, 6, 0), size=(.2, .3, 8.3), group='h')
        for i, z in enumerate((-4, 0, 4)): b.add('beam', f'rail{i}', mat='timber', **{'from': (0, 6.15, z), 'to': (4.4, 6.15, z)}, size=(.2, .3), group='h', cell=1.4)      # posts shorten and the rails bend with them: in short pieces, or a joint reads 1.01
    b.add('slab', 'floor', mat='timber', top=(1, 12, 0), size=(7, .3, 9), group='h', live=2); b.add('shell', 'house', mat='timber', foot=(1, 12, 0), size=(6.6, 6, 8.6), group='h'); return b


def stays(good):
    b = flat('deck hung on stays both sides of a mast' if good else 'deck hung on stays from one side only', edge=80)
    for s in (-1, 1): b.rock(s*62, 0, 24, 20, 20, f'bank{s}', bottom=0)
    b.add('foundation', 'mast.foot', foot=(0, 0, 0), size=(14, 2, 14), group='mast')
    for s in (-1, 1): b.add('column', f'mast{s}', foot=(0, 2, s*4), size=(3, 52, 2), group='mast')
    b.add('beam', 'cross', mid=(0, 53, 0), size=(2, 2, 6), group='mast'); b.add('beam', 'seat', mid=(0, 17.7, 0), size=(2, 2, 6), group='mast'); b.add('bridge', 'deck', **{'from': (-52, 20, 0), 'to': (52, 20, 0)}, size=(5, 1.3))
    for i in range(3):
        for s in (-1, 1):
            for e in (-1, 1) if good else (1,): b.add('cable', f'stay{i}.{s}.{e}', **{'from': (e*1.4, 52-i*3, s*3.6), 'to': (e*(13+13*i), 19.8, s*2.3)}, size=[.12], plate=.8)
    return b


def island(good):
    b = flat('rock on rock' if good else 'floating rock'); b.add('ground', 'isle', mat='rock', foot=(0, 0 if good else 9, 0), size=(24, 8, 24)); b.house('home', 0, 9 if good else 18, 0, 10, 12, 10); return b


# what must fall in the bad version (names start with), and what must be left standing
ALL = dict(floating=(floating, 'home', None), stair=(stair, 'flight', 'high low'), bridge=(bridge, 'span', 'cliff'), topheavy=(topheavy, 'head', None), onecolumn=(onecolumn, 'deck', None), loop=(loop, 'side', None), fillcut=(fillcut, 'home', None), pencils=(pencils, 't0', None),
           arch=(arch, 'arch', None), balcony=(balcony, 'out', 'home'), softground=(softground, 'tower', None), stilts=(stilts, 'house', None), stays=(stays, 'deck', None), island=(island, 'home', None))
