"""Are there joints written with a star, such as floor2.one on d.block.6.b.*? core.py 30b28315 can't read them.

    python stars.py FILE.json [FILE.json ...]      a line a file; ends with an error if any has a star. Call it before every storm and strength run on a file
    python stars.py check                          a file with stars must be stopped, the same file with the stars worked out must not

core.py looks a joint's two names up among the pieces. A name with a star is none of them, so the line does nothing but add "no such piece" to c.err, and the contact is taken as CAST, stiffer and stronger than drawn.
teststand.py's export() writes such lines, and its touching() turns them into real pairs. Who runs what export() gives without touching() runs into this.
In a program that makes its case in memory:   import stars; stars.guard(core)      then no core.Run starts on a case with stars. fastcore.py's runs are covered too, being core.Run underneath.
A joint that names a piece which isn't there, without a star, is told as well but doesn't stop anything: a part cut out of the city can have some."""
import collections, json, os, sys
sys.dont_write_bytecode = True


def count(d):
    """joints with a star, and joints without one that name a piece that isn't there"""
    have = {p['id'] for p in d['pieces']}; star, lost = [], []
    for j in d.get('joints') or []:
        gone = [n for n in (j['a'], j['b']) if n not in have]
        if gone: (star if any('*' in n for n in gone) else lost).append(j)
    return star, lost


def say(star, lost, of):
    kinds = ', '.join(f'{k} {v}' for k, v in collections.Counter(j['type'] for j in star).most_common())
    return f'{len(star)} of {of} joints have a star'+(f' ({kinds}), so core.py takes them as cast. First: '+'; '.join(f"{j['a']} on {j['b']}" for j in star[:3]) if star else '')+(f'. {len(lost)} name a piece that is not there: '+'; '.join(f"{j['a']} on {j['b']}" for j in lost[:3]) if lost else '')


def guard(core):
    """No run starts on a case with stars"""
    old = core.Run.__init__
    if getattr(old, 'stars', False): return

    def init(self, c, *a, **k):
        star, lost = count(c.data)
        if star: raise SystemExit('STOPPED, no result: '+say(star, lost, len(c.data['joints'])))
        old(self, c, *a, **k)
    init.stars = True; core.Run.__init__ = init


def cases(x):
    """a file can hold one case, or several under their names"""
    if isinstance(x, dict) and isinstance(x.get('pieces'), list): return [('', x)]
    if isinstance(x, dict): return [(k, v) for k, v in x.items() if isinstance(v, dict) and isinstance(v.get('pieces'), list)]
    return [(str(i), v) for i, v in enumerate(x) if isinstance(v, dict) and isinstance(v.get('pieces'), list)] if isinstance(x, list) else []


def files(names):
    bad = 0
    for f in names:
        L = cases(json.load(open(f)))
        if not L: print(f'{f}: NO CASE IN IT, nothing was looked at'); bad += 1
        for k, d in L: star, lost = count(d); bad += bool(star); print(f"{'STARS ' if star else 'clean ' if d.get('joints') else 'NO JOINTS IN IT, so this says nothing about a run made from it: '} {f}{' '+k if k else ''}: {say(star, lost, len(d.get('joints') or []))}")
    return bad


def check():
    sys.path.insert(0, os.environ.get('COLLAPSE') or os.path.dirname(os.path.abspath(__file__))+'/../collapse'); os.environ.setdefault('VECLIB_MAXIMUM_THREADS', '1'); import core; guard(core); bad = 0
    P = [dict(id='wall.b.1', kind='wall', foot=[0, 0, 0], size=[4, 3, .4], anchor=True), dict(id='floor', kind='slab', foot=[0, 3, 0], size=[4, .3, 3])]
    for name, stop in (('wall.b.*', True), ('wall.b.1', False)):
        c = core.City(dict(name='t', units='m, kN', base=-1, pieces=[dict(p) for p in P], joints=[dict(a='floor', b=name, type='rest')]), log=lambda *a: None); told = any('no such piece' in str(e) for e in c.err); kind = sorted({int(t) for t, a, b in zip(c.jt, c.ja, c.jb) if not c.earth[list(c.jb).index(b)] and c.pc[a] != c.pc[b]})
        try: core.Run(c, log=lambda *a: None); stopped = False
        except SystemExit as e: stopped = 'have a star' in str(e)
        ok = stopped == stop and told == stop and (0 in kind if stop else kind == [2]); bad += not ok; print(f"floor on {name}, drawn as resting: core.py makes it {[{0: 'cast', 1: 'a pin', 2: 'resting'}[k] for k in kind]}, {'stopped' if stopped else 'may run'}", '' if ok else '  WRONG')
    print(bad, 'wrong'); return bad


if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    sys.exit((check() if sys.argv[1:] == ['check'] else files(sys.argv[1:])) > 0)
