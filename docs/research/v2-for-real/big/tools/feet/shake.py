"""Does a group that stands still stand when every weight in it is a thousandth off? A zero that a thousandth can turn over is a knife's edge, not an answer.

    python shake.py GROUP [GROUP ...]      JOIN_DIR: a joined city, or ALL: the folder with teststand.py and pieces.json. NAME=GROUP gives it a name for the table
    python shake.py file=FILE.json [...]   a group that lifted.py saved
    python shake.py check                  the cases it must get right
    python shake.py table FILE.json [...]  the table of what OUT=FILE.json has kept, hardest place first
CITYWIND=FILE: with the wind each piece gets in the whole city (collapse-fast/citywind.py makes the file; it must be of the same city). CORE=FOLDER: another core.py. FAST=1: fastcore.py, quicker; the line says so, and only core.py itself decides. FOUR=1: beams and floors that carry a post over a gap cut into four blocks or more, see fourcut.py. MOVED=.5 (with FOUR=1 and CORE= a copy made by movedcore.py): one run with the cuts of those beams and floors moved by half a block, written beside the group's result in OUT, which must be there already. RUNS=5, BY=.001. RUNS=0: one full storm as drawn and no shaking, enough for a part; the five are for the Red Door and its neighbours (owner, 22 December).

WHAT. One run as drawn, then five with the weight of every piece changed by about a thousandth, each piece by itself (normal spread: two in three by less, one in twenty by more than two), as the tester's maker does it, from fixed seeds 1 to 5: the same command gives the same five. Wind, crowd and strength stay. A run stands if nothing falls, the tester gives a verdict, calls the run repeatable, and no foot is left below the rock (lifted.py, KEEPS).
    stands 5 of 5    as drawn and in all five. "But close" beside it: its hardest place is over 90% of its limit
    stands, once     as drawn, not shaken (RUNS=0): says nothing about a knife's edge
    NOT ALONE        it does not stand as drawn, and pieces it rests on are not in the group: no test of an edge, take them in. It is not kept for the table
                     A group can also fall for want of what rests ON it and braces it, as two railway legs did without their cross streets: the line names what was left out
    OPEN             anything else, with what went wrong. After the first run that doesn't stand a group of more than 60 s a run is not tried further
WHAT COUNTS. A group counts as standing only after a pass with CITYWIND and FOUR=1, whatever a designer's own run said; the table marks which had them, and lists those that still wait.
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


def once(c, seed, by=BY):
    """one run; seed 0 is the city as drawn. Every run starts from the same weights"""
    if not hasattr(c, 'drawn_weight'): c.drawn_weight = c.dead.copy()
    c.dead = c.drawn_weight*(1+by*np.random.default_rng(seed).normal(size=len(c.pieces))[c.pc]) if seed else c.drawn_weight.copy()
    r = lifted.Look(c, log=lambda *a: None).go(); q = lifted.read(r); s = r.summary(); told = q['tester'] or {}
    return dict(seed=seed, stands=q['say'] == 'KEEPS' and s.get('repeatable') is not False, say=q['say'], fell=q['fell'], of=q['of'], verdict=told.get('verdict'), repeatable=s.get('repeatable'), hardest=round(float(s['hardest'])*100, 1), where=hard(r))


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


def counts(q): return q['say'].startswith('stands') and windy(q) and finely(q) and moved(q) in ('ok', 'none')      # stood with the wind of the whole city, the finer cut, and also with the cuts moved


def waits(q): return q['say'].startswith('stands') and not (windy(q) and finely(q) and moved(q) != '-')      # it stood, but a pass is still missing


def table(files):
    rows = {}
    for p in files: rows.update(json.load(open(p)))      # the later file wins
    return lines(rows)


def lines(rows):
    out = ["This table decides what stands, not a designer's own run. A group counts only if it stood here with the city's wind (Wind: city), with beams and floors under posts cut finer (Cut: fine), and again with their cuts moved by half a block (Moved: ok, or none to move).", "'old' is the old cut: its percentages can be too low. No percentage is settled: the road on legs reads 39 with the old cut, 71 with the finer one and 40 with its cuts moved. 'own' is the wind of the group standing alone. A number under Moved: so many blocks fell with the cuts moved; that is a question, not yet a proof. '-': not asked yet.", '']
    out += ['| Group                    | Worst | Stood  | Wind | Cut  | Moved  | Remark    |', '|--------------------------|------:|--------|------|------|--------|-----------|']
    top = lambda q: max(q['hardest'], (q.get('moved') or {}).get('hardest', 0) if moved(q) == 'ok' else 0)      # the higher of the two passes
    for k, q in sorted(rows.items(), key=lambda t: -top(t[1])): out.append(f"| {k[:24]:24s} | {format(top(q), '4.0f')+'%' if not q['runs'][0]['fell'] else ' fell'} | {q['say'].replace('stands, ', '').replace('stands ', '')[:6]:6s} | {'city' if windy(q) else 'own ':4s} | {'fine' if finely(q) else 'old ':4s} | {moved(q):6s} | {'but close' if close(dict(q, hardest=top(q))) else why(q).replace('as drawn: ', '')[:9]:9s} |")
    late = sorted(k for k, q in rows.items() if waits(q)); done = sum(map(counts, rows.values())); odd = sorted(k for k, q in rows.items() if q['say'].startswith('stands') and not waits(q) and not counts(q))
    out += ['', f"{done} of {len(rows)} groups count as standing, {len(late)} stood but still need a pass (city's wind, finer cut or cuts moved){': '+'; '.join(late) if late else ''}."]+([f"Stood as cut, but not with the cuts moved, look closer: {'; '.join(k+' ('+moved(rows[k])+', '+rows[k]['moved']['where']+')' for k in odd)}."] if odd else [])
    out += ['', 'Stands, but close: a place over 90% of its limit. Hardest places over 85%:']+[f"- {k}: {q['hardest']:.0f}%{', CLOSE' if close(q) else ''}, {q['runs'][0]['where']}" for k, q in sorted(rows.items(), key=lambda t: -t[1]['hardest']) if q['hardest'] > 85 and not q['runs'][0]['fell']]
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
            x = once(lifted.cut(T, g)[2], 0); w = lifted.sawn; m = rows[name]['moved'] = dict(by=float(os.environ['MOVED']), pieces=len(w['moved']), refused=w['refused'], **{k: x[k] for k in ('stands', 'say', 'fell', 'of', 'hardest', 'where')})
            print(f"MOVED {moved(rows[name]):8s}| {name[:40]} | {m['fell']} of {m['of']} fell | hardest {m['hardest']:.0f}% {m['where']} | cuts moved in {m['pieces']} pieces{', '+str(len(m['refused']))+' refused, a pin would clamp: '+' '.join(m['refused'][:4]) if m['refused'] else ''} | {tester} | {time.time()-t:.0f} s", flush=True); json.dump(rows, open(out, 'w'), indent=0); continue
        q = shake((lambda: lifted.saved(f)) if f else (lambda: lifted.cut(T, g)[2])); sel = [] if f else T.pick(g); have = {x['id'] for x in sel}; braced = sorted({x['g'] for x in T.PC if x['id'] not in have and have & {*x['on'], *(x['fix'] if isinstance(x.get('fix'), list) else [])}}) if sel else []; q.update(four=lifted.sawn if not f else None, leftOut=braced, missing=len({o for x in sel for o in x['on'] if o != 'rock' and o not in have}), group=g, tester=tester, wind='city' if lifted.WIND and not f else 'own', drawn=os.environ.get('DRAWN') or V.get('commit', '?'), city=V.get('id', '?'))
        if q['missing'] and not q['runs'][0]['stands']: q['say'] = 'NOT ALONE'
        else: rows[name] = q
        print(f"{q['say']:14s}| {name[:40]} | {q['of']} blocks | hardest {q['hardest']:.0f}% {q['runs'][0]['where']} | {why(q) or 'all stand'+(', but close' if close(q) else '')+(', a pass is still missing: does not count yet' if waits(q) else '')}{', '+str(q['missing'])+' supports not in it, taken as firm' if q['missing'] else ''}{', left out though they rest on it and may brace it: '+' '.join(q['leftOut'][:6]) if q['leftOut'] and not q['say'].startswith('stands') else ''} | {tester} | {time.time()-t:.0f} s"+(f' | {lifted.blew}' if lifted.WIND and not f else '')+(' | '+__import__('fourcut').line(lifted.sawn) if lifted.sawn and not f else ''), flush=True)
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
    q = lambda say, wind, four=None: dict(say=say, hardest=50., of=9, runs=[dict(fell=0, stands=True, where='')], drawn='x', city='x', tester='x', four=four, **(dict(wind=wind) if wind else {})); F = dict(cut=[])
    M = lambda n, p=3: dict(pieces=p, refused=[], stands=not n, fell=n, where='a'); g = lambda m: dict(q('stands, once', 'city', F), moved=m); ask('cuts moved: standing counts, nothing to move counts, a fall does not, not asked waits', [(moved(x), counts(x), waits(x)) for x in map(g, (M(0), M(0, 0), M(68), None))], [('ok', True, False), ('none', True, False), ('68', False, False), ('-', False, True)])
    ask('what stood without the city\'s wind or with the old cut waits, also if it does not say', [waits(dict(q('stands 5 of 5', *w), moved=M(0))) for w in ((None,), ('own', F), ('city',), ('city', F))], [True, True, True, False])
    t_ = lines({'old': q('stands 5 of 5', 'city'), 'new': g(M(0))}); ask('and the table says it, in its first line too', (t_.startswith('This table decides'), '1 of 2 groups count as standing' in t_, 'cuts moved): old.' in t_, {len(l) for l in t_.split('\n') if l.startswith('|')}), (True, True, True, {80}))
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
