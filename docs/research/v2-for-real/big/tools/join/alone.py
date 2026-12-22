"""Each building's number twice: alone, and in the whole city.   python alone.py LAYER1.json [top=10] [only=d.humm0,u.W3d4]
LAYER1.json is what collapse-fast/causes.py writes for a run of the whole city. For every building that lost something there, the same pieces of the same drawing are tested once more with nothing round them but
what they are joined to (the islands of tests.json, from parts.py), in the same wind and load, blocks as drawn. Counted are PIECES of that building that lose at least one block, in both.
More in the whole than alone: a neighbour hits it, leans on it, or it gets more wind or shake there. Then the cause has to get a name. known.txt names the buildings whose owners already know that they fall alone, so that new ones stand out. Writes alone.json. Run it with the fast solver: python ../collapse-fast/fastcore.py alone.py ..."""
import collections, contextlib, io, json, os, re, sys, time
opt=dict(a.split('=',1) for a in sys.argv[1:] if '=' in a); src=os.path.abspath([a for a in sys.argv[1:] if '=' not in a][0]); L=json.load(open(src))
HERE=os.path.dirname(os.path.abspath(__file__)); D=os.environ['JOIN_DIR'].rstrip('/'); A=D+'/all'; V=json.load(open(D+'/versions.json')); K=json.load(open(D+'/tests.json')); assert K['version']==V['id'],'tests.json is of another join: run parts.py'
how=L['how']; os.environ.update(WIND=how['wind'],LOAD=how['load'],FRONT=how.get('front','1'),EMPTY=how.get('empty','0'),PINS='1',PYTHONDONTWRITEBYTECODE='1'); assert how.get('fine','0')=='0','the run of the whole city had small blocks; this compares blocks as drawn'
os.environ.setdefault('COLLAPSE',os.path.dirname(HERE)+'/collapse'); os.chdir(A); sys.path.insert(0,A); sys.argv=['teststand.py']; import teststand as T
I={q['id']:q for q in T.PC}; build=lambda i:'.'.join(i.split('.')[:2 if i.startswith(('u.','d.','rise.')) else 1])      # by the piece's own name, as the table of first causes has it
def own(l):
    """the drawn pieces behind the tester's names"""
    s=set()
    for i in l:
        i=i.split('~')[0]
        while i and i not in I: j=i.split('.',1)[1] if i.split('.')[0] in('bolt','peg','grout','stub','pad') and '.' in i else i.rpartition('.')[0]; i=j
        if i: s.add(i)
    return s
F=own(L['fallen']); W=collections.Counter(build(i) for i in F); isl=[l for t in K['tests'] for l in t['islands']]; have=collections.Counter(build(i) for i in I)
todo=[b for b,_ in W.most_common(int(opt.get('top','10')))] if 'only' not in opt else opt['only'].split(','); assert all(b in have for b in todo),[b for b in todo if b not in have]
old=getattr(sys.modules.get('fastcore'),'CHANGED',None); STAMP=f"STAMP OUT OF DATE: the fast solver was not compared with the repaired tester since {', '.join(old)} changed; its numbers count only after both.py. " if old else ''
print(STAMP+f"city {V['id']}, whole city: {L['fell']} of {L['of']} blocks, wind x{how['wind']}, load x{how['load']}, empty streets {how.get('empty','0')}"); R=[]; KNOWN=[(re.compile(l.split(' | ')[0].strip()),l.split(' | ')[1].strip()) for l in open(HERE+'/known.txt') if ' | ' in l and not l.startswith('#')]; known=lambda b:next((w for q,w in KNOWN if q.match(b)),'')
print('building             pieces  lost in the whole  lost alone  tested with it')
for b in todo:
    sel=sorted({i for l in isl if any(build(i)==b for i in l) for i in l}); s=time.time(); t=io.StringIO(); r=None
    try:
        with contextlib.redirect_stdout(t), contextlib.redirect_stderr(t): r=T.run('alone,'+b,sel=[I[i] for i in sel],name='alone '+b)
    except SystemExit as e: print(f'{b:20s} NO ANSWER: {str(e)[:160]}'); continue
    f=own(r['fallen']); a=sum(build(i)==b for i in f); R.append(dict(building=b,pieces=have[b],whole=W[b],alone=a,beside=len(sel)-have[b],blocks=[r['fell'],r['of']],known=known(b))); print(f'{b:20s} {have[b]:6d} {W[b]:18d} {a:11d}  {len(sel)-have[b]} pieces of others; {r["fell"]} of {r["of"]} blocks; {time.time()-s:.0f} s; {("known: "+known(b)) if known(b) else "NEW" if a else "nothing alone: a victim"}',flush=True)
with open(D+'/alone.json','w') as f: json.dump(dict(version=V['id'],stamp=STAMP,how=how,whole=[L['fell'],L['of']],buildings=R),f)
print(f"{sum(q['whole']>q['alone'] for q in R)} of {len(R)} buildings lose more in the whole city than alone, {sum(q['alone']==0 for q in R)} lose nothing alone")
