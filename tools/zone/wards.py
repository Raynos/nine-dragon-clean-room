"""python3 tools/zone/wards.py CITY.gz : the clinic tower's topmost turns out of a city's file, for src/districts/white-wards (tower.json). Run it anew with each new city.

In the metres of the White Wards (src/districts/white-wards/where.ts): zero is the middle of the tower at y 331, the axes are the city's.
Only shapes and places are read, because the file has no names. `steps` are painted on the city and solid there: they are only drawn again."""
import gzip, json, math, os, sys

AT = 0., 331., -140.
LO, HI = (-32., 296., -172.), (32., 372., -108.)          # where.ts, TOWER: the city's plain pieces that lie wholly inside are not drawn
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/districts/white-wards/tower.json')
F = json.load(gzip.open(sys.argv[1])); C = F['city']
r2 = lambda v: round(v, 2)
here = lambda p: [r2(p[k] - AT[k]) for k in range(3)]


def inside(q):
    if q.get('ends'):
        a, b = q['ends']; t = max(q['thick']) / 2 + .1
        return all(LO[k] <= min(a[k], b[k]) - t and max(a[k], b[k]) + t <= HI[k] for k in range(3))
    a = math.radians(q['yaw']); c, s = abs(math.cos(a)), abs(math.sin(a)); l, h, w = q['size']; e = ((l * c + w * s) / 2, h / 2, (l * s + w * c) / 2)
    return all(LO[k] <= q['c'][k] - e[k] and q['c'][k] + e[k] <= HI[k] for k in range(3))


boxes, homes, bars, steps, left = [], [], [], [], {}
for q in C['pieces']:
    if not inside(q): continue
    if q.get('ends'): bars.append([*here(q['ends'][0]), *here(q['ends'][1]), *map(r2, q['thick'])]); continue
    row = [*here(q['c']), *map(r2, q['size']), r2(q['yaw'] % 360)]
    if q['shape'] == 'homes': homes.append(row)
    elif q['shape'] in ('box', 'slab', 'arch'): boxes.append([*row, *([q['arch']] if q['shape'] == 'arch' else [])])
    else: left[q['shape']] = left.get(q['shape'], 0) + 1
for x, y, z, l, h, w, yaw, *_ in F['drawn']['rows']:
    r = math.hypot(x - AT[0], z - AT[2])
    if 18 < r < 20 and LO[1] < y < HI[1] and (abs(w - 4.15) < .01 or (abs(w - 4.8) < .01 and abs(l - 1) < .01)): steps.append([*here((x, y, z)), r2(l), r2(h), r2(w), r2(yaw % 360)])
json.dump(dict(city=C['city'], boxes=boxes, homes=homes, bars=bars, steps=steps), open(OUT, 'w'), separators=(',', ':'))
print(C['city'], len(boxes), 'boxes', len(homes), 'homes', len(bars), 'bars', len(steps), 'steps', 'left out:', left, os.path.getsize(OUT) // 1024, 'kB')
