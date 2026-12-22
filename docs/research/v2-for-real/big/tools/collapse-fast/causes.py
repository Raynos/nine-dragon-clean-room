"""What falls first, and what is only pulled down with it.

    python causes.py ALL_FOLDER OUT [layers=1] [parts=all] [fine=1] [pins=FILE] [empty=1]
                                                                         ALL_FOLDER holds teststand.py and pieces.json: city/ after a build, or all/ of a join

pins=FILE: the join's list of pins that hold like clamps; their number goes to the head of the table, the list by owner to its foot. empty=1: also the storm over empty streets.
WIND=0 before it: no wind; what fails then is certain, whatever the wind should be.
The same command after each join, with the same OUT and the same settings, also says what became of every cause since the run before: gone, better, worse or new.
Beside each cause stands the hardest whole line through the piece (lines.py): over 100% the overload is real, under it only a peak that grows as blocks shrink.
A cause is "own" when it is inside one building, and "seam" when it is a joint between two; then both owners are named.

One run of the city with fastcore.py, watched. A FIRST CAUSE is a joint or a block that was past its limit while the city was still whole, a piece that nothing held from the start,
or something that went later with no earlier damage in anything it touches. Neighbours that go together are one spot. Everything else that falls is put down to the nearest earlier damage,
along the joints or under the rubble that hit it. That is a guess about who is to blame, so it is tested:
layers=2 runs the city again with every first cause made unbreakable. What still falls then was hidden behind the first ones or wrongly blamed, and makes the next list. And so on.
Writes OUT/first-causes.txt (the table), OUT/layerN.json (one entry a spot) and OUT/layerN.npz (block by block). The run before is kept as OUT/before.json."""
import collections, contextlib, io, json, os, re, resource, shutil, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True; sys.path.insert(0, HERE)
import numpy as np, fastcore, leaning, lines
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
core = fastcore.use(); WHY = core.WHY; BASE = lines.watch(core, core.Run); LEAN = []; ARGS = list(sys.argv); COREAT = '. By core.py '+(subprocess.run(['git', 'log', '-1', '--format=%h', '--', 'core.py', 'fast.c'], cwd=fastcore.ROOT+'/collapse', capture_output=True, text=True).stdout.strip() or '?')+(', CHANGED SINCE' if subprocess.run(['git', 'diff', '--quiet', 'HEAD', '--', 'core.py', 'fast.c'], cwd=fastcore.ROOT+'/collapse').returncode else '')+(', fastcore.py NOT COMPARED with it' if fastcore.CHANGED else ', fastcore.py found the same')


class Watch(BASE):
    """The tester's own run, with a note of every break. cure: names of what may not break; `x` for a joint is its two pieces and its place."""
    cure = None; last_run = None

    def go(self):
        c = self.c; self.when = np.full(c.nj, -1); self.how = np.zeros(c.nj, 'u1'); self.rubble = []; self.tips = np.full(c.nb, -1); q = Watch.cure; self.cj = self.cb = None
        if q: ids = [p['id'] for p in c.pieces]; self.cb = np.array([(ids[c.pc[b]], *c.pos[b].round(1)) in q['b'] for b in range(c.nb)]); self.cj = np.array([jkey(c, ids, j) in q['j'] for j in range(c.nj)])
        print(f"   {time.strftime('%H:%M')} read and drawn, the first round starts; most memory so far {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/2**30:.1f} GB", file=sys.stderr, flush=True); r = super().go(); Watch.last_run = self; return r

    def _give(self, rnd, use, why, gov, cu, cw, ti, tl, over, note):
        if self.cb is not None: use = np.where(self.cj, 0, use); cu = np.where(self.cb, 0, cu); over = over & ~self.cb; ti = ti & ~np.isin(self.st, np.unique(self.st[self.cb & self.alive & ti]))
        had, tip = self.broke.copy(), self.tipped.copy(); out = super()._give(rnd, use, why, gov, cu, cw, ti, tl, over, note); new = self.broke & ~had; self.when[new] = rnd; self.how[new] = why[new]; self.tips[self.tipped & ~tip] = rnd; return out

    def _mix(self):
        """With empty=1 also the storm over empty streets: the crowd's weight then holds no windward foot down. core.py has the wind only with a full crowd."""
        super()._mix()
        if 'empty=1' in ARGS and self.crowd and self.nwind: w = self.mix[1:self.nwind+1].copy(); w[:, 3] = -1; self.mix = core.F(np.concatenate([self.mix[:self.nwind+1], w, self.mix[self.nwind+1:]])); self.nwind += len(w)

    def _note(self, rnd, *a, **k):
        out = super()._note(rnd, *a, **k)
        if rnd % 10 == 0: print(f"   {time.strftime('%H:%M')} round {rnd}: {int(((self.fell >= 0) & ~self.c.held).sum())} blocks down so far, {len(leaning.left(self)) if rnd else 0} standing blocks unleaned, most memory so far {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/2**30:.1f} GB", file=sys.stderr, flush=True)
        return out

    def land(self, new):
        super().land(new); hit = self.landed[0]; ok = hit >= 0; self.rubble.append(np.stack([new[ok], hit[ok]]))


core.Run = Watch


def jkey(c, ids, j): return (ids[c.pc[c.jb[j]]], '' if c.earth[j] else ids[c.pc[c.ja[j]]], *c.jp[j].round(1))


def study(r):
    c = r.c; first = r.first; inner = np.flatnonzero(~c.earth); start = r.fell == 0; J = np.stack([c.ja, c.jb])
    # what was past its limit while everything still stood, and did break
    ov = (first['use'] >= 1) & (r.when >= 0); blk = (first['cut'] >= 1) & (r.fell >= 0); tip = (first['tip'] >= 1) & (r.tips >= 0); sway = (first['rho'] >= .95) & np.char.startswith(r.why.astype(str), 'sways')
    near = start.copy()
    for _ in range(2): w = near.copy(); np.logical_or.at(w, c.ja[inner], near[c.jb[inner]]); np.logical_or.at(w, c.jb[inner], near[c.ja[inner]]); near = w      # beside something loose the first loads mean nothing
    ov &= ~(near[c.jb] | (~c.earth & near[c.ja])); blk &= ~near | start; tip &= ~near | start; sway &= ~near | start; root = start | blk | tip | sway; root[c.jb[ov]] = True
    # when each block was first hurt
    big = 1 << 30; hurt = np.where(r.fell >= 0, r.fell, big); w = np.flatnonzero(r.when >= 0); np.minimum.at(hurt, c.jb[w], r.when[w]); k = w[~c.earth[w]]; np.minimum.at(hurt, c.ja[k], r.when[k]); hurt = np.where(r.tips >= 0, np.minimum(hurt, r.tips), hurt)
    live = inner[(~c.lean | r.tried)[inner]]; e = J[:, live]; g = csr_matrix((np.ones(e.shape[1]), (e[0], e[1])), (c.nb, c.nb)); rub = np.concatenate(r.rubble, 1) if r.rubble else np.zeros((2, 0), int); g = g+csr_matrix((np.ones(rub.shape[1]), (rub[0], rub[1])), (c.nb, c.nb)); g.data[:] = 1; g = (g+g.T).tocsr(); g.data[:] = 1
    lab = np.full(c.nb, -1); spots = 0; far = np.zeros(c.nb); late = np.zeros(c.nb, bool)

    def together(m):
        """Neighbours that go together, or blocks of one piece, are one spot."""
        nonlocal spots
        i = np.flatnonzero(m); at = np.full(c.nb, -1); at[i] = np.arange(len(i)); q = live[(at[c.ja[live]] >= 0) & (at[c.jb[live]] >= 0)]; o = np.argsort(c.pc[i], kind='stable'); s = o[1:][c.pc[i[o[1:]]] == c.pc[i[o[:-1]]]]; p = o[:-1][c.pc[i[o[1:]]] == c.pc[i[o[:-1]]]]
        n, l = connected_components(csr_matrix((np.ones(len(q)+len(s)), (np.concatenate([at[c.ja[q]], p]), np.concatenate([at[c.jb[q]], s]))), (len(i), len(i))), False); lab[i] = l+spots; spots += n
    if root.any(): together(root)
    hurt[root] = np.minimum(hurt[root], 0)
    for t in np.unique(hurt[hurt < big]):
        m = (hurt == t) & (lab < 0)
        if not m.any(): continue
        src = np.flatnonzero((lab >= 0) & ((hurt < t) | root)); d = np.full(c.nb, np.inf)
        if len(src): d, _, s = dijkstra(g, directed=False, indices=src, min_only=True, return_predecessors=True); ok = m & np.isfinite(d); lab[ok] = lab[s[ok]]; far[ok] = d[ok]
        alone = m & ~np.isfinite(d)
        if alone.any(): together(alone); root |= alone; late |= alone
    return dict(lab=lab, root=root, hurt=np.where(hurt == big, -1, hurt), far=far, late=late, ov=ov, near=near)


def group(i): i = i.split('~')[0]; i = re.sub(r'^(bolt|peg|grout|stub|land)\.', '', i); return '.'.join(i.split('.')[:2]) if i[:2] in ('u.', 'd.') else i.split('.')[0]


def table(r, q):
    c = r.c; ids = np.array([p['id'] for p in c.pieces]); pc = c.pc; first = r.first; out = []; at_ = {p['id']: i for i, p in enumerate(c.pieces)}; got = r.lines(); why = r.why.astype(str); down = (r.fell >= 0) & ~c.held
    for s in range(q['lab'].max()+1):
        m = q['lab'] == s; top = np.flatnonzero(m & q['root']); fell = m & down
        if not fell.any(): continue
        jj = np.flatnonzero(q['ov'] & (q['lab'][c.jb] == s)); worst = pair = None
        if len(jj): k = jj[first['use'][jj].argmax()]; worst = (f"{WHY.get(int(first['why'][k]), '?')} joint {ids[pc[c.jb[k]]]} on {'the rock' if c.earth[k] else ids[pc[c.ja[k]]]}", float(first['use'][k])); pair = [ids[pc[c.jb[k]]], None if c.earth[k] or c.isground[c.ja[k]] else ids[pc[c.ja[k]]]]
        b = top[np.argsort(-np.maximum(first['cut'], first['tip'])[top])][0]; v = float(max(first['cut'][b], first['tip'][b])); reason = why[top[np.argmin(np.where(r.fell[top] >= 0, r.fell[top], 1 << 30))]]
        if worst is None or (v > worst[1] and v >= 1): worst = (f"{ids[pc[b]]}: {reason or 'breaks'}", v); pair = [ids[pc[b]], None]
        # every overload that begins this spot, and the hardest whole line of each: a peak only if all of them are
        over = [([ids[pc[c.jb[k]]]]+([] if c.earth[k] else [ids[pc[c.ja[k]]]]), int(first['why'][k]), bool(c.jt[k] == 0 and not c.earth[k] and not c.isground[c.ja[k]] and not c.isground[c.jb[k]])) for k in jj]+[([ids[pc[k]]], int(first['cutwhy'][k]), first['tip'][k] < 1) for k in top if first['cut'][k] >= 1 or first['tip'][k] >= 1]; seen = [lines.line_of(got, at_, p) if y in lines.PEAK and cast and all(lines.line_of(got, at_, [i]) for i in p) else None for p, y, cast in over]; known = [x for x in seen if x]; hardest = max(known, default=None); line = hardest if hardest and (hardest[0] >= 1 or len(known) == len(seen)) else None
        pcs = lambda m: len(np.unique(pc[m])); at = c.pos[top].mean(0)
        out.append(dict(spot=int(s), group=collections.Counter(group(i) for i in ids[pc[top]]).most_common(1)[0][0], pair=[x and str(x) for x in pair], first=sorted(set(ids[pc[top]].tolist())), first_pieces=pcs(np.isin(np.arange(c.nb), top)), why=worst[0], line=line, load=round(worst[1], 2), round=int(q['hurt'][top].min()), late=bool(q['late'][top].all()), at=at.round(0).tolist(), blocks=int(fell.sum()), pieces=pcs(fell), kN=round(float(c.dead[fell].sum())), doubtful=int((fell & (q['far'] > 12)).sum()), others=collections.Counter(group(i) for i in ids[np.unique(pc[fell])]).most_common(5)))
    out.sort(key=lambda s: -s['blocks']); return out


def names(r, q):
    """What a cure must hold: the joints and blocks where each spot began."""
    c = r.c; ids = [p['id'] for p in c.pieces]; b = np.flatnonzero(q['root']); j = np.flatnonzero((r.when >= 0) & (q['root'][c.jb] | (~c.earth & q['root'][c.ja])) & (r.when <= np.maximum(q['hurt'][c.jb], 0)) | q['ov']); return dict(b={(ids[c.pc[i]], *c.pos[i].round(1)) for i in b}, j={jkey(c, ids, i) for i in j})


LANES = []      # the last commit of each lane in the drawing, if versions.json says
BRIDGES = r'(line|rail|arch|high|spur|cross|low)\b'      # what city/bridges.py draws. The stairs have a maker of their own too


def clamps(f, name):
    """Pins that hold like clamps, from the join's list for this drawing (pins=FILE): each makes the city stand better than it should, so they belong at the head."""
    t = open(f).read() if f and os.path.exists(f) else ''; m = re.search(r'^pins that hold like clamps: (\d+), (.*?); \{(.*?)\}', t, re.M)
    if not m or f'city {name} ' not in t: return [f'  PINS THAT HOLD LIKE CLAMPS: not counted for drawing {name}, so the number may be too kind']
    if m[1] == '0': return ['  Pins that hold like clamps: 0']
    out = [f"  TOO KIND AT {m[1]} CLAMPS ({m[2]}): {m[3]}. By the owner of the drawing; [name] is who else has a part in it. All of them, from {os.path.basename(f)} of the join:"]
    for o, body in re.findall(r'^(\w+): \d+\n((?:   .*\n?)+)', t[m.end():], re.M): out += [f'     {o}:']+['     '+x for x in body.rstrip().split('\n')]
    return out


def owners(PC):
    """Piece as the tester names it -> (who draws it, building)."""
    by = {q['id']: q for q in PC}

    def of(i):
        i = i.split('~')[0]
        while i and i not in by: j = re.sub(r'^(bolt|peg|grout|stub)\.', '', i); i = j if j != i else i.rpartition('.')[0]
        if not i: return '?', '?'
        q = by[i]; g = q['g']; o = q.get('own', 'skeleton'); return 'stairs' if g.startswith('rise') else 'bridges' if o == 'skeleton' and re.match(BRIDGES, g) else o, group(i)
    return of


def since(L, old, fallen, drawn):
    """What became of each cause since the run before. Two causes are the same if a piece begins both."""
    at = {}; gone = []; used = set()
    for k, s in enumerate(old): [at.setdefault(i, k) for i in s['first']]
    for s in L:
        k = collections.Counter(at[i] for i in s['first'] if i in at).most_common(1)
        if not k: s['since'] = 'new'; continue
        k = k[0][0]; o = old[k]; used |= {at[i] for i in s['first'] if i in at}; s['was'] = dict(load=o['load'], blocks=o['blocks']); s['since'] = 'worse' if s['load'] > 1.02*o['load'] else 'better' if s['load'] < o['load']/1.02 else 'same'
    for k, o in enumerate(old):
        if k not in used: here = [i for i in o['first'] if i in drawn]; gone.append(dict(o, now='no longer drawn' if not here else 'falls now with another cause' if any(i in fallen for i in here) else 'holds'))
    return gone


def write(path, head, L, gone, of):
    G = collections.defaultdict(list); N = collections.Counter(s.get('since') for s in L)
    for s in L: a = of(s['pair'][0]); b = of(s['pair'][1]) if s['pair'][1] else a; s['owner'], s['building'] = a; s['seam'] = None if a[1] == b[1] else [f'{a[0]}: {a[1]}', f'{b[0]}: {b[1]}']; G[a].append(s)
    seam = [s for s in L if s['seam']]; two = [s for s in seam if s['seam'][0].split(':')[0] != s['seam'][1].split(':')[0]]; T = collections.defaultdict(lambda: [0, 0])
    for s in L: T[s['owner']][0] += s['blocks']; T[s['owner']][1] += 1
    over = [s for s in L if s['line'] and s['line'][0] >= 1]; peak = [s for s in L if s['line'] and s['line'][0] < 1]
    with open(path, 'w') as f:
        w = lambda *a: print(*a, file=f); w(head); [w(x) for x in LANES+LEAN]; w('  '.join(f'{k}: {v[0]} blocks from {v[1]} causes.' for k, v in sorted(T.items(), key=lambda q: -q[1][0]))); w(f"Seams between two buildings: {len(seam)} causes, {sum(s['blocks'] for s in seam)} blocks. Of these between two owners: {len(two)}, {sum(s['blocks'] for s in two)} blocks.")
        if gone is not None: w(f"Since the run before: {len(gone)} gone, {N['better']} better, {N['worse']} worse, {N['same']} the same, {N['new']} new.")
        w(f"Whole lines (lines.py): {len(over)} causes, {sum(s['blocks'] for s in over)} blocks, have a line over 100% and are real; {len(peak)}, {sum(s['blocks'] for s in peak)} blocks, only a peak in one place: look before you strengthen; {len(L)-len(over)-len(peak)} not judged. A low line does not say that the piece stands. Where piers stand by themselves, up to 20% over 100 may be no more than uneven sharing: do not thicken for that.")
        w('\nblocks brought down, itself among them | load over breaking, 100: it holds nothing | since the run before | own or seam | hardest whole line | worst joint or piece | x,y,z | what else comes down with it\n')
        def line(s): was = s.get('was'); w(f"  {s['blocks']:5} | x{s['load']:<6} | {s.get('since', '-') + (f' (x{was['load']}, {was['blocks']} blocks)' if was and s['since'] != 'same' else ''):26} | {'seam' if s['seam'] else 'own ':4} | {lines.say(s['line']):34} | {s['why']} | {','.join(str(int(x)) for x in s['at'])} | {', '.join(f'{a} {n}' for a, n in s['others'] if a != s['building'])}")
        for (o, b), v in sorted(G.items(), key=lambda q: (-T[q[0][0]][0], q[0][0], -sum(s['blocks'] for s in q[1]))): w(f"\n{o}: {b}, {sum(s['blocks'] for s in v)} blocks from {len(v)} causes"); [line(s) for s in v]
        w('\n\nSEAMS, the worst first'); [w(f"  {s['blocks']:5} | x{s['load']:<6} | {' / '.join(s['seam'])} | {s['why']}") for s in seam]
        if gone: w('\n\nGONE since the run before'); [w(f"  {s['blocks']:5} | x{s['load']:<6} | {s['now']} | {s['why']}") for s in gone]
    return len(seam), len(two)


def main():
    opt = dict(a.split('=', 1) for a in sys.argv[3:]); where, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(out, exist_ok=True); os.environ.setdefault('COLLAPSE', os.path.dirname(HERE)+'/collapse'); os.chdir(where); sys.path.insert(0, where); sys.argv = ['teststand.py']; import teststand as T
    if opt.get('fine') == '1': os.environ['FINE'] = '1'
    if os.path.exists(where+'/../versions.json'): v = json.load(open(where+'/../versions.json')).get('lanes') or {}; LANES[:] = [f'  {k}: {x}' for k, x in (v.items() if isinstance(v, dict) else enumerate(v))]
    CLAMPS = clamps(opt.get('pins'), json.load(open(where+'/../versions.json')).get('id')) if os.path.exists(where+'/../versions.json') else []
    of = owners(T.PC); old = None; how = dict(fine=os.environ.get('FINE', '0'), wind=os.environ.get('WIND', '1'), load=os.environ.get('LOAD', '1'), parts=opt.get('parts', 'all'), front=os.environ.get('FRONT', '1'), empty=opt.get('empty', '0'))
    if os.path.exists(out+'/layer1.json'): shutil.copy(out+'/layer1.json', out+'/before.json'); old = json.load(open(out+'/before.json'))
    if old and old.get('how') != how: print(f"the run before had other settings ({old.get('how')}), so nothing is compared with it: use one OUT for each"); old = None
    sel = T.PC if opt.get('parts', 'all') == 'all' else T.pick(opt['parts']); held = dict(b=set(), j=set())
    for n in range(1, int(opt.get('layers', 1))+1):
        t = time.time(); Watch.cure = held if n > 1 else None; text = io.StringIO()
        with contextlib.redirect_stdout(text): res = T.run('all', sel=sel, name='all')
        r = Watch.last_run; c = r.c; took = time.time()-t; q = study(r); L = table(r, q); LEAN[:] = CLAMPS[:1]+['  '+x for x in leaning.say(r, [p['id'] for p in c.pieces], lambda i: of.get(i, 'rock'))]; print(*LEAN, sep='\n'); gone = since(L, old['spots'], set(res['fallen']), {p['id'] for p in c.pieces}) if n == 1 and old else None
        head = f"{time.strftime('%Y-%m-%d %H:%M')}: {res['fell']} of {res['of']} blocks fall in {res['rounds']} rounds, from {len(L)} causes. {'Small blocks' if os.environ.get('FINE') == '1' else 'Blocks as drawn'}, load x{os.environ.get('LOAD', '1')}, wind x{os.environ.get('WIND', '1')}, parts: {opt.get('parts', 'all')}{', storm over empty streets too' if opt.get('empty') == '1' else ''}{COREAT}. Drawing {json.load(open(where+'/../versions.json')).get('id') if os.path.exists(where+'/../versions.json') else 'not named'}"+('' if n == 1 else f'. All causes of the {n-1} runs before made unbreakable'); seams = write(f"{out}/{'first-causes' if n == 1 else f'layer{n}'}.txt", head, L, gone, of); open(f"{out}/{'first-causes' if n == 1 else f'layer{n}'}.txt", 'a').write('\n'+'\n'.join(CLAMPS)+'\n'); json.dump(dict(how=how, fell=res['fell'], of=res['of'], rounds=res['rounds'], finished=not r.stopped, spots=L, fallen=res['fallen'], errors=[*c.err], onair=res.get('onair')), open(f'{out}/layer{n}.json', 'w'), default=str)
        np.savez_compressed(f'{out}/layer{n}.npz', fell=r.fell, why=r.why.astype(str), pos=c.pos, piece=np.array([p['id'] for p in c.pieces])[c.pc], **q); print(text.getvalue()[:3000])
        print(f"== layer {n}: {res['fell']} of {res['of']} blocks fall in {res['rounds']} rounds, {'finished' if not r.stopped else 'NOT FINISHED'}, from {len(L)} spots, {seams[0]} of them seams, {seams[1]} between two owners"+(f"; {len(gone)} gone since the run before" if gone is not None else '')+f"; {took:.0f} s and {time.time()-t-took:.0f} s to sort", flush=True)
        for s in L[:40]: print(f"{s['blocks']:6} blocks {s['pieces']:5} pieces  round {s['round']:3} {s['group']:18} {s['load']:7.2f}  {s['why'][:90]}  at {s['at']}  others {s['others'][:3]}")
        k = names(r, q); held = dict(b=held['b'] | k['b'], j=held['j'] | k['j'])
        if not res['fell']: break


if __name__ == '__main__': main()
