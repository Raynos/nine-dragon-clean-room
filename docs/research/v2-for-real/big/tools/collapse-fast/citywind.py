"""A group tested alone, but with the wind that each of its pieces gets in the whole city.

    python citywind.py ALL_FOLDER RUN 'PARTS' ['PARTS' ...]      ALL_FOLDER: the joined city, all/. RUN: the folder of a storm run of causes.py on the same city, for its pushes.npz
    python citywind.py file ALL_FOLDER RUN OUT.json              only the forces, kN on each piece, with the id of the city; for onto()
    python citywind.py check                                     the forces must arrive, and a wind known to be too strong must be noticed

core.py itself decides, unchanged; fastcore.py is not loaded. Alone, a group gets its wind by its own outline. wind.py never gives an open frame more than a solid box of its size: the outer
rows take their full pressure and the inner rows share what is left. In the city a neighbour within 3 m shelters outer rows, and then more is left for the inner ones: the building gets no more,
but single pieces do, up to seven times as much. Here every piece gets its force from the city through "gust", the factor core.py reads for each piece anyway.
Each group is run twice, with its own wind and with the city's. What else the city does to it, what leans on it and what falls on it, is still missing.

For another script that cuts its own groups: after its set_wind(d, c0), and before the weights are changed or the City is made that is run,
    say = citywind.onto(d, c0, 'OUT.json', id_of_the_city)
puts the forces on and gives back one line for the output. It ends the run if the file is of another city."""
import contextlib, io, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.dont_write_bytecode = True
os.environ['VECLIB_MAXIMUM_THREADS'] = '1'; os.environ.setdefault('PINS', '1'); os.environ.setdefault('COLLAPSE', ROOT+'/collapse'); sys.path.insert(0, os.environ['COLLAPSE'])
import numpy as np, core


def forces(run):
    """kN on each piece along x and along z, as the storm of the whole city had them in its first sum"""
    z = np.load(run+'/pushes.npz'); w = np.abs(z['wind']).astype(float); f = np.stack([np.bincount(z['pc'], w[a], len(z['ids'])) for a in (0, 1)], 1); return dict(zip(z['ids'].astype(str).tolist(), f))


def give(d, c0, city):
    """Set "gust" so that every piece gets the city's force. c0: the City of d with wind 1 and no gust. Back: pieces the city does not know, and forces with no free face to put them on"""
    got = np.zeros((len(d['pieces']), 2)); np.add.at(got[:, 0], c0.pc, c0.wx); np.add.at(got[:, 1], c0.pc, c0.wz); new, bare = [], []
    for i, p in enumerate(d['pieces']):
        if p['kind'] == 'ground': continue
        if p['id'] not in city: new.append(p['id']); continue
        g = [0., 0.]
        for a in (0, 1):
            if got[i, a] > 1e-3: g[a] = float(city[p['id']][a]/got[i, a])
            elif city[p['id']][a] > .5: bare.append(p['id'])
        p['gust'] = g
    return new, bare


def save(folder, run, out):
    v = json.load(open(folder+'/../versions.json'))['id']
    if v not in os.path.basename(os.path.abspath(run)): sys.exit(f'the run {run} does not hold the id of this city, {v}, in its name: no file written')
    f = forces(run); json.dump(dict(city=v, kN={k: [round(float(x), 4) for x in w] for k, w in f.items()}), open(out, 'w')); print(f'wind of city {v}: {len(f)} pieces, {sum(w[0] for w in f.values())/1000:.1f} MN along x, {sum(w[1] for w in f.values())/1000:.1f} along z, in {out}')


def onto(d, c0, file, id_):
    """The forces of save() onto a group that is already cut. c0: its City with wind 1 and before any gust, the one set_wind() was given. A line to print"""
    q = json.load(open(file))
    if q['city'] != id_: raise SystemExit(f"the wind in {file} is of city {q['city']}, the group of {id_}: no result")
    city = {k: np.array(v) for k, v in q['kN'].items()}; new, bare = give(d, c0, city); c = core.City(json.loads(json.dumps(d)), log=lambda *a: None); off = arrived(c, city); n = sum(p['id'] in city for p in d['pieces'] if p['kind'] != 'ground')
    return f"WIND OF THE WHOLE CITY {q['city']} on {n} pieces, off by at most {off[0]:.1f} kN at {off[1]}"+(f"; {len(new)} pieces the city does not have keep their own: {new[:3]}" if new else '')+(f"; {len(bare)} with no free face for it: {bare[:3]}" if bare else '')


def arrived(c, city):
    """largest difference between the wind on a piece and the city's, kN, and where"""
    f = np.stack([np.bincount(c.pc, np.abs(w), len(c.pieces)) for w in (c.gale(np.ones(c.nb, bool)))], 1)
    return max([(float(np.abs(f[i]-city[p['id']]).max()), p['id']) for i, p in enumerate(c.pieces) if p['kind'] != 'ground' and p['id'] in city], default=(0., '-'))


def main(folder, run, parts):
    run = os.path.abspath(run); city = forces(run); os.chdir(folder); sys.path.insert(0, os.getcwd()); sys.argv = ['teststand.py']; import teststand as T
    if json.load(open('../versions.json')).get('id') not in os.path.basename(run): print('LOOK: the name of the run does not hold the id of this city. The forces of another drawing would be wrong')
    keep, go, seen = T.set_wind, core.Run.go, {}

    def look(self): r = go(self); seen['r'] = self; return r
    core.Run.go = look      # on the class itself: teststand.py has made its own Run from it when it was loaded
    for q in parts:
        for own in (True, False):
            note = {}

            def wind_(d, c0):
                o = keep(d, c0)
                if not own: note['new'], note['bare'] = give(d, c0, city)
                return o
            T.set_wind = wind_; seen.clear(); text = io.StringIO()
            try:
                with contextlib.redirect_stdout(text): T.run(q, name='x')
            except SystemExit as e: note['end'] = str(e)
            r = seen.get('r')
            if r is None: sys.exit(f'{q}: NOT RUN: {note.get("end", text.getvalue()[-300:])}')
            c, v = r.c, r.view; ids = [p['id'] for p in c.pieces]; k = max(('use', 'cut', 'tip'), key=lambda n: v[n].max(initial=0)); i = int(v[k].argmax()); on = 'the rock' if k == 'use' and c.earth[i] else ids[c.pc[c.ja[i]]] if k == 'use' else ''
            at = f'{ids[c.pc[c.jb[i]]]} on {on}' if k == 'use' else ids[c.pc[i]]+(' inside' if k == 'cut' else ', its body tips or slides'); f = (r.fell >= 0) & ~c.held; off = arrived(c, city)
            print(f"{q[:60]} | {'its own wind   ' if own else 'the wind it gets in the city'} | {int(f.sum())} of {c.nb} fall, {r.rounds} rounds, verdict {r.verdict}, repeatable {r.summary().get('repeatable')} | hardest {v[k].max():.0%}, {at} | off the city's wind by at most {off[0]:.1f} kN, {off[1]}", flush=True)
            if f.any(): b = np.flatnonzero(f); print('     first down:', '; '.join(f'{ids[c.pc[x]]} in round {r.fell[x]}, {r.why[x]}' for x in b[np.argsort(r.fell[b], kind='stable')][:6]))
            z = r.last; ok = r.alive & ~c.held; j = np.flatnonzero(r.on & ok[c.jb] & (z['use'] >= .95)); b = np.flatnonzero(ok & (z['cut'] >= .95)); st = c.structures(r.on)[1]; turned = np.zeros(st.max()+1, bool); m = np.flatnonzero(r.hinge.any(1) | r.slip | r.slid); turned[st[c.jb[m]]] = True; near = {}
            for x, u, w in [(c.jb[q], z['use'][q], f"{ids[c.pc[c.jb[q]]]} on {'the rock' if c.earth[q] else ids[c.pc[c.ja[q]]]}") for q in j]+[(q, z['cut'][q], ids[c.pc[q]]+' inside') for q in b]:
                if u > near.get(w, (0,))[0]: near[w] = float(u), bool(turned[st[x]])
            if near: print(f'     THIN, standing at the end at 95% or more: {len(near)}, in bodies where a joint has turned or slid: {sum(t for _, t in near.values())}:', '; '.join(f"{w} {u:.1%}{' (turned)' if t else ''}" for w, (u, t) in sorted(near.items(), key=lambda q: -q[1][0])[:14]))
            if note.get('new') or note.get('bare'): print(f"     without a force from the city: {len(note['new'])} {note['new'][:4]}; with no free face for it: {len(note['bare'])} {note['bare'][:4]}")


def check():
    d = dict(units='m, kN', base=0, wind=1, pieces=[dict(id='rock', kind='ground', mat='rock', mid=[0, -1, 0], size=[40, 2, 40]), dict(id='mast', kind='column', foot=[0, 0, 0], size=[.5, 10, .5], anchor=True), dict(id='wall', kind='wall', mid=[8, 2, 0], size=[6, 4, .3], anchor=True)], joints=[]); quiet = lambda *a: None; bad = 0; new_ = lambda: json.loads(json.dumps(d))
    for much, want in ((dict(mast=[3., 5.], wall=[2., 20.]), False), (dict(mast=[30000., 5.], wall=[2., 20.]), True)):
        much = {k: np.array(v) for k, v in much.items()}; e = new_(); new, bare = give(e, core.City(new_(), log=quiet), much); c = core.City(e, log=quiet); off = arrived(c, much); r = core.Run(c, log=quiet).go(); fell = int(((r.fell >= 0) & ~c.held).sum())
        ok = off[0] < 1e-6*max(v.max() for v in much.values())+1e-6 and not new and not bare and (fell > 0) == want; bad += not ok; print(f"mast {much['mast'].tolist()} kN, wall {much['wall'].tolist()} kN: off by {off[0]:.1g} kN, {fell} blocks fall, {'some' if want else 'none'} should", '' if ok else '  WRONG')
    off = arrived(core.City(new_(), log=quiet), dict(mast=np.array([3., 5.]), wall=np.array([2., 20.]))); ok = off[0] > 1; bad += not ok; print(f'without the forces given: off by {off[0]:.1f} kN at {off[1]}, which must be noticed', '' if ok else '  WRONG')
    # the same through a file, and a file of another city must be refused
    import tempfile
    with tempfile.TemporaryDirectory() as t:
        json.dump(dict(city='this', kN=dict(mast=[3., 5.], wall=[2., 20.])), open(t+'/w.json', 'w')); e = new_(); say = onto(e, core.City(new_(), log=quiet), t+'/w.json', 'this'); ok = 'off by at most 0.0 kN' in say and 'on 2 pieces' in say; bad += not ok; print(say, '' if ok else '  WRONG')
        try: onto(new_(), core.City(new_(), log=quiet), t+'/w.json', 'other'); bad += 1; print('a file of another city: taken  WRONG')
        except SystemExit: print('a file of another city: refused')
    print(bad, 'wrong'); return bad


if __name__ == '__main__':
    if sys.argv[1:] == ['check']: sys.exit(check() > 0)
    if len(sys.argv) < 4: sys.exit(__doc__)
    if sys.argv[1] == 'file': sys.exit(save(*sys.argv[2:5]))
    main(*sys.argv[1:3], sys.argv[3:])
