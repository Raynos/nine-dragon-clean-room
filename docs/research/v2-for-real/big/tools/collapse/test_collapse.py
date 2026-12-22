"""python test_collapse.py : everything the tool claims, checked. Exit 1 if anything is wrong."""
import sys, numpy as np, core, cases, runall, verify, contact_test, sizes, scale
from build import Build
quiet = lambda *a: None; bad = 0
def ok(name, good, note=''):
    global bad; bad += not good; print('ok  ' if good else 'BAD ', name, note)
def run(b, **k): c = core.City(b.d); r = core.Run(c, log=quiet, **k).go(); return c, r, r.summary()
for n, (f, must, stay) in cases.ALL.items():
    for good in (False, True): g, c, r, s = runall.one(f, must, stay, good); ok(('stands: ' if good else 'falls:  ')+c.name, g, f"{s['fell']} of {s['of']} blocks fall")
for name, tool, hand, unit, e, good in verify.out: ok('hand sum: '+name, good, f'{100*e:+.1f}%')
e = contact_test.worst(); ok('turned boxes touch over the right area', e < .01, f'worst {100*e:.2f}%')
# weight in equals push on the ground out, on a city of many pieces
c, r, s = run(scale.frames(6, 20)); up = r.first['Q'][0]; j = np.flatnonzero(c.earth); G = np.einsum('jm,jmk->jk', up[j, :3], c.jf[j])[:, 1].sum(); W = r.first['W'][r.first['alive']].sum(); ok('ground carries exactly the weight above it', abs(G/W-1) < .01, f'{100*(G/W-1):+.3f}%'); ok('36 frame buildings stand', s['fell'] == 0)
# knock-out: a sound building loses a part, one on four legs is lost
for legs, w, most, least in ((2, 3.2, 1, .9), (3, 2.4, .15, 0), (4, 1.8, .15, 0)):
    b, k = sizes.legs(legs, w); c, r, s = run(b, blast=((-12+w/2, 9, -12+w/2), 6)); ok(f'tower on {k} legs, one leg blown', s['blown'] > 0 and least <= s['share'] <= most, f"{100*s['share']:.1f}% lost")
b = sizes.flat(); b.house('h', 0, 1, 0, 30, 60, 30); c, r, s = run(b, blast=((15, 4, 15), 9)); ok('solid block, corner blown', 0 < s['share'] < .15, f"{100*s['share']:.1f}% lost")
c, r, s = run(scale.frames(8, 8)); ok('64 frames of 8 floors keep to the working limit', s['fell'] == 0 and s['hardest'] <= core.WORK, f"hardest {s['hardest']:.2f}"); c, r, s = run(scale.frames(8, 8), blast=((-12, 5, -3), 8)); g = {p.get('group') for q, p in enumerate(c.pieces) if p.get('group') and (r.fell[c.pc == q] >= 0).any()}; ok('street of 64 frames, one blown', len(g) == 1, f'{len(g)} buildings touched')
# a rod in pull is steadied by its load, and a short bridge between buildings does not roll
b = sizes.flat(); b.house('a', -14, 1, 0, 12, 40, 12); b.house('b', 14, 1, 0, 12, 40, 12); b.add('bridge', 'br', **{'from': (-8, 30, 0), 'to': (8, 30, 0)}, size=(3, .8)); c, r, s = run(b); ok('bridge pinned between two buildings', s['fell'] == 0)
b.add('column', 'rod', mat='steel', foot=(0, 9.2, 0), size=(.2, 20, .2)); b.add('slab', 'lamp', mat='steel', top=(0, 9.2, 0), size=(2, .2, 2), live=0); c, r, s = run(b); ok('a rod that only touches the bridge from below falls', s['fell'] == 4); b.join('rod', 'br', 'fixed'); c, r, s = run(b); ok('steel rod hanging from the bridge', s['fell'] == 0, f"hardest {s['hardest']:.2f}")
print('all good' if not bad else f'{bad} wrong'); sys.exit(bool(bad))
