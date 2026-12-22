"""Write every test city as JSON: in/<name>.json, and in/list.json with the blast, if any, and what is expected of it."""
import sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); OLD = HERE+'/old'; sys.path.insert(0, OLD); os.chdir(OLD); sys.dont_write_bytecode = True
import numpy as np, cases, scale, sizes, game_city
from build import Build
L = {}
def put(name, b, blast=None, rounds=60, **k):
    json.dump(b.d, open(f'{HERE}/in/{name}.json', 'w'), default=float); L[name] = dict(blast=blast, rounds=rounds, **k)
for n, (f, must, stay) in cases.ALL.items():
    for good in (False, True): put(f'case-{n}-{"stands" if good else "falls"}', f(good), must=must, stay=stay, good=good)
# the tool's own test runs
put('frames-6x20', scale.frames(6, 20)); put('frames-8x20-blast', scale.frames(8, 20), blast=[[-12, 5, -3], 8])
put('frames-8x20', scale.frames(8, 20))
for legs, w in ((2, 3.2), (3, 2.4), (4, 1.8), (3, 3.2), (5, 1.6)): put(f'legs-{legs}-{w}', sizes.legs(legs, w)[0]); put(f'legs-{legs}-{w}-blast', sizes.legs(legs, w)[0], blast=[[-12+w/2, 9, -12+w/2], 6])
b = sizes.flat(); b.house('h', 0, 1, 0, 30, 60, 30); put('block-blast', b, blast=[[15, 4, 15], 9])
b = sizes.flat(); b.house('a', -14, 1, 0, 12, 40, 12); b.house('b', 14, 1, 0, 12, 40, 12); b.add('bridge', 'br', **{'from': (-8, 30, 0), 'to': (8, 30, 0)}, size=(3, .8)); put('bridge-between', b)
b.add('column', 'rod', mat='steel', foot=(0, 9.2, 0), size=(.2, 20, .2)); b.add('slab', 'lamp', mat='steel', top=(0, 9.2, 0), size=(2, .2, 2), live=0); put('rod', b)
for mat, W, H in (('rc_old', 36, 42), ('rc', 16, 60), ('brick', 14, 15)):
    for R in (6, 12): b = sizes.flat(); b.house('h', 0, 1, 0, W, H, W, mat=mat); put(f'solid-{mat}-{W}-r{R}', b, blast=[[W/2, 4, W/2], R])
b = Build('street of six houses'); b.rock(0, 0, 300, 300, 0, 'rock')
for i in range(6): b.house(f'h{i}', -50+20*i, 1, 0, 16, [30, 42, 36, 54, 33, 45][i], 16)
for i in range(5): b.add('bridge', f'br{i}', **{'from': (-42.5+20*i, 20, 0), 'to': (-37.5+20*i, 20, 0)}, size=(3, .5))
put('street-blast', b, blast=[[10, 4, 0], 9])
# the present game
put('game-mega', game_city.city('mega')); put('game-mega-mass', game_city.city('mega', streets=False), rounds=200); put('game-rc', game_city.city('rc'))
json.dump(L, open(HERE+'/in/list.json', 'w'), indent=1)
print(len(L))
