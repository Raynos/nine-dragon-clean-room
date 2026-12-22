import sys, os, json; sys.dont_write_bytecode = True
import teststand as T, numpy as np
import core
for nm in sys.argv[1:]:
    sel = [json.loads(json.dumps(q)) for q in T.pick(nm)]; d, notes = T.export(sel, nm); fw, want, got = T.fair_wind(d); d['wind'] = fw; n = 'real-'+nm.replace('*', '').replace(',', '-').replace('.', '_'); json.dump(d, open(f'../in/{n}.json', 'w'), default=float); L = json.load(open('../in/list.json')); L[n] = dict(blast=None, rounds=60); json.dump(L, open('../in/list.json', 'w'), indent=1); print(n, len(d['pieces']), 'pieces', len(d['joints']), 'told joints', flush=True)
