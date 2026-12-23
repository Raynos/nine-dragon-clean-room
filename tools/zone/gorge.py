"""python3 tools/zone/gorge.py CITY.json : the gorge under the lid out of a city's file with names, for src/districts/black-streets (gorge.json). Run it anew with each new city.

frames: for each arch and bank the middle of the lane before its foot and its turn (Shape.at), east bank first; wells: the walls of its stairwells, all flights, railings and arches. In the city's metres. What is written here must be what card.ts hides."""
import json, math, os, re, sys

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/districts/black-streets/gorge.json')
D = json.load(open(sys.argv[1]))
P = D['pieces'] if isinstance(D, dict) else D
r = lambda v: round(v, 2)
# card.ts hides the city's plain pieces that lie wholly in here (GORGE in where.ts)
LO, HI = (-128., 8.2, 41.), (-40., 63.9, 247.)


def within(q):
    if q.get('ends'):
        a, b = q['ends']; t = max(q['thick']) / 2 + .1
        return all(LO[k] <= min(a[k], b[k]) - t and max(a[k], b[k]) + t <= HI[k] for k in range(3))
    a = math.radians(q['yaw']); c, s = abs(math.cos(a)), abs(math.sin(a)); l, h, w = q['size']; e = ((l * c + w * s) / 2, h / 2, (l * s + w * c) / 2)
    return all(LO[k] <= q['c'][k] - e[k] and q['c'][k] + e[k] <= HI[k] for k in range(3))


frames = {'east': {}, 'west': {}}
rows, walls, flights, rails, arches = set(), [], [], [], []
# a cover that holds the middle of a water takes the water away, and he could not swim: so the great box begins above it, and what stands in the river lies in boxes between those middles (covers.json, for the card)
WET, low, waters = 11.45, [], [w['c'] for w in D['land']['water'] if all(LO[k] <= w['c'][k] <= HI[k] for k in range(3))]
def foot(q):
    if q.get('ends'): a, b = q['ends']; t = max(q['thick']) / 2 + .15; lo, hi = [min(a[k], b[k]) - t for k in range(3)], [max(a[k], b[k]) + t for k in range(3)]
    else: a = math.radians(q['yaw']); c, s = abs(math.cos(a)), abs(math.sin(a)); l, h, w = q['size']; e = ((l * c + w * s) / 2 + .1, h / 2 + .1, (l * s + w * c) / 2 + .1); lo, hi = [q['c'][k] - e[k] for k in range(3)], [q['c'][k] + e[k] for k in range(3)]
    if lo[1] >= WET: return
    if any(all(lo[k] <= w[k] <= hi[k] for k in range(3)) for w in waters): print('left alone, a water has its middle in it:', q['id']); return
    if not any(all(b[k] <= lo[k] and hi[k] <= b[k + 3] for k in range(3)) for b in low): low.append([*map(r, lo), *map(r, hi)])
for q in P:
    if not within(q): continue
    i = q['id']; foot(q)
    m = re.match(r'd\.black\.(\d+)\.(-?1)\.(\d)(\.lane)?$', i)
    if m:
        if m[4]:
            rows.add(round(q['c'][1] + q['size'][1] / 2, 2))
            if m[3] == '1': frames['east' if m[2] == '-1' else 'west'][int(m[1])] = [round(q['c'][0], 3), round(q['c'][2], 3), round(q['yaw'], 3)]
    elif '.plank' in i or re.match(r'd\.lid\.foot|d\.well\.street', i): continue
    elif q['shape'] == 'arch': arches.append([*map(r, q['c']), *map(r, q['size']), r(q['yaw']), *map(r, q['arch'])])
    elif q['shape'] == 'bar':
        s = q.get('steps')
        if s: flights.append([*map(r, s['first']), *map(r, s['last']), s['n'], r(s['deep']), r(s['wide'])])
        else: rails.append([*map(r, q['ends'][0]), *map(r, q['ends'][1]), r(q['thick'][0])])
    else: walls.append([*map(r, q['c']), *map(r, q['size']), round(q['yaw'], 1)])
LOW, xs, zs = 9.0, sorted({LO[0], HI[0], *(w[0] for w in waters)}), sorted({LO[2], HI[2], *(w[2] for w in waters)})
free = [(x0 + .05, z0 + .05, x1 - .05, z1 - .05) for x0 in xs for x1 in xs for z0 in zs for z1 in zs if x0 < x1 and z0 < z1 and not any(x0 < w[0] < x1 and z0 < w[2] < z1 for w in waters)]
left, boxes = list(low), []
holds = lambda f, b: f[0] <= b[0] and f[1] <= b[2] and b[3] <= f[2] and b[5] <= f[3]
while left:
    best = max(free, key=lambda f: sum(holds(f, b) for b in left)); rest = [b for b in left if not holds(best, b)]
    if len(rest) == len(left): print('in no box:', left); break
    left = rest; boxes.append([*map(r, best)])
json.dump(dict(from_=LOW, boxes=boxes), open(OUT.replace('gorge.json', 'covers.json'), 'w'), separators=(',', ':'))
line = lambda f: [f[k] for k in sorted(f)]
json.dump(dict(rows=sorted(rows), first={k: min(f) for k, f in frames.items()}, east=line(frames['east']), west=line(frames['west']), walls=walls, flights=flights, rails=rails, arches=arches), open(OUT, 'w'), separators=(',', ':'))
print('rows', sorted(rows), 'east', len(frames['east']), 'west', len(frames['west']), 'walls', len(walls), 'flights', len(flights), 'rails', len(rails), 'arches', len(arches), 'in the water', len(low), 'in boxes', boxes, os.path.getsize(OUT) // 1024, 'kB')
