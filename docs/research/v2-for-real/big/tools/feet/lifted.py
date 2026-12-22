"""Is a zero in the storm really a zero? Which feet does the tester leave off the ground, and does it leave any below the rock?

    python lifted.py GROUP [GROUP ...]      JOIN_DIR: a city with all/ in it, or ALL: the folder with teststand.py and pieces.json. A group is written as for teststand.py: d.lid*,d.black*
    python lifted.py check                  the cases it must get right

WHY. core.py's gusts() works a gust out again with the lifted feet off the ground, 14 times at most, and a foot may only come back to the ground in the first 5. After that it stays off even where the sum presses it into the rock: then nothing holds
it there, the forces are those of another building, and the run may still say that 0 fell. So a 0 with lifted feet proves nothing by itself.
WHAT. Each group is tested as teststand.py tests it, by the tester itself, to the end. Of its last look at the gusts this reads, for every load, which feet are off, how far the sum puts them below the rock (SUNK, more than DEEP), and whether
its last pass still wanted to change a foot (NOT AT REST). It changes nothing in the tester.
    KEEPS   0 fell and no foot is off the ground in any load: the zero stands as far as this goes
    OPEN    0 fell, but feet are off. SUNK or NOT AT REST: the sum is certainly not an answer. Else it may be right, but it isn't proved
    FELL    there is no zero to keep
Seats are the same thing between two pieces: one that rests on another and lifts off it."""
import collections, json, os, subprocess, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); TOOLS = os.path.dirname(HERE); sys.dont_write_bytecode = True; sys.path.insert(0, TOOLS+'/collapse-fast')
import fastcore
core = fastcore.use()
DEEP = .002      # metres


class Look(core.Run):
    seen = (); looks = 0

    def gusts(self): self.seen = []; self.looks += 1; return super().gusts()

    def _judge1(self, on, Q, Q0, mix, fl, pins):
        up = sys._getframe(1)
        if up.f_code.co_name == 'gusts': self._see(up.f_locals)
        return super()._judge1(on, Q, Q0, mix, fl, pins)

    def _see(self, f):
        """the state in which gusts() left its last pass for this load, before leaning was added"""
        c = self.c; jn, on, hinge, m = f['jn'], f['on'], f['hinge'], int(f['m']); k0 = self._stiff(jn, np.ones(len(jn), bool), hinge); q = np.zeros((len(jn), 6)); P = core.P
        core.lib().joint_forces(core.C.c_long(len(jn)), P(f['ja']), P(f['jb']), P(k0), P(f['fr']), P(f['ra']), P(f['rb']), P(f['u']), P(q)); w = .02*self.W[c.jb[jn]]+.1; mine = f['mine'][f['jb']]
        rest = (f['foot'] if f['windy'][m] else f['foot'] | c.bearing[jn]) & (c.jt[jn] == 2) & mine; lift = rest & on & (q[:, 0] < -w); turn = self._rocking(jn, q[:, 0], q[:, 4:], hinge, on & rest & ~lift).max(1) > 1; deep = np.where(rest & ~on & (q[:, 0] > 0), q[:, 0]/np.maximum(k0[:, 0], 1e-9), 0)
        self.seen.append(dict(load=m, joints=jn[rest], off=~on[rest], deep=deep[rest], late=(lift | turn)[rest]))


def loads(c, w):
    out = []
    for i, x in enumerate(w): blow = f"wind to {'west' if x[1] < 0 else 'east' if x[1] > 0 else 'north' if x[2] < 0 else 'south'}" if (x[1:3] != 0).any() else ''; out.append((blow or ('crowd on a part' if i else 'weight and crowd'))+(', streets empty' if len(x) > 3 and x[3] == -1 and blow else ''))
    return out


def read(r):
    """what the last look at the gusts left behind"""
    c = r.c; name = loads(c, r.mix); ids = [p['id'] for p in c.pieces]; feet = np.unique(c.jb[c.isground[c.ja] & (c.jt == 2) & c.outer & ~c.isground[c.jb]]); ground = lambda j: c.isground[c.ja[j]] & ~c.isground[c.jb[j]]
    off, sunk, seats, late, where = set(), {}, set(), collections.Counter(), {}
    for s in r.seen:
        g = ground(s['joints']); j = s['joints']
        for x in j[s['off'] & g]: off.add(ids[c.pc[c.jb[x]]]); where.setdefault(ids[c.pc[c.jb[x]]], name[s['load']])
        for x in j[s['off'] & ~g]: seats.add(ids[c.pc[c.jb[x]]])
        for x, d in zip(j, s['deep']):
            i = ids[c.pc[c.jb[x]]]
            if d > DEEP and d > sunk.get(i, (0,))[0]: sunk[i] = (float(d), name[s['load']], bool(c.isground[c.ja[x]]), [round(float(v), 1) for v in c.jp[x]])
        if s['late'].any(): late[name[s['load']]] += int(s['late'].sum())
    fell = r.summary()['fell']; deep = sorted(((d, i, l, p) for i, (d, l, g, p) in sunk.items() if g), reverse=True); inner = sorted(((d, i, l, p) for i, (d, l, g, p) in sunk.items() if not g), reverse=True)
    say = 'NOT FINISHED' if getattr(r, 'stopped', False) else 'FELL' if fell else 'OPEN' if off or seats or late else 'KEEPS'
    return dict(say=say, fell=fell, of=r.summary()['of'], feet=len(np.unique(c.pc[feet])), off=sorted(off), seats=sorted(seats), sunk=deep, inner=inner, late=dict(late), loads=len(name), looked=r.looks, where=where)


def group(T, names):
    sel = json.loads(json.dumps(T.pick(names)))
    if not sel: return None
    d, _ = T.export(sel, names); c0 = T.City(json.loads(json.dumps(d)), log=lambda *a: None); T.touching(d, c0); T.feet_lost(d, c0, T.export.uncut); T.set_wind(d, c0); d = T.double(d, 1.); have = {q['id'] for q in sel}
    c = T.wind.put(T.City(d, log=lambda *a: None)); q = read(Look(c, log=lambda *a: None).go()); q['missing'] = len({o for x in sel for o in x['on'] if o != 'rock' and o not in have}); q['pieces'] = len(sel); return q


def line(names, q, commits):
    top = q['sunk'][:1] or q['inner'][:1]; return f"{q['say']:6s}| {names[:60]} | {commits} | feet {q['feet']} | off {len(q['off'])}{' + '+str(len(q['seats']))+' seats' if q['seats'] else ''} | {'deepest '+format(top[0][0]*1000, '.0f')+' mm '+('below the rock' if q['sunk'] else 'into a seat')+': '+top[0][1]+' at '+str(top[0][3])+', '+top[0][2] if top else 'none sunk'}{' | NOT AT REST in '+', '.join(list(q['late'])[:3]) if q['late'] else ''}{' | fell '+str(q['fell'])+' of '+str(q['of']) if q['fell'] else ''}{' | off: '+', '.join(q['off'][:4]) if q['off'] else ''}{' | '+str(q['missing'])+' pieces it leans on are not in the test' if q['missing'] else ''}"


def main():
    J = os.environ.get('JOIN_DIR'); A = os.path.abspath(os.environ.get('ALL') or (J or '.')+'/all'); os.environ.setdefault('COLLAPSE', TOOLS+'/collapse'); V = json.load(open(A+'/../versions.json')) if os.path.exists(A+'/../versions.json') else {}; out = os.environ.get('OUT')
    tester = subprocess.run(['git', 'log', '-1', '--format=%h', '--', TOOLS+'/collapse/core.py'], cwd=TOOLS, capture_output=True, text=True).stdout.strip(); drawn = os.environ.get('DRAWN') or V.get('commit') or '?'; asked = sys.argv[1:]; os.chdir(A); sys.path.insert(0, A); sys.argv = ['teststand.py']; import teststand as T
    rows = {}
    for g in asked:
        t = time.time(); q = group(T, g)
        if not q: print('NOTHING  |', g, flush=True); continue
        rows[g] = q; print(line(g, q, f'drawn {drawn}, core.py {tester}')+f' | {time.time()-t:.0f} s', flush=True)
        if out: json.dump(dict(drawn=drawn, tester=tester, version=V.get('id'), groups=rows), open(out, 'w'), indent=0)


def check():
    import test_slide as t
    def go(pieces, joints=(), wind=1.): d = dict(name='case', base=t.BASE, wind=wind, edge=80, pieces=json.loads(json.dumps(pieces)), joints=list(joints)); return read(Look(core.City(d, log=lambda *a: None), log=lambda *a: None).go())
    bad = 0
    def ask(what, got, want, more=''): nonlocal bad; bad += got != want; print('ok   ' if got == want else 'WRONG', what+':', got, '' if got == want else f'and it must be {want}', more)
    F = [t.flat()]; q = go(F+t.tower(12.)); ask('a heavy tower keeps its zero', (q['say'], len(q['off'])), ('KEEPS', 0))
    q = go(F+t.tower(5., 7.3, leg=3.)); ask('a light tower whose feet lift is open', (q['say'], len(q['off']) > 0), ('OPEN', True), f"{len(q['off'])} of {q['feet']} feet off, sunk {q['sunk'][:1]}")
    rng = np.random.default_rng(3); n = collections.Counter(); worst = None
    for i in range(60):
        P = list(F); w = rng.uniform(4, 9); xs = np.cumsum(rng.uniform(3, 8, 4)); hs = rng.uniform(2, 14, 4)      # a row of light rooms of unlike height on one deck: gusts lift some feet and set others down again
        for a, x in enumerate(xs):
            for z in (-3., 3.): P += [t.pad(f'pad{a}{z}', float(x), z, s=1.2, h=.6, g='r', weight=w), dict(id=f'leg{a}{z}', group='r', kind='column', mat='rc', foot=[float(x), .6, z], size=[.7, 3., .7], weight=w)]
        P += [dict(id='deck', group='r', kind='slab', foot=[float(xs.mean()), 3.6, 0], size=[float(xs[-1]-xs[0]+2), .6, 8.], live=0, weight=w)]+[dict(id=f'room{a}', group='r', kind='shell', foot=[float(x), 4.2, 0], size=[2.6, float(h), 6.], weight=float(rng.uniform(.5, 5)), live=0, gust=[float(rng.uniform(.5, 3))]*2) for a, (x, h) in enumerate(zip(xs, hs))]
        q = go(P); n[q['say'], bool(q['sunk'] or q['late'])] += 1
        if q['say'] == 'OPEN' and q['sunk'] and (worst is None or q['sunk'][0][0] > worst[1]['sunk'][0][0]): worst = (i, q)
    print('      60 random rows (what it says, sunk or not at rest):', dict(n)); ask('among them are zeros with feet below the rock, and it finds them', worst is not None, True, f"row {worst[0]}: 0 fell, {worst[1]['sunk'][0][0]*1000:.0f} mm, {worst[1]['sunk'][0][1]}, {worst[1]['sunk'][0][2]}" if worst else '')
    print(f'\n{bad} wrong'); return bool(bad)


if __name__ == '__main__': sys.exit(check() if sys.argv[1:] == ['check'] else main())
