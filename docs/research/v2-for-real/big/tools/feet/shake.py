"""Does a group that stands still stand when every weight in it is a thousandth off? A zero that a thousandth can turn over is a knife's edge, not an answer.

    python shake.py GROUP [GROUP ...]      JOIN_DIR: a joined city, or ALL: the folder with teststand.py and pieces.json. NAME=GROUP gives it a name for the table
    python shake.py file=FILE.json [...]   a group that lifted.py saved
    python shake.py check                  the cases it must get right
    python shake.py table FILE.json [...]  the table of what OUT=FILE.json has kept, hardest place first
CITYWIND=FILE: with the wind each piece gets in the whole city (collapse-fast/citywind.py makes the file; it must be of the same city). CORE=FOLDER: another core.py. FAST=1: fastcore.py, quicker; the line says so, and only core.py itself decides. FOUR=1: beams and floors that carry a post over a gap cut into four blocks or more, see fourcut.py. MOVED=.5 (with FOUR=1 and CORE= a copy made by movedcore.py): one run with the cuts of those beams and floors moved by half a block, written beside the group's result in OUT, which must be there already. SETTLE=1 with it: only if something fell there, once more with whole ends and cuts of 3 m or less in the beams and floors under what fell. RUNS=5, BY=.001. RUNS=0: one full storm as drawn and no shaking, enough for a part; the five are for the Red Door and its neighbours (owner, 22 December).

WHAT. One run as drawn, then five with the weight of every piece changed by about a thousandth, each piece by itself (normal spread: two in three by less, one in twenty by more than two), as the tester's maker does it, from fixed seeds 1 to 5: the same command gives the same five. Wind, crowd and strength stay. A run stands if nothing falls, the tester gives a verdict, calls the run repeatable, and no foot is left below the rock (lifted.py, KEEPS).
    stands 5 of 5    as drawn and in all five. "But close" beside it: its hardest place is over 90% of its limit
    stands, once     as drawn, not shaken (RUNS=0): says nothing about a knife's edge
    NOT ALONE        it does not stand as drawn, and pieces it rests on are not in the group: no test of an edge, take them in. It is not kept for the table
                     A group can also fall for want of what rests ON it and braces it, as two railway legs did without their cross streets: the line names what was left out
    OPEN             anything else, with what went wrong. After the first run that doesn't stand a group of more than 60 s a run is not tried further
WHAT OPENS (the owner, 22 December, DECISIONS.md, "The city goes faster"). A group opens once nothing falls in one full storm, with CITYWIND and FOUR=1, whatever a designer's own run said.
What falls only with moved cuts, or is worked over 85%, goes on the list "look closer" and stops nobody. Two exceptions. Bridges with a hall, a house or a street on them must stand with moved cuts too.
The Red Door and its neighbours keep the strict test: five times shaken, moved cuts, nothing over 85%. The table marks which passes are still old, and lists those that still wait.
HARDEST (Worst in the table) is the hardest worked place of the run as drawn, in percent of its limit."""
import os; os.environ['VECLIB_MAXIMUM_THREADS'] = '1'      # before numpy is loaded, see lifted.py
import json, re, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True; sys.path.insert(0, HERE)
import numpy as np, lifted
RUNS, BY = int(os.environ.get('RUNS', 5)), float(os.environ.get('BY', .001))


def hard(r):
    """the hardest worked place: which piece, against what, and how it is worked"""
    c, f = r.c, r.view; k = max(('use', 'cut', 'tip', 'sway'), key=lambda k: f[k].max(initial=0)); i = int(np.argmax(f[k])) if len(f[k]) else 0; n = lambda b: c.pieces[c.pc[b]]['id']; w = lambda key: lifted.core.WHY.get(int(f[key][i]), '?') if key in f else '?'
    return f"{n(c.jb[i])} on {n(c.ja[i])}: {w('why')}" if k == 'use' else f"{n(i)}: {w('cutwhy') if k == 'cut' else k}"


def weak(r, over=.85):
    """every piece with a place over 85% of its limit, hardest first: the list of what is still weak"""
    c, f = r.c, r.view; out = {}; w = lambda key, i: lifted.core.WHY.get(int(f[key][i]), '?') if key in f else '?'
    for k in ('use', 'cut', 'tip', 'sway'):
        for i in np.flatnonzero(f[k] > over):
            n = c.pieces[c.pc[c.jb[i] if k == 'use' else i]]['id']; v = float(f[k][i])
            if v > out.get(n, (0,))[0]: out[n] = (v, w('why', i) if k == 'use' else w('cutwhy', i) if k == 'cut' else k)
    return [[n, round(100*v), t] for n, (v, t) in sorted(out.items(), key=lambda x: -x[1][0])[:40]]


def once(c, seed, by=BY):
    """one run; seed 0 is the city as drawn. Every run starts from the same weights"""
    if not hasattr(c, 'drawn_weight'): c.drawn_weight = c.dead.copy()
    c.dead = c.drawn_weight*(1+by*np.random.default_rng(seed).normal(size=len(c.pieces))[c.pc]) if seed else c.drawn_weight.copy()
    r = lifted.Look(c, log=lambda *a: None).go(); q = lifted.read(r); s = r.summary(); told = q['tester'] or {}
    return dict(seed=seed, stands=q['say'] == 'KEEPS' and s.get('repeatable') is not False, say=q['say'], fell=q['fell'], of=q['of'], verdict=told.get('verdict'), repeatable=s.get('repeatable'), hardest=round(float(s['hardest'])*100, 1), where=hard(r), weak=weak(r), down=sorted({c.pieces[i]['id'] for i in c.pc[~np.asarray(r.alive, bool) & ~c.isground]}))


def shake(fresh, runs=RUNS, by=BY, patience=60.):
    """fresh(): the city, cut anew for each run, so that no run leaves anything to the next"""
    rows = []
    for k in range(runs+1):
        t = time.time(); rows.append(once(fresh(), k, by)); rows[-1]['s'] = round(time.time()-t, 1)
        if not rows[-1]['stands'] and (k == 0 or rows[-1]['s'] > patience): break
    n = sum(q['stands'] for q in rows[1:]); ok = rows[0]['stands'] and n == runs
    return dict(say=(f'stands {runs} of {runs}' if runs else 'stands, once') if ok else 'OPEN', stood=n, tried=len(rows)-1, asked=runs, hardest=rows[0]['hardest'], of=rows[0]['of'], runs=rows)


def why(q):
    f = lambda x: f"{x['fell']} fell" if x['fell'] else 'no verdict' if not x['verdict'] else 'not repeatable' if x['repeatable'] is False else x['say']
    return '' if q['say'].startswith('stands') else ('as drawn: ' if not q['runs'][0]['stands'] else f"{q['stood']} of {q['tried']}: ")+', '.join(dict.fromkeys(f(x) for x in q['runs'] if not x['stands']))


CLOSE = 90      # percent of its limit from which a place that stands is called close


def close(q): return q['say'].startswith('stands') and q['hardest'] > CLOSE


def windy(q): return q.get('wind') == 'city'      # rows from before 22 December, 10:49 don't say it: they had the group's own wind


def finely(q): return bool(q.get('four'))      # beams and floors under a post in four blocks or more, fourcut.py


def moved(q):
    """how it stood with the cuts moved: ok, none (no such beam or floor), how many fell, clamp (moved cuts would turn the pins of every one into clamps, so no result), or - for not asked yet"""
    m = q.get('moved'); return '-' if m is None else 'none' if not m['pieces'] and not m['refused'] else 'clamp' if not m['pieces'] else 'ok' if m['stands'] else str(m['fell']) if m['fell'] else 'open'


STRICT = ('Red Door block', 'Red Door walls')      # the Red Door and its neighbours


def laden(sel):
    """the bridges of a group that carry a hall, a house or a street: a truss, bridge or arch with a wall or a house on it, and the cross streets, which are trusses themselves"""
    I = {x['id']: x for x in sel}; span = ('truss', 'bridge', 'arch')
    return sorted({x['g'] for x in sel if x['kind'] in span and x['g'].startswith(('cross ', 'low '))}|{I[o]['g'] for x in sel if x['kind'] in ('wall', 'shell') for o in x['on'] if o in I and I[o]['kind'] in span})


def old(q): return ', '.join(w for w, ok in (('wind', windy(q)), ('cut', finely(q))) if not ok)      # what a pass still had the old way


def strict(q): return q['say'].startswith('stands') and not old(q) and moved(q) in ('ok', 'none')      # the stricter rule: it stood with the cuts moved too


def opens(k, q):
    """yes, no, or - for a pass that is still missing"""
    if q['say'].startswith('stands') is False: return 'no'
    if old(q): return '-'
    m = moved(q)
    if k in STRICT or q.get('bridges'):
        if m == '-': return '-'
        if m not in ('ok', 'none'): return 'no'
    if k in STRICT: return 'no' if top(q) > 85 else 'yes' if q['asked'] >= 5 else '-'
    return 'yes'


def top(q): return max(q['hardest'], (q.get('moved') or {}).get('hardest', 0) if moved(q) == 'ok' else 0)      # the higher of the two passes


def settled(q):
    """what became of a fall with moved cuts once the beams under it were cut finely between whole ends"""
    s = q.get('settled'); return '' if not s else ', but nothing falls in the settled cut: the coarse cut did it' if s['stands'] else f", and {s['fell']} still fall in the settled cut: a fault, {s['where']}"


def look(q):
    """why somebody should look closer"""
    if not q['say'].startswith('stands'): return ''
    m = moved(q) not in ('ok', 'none', '-'); p = top(q) > 85; return 'both' if m and p else 'moved' if m else 'over 85%' if p else ''


def table(files):
    rows = {}
    for p in files: rows.update(json.load(open(p)))      # the later file wins
    return lines(rows)


def lines(rows):
    O = {k: opens(k, q) for k, q in rows.items()}; n = len(rows); by = lambda v: [k for k in rows if O[k] == v]
    out = [f"{len(by('yes'))} of {n} groups open: nothing falls in one full storm (the owner's rule). By the stricter rule, with the cuts moved too, {sum(map(strict, rows.values()))} of {n} stand. This table decides, not a designer's own run.",
           "Opens: '-' is a pass still missing, 'no' that something falls. Bridges with a hall, a house or a street on them (*) need the pass with moved cuts too; the Red Door and its neighbours (**) also five shaken ones and nothing over 85%.",
           "Look closer: falls only with moved cuts, or worked over 85%. It stops nobody but those two. Moved: ok, none to move, how many blocks fell, clamp (no result), - (not asked). A fall there is a question, not yet a proof.",
           "Still old: had only its own wind, or the old cut. Its percentage can be too low. No percentage is settled: the road on legs reads 39 with the old cut, 71 with the finer one and 40 with its cuts moved.", '',
           '| Group                    | Opens | Look closer | Worst | Moved  | Still old |', '|--------------------------|-------|-------------|------:|--------|-----------|']
    S = sorted(rows.items(), key=lambda t: -top(t[1]))
    for k, q in S: out.append(f"| {(k[:22]+(' **' if k in STRICT else ' *' if q.get('bridges') else ''))[:24]:24s} | {O[k]:5s} | {look(q):11s} | {format(top(q), '4.0f')+'%' if not q['runs'][0]['fell'] else ' fell'} | {moved(q):6s} | {old(q):9s} |")
    f = lambda w: ', '.join(f'{i} {p}% {t}' for i, p, t in w[:8])+(f' and {len(w)-8} more' if len(w) > 8 else '')
    if by('no'): out += ['', "Doesn't open:"]+[f"- {k}: "+(why(q) if not q['say'].startswith('stands') else f"stands as cut, but with the cuts moved: {moved(q)}, {q['moved']['where']}{settled(q)}" if moved(q) not in ('ok', 'none') else f"{top(q):.0f}%, over the 85% it must keep, {q['runs'][0]['where']}") for k, q in S if O[k] == 'no']
    if any(look(q) for _, q in S): out += ['', 'Look closer:']+[f"- {k}: "+'; '.join(x for x in (f"{moved(q)} with the cuts moved, {q['moved']['where']}{settled(q)}" if look(q) in ('moved', 'both') else '', (f(q['runs'][0].get('weak') or []) or f"{q['hardest']:.0f}% {q['runs'][0]['where']}") if q['hardest'] > 85 else f"{top(q):.0f}% with the cuts moved, {q['moved']['where']}" if top(q) > 85 else '') if x) for k, q in S if look(q)]
    for w in sorted({f"Drawn at {q['drawn']}, city {q['city']}, tester {q['tester']}, wind {'as in the whole city' if q.get('wind') == 'city' else 'of the group alone'}, beams under posts {'in four blocks or more' if q.get('four') else 'as the tester cuts them'}" for q in rows.values()}): out.append('' if not w else '\n'+w)
    return '\n'.join(out)


def main(asked):
    if asked[:1] == ['table']: return print(table(asked[1:]))
    J = os.environ.get('JOIN_DIR'); A = os.path.abspath(os.environ.get('ALL') or (J or '.')+'/all'); v = A+'/../versions.json'; V = json.load(open(v)) if os.path.exists(v) else {}; out = os.environ.get('OUT'); rows = json.load(open(out)) if out and os.path.exists(out) else {}; T = None
    tester = ('fastcore.py' if os.environ.get('FAST') == '1' else 'core.py')+' '+lifted.tested(); out = out and os.path.abspath(out); files = [os.path.abspath(a[5:]) if a.startswith('file=') else None for a in asked]
    if not all(files): os.environ.setdefault('COLLAPSE', os.environ.get('CORE') or lifted.TOOLS+'/collapse'); os.chdir(A); sys.path.insert(0, A); sys.argv = ['teststand.py']; import teststand as T
    for a, f in zip(asked, files):
        name, g = (os.path.basename(f), None) if f else a.split('=', 1) if '=' in a else (a, a); t = time.time()
        if not f and not T.pick(g): print('NOTHING |', name, flush=True); continue
        if os.environ.get('MOVED'):
            if name not in rows: print('NO RESULT |', name, '| no pass as cut yet, so nothing to hold the moved cuts against', flush=True); continue
            key = 'settled' if os.environ.get('SETTLE') else 'moved'
            if key == 'settled':
                was = rows[name].get('moved') or {}; down = set(was.get('down', ())); under = sorted({a for a, b, _ in (rows[name].get('four') or {}).get('spots', ()) if a in down or b in down})
                if not was.get('fell') or not rows[name]['say'].startswith('stands'): continue      # it falls as cut already: nothing to settle
                if not 0 < len(under) <= 40: print(f"SETTLED | {name} | not asked: {len(under)} beams and floors under what fell, this pass is for 1 to 40", flush=True); continue
                os.environ['SETTLE'] = '|'.join(under)
            x = once(lifted.cut(T, g)[2], 0); w = lifted.sawn; m = rows[name][key] = dict(by=float(os.environ['MOVED']), pieces=len(w['moved']), refused=w['refused'], **{k: x[k] for k in ('stands', 'say', 'fell', 'of', 'hardest', 'where', 'weak', 'down')}); m.update(settled=len(under)) if key == 'settled' else None; os.environ.get('SETTLE') and os.environ.update(SETTLE='1')
            print(f"{key.upper()} {moved(rows[name]) if key == 'moved' else 'ok' if m['stands'] else m['fell'] or 'open'!s:8s}| {name[:40]} | {m['fell']} of {m['of']} fell | hardest {m['hardest']:.0f}% {m['where']} | cuts moved in {m['pieces']} pieces{', '+str(len(m['refused']))+' refused, a pin would clamp: '+' '.join(m['refused'][:4]) if m['refused'] else ''} | {tester} | {time.time()-t:.0f} s", flush=True); json.dump(rows, open(out, 'w'), indent=0); continue
        q = shake((lambda: lifted.saved(f)) if f else (lambda: lifted.cut(T, g)[2])); sel = [] if f else T.pick(g); have = {x['id'] for x in sel}; braced = sorted({x['g'] for x in T.PC if x['id'] not in have and have & {*x['on'], *(x['fix'] if isinstance(x.get('fix'), list) else [])}}) if sel else []; q.update(four=lifted.sawn if not f else None, bridges=laden(sel), leftOut=braced, missing=len({o for x in sel for o in x['on'] if o != 'rock' and o not in have}), group=g, tester=tester, wind='city' if lifted.WIND and not f else 'own', drawn=os.environ.get('DRAWN') or V.get('commit', '?'), city=V.get('id', '?'))
        if q['missing'] and not q['runs'][0]['stands']: q['say'] = 'NOT ALONE'
        else: rows[name] = q
        print(f"{q['say']:14s}| {name[:40]} | {q['of']} blocks | hardest {q['hardest']:.0f}% {q['runs'][0]['where']} | {why(q) or 'all stand'+(', but close' if close(q) else '')+(', but with an old pass: does not open yet' if old(q) else '')}{', '+str(q['missing'])+' supports not in it, taken as firm' if q['missing'] else ''}{', left out though they rest on it and may brace it: '+' '.join(q['leftOut'][:6]) if q['leftOut'] and not q['say'].startswith('stands') else ''} | {tester} | {time.time()-t:.0f} s"+(f' | {lifted.blew}' if lifted.WIND and not f else '')+(' | '+__import__('fourcut').line(lifted.sawn) if lifted.sawn and not f else ''), flush=True)
        if out: json.dump(rows, open(out, 'w'), indent=0)


def check():
    sys.path.insert(0, HERE); import test_slide as t      # lifted.py has put collapse-fast in front, which has a slide.py of its own
    bad = 0
    def ask(what, got, want, more=''): nonlocal bad; bad += got != want; print('ok   ' if got == want else 'WRONG', what+':', got, '' if got == want else f'and it must be {want}', more)
    def case(pieces): return lambda: lifted.core.City(dict(name='case', base=t.BASE, wind=1., edge=80, pieces=json.loads(json.dumps(pieces)), joints=[]), log=lambda *a: None)
    good = case([t.flat()]+t.tower(12.)); q = shake(good); ask('a heavy tower stands every time', q['say'], 'stands 5 of 5', f"hardest {q['hardest']:.0f}%")
    c = good(); w = c.dead.copy(); once(c, 1); a = c.dead/w-1; body = ~c.isground; ask('its weights were really moved, each piece by its own share, by about a thousandth', (bool(3e-4 < np.std(a[np.unique(c.pc, return_index=True)[1]]) < 2e-3), len(np.unique(a[body].round(12))) > 1), (True, True)); once(c, 0); ask('   and are back as drawn afterwards', bool(np.array_equal(c.dead, w)), True)
    one = shake(good, runs=0); ask('one pass alone says so, and counts no shaking', (one['say'], one['tried'], len(one['runs'])), ('stands, once', 0, 1))
    ask('the same seeds give the same runs', [x['fell'] for x in shake(good)['runs']], [x['fell'] for x in q['runs']])
    P = row(t, 7); q = shake(case(P), runs=25); one = shake(case(P), runs=0); ask('one pass of row 7 says no more than its run as drawn', one['say'], 'stands, once' if q['runs'][0]['stands'] else 'OPEN')
    ask('row 7, the knife\'s edge of 22 December, never passes', q['say'], 'OPEN', why(q)); seen = [once(case(P)(), k)['stands'] for k in range(1, 26)]; print('      shaken on its own, 25 times, it stands', sum(seen), 'times')
    s = iter([True, True, False, True, True, True]); keep = globals()['once']
    try: globals()['once'] = lambda c, k, by: dict(seed=k, stands=next(s), say='FELL', fell=3, of=9, verdict=True, repeatable=True, hardest=50., where=''); q = shake(lambda: None)
    finally: globals()['once'] = keep
    ask('one fall in five is OPEN, not good enough', (q['say'], q['stood'], why(q)), ('OPEN', 4, '4 of 5: 3 fell'))
    q = lambda say, h: dict(say=say, hardest=h); ask('stands, but close: over 90% and standing', [close(q('stands 5 of 5', 90.1)), close(q('stands 5 of 5', 90.)), close(q('OPEN', 99.))], [True, False, False])
    F = dict(cut=[]); M = lambda n, p=3: dict(pieces=p, refused=[], stands=not n, fell=n, where='a', hardest=50.)
    q = lambda say='stands, once', wind='city', four=F, m=None, h=50., asked=0, **k: dict(say=say, hardest=h, of=9, asked=asked, stood=0, tried=0, runs=[dict(fell=0 if say[0] == 's' else 3, stands=say[0] == 's', verdict=True, repeatable=True, say='', where='b')], drawn='x', city='x', tester='x', wind=wind, four=four, moved=m, **k)
    ask('one full storm opens a group, also at 99% and also if it falls with moved cuts', [opens('a', x) for x in (q(), q(h=99.), q(m=M(68)))], ['yes']*3)
    ask('   not with its own wind or the old cut, and never if something falls', [opens('a', x) for x in (q(wind='own'), q(wind=None), q(four=None), q('OPEN'))], ['-', '-', '-', 'no'])
    ask('a bridge with a hall on it needs the moved pass', [opens('a', q(m=m, bridges=['b'])) for m in (None, M(0), M(68))], ['-', 'yes', 'no'])
    ask('the Red Door needs all: five shaken, moved, not over 85%', [opens(STRICT[0], x) for x in (q(m=M(0)), q(m=M(0), asked=5), q(asked=5), q(m=M(0), asked=5, h=86.), q(m=M(2), asked=5))], ['-', 'yes', '-', 'no', 'no'])
    ask('look closer', [look(x) for x in (q(), q(h=86.), q(m=M(68)), q(m=M(68), h=86.), q('OPEN'))], ['', 'over 85%', 'moved', 'both', ''])
    ask('which bridges carry something', laden([dict(id='t', g='arch to gauge', kind='truss', on=[]), dict(id='w', g='hall', kind='wall', on=['t']), dict(id='u', g='road E', kind='truss', on=[]), dict(id='x', g='cross E.1', kind='truss', on=[])]), ['arch to gauge', 'cross E.1'])
    t_ = lines({'a': q(m=M(68)), 'b': q(wind='own'), 'c': q(m=M(0), bridges=['b']), 'd': q('OPEN')}); ask('the first line has both numbers, and the table fits', (t_.startswith('2 of 4 groups open'), 'cuts moved too, 1 of 4 stand' in t_, max(len(l) for l in t_.split('\n') if l.startswith('|')) <= 80), (True, True, True))
    print(f'\n{bad} wrong'); return bool(bad)


def row(t, want):
    """row number `want` of the sixty random rows of lifted.py"""
    rng = np.random.default_rng(3)
    for i in range(want+1):
        P = [t.flat()]; w = rng.uniform(4, 9); xs = np.cumsum(rng.uniform(3, 8, 4)); hs = rng.uniform(2, 14, 4)
        for a, x in enumerate(xs):
            for z in (-3., 3.): P += [t.pad(f'pad{a}{z}', float(x), z, s=1.2, h=.6, g='r', weight=w), dict(id=f'leg{a}{z}', group='r', kind='column', mat='rc', foot=[float(x), .6, z], size=[.7, 3., .7], weight=w)]
        P += [dict(id='deck', group='r', kind='slab', foot=[float(xs.mean()), 3.6, 0], size=[float(xs[-1]-xs[0]+2), .6, 8.], live=0, weight=w)]+[dict(id=f'room{a}', group='r', kind='shell', foot=[float(x), 4.2, 0], size=[2.6, float(h), 6.], weight=float(rng.uniform(.5, 5)), live=0, gust=[float(rng.uniform(.5, 3))]*2) for a, (x, h) in enumerate(zip(xs, hs))]
    return P


if __name__ == '__main__': sys.exit(check() if sys.argv[1:] == ['check'] else main(sys.argv[1:]))
