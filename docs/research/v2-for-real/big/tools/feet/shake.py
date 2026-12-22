"""Does a group that stands still stand when every weight in it is a thousandth off? A zero that a thousandth can turn over is a knife's edge, not an answer.

    python shake.py GROUP [GROUP ...]      JOIN_DIR: a joined city, or ALL: the folder with teststand.py and pieces.json. NAME=GROUP gives it a name for the table
    python shake.py file=FILE.json [...]   a group that lifted.py saved
    python shake.py check                  the cases it must get right
    python shake.py table FILE.json [...]  the table of what OUT=FILE.json has kept, hardest place first
CITYWIND=FILE: with the wind each piece gets in the whole city (collapse-fast/citywind.py makes the file; it must be of the same city). CORE=FOLDER: another core.py. FAST=1: fastcore.py, quicker; the line says so, and only core.py itself decides. FOUR=1 (with CORE= a copy made by movedcore.py): beams, floors and bridges that carry something over a gap cut finer, spans at 3 m, no cut under a bearing, see fourcut.py. MOVED=.5 with it: one run with the cuts moved by half a block in those of them that are bridges or longer than 6 m, written beside the group's result in OUT, which must be there already. SETTLE=1 with it: once more with whole ends and cuts of 3 m or less, in all of them. Asked only for groups with a bridge that carries something, and where something fell with moved cuts. RUNS=5, BY=.001. RUNS=0: one full storm as drawn and no shaking, enough for a part; the five are for the Red Door and its neighbours (owner, 22 December).

WHAT. One run as drawn, then five with the weight of every piece changed by about a thousandth, each piece by itself (normal spread: two in three by less, one in twenty by more than two), as the tester's maker does it, from fixed seeds 1 to 5: the same command gives the same five. Wind, crowd and strength stay. A run stands if nothing falls, the tester gives a verdict, calls the run repeatable, and no foot is left below the rock (lifted.py, KEEPS).
    stands 5 of 5    as drawn and in all five. "But close" beside it: its hardest place is over 90% of its limit
    stands, once     as drawn, not shaken (RUNS=0): says nothing about a knife's edge
    NOT ALONE        it does not stand as drawn, and pieces it rests on are not in the group: no test of an edge, take them in. It is not kept for the table
                     A group can also fall for want of what rests ON it and braces it, as two railway legs did without their cross streets: the line names what was left out
    OPEN             anything else, with what went wrong. After the first run that doesn't stand a group of more than 60 s a run is not tried further
WHAT OPENS (the owner, 22 December, DECISIONS.md, "The city goes faster"). A group opens once nothing falls in one full storm, with CITYWIND and FOUR=1, whatever a designer's own run said.
What falls only with moved cuts, or is worked over 85%, goes on the list "look closer" and stops nobody. Two exceptions. A bridge with a hall, a house or a street on it (the coordinator, 22 December) opens if nothing falls
as cut, and in the settled pass, at 3 m or finer, no bridge falls, nothing on one, nothing he walks on, lives in or passes beneath. Any other piece that falls there really falls: it is listed as to be mended.
What falls only in the coarse moved pass is weak but allowed. A settled pass that was not asked counts as fallen.
The Red Door and its neighbours keep the strict test: five times shaken, moved cuts, nothing falls in any pass, nothing over 85%. The table marks which passes are still old, and lists those that still wait.
HARDEST (Worst in the table) is the hardest worked place of the run as drawn, in percent of its limit."""
import os; os.environ['VECLIB_MAXIMUM_THREADS'] = '1'      # before numpy is loaded, see lifted.py
import json, math, re, sys, time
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
            if v > out.get(n, (0,))[0]: out[n] = (v, [round(float(x)) for x in c.pos[c.jb[i] if k == 'use' else i]], w('why', i) if k == 'use' else w('cutwhy', i) if k == 'cut' else k)
    return [[n, round(100*v), t, at] for n, (v, at, t) in sorted(out.items(), key=lambda x: -x[1][0])[:40]]


def fallen(r):
    """what fell, and where the first eight of them were"""
    c = r.c; at = {}; [at.setdefault(c.pieces[c.pc[b]]['id'], [round(float(x)) for x in c.pos[b]]) for b in np.flatnonzero(~np.asarray(r.alive, bool) & ~c.isground)]
    return dict(down=sorted(at), at=dict(sorted(at.items())[:8]))


def once(c, seed, by=BY):
    """one run; seed 0 is the city as drawn. Every run starts from the same weights"""
    if not hasattr(c, 'drawn_weight'): c.drawn_weight = c.dead.copy()
    c.dead = c.drawn_weight*(1+by*np.random.default_rng(seed).normal(size=len(c.pieces))[c.pc]) if seed else c.drawn_weight.copy()
    r = lifted.Look(c, log=lambda *a: None).go(); q = lifted.read(r); s = r.summary(); told = q['tester'] or {}
    return dict(seed=seed, stands=q['say'] == 'KEEPS' and s.get('repeatable') is not False, say=q['say'], fell=q['fell'], of=q['of'], verdict=told.get('verdict'), repeatable=s.get('repeatable'), hardest=round(float(s['hardest'])*100, 1), where=hard(r), weak=weak(r), **fallen(r))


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


WALKED = ('slab', 'flight', 'stair', 'bridge', 'truss')      # what he may walk on, by kind: the drawing doesn't say which floors are ways, so every one counts


def harm(ids, PC, bridges, margin=1.):
    """{fallen piece: why it closes a group, or ''}. It closes if it is a bridge that carries something, stands on one, is walked on or lived in, or if a way or a home lies anywhere beneath it (in plan, 1 m to spare).
    Rock is not looked at: a path on bare rock beneath is not seen. A piece the drawing doesn't know by name closes"""
    I = {p['id']: p for p in PC}; out = {}
    def known(i):
        for pre in ('peg.', 'grout.', 'stub.', 'pad.'): i = i.removeprefix(pre)
        while i not in I and '.' in i: i = i.rsplit('.', 1)[0]
        return I.get(i)
    def over(p, q):
        a = math.radians(q.get('yaw', 0)); w = math.hypot(p['size'][0], p['size'][2])/2+margin; dx, dz = p['c'][0]-q['c'][0], p['c'][2]-q['c'][2]; u, v = dx*math.cos(a)-dz*math.sin(a), dx*math.sin(a)+dz*math.cos(a)
        return abs(u) < q['size'][0]/2+w and abs(v) < q['size'][2]/2+w and q['c'][1]+q['size'][1]/2 < p['c'][1]
    for i in ids:
        p = known(i)
        if not p: out[i] = 'unknown to the drawing'; continue
        todo, seen, on = [p], set(), None
        while todo and not on:
            q = todo.pop()
            if q['id'] in seen: continue
            seen.add(q['id']); on = q['g'] if q['g'] in bridges else None; todo += [I[o] for o in q['on'] if o in I]
        if p['g'] in bridges: out[i] = 'a bridge'
        elif on: out[i] = 'stands on '+on
        elif p['kind'] in WALKED: out[i] = 'walked on'
        elif p['kind'] == 'shell': out[i] = 'lived in'
        else: q = max((q for q in PC if q['kind'] in WALKED+('shell',) and q['id'] != p['id'] and over(p, q)), key=lambda q: q['c'][1]+q['size'][1]/2, default=None); out[i] = f"{p['c'][1]-q['c'][1]-q['size'][1]/2:.0f} m above {q['id']}" if q else ''
    return out


MANY = 2000      # spans that the settling pass still takes on in one group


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


def harmless(s):
    """something fell in the settled pass, but no bridge, nothing on one, nothing walked on or lived in, and no way or home beneath"""
    return bool(s and s.get('asked') is not False and s['fell'] and s.get('harm') and not any(s['harm'].values()))


def opens(k, q):
    """yes, no, or - for a pass that is still missing"""
    s, m = q.get('settled'), moved(q)
    if not q['say'].startswith('stands'): return 'no'
    if old(q): return '-'
    if k in STRICT: return '-' if m == '-' or q['asked'] < 5 else 'no' if m not in ('ok', 'none') or s and not s['stands'] or top(q) > 85 else 'yes'
    if q.get('bridges'): return '-' if not s or s.get('missed') else 'yes' if s['stands'] or harmless(s) else 'no'
    return 'yes'


def top(q): return max(q['hardest'], (q.get('moved') or {}).get('hardest', 0) if moved(q) == 'ok' else 0)      # the higher of the two passes


def settled(q):
    """ok, how many fell, unasked (too many beams: counts as fallen), clamp (a bridge kept its cuts, no result), none (nothing to settle), - (missing)"""
    s = q.get('settled')
    if not s: return 'none' if moved(q) in ('ok', 'none') and not q.get('bridges') else '-'
    return 'unasked' if s.get('asked') is False else 'clamp' if s.get('missed') else 'ok' if s['stands'] else str(s['fell']) if s['fell'] else 'open'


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
           "Opens: '-' is a pass still missing, 'no' that something falls. A bridge with a hall, a house or a street on it (*) must also stand in the settled pass, with all he walks on, lives in or passes beneath. The Red Door and its neighbours (**): nothing falls in any pass, five of them shaken, nothing over 85%.",
           "Moved: bridges, beams and floors over 6 m that carry something, with their cuts moved by half a block. A fall there can be the coarse cut's doing. Settled: the same pieces cut at 3 m or finer between whole ends. What falls there is a fault.",
           "In both: ok, how many blocks fell, none (nothing to cut), clamp (no result), - (missing); unasked is more than 2,000 such pieces, and counts as fallen.",
           "Old: the pass had only its own wind, or the old cut. Its percentage can be too low. No percentage is settled: the road on legs reads 39 with the old cut, 71 with the finer one and 40 with its cuts moved.", '',
           '| Group                | Opens | Look closer | Worst | Moved | Settled | Old  |', '|----------------------|-------|-------------|------:|-------|---------|------|']
    short = lambda k, q: (lambda t: f'{k[:20-len(t)]}{t}')(' **' if k in STRICT else ' *' if q.get('bridges') else '')
    S = sorted(rows.items(), key=lambda t: -top(t[1]))
    for k, q in S: out.append(f"| {short(k, q):20s} | {O[k]:5s} | {look(q):11s} | {format(top(q), '4.0f')+'%' if not q['runs'][0]['fell'] else ' fell'} | {moved(q):5s} | {settled(q):7s} | {'both' if ',' in old(q) else old(q):4s} |")
    at = lambda p: f" at ({', '.join(map(str, p))})" if p else ''
    f = lambda w: ', '.join(f'{x[0]} {x[1]}% {x[2]}{at(x[3:] and x[3])}' for x in w[:8])+(f' and {len(w)-8} more' if len(w) > 8 else '')
    hurt = lambda z: ', '.join(f"{i}{at((z.get('at') or {}).get(i))}{' ('+w+')' if w else ''}" for i, w in sorted((z.get('harm') or {}).items(), key=lambda t: not t[1])[:6])+(f" and {len(z['harm'])-6} more" if len(z.get('harm') or ()) > 6 else '')
    gone = lambda m: f"{m['fell']} fall"+(': '+', '.join(i+at(p) for i, p in list((m.get('at') or {}).items())[:4]) if m.get('at') else '')
    def said(q):      # both results, always
        m, z = q.get('moved'), q.get('settled'); return [x for x in (f"with moved cuts {gone(m)}" if m and not m['stands'] else '', '' if not z else f"at 3 m or finer {z['fell']} fall: {hurt(z)}" if not z['stands'] and z.get('asked') is not False else f"not asked at 3 m, {z['n']} beams: counts as fallen" if not z['stands'] else 'at 3 m or finer nothing falls' if m and not m['stands'] else '') if x]
    def worn(q): return [f(q['runs'][0].get('weak') or []) or f"{q['hardest']:.0f}% {q['runs'][0]['where']}"] if q['hardest'] > 85 else [f"{top(q):.0f}% with moved cuts, {q['moved']['where']}"] if top(q) > 85 else []
    if by('no'): out += ['', "Doesn't open:"]+[f"- {k}: "+'; '.join(([why(q)] if not q['say'].startswith('stands') else [])+said(q)+worn(q)*q['say'].startswith('stands')) for k, q in S if O[k] == 'no']
    fix = [(k, q['settled']) for k, q in S if O[k] != 'no' and q.get('settled') and q['settled']['fell']]
    if fix: out += ['', 'Falls, to be mended (it closes nothing, but it really falls):']+[f"- {k}: {z['fell']} blocks: {hurt(z)}" for k, z in fix]
    if any(look(q) and O[k] != 'no' for k, q in S): out += ['', 'Weak but allowed, with the place (east, up, south) and the number:']+[f"- {k}: "+'; '.join(said(q)+worn(q)) for k, q in S if look(q) and O[k] != 'no']
    for w in sorted({f"Drawn at {q['drawn']}, city {q['city']}, tester {q['tester']}, wind {'as in the whole city' if q.get('wind') == 'city' else 'of the group alone'}, beams under posts {'in four blocks, spans at 3 m or finer' if q.get('four') else 'as the tester cuts them'}" for q in rows.values()}): out.append('' if not w else '\n'+w)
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
                rows[name].pop('settled', None)
                was = rows[name].get('moved') or {}; n = was.get('pieces', 0); G = {p['id']: p['g'] for p in T.PC}
                if not rows[name]['say'].startswith('stands') or not was.get('fell') and not rows[name].get('bridges'): continue      # nothing to settle
                if n > MANY: rows[name]['settled'] = dict(asked=False, n=n, stands=False, fell=0, refused=[], missed=[], where=''); json.dump(rows, open(out, 'w'), indent=0); print(f"SETTLED | {name} | NOT ASKED: {n} spans, more than {MANY}. That counts as fallen", flush=True); continue
            x = once(lifted.cut(T, g)[2], 0); w = lifted.sawn; m = rows[name][key] = dict(by=float(os.environ['MOVED']), pieces=len(w['moved']), refused=w['refused'], **{k: x[k] for k in ('stands', 'say', 'fell', 'of', 'hardest', 'where', 'weak', 'down', 'at')}); m.update(missed=[i for i in w['refused'] if G.get(i) in rows[name]['bridges']], harm=harm(x['down'], T.PC, set(rows[name]['bridges']))) if key == 'settled' else None; None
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
    B = lambda s, **k: q(bridges=['b'], settled=s, **k); U = dict(asked=False, n=300, stands=False, fell=0, refused=[], missed=[], where='')
    ask('a bridge with a hall on it opens if nothing falls as cut and nothing at 3 m, whatever the coarse moved pass says', [opens('a', x) for x in (B(None, m=M(0)), B(M(0), m=M(68)), B(M(2), m=M(0)), B(M(0), m=M(0), say='OPEN'))], ['-', 'yes', 'no', 'no'])
    ask('   not asked counts as fallen, a bridge that kept its cuts is no result', [(opens('a', x), settled(x)) for x in (B(U, m=M(9)), B(dict(M(0), missed=['b']), m=M(0)))], [('no', 'unasked'), ('-', 'clamp')])
    ask('the Red Door needs all: five shaken, moved, not over 85%', [opens(STRICT[0], x) for x in (q(m=M(0)), q(m=M(0), asked=5), q(asked=5), q(m=M(0), asked=5, h=86.), q(m=M(2), asked=5), q(m=M(2), asked=5, settled=M(0)))], ['-', 'yes', '-', 'no', 'no', 'no'])
    D = lambda i, kind, y, g='x', on=(), x=0., size=(4., 1., 4.): dict(id=i, kind=kind, c=[x, y, 0.], size=list(size), yaw=0, on=list(on), g=g)
    PC = [D('br', 'truss', 20., 'br'), D('wall', 'wall', 22., 'hall', ['br']), D('lamp', 'beam', 24., 'hall', ['wall']), D('street', 'slab', 0.), D('arm', 'beam', 12.), D('far', 'beam', 12., x=50.), D('low', 'beam', -9.), D('home', 'shell', 5., x=90.), D('fin', 'wall', 30., x=90.)]
    ask('what closes a group and what only wants mending', harm(['br', 'lamp', 'street', 'arm', 'arm.jamb1', 'far', 'low', 'home', 'fin', 'peg.none'], PC, {'br'}), {'br': 'a bridge', 'lamp': 'stands on br', 'street': 'walked on', 'arm': '12 m above street', 'arm.jamb1': '12 m above street', 'far': '', 'low': '', 'home': 'lived in', 'fin': '24 m above home', 'peg.none': 'unknown to the drawing'})
    ask('   and so a bridge group opens or not', [opens('a', B(dict(M(2), harm=h, at={'far': [1, 2, 3]}), m=M(5))) for h in ({'far': ''}, {'far': '', 'arm': '12 m above street'}, {})], ['yes', 'no', 'no']); ask('   but never the Red Door', opens(STRICT[0], q(m=M(0), asked=5, settled=dict(M(2), harm={'far': ''}))), 'no')
    ask('   and the mending is listed with its place', 'to be mended (it closes nothing, but it really falls):\n- w: 2 blocks: far at (1, 2, 3)' in lines({'w': B(dict(M(2), harm={'far': ''}, at={'far': [1, 2, 3]}), m=M(5))}), True)
    ask('look closer', [look(x) for x in (q(), q(h=86.), q(m=M(68)), q(m=M(68), h=86.), q('OPEN'))], ['', 'over 85%', 'moved', 'both', ''])
    ask('which bridges carry something', laden([dict(id='t', g='arch to gauge', kind='truss', on=[]), dict(id='w', g='hall', kind='wall', on=['t']), dict(id='u', g='road E', kind='truss', on=[]), dict(id='x', g='cross E.1', kind='truss', on=[])]), ['arch to gauge', 'cross E.1'])
    t_ = lines({'a': q(m=M(68)), 'b': q(wind='own'), 'c': q(m=M(0), bridges=['b'], settled=M(0)), 'd': q('OPEN')}); ask('the first line has both numbers, and the table fits', (t_.startswith('2 of 4 groups open'), 'cuts moved too, 1 of 4 stand' in t_, {len(l) for l in t_.split('\n') if l.startswith('|')}, 'a: with moved cuts 68 fall' in t_), (True, True, {79}, True))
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
