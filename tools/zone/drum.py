"""python3 tools/zone/drum.py CITY.gz : the foot of the Drum out of a city's file, for src/districts/drowned-market (drum.json). Run it anew with each new city.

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
