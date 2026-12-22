"""Every thin cast slab that is used hard, by name.   After a run:   import thinslabs; thinslabs.show(c, r.first)

c is the City and r the Run of core.py (30b28315); r.first is the first sum, everything still standing, the worst of all wind and crowd cases.
WHY: the tester takes a cast slab to have 1 % of bars each way, half of it near each face. Then 0.2 m holds 84 kNm per metre, by hand 80 with 500 steel
and 74 with 460: 5 to 12 % too kind when thin, with no safety margin. With half those bars it holds about 40. So the ones over 85 % want a look.
rc_old is reckoned with half the bars already.
inside = within one block; seam = between two blocks of the same slab; edge = where it meets another piece. An edge reading climbs with a finer cut and can be
a peak at a corner; inside and seam say more about the slab itself."""
import collections
import numpy as np
import core


def pick(c, first, thick=.3, over=.85):
    """[(share, name, thickness in m, material, where, why, the other piece)], hardest first, one line for each slab"""
    slab = np.array([p['kind'] == 'slab' and c.psize[i][1] <= thick+1e-6 and str(c.mname[i]) in ('rc', 'rc_old') for i, p in enumerate(c.pieces)]); best = {}
    alive = np.asarray(first['alive'], bool); name = lambda b: c.pieces[c.pc[b]]['id']

    def put(p, share, where, why, other=''):
        if share > best.get(p, (over,))[0]: best[p] = (float(share), c.pieces[p]['id'], round(float(c.psize[p][1]), 2), str(c.mname[p]), where, core.WHY.get(int(why)), other)
    cut = np.nan_to_num(first['cut']); use = np.nan_to_num(first['use'])
    for b in np.flatnonzero(slab[c.pc] & alive & (cut > over)): put(c.pc[b], cut[b], 'inside', first['cutwhy'][b])
    for j in np.flatnonzero(use > over):
        a, b, e = c.ja[j], c.jb[j], c.earth[j]
        if not e and c.pc[a] == c.pc[b]:
            if slab[c.pc[a]]: put(c.pc[a], use[j], 'seam', first['why'][j])
            continue
        if slab[c.pc[b]]: put(c.pc[b], use[j], 'edge', first['why'][j], 'the ground' if e else name(a))
        if not e and slab[c.pc[a]]: put(c.pc[a], use[j], 'edge', first['why'][j], name(b))
    return sorted(best.values(), key=lambda x: -x[0])


def show(c, first, thick=.3, over=.85):
    L = pick(c, first, thick, over); print(f'cast slabs up to {thick} m over {100*over:.0f} %: {len(L)}', dict(collections.Counter('.'.join(x[1].split('.')[:2]) for x in L)))
    for s, n, t, m, where, why, other in L: print(f'{100*s:5.0f} %  {n}  {t} m {m}  {where}, {why}'+(f', at {other}' if other else ''))
    return L
