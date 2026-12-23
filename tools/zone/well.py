"""python3 tools/zone/well.py CITY.gz : the top of the main tower out of a city's file, for src/districts/the-well (well.json). Run it anew with each new city.

In the metres of The Well (src/districts/the-well/where.ts): zero is the middle of the tower on the floor of its topmost ring street, the axes are the city's.
Only shapes and places are read, because the file has no names."""
import gzip, json, math, os, sys

AT = 2., 211., 4.
BOXES = ((-50., 176.5, -48.), (54., 223., 56.)), ((2.4, 205., 53.), (11.6, 218., 84.)), ((.9, 209., 82.5), (22.4, 225.95, 95.4)), ((11.8, 220.4, 89.), (20.2, 227.4, 92.2))          # where.ts hides the city's plain pieces that lie wholly inside one of these
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/districts/the-well/well.json')
C = json.load(gzip.open(sys.argv[1]))['city']
r2 = lambda v: round(v, 2)
here = lambda p: [r2(p[k] - AT[k]) for k in range(3)]


def inside(q): return any(within(q, *b) for b in BOXES)
def within(q, LO, HI):
    if q.get('ends'):
        a, b = q['ends']; t = max(q['thick']) / 2 + .1
        return all(LO[k] <= min(a[k], b[k]) - t and max(a[k], b[k]) + t <= HI[k] for k in range(3))
    a = math.radians(q['yaw']); c, s = abs(math.cos(a)), abs(math.sin(a)); l, h, w = q['size']; e = ((l * c + w * s) / 2, h / 2, (l * s + w * c) / 2)
    return all(LO[k] <= q['c'][k] - e[k] and q['c'][k] + e[k] <= HI[k] for k in range(3))


boxes, flights, rails, homes, huts = [], [], [], [], []
for q in C['pieces']:
    if not inside(q): continue
    if q['shape'] == 'bar':
        s = q.get('steps')
        if s and 'first' in s: flights.append([*here(s['first']), *here(s['last']), s['n'], r2(s['deep']), r2(s['wide'])])
        else: rails.append([*here(q['ends'][0]), *here(q['ends'][1]), *map(r2, q['thick'])])
        continue
    x, y, z = here(q['c']); row = [x, y, z, *map(r2, q['size']), r2(q['yaw'] % 360)]
    if q['shape'] == 'homes': (huts if math.hypot(x, z) < 30 else homes).append(row)
    else: boxes.append([*row, *([q['arch']] if q['shape'] == 'arch' else [])])
json.dump(dict(city=C['city'], boxes=boxes, homes=homes, huts=huts, flights=flights, rails=rails), open(OUT, 'w'), separators=(',', ':'))
print(C['city'], len(boxes), 'boxes', len(homes), 'blocks of homes', len(huts), 'huts', len(flights), 'flights', len(rails), 'rails', os.path.getsize(OUT) // 1024, 'kB')
