"""The present streets with every building pretended immovable: the kindest question there is."""
import sys, time, numpy as np, core, game_city
for gap in map(float, sys.argv[1:] or (.02, .1, 3.5, 6)):
    core.GAP = core.NEAR = gap; t = time.time(); c = core.City(game_city.city('mega', firm=True).d); r = core.Run(c, log=lambda s: None, max_rounds=150).go(); k = np.isin(c.kinds, ['slab', 'stair']); d = np.bincount(c.pc, r.fell >= 0, len(c.pieces)); n = np.bincount(c.pc, minlength=len(c.pieces)); body = ~c.held; use = np.zeros(len(c.pieces)); f = r.first; np.maximum.at(use, c.pc, f['cut']); np.maximum.at(use, c.pc[c.jb], f['use'])
    print(f"tied to anything within {gap} m: {int((d[k] > 0).sum())} of {k.sum()} decks and stairs lose something, {int((d[k] == n[k]).sum())} go completely; {int((r.fell[body] >= 0).sum())} of {int(body.sum())} blocks; {int(((use[k] > .6) | (d[k] > 0)).sum())} over 60% or down; rounds {r.rounds}, {time.time()-t:.0f} s", flush=True)
