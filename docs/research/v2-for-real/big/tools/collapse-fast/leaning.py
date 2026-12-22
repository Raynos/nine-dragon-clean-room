"""Which blocks were judged without the load that their leaning adds? core.py keeps the plain load for a whole building when that building is going over, or when something hung swings back harder each time,
and marks its blocks in r.unleaned (last round). A block that stands and is in that list is not proved to stand.

    python leaning.py check        a mast far from a hung weight must do what it does when it stands alone. Before 65e525fe the hung weight took the leaning away from the mast too

    say(r, ids, owner)             the lines for a table, for any finished run of core.py or fastcore.py"""
import collections, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)


def left(r): return np.flatnonzero(r.unleaned & (r.fell < 0) & ~r.c.held)      # they stand, and were judged without it


def say(r, ids, owner=None):
    """Of the last sum, on which a zero rests."""
    c = r.c; z = left(r); n = int(((r.fell < 0) & ~c.held).sum()); hi = int(np.argmax(r.rho)) if len(r.rho) else 0
    if not len(z): return [f'Unleaned: 0 of the {n} blocks that stand. All of them were judged with the load their leaning adds. Highest figure: {r.rho[hi]:.2f} at {ids[c.pc[hi]]}']
    own = collections.Counter(owner(ids[c.pc[b]]) if owner else 'all' for b in z); groups = collections.Counter(c.pieces[c.pc[b]].get('group') or ids[c.pc[b]] for b in z); by = z[r.rho[z] >= .95]; by = by[np.argsort(-r.rho[by])][:8]
    return [f'UNLEANED: {len(z)} of the {n} blocks that stand were judged WITHOUT the load their leaning adds, so they are not proved. By owner: {dict(own.most_common())}', f'   {len(groups)} groups: {[f"{g} {k}" for g, k in groups.most_common(12)]}',
            '   set by '+(', '.join(f'{ids[c.pc[b]]} ({r.rho[b]:.2f})' for b in by) if len(by) else 'something that swings back harder each time, or that leans on ever more slowly: core.py does not say which')]


def check():
    """A mast 24 m high, 100 m away from a weight on four cables."""
    import copy, core, both; hung = [q for q in both.own_() if q[0] == 'hung (strong)'][0][1]; bad = 0
    for k in (100, 200, 300):
        row = {}
        for name in ('alone', 'beside'):
            d = copy.deepcopy(hung); d['wind'] = 1
            if name == 'alone': d['pieces'], d['joints'] = [p for p in d['pieces'] if p['id'] == 'rock'], []
            d['pieces'] += [dict(id='mast.pad', kind='foundation', foot=[100, 0, 0], size=[8, 2, 8], group='mast', anchor=True), dict(id='mast', kind='column', foot=[100, 2, 0], size=[1.2, 24, 1.2], group='mast'), dict(id='mast.top', kind='foundation', foot=[100, 26, 0], size=[4, 2, 4], group='mast', weight=k)]
            r = core.Run(both.TRUE(d, log=both.quiet), log=both.quiet); r.go(); g = np.array([p.get('group') == 'mast' for p in r.c.pieces])[r.c.pc]; row[name] = (bool((r.fell[g] >= 0).any()), float(r.first['use'][g[r.c.jb]].max()), int(r.unleaned[g].sum()), int(r.unleaned[~g].sum()))
        ok = row['beside'][0] == row['alone'][0] and abs(row['beside'][1]-row['alone'][1]) < 1e-6 and (row['beside'][0] or not row['beside'][2]); bad += not ok
        print(f"{k*32:6} kN on top: "+', '.join(f"{n} {'falls' if a else 'stands'}, hardest joint {b:.0%}, unleaned {u} of the mast and {v} beside it" for n, (a, b, u, v) in row.items())+('' if ok else '   WRONG'))
    print(bad, 'wrong'); return bad


if __name__ == '__main__':
    if sys.argv[1:] != ['check']: sys.exit(__doc__)
    sys.path[:0] = [HERE, ROOT+'/collapse']; sys.exit(check() > 0)
