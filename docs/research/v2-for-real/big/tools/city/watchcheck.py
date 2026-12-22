"""watchcheck.py : does teststand.py's runner (Watched) change nothing in core.py's answer?   ../collapse/venv/bin/python watchcheck.py
1. The old great arch in a gust (watch-arch.json.gz) must fall, through the runner just as through core.py alone. With a counter that wrote over core.py's limit of tries, a gust got no try at all.
2. A run whose gusts get no try must not say that it is an answer.
3. teststand.py must stop if core.py takes one of the watcher's names."""
import os; os.environ['VECLIB_MAXIMUM_THREADS']='1'
import sys, json, gzip, tempfile, io, contextlib; sys.dont_write_bytecode=True
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); tmp=tempfile.TemporaryDirectory(); json.dump([],open(tmp.name+'/pieces.json','w')); os.environ['PIECES']=tmp.name
import numpy as np, teststand as T, core
D=json.load(gzip.open(HERE+'/watch-arch.json.gz','rt')); q=lambda *a:None; bad=0
def go(kind,change=None):
    c=T.City(json.loads(json.dumps(D['city'])),log=q); c.wx=np.array(D['wx'],float); c.wz=np.array(D['wz'],float); r=kind(c,log=q)
    if change: change(r)
    return r.go()
def say(what,ok,more): global bad; bad+=not ok; print(f"{'right' if ok else 'WRONG'}  {what}: {more}",flush=True)
a=go(core.Run).summary(); w=go(T.Watched); b=w.summary(); f=T.feet(w)
say('the old arch falls, watched or not',a['fell']==b['fell']>2000 and a['norest']==b['norest'],f"core.py alone {a['fell']} of {a['of']}, through teststand.py {b['fell']} of {b['of']}; verdict {a['verdict']} and {b['verdict']}; {f['gusts']} gusts with lifting feet, {f['noend']} without an end")
say('every gust was worked out at least once',f['gusts']>0 and all(e['tried'] for e in w.seen_gusts),f"fewest looks at the stiffness in one gust: {min(e['tried'] for e in w.seen_gusts)}")
keep=core.GUST_TRIES; core.GUST_TRIES=0      # core.py's limit, a name of its module since 4da7a57e
try: r=go(T.Watched); say('no try, no answer',not r.verdict and not r.summary()['verdict'],f"verdict {r.verdict}, fell {r.summary()['fell']}")
except Exception as e: say('no try, no answer',True,f'the run stops: {type(e).__name__}: {str(e)[:120]}')
core.GUST_TRIES=keep
with tempfile.NamedTemporaryFile('w',suffix='.py') as t:
    t.write(open(core.__file__).read()+'\n# self.seen_gusts = 0\n'); t.flush(); old=core.__file__; core.__file__=t.name
    try: T.own_names(); say('a taken name is found',False,'it went on')
    except SystemExit as e: say('a taken name is found',True,str(e)[:140])
    core.__file__=old
sys.exit(bool(bad))
