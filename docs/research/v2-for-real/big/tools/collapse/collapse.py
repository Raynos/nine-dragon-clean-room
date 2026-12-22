"""Does this city stand up?      python collapse.py check city.json
What falls if a hole is blown?   python collapse.py blast city.json --at 10,4,0 --radius 8
Where does this load go?         python collapse.py path  city.json piece-id
How do I write a city?           python collapse.py format
Exit code: 0 stands, 1 something falls, 2 stopped while still falling.
Add --film out.mp4 or --still out.jpg (--load for colours by load), --eye x,y,z --look x,y,z, --report out.json.
A game-design check, not engineering. """
import argparse, json, sys, time
import core


def v3(s): return [float(x) for x in s.split(',')]


def main():
    v = sys.argv; i = 1
    while i < len(v)-1:                                                      # so that --at -9,4,0 works as well as --at=-9,4,0
        if v[i] in ('--at', '--eye', '--look'): v[i:i+2] = [v[i]+'='+v[i+1]]
        i += 1
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); a.add_argument('mode', choices=['check', 'blast', 'path', 'format']); a.add_argument('city', nargs='?'); a.add_argument('piece', nargs='?')
    a.add_argument('--at', type=v3); a.add_argument('--radius', type=float, default=8); a.add_argument('--film'); a.add_argument('--still'); a.add_argument('--load', action='store_true'); a.add_argument('--eye', type=v3); a.add_argument('--look', type=v3); a.add_argument('--turn', type=float, default=35); a.add_argument('--up', type=float, default=20); a.add_argument('--zoom', type=float, default=1); a.add_argument('--seconds', type=float, default=10); a.add_argument('--size', default='1280x720'); a.add_argument('--report'); a.add_argument('--rapier', help='folder of @dimforge/rapier3d-compat'); a.add_argument('--sudden', type=float, help='how hard a sudden loss hits: 1.5 for frames and 2 for buildings on walls unless told'); a.add_argument('--rounds', type=int, default=500); a.add_argument('--after-wind', type=float, default=core.AFTER_WIND, help='share of the typhoon that still blows after a blast'); a.add_argument('--after-crowd', type=float, default=core.AFTER_CROWD, help='share of the crowd still there after a blast'); a.add_argument('--top', type=int, default=12)
    o = a.parse_args(); t = time.time()
    if o.mode == 'format' or not o.city: print(core.FORMAT); return
    c = core.City(core.load(o.city), log=print); print(f'{c.name}: {len(c.pieces)} pieces, {c.nb} blocks, {c.nj} joints, read in {c.t_read:.1f} s')
    if o.mode == 'blast' and not o.at: sys.exit('blast needs --at x,y,z')
    t = time.time(); r = core.Run(c, daf=o.sudden, blast=(o.at, o.radius) if o.mode == 'blast' else None, max_rounds=o.rounds, after_blast_wind=o.after_wind, after_blast_crowd=o.after_crowd).go(); s = r.summary(); took = time.time()-t; rep = r.report()
    if o.mode == 'path':
        if not o.piece or o.piece not in c.index: sys.exit(f'no piece called {o.piece}')
        print('\n'.join(r.path(o.piece))); return
    verdict = 'STANDS' if s['fell'] == 0 else f"{100*s['share']:.0f}% OF THE BUILT VOLUME FALLS" if s['share'] >= .005 else f"{s['fell']} small blocks fall"
    if o.mode == 'blast': verdict = f"{s['blown']} blocks blown out, {s['fell']-s['blown']} more fall: {100*s['share']:.1f}% of the built volume"
    if s['ground_lost'] and s['fell'] == 0: verdict = f"{s['ground_lost']} blocks of loose ground slump"
    if s['stopped']: verdict = 'STILL COMING DOWN, at least: '+verdict+'. Ask for more --rounds'
    print(f'{verdict}. {took:.1f} s, {s["rounds"]} rounds'); why = {}
    for q in rep:
        if q['reason'] and q['fell'] > 0: why.setdefault(q['reason'], []).append((q['round'], q['id']))
    for k, v in sorted(why.items(), key=lambda q: min(q[1])[0]): print(f"  {k}: {len(v)} pieces, first {', '.join(i for _, i in sorted(v, key=lambda q: q[0])[:5])}")
    for k, (n, g) in list(core.near_miss(c, r).items())[:o.top]: print(f'  {k} is {g} m short of touching {n}')
    if s['fell'] == 0 and s['broke']:
        n = {}
        for j in np.flatnonzero(r.broke): k = ' and '.join(c.pieces[c.pc[x]]['id'] if x >= 0 else 'ground' for x in (c.ja[j], c.jb[j])); n[k] = n.get(k, 0)+1
        print(f"stands, but {s['broke']} joints broke on the way: not sound until they hold"); [print(f'  between {k}') for k in list(n)[:o.top]]
    hot = [q for q in sorted(rep, key=lambda q: -q['load']) if q['load'] >= core.WORK*100]; print(f'over the working limit ({core.WORK*100:.0f}% of breaking): {len(hot)} pieces') if hot else print('nothing is over the working limit')
    for q in hot[:o.top]: print(f"  {q['load']:6.0f}%  {q['id']} ({q['kind']}): {q['limit']}")
    odd = r.odd(); print(f'not wrong, but not how people build: {len(odd)}') if odd else None
    same = {}; [same.setdefault(m, []).append(i) for i, m in odd]; [print(f"  {', '.join(v[:4])}{f' and {len(v)-4} more' if len(v) > 4 else ''}: {m}") for m, v in list(same.items())[:o.top]]
    if o.report: json.dump(dict(summary=s, pieces=rep, odd=odd, rounds=[{k: v for k, v in h.items() if k != 'on'} for h in r.history]), open(o.report, 'w'), indent=1)
    if o.film or o.still:
        import film
        if o.rapier: film.RAPIER = o.rapier
        size = tuple(int(x) for x in o.size.split('x')); cam = dict(eye=o.eye, look=o.look) if o.eye else dict(turn=o.turn, up=o.up, zoom=o.zoom)
        if o.still: film.still(r, o.still, 'load' if o.load else 'natural', size, [c.name, verdict], **cam)
        if o.film: film.film(r, o.film, seconds=o.seconds, size=size, **cam)
    sys.exit(2 if s['stopped'] else 0 if s['fell']+s['ground_lost'] == 0 or o.mode == 'blast' else 1)


if __name__ == '__main__': main()
