import sys, numpy as np, cases, core
def one(f, must, stay, good, log=lambda *a: 0):
    b = f(good); c = core.City(b.d, log=print); r = core.Run(c, log=log).go(); s = r.summary(); rep = {q['id']: q['fell'] for q in r.report()}; kind = {q['id']: q['kind'] for q in r.report()}      # a footing may well stay in the ground
    if good: ok = s['fell'] == 0 and s['hardest'] < 1 and s['broke'] == 0
    else: ok = all(v > 0 for k, v in rep.items() if k.startswith(must) and kind[k] != 'foundation') and all(v == 0 for k, v in rep.items() if stay and k.startswith(tuple(stay.split())))
    return ok, c, r, s
if __name__ == '__main__':
    pick = sys.argv[1:]
    for n, (f, must, stay) in cases.ALL.items():
        if pick and n not in pick: continue
        for good in (False, True):
            ok, c, r, s = one(f, must, stay, good, print if pick else (lambda *a: 0)); print('OK ' if ok else 'BAD', 'stand' if good else 'FALL ', c.name, f"fell {s['fell']}/{s['of']} rounds {s['rounds']} hardest {s['hardest']:.2f} cracked {s['cracked']}")
            if pick:
                for q in sorted(r.report(), key=lambda q: -q['load'])[:8]: print('     ', {k: v for k, v in q.items() if v not in (None, '')})
                print('     odd', r.odd()[:4], 'tip', r.first['tip'].max().round(2), 'rho', r.first['rho'].max().round(2))
