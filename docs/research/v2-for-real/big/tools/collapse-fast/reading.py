"""Is the city read with the lighter reading the one that teststand.py reads by itself?

    python reading.py FOLDER 'PARTS' ['PARTS' ...] [out=DIR] [most=6]      FOLDER holds a joined city with its own teststand.py

Everything here is core.py's own; fastcore.py is not loaded. teststand.py builds the city that is judged, and once
more with uncut posts of rock, to name the pieces that lose their rock. The lighter reading leaves out the touches of
rock with rock in that second city alone (fastcore.py, lighter()). For each part both ways are read up to the first
round, and then compared one by one: pieces, blocks, joints, areas, limits, wind, every other array of the city, its
errors, and the names of the pieces on air. Then a reading known to be wrong, with rock against rock left out
everywhere, and a second reading that loses touches of a piece with rock, are put through the same comparison; if no part shows a difference in either, the comparison proves nothing.
With out=DIR each part leaves own-N.txt, light-N.txt and wrong-N.txt there: a line for each block, each joint with its
area, each error and each piece on air, with every digit, so that anyone can put them side by side with diff.
A quick case is 'u.clW51h*', five houses on the cliff: 11 s. In city 910b377b none of its pieces is on air, so there the list of names is empty.
"""
import contextlib, io, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.dont_write_bytecode = True
os.environ['VECLIB_MAXIMUM_THREADS'] = '1'; os.environ.setdefault('PINS', '1'); os.environ['COLLAPSE'] = ROOT+'/collapse'


def watch(most):
    """teststand.py's own second reading grows steeply with the posts of rock: 34 GB for the whole city. Ends the run above `most` GB."""
    import resource, threading
    def look():
        while resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/2**30 < most: time.sleep(.1)
        print(f'STOPPED BY ITSELF above {most:g} GB: no result for this part', file=sys.__stderr__, flush=True); os._exit(2)      # not to stdout: that is caught while teststand.py reads
    threading.Thread(target=look, daemon=True).start()


def main(folder, parts, to=None, most=6.):
    watch(most)
    to = to and os.path.abspath(to); to and os.makedirs(to, exist_ok=True)
    os.chdir(folder); sys.path[:0] = [os.getcwd(), ROOT+'/collapse']; sys.argv = ['teststand.py']
    import numpy as np, core
    plain = core.lib(); mode = ['own']; seen = {}

    class Light:
        """core.py's library; only the search for touches may be told that all rock is one piece, and touches inside one piece are not looked for."""
        def __getattr__(self, name): return getattr(plain, name)

        def contacts(self, n, pos, half, rot, flat, pc, near, out):
            city = sys._getframe(1).f_locals['self']; apart = mode[0] == 'wrong' or mode[0] == 'light' and city.data.get('rock_apart')
            if apart: one = core.I(np.where(city.isground, -1, city.pc)); pc = core.P(one)
            if mode[0] == 'lost' and city.data.get('rock_apart'): one = core.I(np.where(city.isground | (city.pc % 2 == 0), -1, city.pc)); pc = core.P(one)      # every other piece is taken for rock by mistake, so its touches with rock are lost
            return plain.contacts(n, pos, half, rot, flat, pc, near, out)

    class Read(Exception): pass

    class Stop(core.Run):
        def go(self): seen['city'] = self.c; raise Read

    light = Light(); core.lib = lambda: light; core.Run = Stop
    import teststand as T
    old = T.feet_lost

    def feet_lost(d, c, uncut):
        """The second reading itself is kept as well: often no piece is on air, and an empty list equal to an empty list says nothing."""
        made = []; plain_city = T.City
        class Second(plain_city):
            def __init__(self, *a, **k): super().__init__(*a, **k); made.append(self)
        T.City = Second
        try: seen['air'] = old(dict(d, rock_apart=True) if mode[0] in ('light', 'lost') else d, c, uncut)
        finally: T.City = plain_city
        seen['first'] = [str(e) for e in c.err]; seen['second'] = [], 0
        for q in made:
            a, b = np.asarray(q.con['a']), np.asarray(q.con['b']); rock = q.isground; one = rock[a] != rock[b]; ids = [p['id'] for p in q.pieces]; rows = np.stack([np.asarray(q.con[k], float).reshape(len(a), -1).sum(1) for k in q.con.dtype.names if k not in ('a', 'b')], 1)
            seen['second'] = sorted((ids[q.pc[a[k]]], int(a[k]), ids[q.pc[b[k]]], int(b[k]), *map(repr, rows[k].tolist())) for k in np.flatnonzero(one)), int((rock[a] & rock[b]).sum())
        return seen['air']
    T.feet_lost = feet_lost

    def read(which, part):
        mode[0] = which; seen.clear(); t = time.time()
        with contextlib.redirect_stdout(io.StringIO()):
            try: T.run(part, name='x')
            except Read: pass
        c = seen['city']; out = {k: v for k, v in vars(c).items() if isinstance(v, np.ndarray)}
        out.update({'touches: '+k: v for k, v in c.con.items() if isinstance(v, np.ndarray)} if isinstance(c.con, dict) else {f'touches: {k}': c.con[k] for k in c.con.dtype.names})
        out.update({'pieces': [p['id'] for p in c.pieces], 'joints asked for': [str(sorted(j.items(), key=str)) for j in c.data['joints']], 'errors': [str(e) for e in c.err], 'errors of the first city': seen['first'], 'pieces on air': list(seen['air']), 'touches with rock in the second reading': seen['second'][0]}); out['_rock on rock'] = seen['second'][1]
        if to:
            ids = [p['id'] for p in c.pieces]
            with open(f'{to}/{which}-{parts.index(part)+1}.txt', 'w') as f:
                print(f'{part}, read by "{which}": {c.nb} blocks, {c.nj} joints', file=f)
                for i in range(c.nb): print('block', i, ids[c.pc[i]], *map(repr, c.pos[i].tolist()+c.half[i].tolist()), file=f)
                for k in range(c.nj): print('joint', k, 'the rock' if c.earth[k] else f'{ids[c.pc[c.ja[k]]]} {c.ja[k]}', 'under', ids[c.pc[c.jb[k]]], c.jb[k], 'type', c.jt[k], 'area', repr(float(c.area[k])), 'at', *map(repr, c.jp[k].tolist()), file=f)
                for word in ('errors', 'errors of the first city', 'pieces on air', 'touches with rock in the second reading'): print(*(f'{word}: {x}' for x in out[word]), sep='\n', file=f)
        return out, c.nb, c.nj, time.time()-t

    def differ(a, b):
        bad = sorted(set(a) ^ set(b))
        for k in sorted(k for k in set(a) & set(b) if k[0] != '_'):
            x, y = a[k], b[k]
            if isinstance(x, np.ndarray): same = x.dtype == y.dtype and x.shape == y.shape and x.tobytes() == y.tobytes()
            else: same = x == y
            if not same: bad.append(k)
        return bad

    wrong = caught = lost = far = 0
    for part in parts:
        a, nb, nj, ta = read('own', part); b, _, _, tb = read('light', part); bad = differ(a, b); wrong += bool(bad)
        c, _, cj, _ = read('wrong', part); found = differ(a, c); caught += bool(found); e, _, _, _ = read('lost', part); gone = differ(a, e); lost += bool(gone); far += bool(a['touches with rock in the second reading'])
        print(f'{part}: {nb} blocks, {nj} joints, {len(a["errors"])} errors, {len(a["pieces on air"])} pieces on air; {len(a)-1} lists compared to the last bit: '+('ALL THE SAME' if not bad else f'{len(bad)} DIFFER: {", ".join(bad[:8])}')+f'; {ta:.0f} s and {tb:.0f} s to read')
        print(f'    the second reading: {len(a["touches with rock in the second reading"])} touches of a piece with rock, one by one; {a["_rock on rock"]} of rock with rock, {b["_rock on rock"]} in the lighter one'+('' if a['touches with rock in the second reading'] else '. teststand.py did not make it here, because no post was cut away: this part says nothing about it'))
        print(f'    a second reading that loses touches: '+(f'noticed in {", ".join(gone)}' if gone else 'not noticed here'))
        print(f'    the reading known to be wrong: {len(found)} lists differ, {cj-nj:+d} joints'+(f', first {", ".join(found[:4])}' if found else ', so this part says nothing about it'), flush=True)
    print(f'{len(parts)-wrong} of {len(parts)} parts the same; the second reading was made in {far}, its spoilt form noticed in {lost}; the wrong reading was noticed in {caught}'+('' if caught and lost else '. THE COMPARISON PROVES NOTHING')); return int(bool(wrong) or not caught or not lost)


if __name__ == '__main__':
    if len(sys.argv) < 3: sys.exit(__doc__)
    o = dict(a.split('=', 1) for a in sys.argv[2:] if a.startswith(('out=', 'most='))); sys.exit(main(sys.argv[1], [a for a in sys.argv[2:] if not a.startswith(('out=', 'most='))], o.get('out'), float(o.get('most', 6))))
