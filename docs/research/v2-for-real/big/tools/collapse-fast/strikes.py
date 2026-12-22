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
