"""python3 tools/zone/drum.py CITY.gz : the foot of the Drum and the climb to its bridge out of a city's file, for src/districts/drowned-market (drum.json, climb.json, lane.json). Run it anew with each new city.

In the metres of the flooded hall (mission 4): hall x = 140 - city z, hall z = city x - 120, floor 0 = y 64.2; angles in degrees, as Shape.at takes them.
Only shapes and places are read, because the file has no names."""
import gzip, json, math, os, sys

CX, FLOOR, CZ = 120., 64.2, 140.
BOXES = ((72., 60., 92.), (168., 126.1, 188.)), ((163.5, 98., 141.), (185., 107.5, 150.5))          # card.ts hides the city's plain pieces that lie wholly inside one of these
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/districts/drowned-market/drum.json')
C = json.load(gzip.open(sys.argv[1]))['city']
r2 = lambda v: round(v, 2)
turn = lambda p: [r2(CZ - p[2]), r2(p[1] - FLOOR), r2(p[0] - CX)]


def inside(q): return any(within(q, *b) for b in BOXES)
def within(q, LO, HI):
    if q.get('ends'):
        a, b = q['ends']; t = max(q['thick']) / 2 + .1
        return all(LO[k] <= min(a[k], b[k]) - t and max(a[k], b[k]) + t <= HI[k] for k in range(3))
    a = math.radians(q['yaw']); c, s = abs(math.cos(a)), abs(math.sin(a)); l, h, w = q['size']; e = ((l * c + w * s) / 2, h / 2, (l * s + w * c) / 2)
    return all(LO[k] <= q['c'][k] - e[k] and q['c'][k] + e[k] <= HI[k] for k in range(3))


boxes, flights, rails, homes = [], [], [], 0
for q in C['pieces']:
    if not inside(q): continue
    if q['shape'] == 'bar':
        s = q.get('steps')
        if s: flights.append([*turn(s['first']), *turn(s['last']), s['n'], r2(s['deep']), r2(s['wide'])])
        else: rails.append([*turn(q['ends'][0]), *turn(q['ends'][1]), *map(r2, q['thick'])])
        continue
    # (the homes of ring 1 are built anew, with rooms behind their windows: ring.ts)
    if q['shape'] == 'homes' and q['c'][1] - q['size'][1] / 2 > 102.9 and math.hypot(q['c'][0] - CX, q['c'][2] - CZ) < 40: homes += 1; continue
    boxes.append([*turn(q['c']), *map(r2, q['size']), r2((q['yaw'] - 90) % 360), *([q['arch']] if q['shape'] == 'arch' else [])])
json.dump(dict(city=C['city'], boxes=boxes, flights=flights, rails=rails), open(OUT, 'w'), separators=(',', ':'))
print(C['city'], len(boxes), 'boxes', homes, 'blocks of homes left out', len(flights), 'flights', len(rails), 'rails', os.path.getsize(OUT) // 1024, 'kB')


# ---- two more cuts, as above, but the homes stay, each with its free sides. The climb (climb.ts): the wall stair from the gorge's floor to the street at
# the bridge. The lane (lane.ts): the way on the gorge's floor to the Drum, and from the Drum to that stair. The same boxes stand in where.ts
CLIMB = ((184.6, 62., 144.), (206., 112., 190.))
# (without the stair up to Red Door at its northern end, which is drawn whole by src/districts/stair-below-red-door)
LANE = ((104., 61., 47.5), (178., 126.1, 94.)), ((133.5, 61., 42.), (178., 126.1, 94.)), ((139., 61., 38.), (178., 126.1, 94.)), ((104., 61., 38.), (114.5, 126.1, 94.)), ((166., 60.5, 150.), (184.6, 126.1, 194.))
def solid(x, y, z, but, blocks):
    for q in blocks:
        if q is but: continue
        a = math.radians(q['yaw']); dx, dz = x - q['c'][0], z - q['c'][2]; u, v = dx * math.cos(a) - dz * math.sin(a), dx * math.sin(a) + dz * math.cos(a)
        if abs(u) < q['size'][0] / 2 and abs(v) < q['size'][2] / 2 and abs(y - q['c'][1]) < q['size'][1] / 2: return True
    return False
def free(q, blocks):
    """bits: 1 +z, 2 +x, 4 -z, 8 -x of the block's own axes: 0.9 m before the middle of that side nothing stands"""
    a = math.radians(q['yaw']); l, _, w = q['size']; n = 0
    for k, (u, v) in enumerate(((0, w / 2 + .9), (l / 2 + .9, 0), (0, -w / 2 - .9), (-l / 2 - .9, 0))):
        if not solid(q['c'][0] + u * math.cos(a) + v * math.sin(a), q['c'][1], q['c'][2] - u * math.sin(a) + v * math.cos(a), q, blocks): n |= 1 << k
    return n
def cut(name, here, not_in):
    mid = [((b[0][k] + b[1][k]) / 2, (b[1][k] - b[0][k]) / 2 + 13.5) for b in here for k in (0, 2)]
    blocks = [q for q in C['pieces'] if not q.get('ends') and q['size'][1] > 1 and any(abs(q['c'][0] - x) < ex and abs(q['c'][2] - z) < ez for (x, ex), (z, ez) in zip(mid[::2], mid[1::2]))]
    got = [q for q in C['pieces'] if any(within(q, *b) for b in here) and not inside(q) and not any(within(q, *b) for b in not_in)]; out = dict(city=C['city'], boxes=[], homes=[], flights=[], rails=[])
    for q in got:
        if q['shape'] == 'bar':
            t = q.get('steps')
            if t: out['flights'].append([*turn(t['first']), *turn(t['last']), t['n'], r2(t['deep']), r2(t['wide'])])
            else: out['rails'].append([*turn(q['ends'][0]), *turn(q['ends'][1]), *map(r2, q['thick'])])
        else: out['homes' if q['shape'] == 'homes' else 'boxes'].append([*turn(q['c']), *map(r2, q['size']), r2((q['yaw'] - 90) % 360), *([free(q, blocks)] if q['shape'] == 'homes' else [])])
    path = OUT.replace('drum.json', f'{name}.json'); json.dump(out, open(path, 'w'), separators=(',', ':'))
    print(f'{name}:', *(f'{len(v)} {k}' for k, v in out.items() if k != 'city'), os.path.getsize(path) // 1024, 'kB')
cut('climb', (CLIMB,), ())
cut('lane', LANE, (CLIMB,))
