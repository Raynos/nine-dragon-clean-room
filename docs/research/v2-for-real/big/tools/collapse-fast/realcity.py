"""Both tools on parts of the new city, compared piece by piece.   python realcity.py part [part ...] [+blast x,y,z,r]"""
import sys, os, json, time, resource; sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, HERE+'/trycity'); args = sys.argv[1:]; blast = None
if '+blast' in args: i = args.index('+blast'); v = [float(x) for x in args[i+1].split(',')]; blast = (v[:3], v[3]); args = args[:i]
more = ['--together'] if '+together' in args else []; args = [a for a in args if a != '+together']; sys.argv = ['teststand.py']; os.chdir(HERE+'/trycity')
import numpy as np, teststand as T, core, stand
now = time.process_time
def kids(): r = resource.getrusage(resource.RUSAGE_CHILDREN); return r.ru_utime+r.ru_stime
for nm in args:
    sel = [json.loads(json.dumps(q)) for q in T.pick(nm)]; d, notes = T.export(sel, nm); fw, want, got = T.fair_wind(d); d['wind'] = fw; json.dump(d, open(f"{HERE}/real-{nm.replace('*', '').replace(',', '-')}.json", 'w'), default=float)
    t, w = now(), time.time(); c = core.City(d, log=lambda *a: None); r = core.Run(c, blast=blast, log=lambda *a: None).go(); s = r.summary(); rep = {q['id']: q for q in r.report()}; t, w = now()-t, time.time()-w
    k, w1 = kids(), time.time(); a = stand.run(d, blast, more=more); k, w1 = kids()-k, time.time()-w1; new = {q['id']: q for q in a.report()}; z = a.summary()
    diff = [i for i in rep if (rep[i]['fell'] > 0) != (new[i]['fell'] > 0)]; part = [i for i in rep if rep[i]['fell'] != new[i]['fell']]; load = [(abs(new[i]['load']-rep[i]['load'])/max(rep[i]['load'], 5), i, rep[i]['load'], new[i]['load']) for i in rep]; load.sort(reverse=True)
    print(f"{nm}: {len(d['pieces'])} pieces {c.nb}/{z['blocks']} blocks {c.nj}/{z['joints']} joints | fell {s['fell']}/{z['fell']} blocks, rounds {s['rounds']}/{z['rounds']}, hardest {s['hardest']:.3f}/{z['hardest']:.3f} | pieces that fall in one only: {len(diff)} {diff[:4]}, lose another number of blocks: {len(part)} | loads over 3% apart: {sum(l[0] > .03 for l in load)}, worst {load[0]} | input errors {len(c.err)}/{len(a.err)} | cpu {t:.1f} -> {k:.1f} s, wall {w:.1f} -> {w1:.1f} s", flush=True)
