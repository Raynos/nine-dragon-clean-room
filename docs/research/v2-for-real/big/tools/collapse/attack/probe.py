"""Shared helper for the attack cases. Imports the tool from the folder above and never writes there."""
import os, sys, copy
sys.dont_write_bytecode = True
UP = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, UP)
import numpy as np, core
from build import Build
quiet = lambda *a: None


def flat(name, size=400, **k):
    b = Build(name, **k); b.rock(0, 0, size, size, 0, 'rock'); return b


def run(b, log=quiet, **k):
    d = copy.deepcopy(b.d if hasattr(b, 'd') else b); c = core.City(d, log=log); r = core.Run(c, log=log, **k).go(); return c, r, r.summary()


def show(name, b, top=4, **k):
    msgs = []; c, r, s = run(b, log=msgs.append, **k); rep = r.report()
    print(f"== {name}: {'STANDS' if s['fell'] == 0 else 'fell %d of %d (%.0f%% of volume)' % (s['fell'], s['of'], 100*s['share'])}; hardest {100*s['hardest']:.0f}%, broke {s['broke']}, slid {int(r.slid.sum())}, slipped {int(r.slip.sum())}, rounds {s['rounds']}, tip {r.first['tip'].max():.2f}, sway {r.first['rho'].max():.2f}")
    for q in sorted(rep, key=lambda q: -q['load'])[:top]: print('    ', q['id'], q['kind'], f"{q['load']:.0f}%", q['limit'], '| fell' if q['fell'] else '', q['reason'], f"ground {q['ground_kpa']}" if q['ground_kpa'] else '')
    for m in msgs:
        if 'input' in m or 'stopped' in m: print('    ', m.strip())
    for i, m in r.odd()[:2]: print('     odd:', i, m)
    return c, r, s
