"""parts.py : which run covers which part of the skeleton, and what no run covers. Ends with 1 if anything is left over.
parts.py run [name ...] [fine=1] [fast=1] [load=2] [empty=1] [wind=1.2] [-v] : make those runs (all of them if none is named), one line each. The repaired tester decides; fast=1 is the quick one, for a first look only.
parts.py margin [name ...] [fine=1] : each run at 1.0, 1.2, 1.5 and 2.0 times the wind, until something falls.
RUNS is the one list. A part that is added to the drawing and to no run shows up here by itself."""
import quick      # first: it sets the number of threads before numpy is loaded
import os, sys, io, tempfile, contextlib, collections
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
RUNS={
 'hall':      'prow,square*,fooktak*',
 'main':      'lantern,line,rail,cross*,low*,land.cross*,land.low*,lantern W*,lantern E*,land.lantern*',
 'spur':      'lantern,prow,spur*',
 'gauge':     'gauge*,land.gauge*,high*,land.high*,arch*',
 'west':      'well*,land.well*,road.rim*,west road,land.road W,land.road SW',
 'drum':      'drum*,land.drum*,road SE,road E,land.road SE,land.road E',
 'new tower': 'drum*,land.drum*,road SE,road E,land.road SE,land.road E,u.new*',
 'dam':       'dam*,ferry house*',
 'zero':      'zero*,ridge*,station*,terminus*,tunnel*',
 'storm':     'prow*,storm*',
 'cable':     'cable*',
 'stairs':    'rise*'}
def said(f):
    """a zero in the storm counts only if core.py says that the run is an answer"""
    if not f: return ''
    return f"  VERDICT {f['verdict']}{'' if f['verdict'] else ', SO NO NUMBER OF THIS RUN COUNTS'}, repeatable {f.get('repeatable','not told')}{', TOO LATE FOR ONE THREAD, SO THIS RUN DOES NOT COUNT' if f.get('repeatable') is False else ''}: no rest {f['norest']}, sunk {f['sunk']}, skids {f['skids']}, gusts without an end in all rounds {f['gusts_open']}; feet that lift in a gust, in any round: {len(f['up'])}, at most {f['most']} at once {f['up'][:4]}, deepest {f['deep'][0]*1000:.0f} mm at {f['deep'][1]}"+(f", no end in {f['noend']} of {f['gusts']} gusts" if f['noend'] else '')+' '
def hit(g,names): return any(g==n or g.startswith(n+'.') or (n.endswith('*') and g.startswith(n[:-1])) for n in names.split(','))      # the same rule as teststand.pick
def cover(pieces):
    c=collections.Counter(q['g'] for q in pieces); top=collections.defaultdict(lambda:[0,set(),0])
    for g,n in c.items():
        r=[k for k,p in RUNS.items() if hit(g,p)]; t=top['.'.join(g.split('.')[:2]) if g.startswith(('land.','road.')) else g.split('.')[0]]; t[0]+=n; t[1]|=set(r); t[2]+=0 if r else n
    return top
def dropped(T):
    """pieces that a run picks and that never reach the tester: export() passes over some kinds without a word"""
    d,_=T.export([dict(q) for q in T.PC],'all'); ids={p['id'] for p in d['pieces']}; stems=set(ids)
    for i in ids:
        while '.' in i: i=i.rsplit('.',1)[0]; stems.add(i)
    out=collections.defaultdict(list); [out[q['kind']].append(q['id']) for q in T.PC if q['id'] not in stems]; return dict(out)
if __name__=='__main__':
    A=sys.argv[1:]; opt=dict(a.split('=',1) for a in A if '=' in a); v='-v' in A; words=[a for a in A if '=' not in a and a[0]!='-']; what=words[0] if words else 'list'; which=words[1:] or list(RUNS)
    with tempfile.TemporaryDirectory() as tmp:
        quick.build(tmp,'newtower,band'); os.chdir(tmp+'/city'); sys.path[:0]=[tmp+'/city',ROOT+'/collapse-fast']; os.environ.setdefault('COLLAPSE',ROOT+'/collapse'); sys.argv=['teststand.py']
        for k,x in opt.items(): os.environ[k.upper()]=x
        import teststand as T, stand
        if what=='list':
            top=cover(T.PC); [print(f'{k:24} {n:5} pieces  {", ".join(sorted(r)) or "NO RUN"}{"  and "+str(m)+" pieces in NO RUN" if m and r else ""}') for k,(n,r,m) in sorted(top.items())]; left={k:m for k,(n,r,m) in top.items() if m}; print('covered by no run:',sum(left.values()),'pieces',left); gone=dropped(T); print('in a run, but left out of the model by teststand.export():',sum(len(x) for x in gone.values()),'pieces',{k:(len(x),x[:3]) for k,x in gone.items()}); os.chdir(HERE); sys.exit(bool(left or gone))
        def go(n,w):
            os.environ['WIND']=str(w); b=io.StringIO()
            try:
                with contextlib.redirect_stdout(b): r=T.run(RUNS[n],v=int(v),tester=stand if opt.get('fast') else None)
            except SystemExit as e: print(b.getvalue()); print(f'{n:10} wind x{w}  NO RESULT: {e}',flush=True); return None
            [print('  ',l.strip()[:400]) for l in b.getvalue().split('\n') if not v and ('really pushed' in l or 'leaning load' in l or 'EMPTY ST' in l or 'slender,' in l or 'posts of rock' in l or 'WRONG CHOICE' in l or 'NOT T' in l or 'BOLTED' in l or 'SMALL BL' in l or 'KEPT WH' in l or 'NOT PINS' in l or 'slivers' in l or 'TIED TO' in l or 'TOO STRICT' in l or 'SHEAR BARS' in l or 'ON AIR' in l or 'over the working' in l)]
            if v: print(b.getvalue())
            return r
        for n in which:
            for w in ((1.,1.2,1.5,2.) if what=='margin' else (float(opt.get('wind',1)),)):
                r=go(n,w)
                if r is None: break
                f=[x.split('.arch')[0] for x in r['fallen']]; print(f'{n:10} wind x{w}{" EMPTY" if os.environ.get("EMPTY")=="1" else ""}  fell {r["fell"]} of {r["of"]}  input errors {r["errors"]}  core.py {r.get("tester") or "NOT USED, quick look"}{said(r.get("feet"))}{"" if r["fell"] or os.environ.get("FINE") else "  BIG BLOCKS ONLY, NOT PROVED"}{"  LEANING LOAD DROPPED" if r.get("lean")=="DROPPED" else ""}  {list(dict.fromkeys(f))[:7]}',flush=True)
                if what=='margin' and r['fell']: break
        os.chdir(HERE)
