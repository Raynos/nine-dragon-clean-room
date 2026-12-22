"""What is tested more kindly than it is drawn, sorted for deciding: python share.py [try]      (after asdrawn.py; bolts.json, if there, settles the pegs)
The lead's rules for the lock (22 December):
  rails     handrails carry nothing. They are accepted by name, with the weight of the open bars they are drawn with
  bolted    a beam held by a block of grout in the rock that no picture can show is accepted with a sum by hand: a number of bolts, and none over (feet/bolts.py). Without a number, or in no run, it counts as untested
  weight    no exception: what is drawn is what weighs, or it is drawn thinner or hollow
  other     deeper, stronger or bigger than drawn: no exception either
Writes share.json; JOIN.md prints the table with every join, so that the share climbs in sight of everybody."""
import collections, json, os, re, statistics, sys
def sort(i, off):
    """which rule this piece falls under"""
    if i.endswith('rail') and all('light' in k for k in off): return 'rails'
    if set(off) == {'held by a block that is not drawn'}: return 'bolted'
    if all('light' in k or 'block' in k for k in off): return 'weight'
    return 'other'
def judge(kinder, bolts):
    """{rule: pieces}, and which of the bolted ones have a sum without a fault: they must be named under "summed". A beam that was left out of the run had no forces, and is not summed"""
    S = collections.defaultdict(list); [S[sort(i, v)].append(i) for i, v in kinder.items()]
    name = lambda i: re.sub(r'^(grout|stub)\.', '', i); done = {name(i) for i in (bolts or {}).get('summed', ())}; bad = {name(x['piece']) for k in ('over', 'notJudged') for x in (bolts or {}).get(k, ())}
    return S, [i for i in S['bolted'] if bolts and i not in bad and i in done]
if __name__ == '__main__':
    if sys.argv[1:] == ['try']:
        L = {'lighter': .8}; B = {'held by a block that is not drawn': 1.}; K = {'a.rail': L, 'b.wall': L, 'c.pega': B, 'd.pega': B, 'e.pega': B, 'n.pega': B, 'f.prop': {**L, **B}, 'g.leg': {'deeper': 1.2}}
        S, good = judge(K, dict(over=[dict(piece='grout.c.pega')], notJudged=[dict(piece='d.pega')], summed=['c.pega', 'e.pega'])); got = {k: sorted(v) for k, v in S.items()}; ok = got == dict(rails=['a.rail'], weight=['b.wall', 'f.prop'], bolted=['c.pega', 'd.pega', 'e.pega', 'n.pega'], other=['g.leg']) and good == ['e.pega'] and judge(K, None)[1] == []
        print(got, good, 'as it should' if ok else 'WRONG'); sys.exit(not ok)
    D = os.environ['JOIN_DIR'].rstrip('/'); V = json.load(open(D+'/versions.json'))['id']; A = json.load(open(D+'/asdrawn.json')); assert A['version'] == V, 'asdrawn.py is of another join'
    b = D+'/bolts.json'; b = json.load(open(b)) if os.path.exists(b) else None; b = b if b and b['version'] == V else None; P = {q['id']: q for q in json.load(open(D+'/all/pieces.json'))}; S, good = judge(A['kinder'], b); n = sum(A['total'].values()); G = collections.defaultdict(list)
    for r, l in S.items():
        for i in l: p = i.split('.'); G[r, P[i]['own'], '.'.join(p[:2]) if i in S['weight']+S['other'] and p[0] in ('u', 'd') and not re.search(r'\d', p[1]) else re.sub(r'\d.*', '', p[1]) and p[0]+'.'+re.sub(r'\d.*', '', p[1]) if p[0] in ('u', 'd') else p[0].split(' ')[0], P[i]['kind']].append(i)
    rows = [dict(rule=r, own=o, part=g, kind=k, n=len(l), off=round(statistics.median(min(v for v in A['kinder'][i].values()) if min(A['kinder'][i].values()) < 1 else max(A['kinder'][i].values()) for i in l), 2)) for (r, o, g, k), l in sorted(G.items(), key=lambda t: -len(t[1]))]
    done = A['safe']+len(S['rails'])+len(good); out = dict(version=V, pieces=n, safe=A['safe'], rails=len(S['rails']), bolted=len(S['bolted']), summed=len(good), weight=len(S['weight']), other=len(S['other']), share=100*done/n, bolts=b is not None, rows=rows)
    with open(D+'/share.json', 'w') as f: json.dump(out, f)
    print(f"city {V}, FOR THE LOCK: {done} of {n} pieces, {int(100*done/n)}%: {A['safe']} as drawn or on the safe side, {len(S['rails'])} rails by name, {len(good)} of {len(S['bolted'])} held in the rock with a sum by hand{'' if b else ' (bolts.py has not run)'}. Still open: {len(S['weight'])} too light, {len(S['other'])} too deep, too strong or too big")
    for q in rows[:40]: print(f"  {q['rule']:7s} {q['own']:9s} {q['part']:14s} {q['kind']:8s} {q['n']:5d}  x{q['off']}")
