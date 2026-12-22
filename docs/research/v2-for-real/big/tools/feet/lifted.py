"""Is a zero in the storm really a zero? Which feet does the tester leave off the ground, and does it leave any below the rock?

    python lifted.py GROUP [GROUP ...]      JOIN_DIR: a city with all/ in it, or ALL: the folder with teststand.py and pieces.json. A group is written as for teststand.py: d.lid*,d.black*
    python lifted.py file=FILE.json         a finished drawing by itself, {city, wx, wz}: the tester's input and the wind on each block. Needs no city and little memory
    python lifted.py check                  the cases it must get right.   FAST=1: with the quick tester. CORE=FOLDER: with another core.py, to hold an old verdict against a new one.   SAVE=FILE.json: the last group as one file, with its wind, for file=. With OUT each group under 5,000 pieces gets such a file beside it

WHY. Until 3168421b core.py's gusts() worked a gust out again 14 times at most, and a foot could only come back to the ground in the first 5. After that it stayed off even where the sum pressed it into the rock: nothing held it there, and the run
could still say that 0 fell. From 406a8f9e on feet touch, carry and slide, and the tester says itself whether a run is an answer (verdict, norest, sunk, skids). This reads the feet by its own sum and holds that against the tester's word.
WHAT. Each group is tested as teststand.py tests it, by the tester itself, to the end. Of its last look at the gusts this reads, for every load, which feet are off, how far the sum puts them below the rock (SUNK, more than DEEP), the same for seams that were open before the gust, and whether
its last pass still wanted to change a foot (NOT AT REST). It changes nothing in the tester.
    KEEPS   0 fell, the tester calls it a verdict, and no foot is below the rock or still changing. With a tester that has no verdict: only if no foot is off the ground at all
    OPEN    0 fell, but it is no answer, or not proved to be one
    DISAGREE  behind either: the tester's verdict on a zero and this check do not say the same
    FELL    there is no zero to keep
Seats are the same thing between two pieces: one that rests on another and lifts off it."""
import os; os.environ['VECLIB_MAXIMUM_THREADS'] = '1'      # before numpy is loaded: with more threads the tester's last digits, and now and then its answer, change from run to run. Set outright, whatever the shell says
import collections, json, re, subprocess, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); TOOLS = os.path.dirname(HERE); sys.dont_write_bytecode = True; sys.path[:0] = [TOOLS+'/collapse-fast', os.environ.get('CORE') or TOOLS+'/collapse']
if os.environ.get('FAST') == '1': import fastcore; core = fastcore.use()      # quicker, but only core.py itself decides
else: import core
DEEP = .002      # metres from which a foot below the rock is named
SUNK = .005      # and from which the sum is no answer, as in core.py


class Look(core.Run):
    seen = (); looks = 0

    def gusts(self): self.seen = []; self.looks += 1; return super().gusts()

    def _judge1(self, on, Q, Q0, mix, fl, pins):
        up = sys._getframe(1)
        if up.f_code.co_name == 'gusts': self._see(up.f_locals)
        return super()._judge1(on, Q, Q0, mix, fl, pins)

    def _see(self, f):
        """the state in which gusts() left its last pass for this load, before leaning was added"""
        c = self.c; jn, on, hinge, m = f['jn'], f['on'], f['hinge'], int(f['m']); k0 = self._stiff(jn, np.ones(len(jn), bool), hinge, *([f['grip']] if 'grip' in core.Run._stiff.__code__.co_varnames else []));      # from 4da7a57e on every foot has its own grip
        q = np.zeros((len(jn), 6)); P = core.P
        core.lib().joint_forces(core.C.c_long(len(jn)), P(f['ja']), P(f['jb']), P(k0), P(f['fr']), P(f['ra']), P(f['rb']), P(f['u']), P(q)); w = .02*self.W[c.jb[jn]]+.1; mine = f['mine'][f['jb']]
        rest = (f['foot'] if f['windy'][m] else f['foot'] | c.bearing[jn]) & (c.jt[jn] == 2) & mine
        if 'gap' in f: rest |= f['gap'][jn] & mine      # from 52602131 on a seam that weight alone has opened may close again in a gust
        lift = rest & on & (q[:, 0] < -w); turn = self._rocking(jn, q[:, 0], q[:, 4:], hinge, on & rest & ~lift).max(1) > 1; deep = np.where(rest & ~on & (q[:, 0] > 0), q[:, 0]/np.maximum(k0[:, 0], 1e-9), 0)
        slip = on & rest & c.loose[jn] & (np.hypot(q[:, 1], q[:, 2]) > 1.1*c.lim[jn, 3]*np.maximum(q[:, 0], 0)+w) if hasattr(c, 'loose') else np.zeros(len(jn), bool)      # a foot that still holds more sideways than its weight allows
        self.seen.append(dict(load=m, joints=jn[rest], off=~on[rest], deep=deep[rest], late=(lift | turn | slip)[rest], size=np.maximum(c.area[jn], 1e-9)[rest]))


def loads(c, w):
    out = []
    for i, x in enumerate(w): blow = f"wind to {'west' if x[1] < 0 else 'east' if x[1] > 0 else 'north' if x[2] < 0 else 'south'}" if (x[1:3] != 0).any() else ''; out.append((blow or ('crowd on a part' if i else 'weight and crowd'))+(', streets empty' if len(x) > 3 and x[3] == -1 and blow else ''))
    return out


def read(r):
    """what the last look at the gusts left behind"""
    c = r.c; name = loads(c, r.mix); ids = [p['id'] for p in c.pieces]; feet = np.unique(c.jb[c.isground[c.ja] & (c.jt == 2) & c.outer & ~c.isground[c.jb]]); ground = lambda j: c.isground[c.ja[j]] & ~c.isground[c.jb[j]]
    off, sunk, seats, late, where = set(), {}, set(), collections.Counter(), {}; part = {}; most = (0, 0, ''); every = np.zeros(len(ids)); np.add.at(every, c.pc[c.jb], c.area*(c.isground[c.ja] & (c.jt == 2) & r.on))
    for s in r.seen:
        g = ground(s['joints']); j = s['joints']; k = s['off'] & g; most = max(most, (int(k.sum()), int(g.sum()), name[s['load']])); a = np.zeros(len(ids)); np.add.at(a, c.pc[c.jb[j[k]]], s['size'][k])
        for p in np.flatnonzero(a): part[ids[p]] = max(part.get(ids[p], 0), min(1., float(a[p]/max(every[p], 1e-9))))
        for x in j[s['off'] & g]: off.add(ids[c.pc[c.jb[x]]]); where.setdefault(ids[c.pc[c.jb[x]]], name[s['load']])
        for x in j[s['off'] & ~g]: seats.add(ids[c.pc[c.jb[x]]])
        for x, d in zip(j, s['deep']):
            i = ids[c.pc[c.jb[x]]]
            if d > DEEP and d > sunk.get(i, (0,))[0]: sunk[i] = (float(d), name[s['load']], bool(c.isground[c.ja[x]]), [round(float(v), 1) for v in c.jp[x]])
        if s['late'].any(): late[name[s['load']]] += int(s['late'].sum())
    there = np.asarray(r.alive); x = np.flatnonzero((c.jt == 2) & c.outer & ~r.on & ~r.broke & there[c.jb] & (c.earth | there[c.ja]) & ~c.lean)      # seams that had already opened under weight alone: do the two press into each other when the wind blows?
    if len(x):
        a, b = c.ja[x], c.jb[x]; at = lambda u, k, arm: u[k, :3]+np.cross(u[k, 3:], arm)
        looked = {s['load']: s['joints'] for s in r.seen} if hasattr(r, '_open') else {}      # where the gust itself looked at such a seam, _see() has read it
        for m, w in enumerate(r.mix):
            u = np.einsum('c,cbk->bk', w, r.u); d = at(u, b, c.arm_b[x]); e = ~c.earth[x]; d[e] -= at(u, a[e], c.arm_a[x][e]); d = -np.einsum('jk,jk->j', d, c.jf[x, 0])
            for k in np.flatnonzero((d > DEEP) & ~np.isin(x, looked.get(m, ()))):
                i = ids[c.pc[b[k]]]
                if d[k] > sunk.get(i, (0,))[0]: sunk[i] = (float(d[k]), name[m], bool(c.isground[a[k]]), [round(float(v), 1) for v in c.jp[x[k]]])
    fell = r.summary()['fell']; deep = sorted(((d, i, l, p) for i, (d, l, g, p) in sunk.items() if g), reverse=True); inner = sorted(((d, i, l, p) for i, (d, l, g, p) in sunk.items() if not g), reverse=True)
    own = r.summary().get('verdict'); mine = not late and not any(x[0] > SUNK for x in deep+inner); say = 'NOT FINISHED' if getattr(r, 'stopped', False) else 'FELL' if fell else 'KEEPS' if (own and mine if own is not None else not (off or seats or late)) else 'OPEN'
    told = dict(verdict=own, repeatable=r.summary().get('repeatable'), norest={k: v[:3] for k, v in list(r.norest.items())[:5]}, sunk=len(r.sunk), skids=sorted({ids[c.pc[c.jb[x]]] for x in np.flatnonzero(np.asarray(r.skids).any(0))}) if len(r.skids) else []) if own is not None else None
    return dict(say=say, tester=told, disagree=own is not None and not getattr(r, 'stopped', False) and not fell and own != mine, fell=fell, of=r.summary()['of'], feet=len(np.unique(c.pc[feet])), off=sorted(off), seats=sorted(seats), sunk=deep, inner=inner, part=part, most=most, late=dict(late), loads=len(name), looked=r.looks, where=where)


WIND = os.environ.get('CITYWIND')      # the wind each piece gets in the whole city (collapse-fast/citywind.py file ...). Without it a group stands in the open, and single inner pieces may get less than in the city
blew = 'own wind'


sawn = None      # what fourcut.py did to the last group


def cut(T, names):
    """a group as teststand.py cuts it and hangs it on what is missing, with its wind: the pieces, the test's own form of them, the city"""
    sel = json.loads(json.dumps(T.pick(names)))
    if not sel: return None
    d, _ = T.export(sel, names)
    if os.environ.get('FOUR') == '1':      # beams and floors with a post over a gap in four blocks, see fourcut.py
        global sawn
        import fourcut; d, sawn = fourcut.cut(d, T.City, T.pins)
        if os.environ.get('MOVED'):      # and their cuts moved by this part of a block, see movedcore.py
            if 'PRIVATE, movedcore.py' not in open(core.__file__).read(): sys.exit('MOVED asks for a core.py made by movedcore.py: set CORE')
            sawn['moved'], sawn['refused'] = (lambda far: fourcut.move(d, T.City, T.pins, far, float(os.environ['MOVED']), set(far if os.environ.get('SETTLE') else ())))(fourcut.spans(d, T.City, sawn['spots']))
    c0 = T.City(json.loads(json.dumps(d)), log=lambda *a: None); T.touching(d, c0); T.feet_lost(d, c0, T.export.uncut); T.set_wind(d, c0)
    if WIND:
        global blew
        import citywind; blew = citywind.onto(d, c0, WIND, json.load(open('../versions.json'))['id'])
    d = T.double(d, 1.); return sel, d, T.wind.put(T.City(json.loads(json.dumps(d)), log=lambda *a: None))


def group(T, names):
    it = cut(T, names)
    if not it: return None
    sel, d, c = it; have = {q['id'] for q in sel}
    keep = os.environ.get('SAVE') or (os.path.join(os.path.dirname(os.path.abspath(os.environ['OUT'])), 'group-'+re.sub(r'\W+', '-', names)[:40]+'.json') if os.environ.get('OUT') and len(sel) < 5000 else '')
    if keep: json.dump(dict(city=d, wx=np.asarray(c.wx).tolist(), wz=np.asarray(c.wz).tolist()), open(keep, 'w'), default=lambda x: x.tolist())
    q = read(Look(c, log=lambda *a: None).go()); q['missing'] = len({o for x in sel for o in x['on'] if o != 'rock' and o not in have}); q['pieces'] = len(sel); return q


def line(names, q, commits):
    top = q['sunk'][:1] or q['inner'][:1]; return f"{q['say']:6s}{' DISAGREE' if q['disagree'] else ''}| {'verdict '+str(q['tester']['verdict'])+', norest '+(', '.join(q['tester']['norest']) or 'none')+', sunk '+str(q['tester']['sunk'])+', skids '+str(len(q['tester']['skids']))+(', NOT REPEATABLE' if q['tester']['repeatable'] is False else '') if q['tester'] else 'no verdict in this core.py'} | {names[:60]} | {commits} | feet {q['feet']} | off {len(q['off'])}{', of them '+str(sum(v > .99 for v in q['part'].values()))+' whole' if q['off'] else ''}{', at most '+str(q['most'][0])+' of '+str(q['most'][1])+' joints ('+q['most'][2]+')' if q['off'] else ''}{' + '+str(len(q['seats']))+' seats' if q['seats'] else ''} | {'deepest '+format(top[0][0]*1000, '.0f')+' mm '+('below the rock' if q['sunk'] else 'into a seat')+': '+top[0][1]+' at '+str(top[0][3])+', '+top[0][2] if top else 'none sunk'}{' | NOT AT REST in '+', '.join(list(q['late'])[:3]) if q['late'] else ''}{' | fell '+str(q['fell'])+' of '+str(q['of']) if q['fell'] else ''}{' | off: '+', '.join(f'{i} {q["part"][i]*100:.0f}%' for i in sorted(q['off'], key=lambda i: -q['part'][i])[:4]) if q['off'] else ''}{' | '+str(q['missing'])+' pieces it leans on are not in the test' if q['missing'] else ''}"


def tested(): return subprocess.run(['git', 'log', '-1', '--format=%h', '--', TOOLS+'/collapse/core.py'], cwd=TOOLS, capture_output=True, text=True).stdout.strip() if not os.environ.get('CORE') else os.path.basename(os.environ['CORE'])


def saved(path):
    """a group from a file that SAVE or OUT wrote"""
    d = json.load(open(path)); s = open(TOOLS+'/city/teststand.py').read(); a = s.index('class City('); space = dict(core=core, np=np); exec(s[a:s.index('CAVE=', a)], space); c = space['City'](d['city'], log=lambda *a: None)
    if np.shape(c.wx) != np.shape(d['wx']): raise SystemExit(f'{path} was cut into other blocks: this tester cannot take its wind')
    c.wx, c.wz = (np.asarray(d[k], float) for k in ('wx', 'wz')); return c


def alone(path): c = saved(path); q = read(Look(c, log=lambda *a: None).go()); q.update(missing=0, pieces=len(c.pieces)); return q


def main():
    files = [a[5:] for a in sys.argv[1:] if a.startswith('file=')]
    for p in files: t = time.time(); print(line(os.path.basename(p), alone(p), f"drawn {os.environ.get('DRAWN', '?')}, core.py {tested()}")+f' | {time.time()-t:.0f} s', flush=True)
    if files: return
    J = os.environ.get('JOIN_DIR'); A = os.path.abspath(os.environ.get('ALL') or (J or '.')+'/all'); os.environ.setdefault('COLLAPSE', os.environ.get('CORE') or TOOLS+'/collapse'); V = json.load(open(A+'/../versions.json')) if os.path.exists(A+'/../versions.json') else {}; out = os.environ.get('OUT')
    tester = tested(); drawn = os.environ.get('DRAWN') or V.get('commit') or '?'; asked = sys.argv[1:]; os.chdir(A); sys.path.insert(0, A); sys.argv = ['teststand.py']; import teststand as T
    rows = {}
    for g in asked:
        t = time.time(); q = group(T, g)
        if not q: print('NOTHING  |', g, flush=True); continue
        rows[g] = q; print(line(g, q, f'drawn {drawn}, core.py {tester}')+f' | {time.time()-t:.0f} s', flush=True)
        if out: json.dump(dict(drawn=drawn, tester=tester, version=V.get('id'), groups=rows), open(out, 'w'), indent=0)


def check():
    sys.path.insert(0, HERE); import test_slide as t      # collapse-fast has a slide.py of its own
    def go(pieces, joints=(), wind=1., tries=None):
        d = dict(name='case', base=t.BASE, wind=wind, edge=80, pieces=json.loads(json.dumps(pieces)), joints=list(joints)); r = Look(core.City(d, log=lambda *a: None), log=lambda *a: None); was = getattr(core, 'GUST_TRIES', None)
        if tries and was: core.GUST_TRIES = tries
        elif tries: r.tries = tries
        try: return read(r.go())
        finally:
            if was: core.GUST_TRIES = was
    bad = 0
    def ask(what, got, want, more=''): nonlocal bad; bad += got != want; print('ok   ' if got == want else 'WRONG', what+':', got, '' if got == want else f'and it must be {want}', more)
    F = [t.flat()]; q = go(F+t.tower(12.)); ask('a heavy tower keeps its zero', (q['say'], len(q['off'])), ('KEEPS', 0))
    q = go(F+t.tower(5., 8., leg=3.)); ask('a light tower whose feet lift: they are counted, and the zero is the tester\'s to call', (q['say'], len(q['off']) > 0), ('KEEPS', True), f"{len(q['off'])} of {q['feet']} feet off, sunk {q['sunk'][:1]}")
    rng = np.random.default_rng(3); n = collections.Counter(); again = []; worst = None; apart = 0; cut = [0, 0]
    for i in range(60):
        P = list(F); w = rng.uniform(4, 9); xs = np.cumsum(rng.uniform(3, 8, 4)); hs = rng.uniform(2, 14, 4)      # a row of light rooms of unlike height on one deck: gusts lift some feet and set others down again
        for a, x in enumerate(xs):
            for z in (-3., 3.): P += [t.pad(f'pad{a}{z}', float(x), z, s=1.2, h=.6, g='r', weight=w), dict(id=f'leg{a}{z}', group='r', kind='column', mat='rc', foot=[float(x), .6, z], size=[.7, 3., .7], weight=w)]
        P += [dict(id='deck', group='r', kind='slab', foot=[float(xs.mean()), 3.6, 0], size=[float(xs[-1]-xs[0]+2), .6, 8.], live=0, weight=w)]+[dict(id=f'room{a}', group='r', kind='shell', foot=[float(x), 4.2, 0], size=[2.6, float(h), 6.], weight=float(rng.uniform(.5, 5)), live=0, gust=[float(rng.uniform(.5, 3))]*2) for a, (x, h) in enumerate(zip(xs, hs))]
        if i in (7, 9): again.append(P)
        q = go(P, tries=2); cut[0] += bool(q['late'] or any(x[0] > SUNK for x in q['sunk']+q['inner'])); cut[1] += not q['tester']['verdict']; q = go(P); apart += q['disagree'] and q['tester']['verdict']; n[q['say'], bool(q['sunk'] or q['late'])] += 1
        if q['say'] == 'OPEN' and q['sunk'] and (worst is None or q['sunk'][0][0] > worst[1]['sunk'][0][0]): worst = (i, q)
    ask('a sum that is stopped too soon is found out', cut[0] > 0, True, f'{cut[0]} of 60 random rows, stopped after 2 passes; the tester finds {cut[1]}'); print('      60 random rows, to the end:', dict(n)); ask('to the end no zero among them has a foot below the rock', worst is None, True, 'with core.py up to 3168421b: 6 had, up to 7 mm'); ask('and no zero that the tester calls good is doubted here', apart, 0)      # the other way round is no fault: the tester is stricter about feet that slide, and one row changes its answer from run to run
    for i, P in zip((7, 9), again):      # with 52602131 row 7 fell in 9 runs of 12 and stood in 3, the same building every time
        z = collections.Counter(); [z.update([(s['fell'], s['verdict'], s.get('skids'))]) for s in (core.Run(core.City(json.loads(json.dumps(dict(name='row', base=t.BASE, wind=1., edge=80, pieces=P, joints=[]))), log=lambda *a: None), log=lambda *a: None).go().summary() for _ in range(12))]
        ask(f'row {i} twelve times: the same answer every time (fell, verdict, feet that slide)', len(z), 1, str(dict(z)))
    print(f'\n{bad} wrong'); return bool(bad)


if __name__ == '__main__': sys.exit(check() if sys.argv[1:] == ['check'] else main())
