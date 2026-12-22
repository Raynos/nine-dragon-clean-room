"""Where something falls on a neighbour: what topples or drops, on which building, and what breaks there. For a run of either tester; causes.py writes it as OUT/strikes.tsv and checks it.

What topples passes through walls in core.py: it can break floors behind a wall that still stands (too strict), and that wall never feels the blow (too kind). So every place in this list wants a look."""
import collections
import numpy as np
from scipy.spatial import cKDTree


def landed(r, new, was):
    """Who fell on whom in this round. core.py keeps only the first of the five places where each block comes down, so the others are read from the load that arrived; those are put down to the nearest block that fell. was: r.rub before it"""
    hit = r.landed[0]; ok = hit >= 0; a, b = new[ok], hit[ok]; more = np.setdiff1d(np.flatnonzero(r.rub > was+1e-9), b); p = r.c.pos
    return (np.concatenate([a, new[cKDTree(p[new]).query(p[more])[1]]]), np.concatenate([b, more])) if len(more) else (a, b)


def write(r, rubble, at, file, group):
    """rubble: [(fallers, hit)] a landing, at: its round; group: piece -> building. One row for each building that comes down on another in one round"""
    c = r.c; ids = [p['id'] for p in c.pieces]; tops = np.array([str(w).startswith(('tips', 'sways')) for w in r.why]); G = collections.defaultdict(lambda: [set(), set(), []])
    for (a, b), t in zip(rubble, at):
        for x, y in zip(a, b):
            f, h = ids[c.pc[x]], ids[c.pc[y]]
            if group(f) == group(h) or h.startswith('rock:') or c.held[y]: continue
            g = G[int(t), group(f), group(h), 'topples' if tops[x] else 'drops']; g[0].add(f); g[1].add(int(y)); g[2].append(c.pos[y])
    rows = []; some = lambda v, n: ' '.join(sorted(v)[:n])+(f' and {len(v)-n} more' if len(v) > n else '')
    for (t, f, h, how), (who, hit, pos) in sorted(G.items()):
        broke = {ids[c.pc[y]] for y in hit if r.fell[y] >= t}; stood = {ids[c.pc[y]] for y in hit}-broke; rows.append((str(t), how, f, some(who, 12), h, *(f'{v:.1f}' for v in np.mean(pos, 0)), str(len(broke)), some(broke, 20), str(len(stood))))
    with open(file, 'w') as o: o.write('\n'.join('\t'.join(x) for x in [('round', 'how', 'building that falls', 'its pieces', 'on building', 'x', 'y', 'z', 'pieces hit that fell then or later', 'their names', 'pieces hit that stood')]+rows)+'\n')
    return rows


def district():
    """The city's own word on which district a point is in, if its folder is at hand"""
    try: import districts as D
    except ImportError: return lambda x, y, z: '?'
    return lambda x, y, z: D.DIST[D.where(float(x), float(y), float(z))]


def by_district(rows, n=lambda q: 1):
    c = collections.Counter()
    for q in rows: c[q[0]] += n(q)
    return ', '.join(f'{k} {v}' for k, v in c.most_common())


def hard(r, words, file, place, over=.85):
    """Every piece used over 85% in the FIRST sum, while all still stood: the coordinator's bar for the Red Door and its neighbours. What the last sum says can be lower, because the joints that were over their limit are gone by then"""
    c, f = r.c, r.first; ids = [p['id'] for p in c.pieces]; best = {}; use, cut = np.nan_to_num(f['use']), np.nan_to_num(f['cut']); live = np.asarray(f['alive'], bool)

    def put(p, v, where, why, at):
        if v > best.get(p, (over,))[0]: best[p] = (float(v), where, words.get(int(why), '?'), at)
    for b in np.flatnonzero((cut > over) & live): put(c.pc[b], cut[b], 'inside', f['cutwhy'][b], c.pos[b])
    for j in np.flatnonzero(use > over):
        a, b = 'rock' if c.earth[j] else ids[c.pc[c.ja[j]]], ids[c.pc[c.jb[j]]]; put(c.pc[c.jb[j]], use[j], a, f['why'][j], c.jp[j])
        if not c.earth[j]: put(c.pc[c.ja[j]], use[j], b, f['why'][j], c.jp[j])
    rows = sorted(((place(*at), ids[p], f'{100*v:.0f}', where, why, *(f'{x:.1f}' for x in at)) for p, (v, where, why, at) in best.items() if not c.held[np.flatnonzero(c.pc == p)[0]]), key=lambda q: -float(q[2]))
    with open(file, 'w') as o: o.write('\n'.join('\t'.join(x) for x in [('district', 'piece', 'percent in the first sum', 'inside, or at', 'how', 'x', 'y', 'z')]+rows)+'\n')
    return rows


def torn(r, when, how, use, words, file, place=lambda x, y, z: '?'):
    """Joints that broke though both sides still stand at the end, pair by pair. A run in which nothing falls can have some: the load found another way. core.py's report leaves them out, as it only reads what still holds.
    when, how, use: round, reason and load over limit of each joint as it broke"""
    c = r.c; ids = [p['id'] for p in c.pieces]; up = r.alive | c.held; j = np.flatnonzero((when >= 0) & r.broke & up[c.jb] & (c.earth | up[c.ja])); G = collections.defaultdict(list); of = collections.Counter(); name = lambda x: (ids[c.pc[c.jb[x]]], 'rock' if c.earth[x] else ids[c.pc[c.ja[x]]]); [G[name(x)].append(x) for x in j]
    for x in np.flatnonzero(np.isin(c.pc[c.jb], np.unique(c.pc[c.jb[j]]))): of[name(x)] += 1
    rows = []
    for (a, b), x in G.items(): k = max(x, key=lambda q: use[q]); rows.append((place(*c.jp[k]), a, b, str(len(x)), str(of[a, b]), str(int(min(when[x]))), words.get(int(how[k]), '?'), f'{100*use[k]:.0f}', *(f'{v:.1f}' for v in c.jp[k])))
    rows.sort(key=lambda q: -float(q[7]))
    with open(file, 'w') as o: o.write('\n'.join('\t'.join(x) for x in [('district', 'piece', 'on', 'joints that broke', 'joints between the two', 'first in round', 'how the hardest broke', 'percent when it broke', 'x', 'y', 'z')]+rows)+'\n')
    return rows
