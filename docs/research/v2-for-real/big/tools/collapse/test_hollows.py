"""python test_hollows.py : a raft that lies partly over nothing. Exit 1 if anything is wrong. Takes seconds.
One foundation block 8.3 x 7.3 m, 2.6 m thick, 28,177 kN with all that lies on it. The same thing in nature must get the same answer:
a small contact with the ground that was never there, and one that was there and broke.
BY HAND, hollow of 3.5 m between two strips of rock: 465 kPa over half the hollow is 814 kN a metre on 2.6 m2 = 313 kPa at its edge, 51 % of the 619 kPa
this raft may take without links. In the middle of the block, where the tester cuts it, less: the strip of 2.8 m carries 16,760 kN and 14,090 kN of the load lie on that half, so 2,670 kN go
through 8.3 x 2.6 m = 124 kPa, 20 %, and with the peak and the twist a little more. The old rule said 1 %."""
import sys
import core, numpy as np
Y, X, Z = 10., 8.3, 7.3; AREA = X*Z; bad = 0


def ok(name, good, note=''):
    global bad; bad += not good; print('ok  ' if good else 'BAD ', name, note)


def look(rocks, broken=None, rubble=0., rule=True, bolted=0):
    """rocks: name, from z, to z, from x, to x. Gives: how hard the raft is used inside, in per cent."""
    P = [dict(id='base', kind='ground', mat='rock_strong', foot=[0, -40, 0], size=[60, 40, 60])]
    for i, z0, z1, x0, x1 in rocks: P.append(dict(id=i, kind='ground', mat='rock_strong', foot=[(x0+x1)/2, 0, (z0+z1)/2], size=[x1-x0, Y, z1-z0]))
    P.append(dict(id='raft', kind='foundation', foot=[0, Y, 0], size=[X, 2.6, Z], weight=28177/(AREA*2.6), cell=[99, 99, 99]))
    P.append(dict(id='post', kind='column', foot=[3., Y+2.6, -2.], size=[.5, 1., .5], weight=24))      # 6 kN: the rule for rafts only looks at those that carry something
    if bolted: P.append(dict(id='bolts', kind='ground', mat='rock', mid=[0, Y+2.6-bolted/2, .3], size=[X, bolted, Z]))      # as teststand.py draws bolts: a second block of rock round the foot. The two share the area between them
    c = core.City(dict(name='raft', base=-40, wind=0, edge=100, pieces=P, joints=[dict(a='raft', b='bolts', type='anchor')] if bolted else []), log=lambda *a: None); I = np.array([p['id'] for p in c.pieces])[c.pc]; b = int(np.flatnonzero(I == 'raft')[0])
    R = core.Run(c, log=lambda *a: None, max_rounds=3); R.gusty = False; R.tried = np.zeros(c.nj, bool); R.cut(); R.rub[b] = rubble
    if broken: R.on[(c.jb == b) & (I[c.ja] == broken) | (c.ja == b) & (I[c.jb] == broken)] = False
    R.rounds = 0; keep, core.HOLLOWS = core.HOLLOWS, rule
    try: R._rounds(0)
    finally: core.HOLLOWS = keep
    return 100*float(R.first['cut'][b])


x0, x1, z0, z1 = -X/2, X/2, -Z/2, Z/2; same = lambda a, b: abs(a-b) < .01
two = [('strip1', z0, z0+2.8, x0, x1), ('strip2', z1-1, z1, x0, x1)]; crumb = [('crumb', .55, 1.25, x1-.4, x1)]
never, holds, broke = look(two), look(two+crumb), look(two+crumb, 'crumb')
ok('over a hollow: never there and broken are the same', same(never, broke), f'{never:.1f} % and {broke:.1f} %, while it holds {holds:.1f} %')
ok('over a hollow the raft must carry across', 20 < never < 51, f'{never:.1f} %, by hand 20 to 51')
a, b = look(two, rule=False), look(two+crumb, 'crumb', rule=False); ok('HOLLOWS=0 is the old rule, which gave two answers', a < 1.5 and same(b, never), f'{a:.1f} % and {b:.1f} %')
for share, name in ((.04, 'a crumb of 4 %'), (.06, 'a crumb of 6 %')):
    m = z1-share*Z; most, rest = [('most', z0, m, x0, x1)], [('crumb', m, z1, x0, x1)]; never, holds, broke = look(most), look(most+rest), look(most+rest, 'crumb')
    ok(name+': never there and broken are the same', same(never, broke), f'{never:.1f} % and {broke:.1f} %, while it holds {holds:.1f} %')
    ok(name+(': still counts as wholly on the ground' if share < .05 else ': the raft must carry over it'), (never < 1.5) if share < .05 else never > holds, f'{never:.1f} %')
most = [('most', z0, z1-.04*Z, x0, x1)]; a, b, old = look(most), look(most, rubble=500000.), look(most, rubble=500000., rule=False); hand = 100*500000/(.96*AREA*26800)      # the raft's concrete takes 26,800 kPa where it stands on the rock
ok('rubble on a raft is a load', abs(b-hand) < 1, f'{a:.1f} % without, {b:.1f} % under 500 MN, by hand {hand:.0f} %'); ok('HOLLOWS=0 leaves it out, as before', old < 1.5, f'{old:.1f} %')
for deep, what in ((7.6, 'bolted into a loose block of rock'), (52.6, 'bolted into rock that goes down to the base')):
    a, b = look([('rock', z0, z1, x0, x1)], bolted=deep), look([('rock', z0, z1, x0, x1)], bolted=deep, rubble=500000.); ok(what+': the two halves together are the ground', a < 1.5 and abs(b-.96*hand) < 2, f'{a:.1f} % without, {b:.1f} % under 500 MN, by hand {.96*hand:.0f} %')
print('all right' if not bad else f'{bad} wrong'); sys.exit(1 if bad else 0)
