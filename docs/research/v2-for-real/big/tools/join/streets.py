"""Which streets hang or span and do not say which street they are?   python streets.py [try]
A deck over 20 m long that does not lie on rock needs the word "street" (JOIN.md, Rules): arch, rail, goodnight, one short name per street. The game and the pictures go by it, no test reads it.
Houses on such a street need a crowd of their own ("live": 2 kPa for each floor in a block), and weigh that much less: otherwise the test takes them for full on both halves, and the effect of half a street stays hidden. The sum of both must stay within 2% of the usual weight. Looked at as the tester gets them.
Writes streets.json: the streets that have a name with the number of their pieces, and the decks without one by owner. "try" gives it one deck with the word, one without, one on rock and a short one, and four houses."""
import collections, json, os, re, sys
LONG=20.; DECK=re.compile(r'(deck|span|road|street|bridge)[ .\w-]*$')
def bare(P):
    """decks that hang or span and have no word"""
    return [q for q in P if (q['kind'] in('bridge','truss') or DECK.search(q['id'])) and max(q['size'][0],q['size'][2])>LONG and 'rock' not in q.get('on',()) and not q.get('street')]
def houses(P):
    """houses that stand on a street with a name, or on another house that does"""
    I={q['id']:q for q in P}; on={q['id'] for q in P if q.get('street')}; n=0
    while n!=len(on): n=len(on); on|={q['id'] for q in P if q['kind']=='shell' and on&set(q.get('on',()))}
    return [i for i in on if I[i]['kind']=='shell']
def crowd(p,rho,cell=6.):
    """what is wrong with one house as the tester gets it. rho: the usual weight of its kind, kN/m3"""
    if not p.get('live'): return 'no crowd of its own'
    h=p['size'][1]; b=h/max(1,-(-(h-.01)//cell)); t=(p.get('weight',rho)*b+p['live'])/(rho*b); return None if abs(t-1)<=.02 else f'weighs {t:.2f} times the usual with its crowd'
if __name__=='__main__':
    if sys.argv[1:]==['try']:
        p=lambda i,l,**k:dict(dict(id=i,kind='bridge',size=[l,1.,6.],on=['pier']),**k); P=[p('a.deck0',30.,street='arch'),p('b.deck0',30.),p('c.deck0',30.,on=['rock']),p('d.deck0',12.)]
        got=[q['id'] for q in bare(P)]; h=lambda i,on,**k:dict(dict(id=i,kind='shell',size=[6.,6.,6.],on=[on]),**k); H=[h('h1','a.deck0'),h('h2','a.deck0',live=4.,weight=4.333),h('h3','h2',live=4.),h('h4','b.deck0')]; hs=sorted(houses(P+H)); w=[crowd(q,5.) for q in H[:3]]
        ok=got==['b.deck0'] and hs==['h1','h2','h3'] and w[1] is None and w[0] and w[2]; print('without a name:',got,'; houses on a street with a name:',hs,w,'; as it should' if ok else '; WRONG'); sys.exit(not ok)
    D=os.environ['JOIN_DIR'].rstrip('/'); V=json.load(open(D+'/versions.json')); P=json.load(open(D+'/all/pieces.json')); n=collections.Counter(q['street'] for q in P if q.get('street')); B=bare(P); by=collections.defaultdict(list)
    for q in B: by[q.get('own','skeleton')].append(dict(piece=q['id'],long=round(max(q['size'][0],q['size'][2]),1),at=[round(v,1) for v in q['c']]))
    bad=collections.defaultdict(list); hs=houses(P)
    if hs:
        os.environ.setdefault('COLLAPSE',os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/collapse'); os.chdir(D+'/all'); sys.path.insert(0,D+'/all'); sys.argv=['teststand.py']; os.environ['PINS']='1'
        import contextlib, io, teststand as T, core
        I={q['id']:q for q in T.PC}
        with contextlib.redirect_stdout(io.StringIO()): d,_=T.export([json.loads(json.dumps(q)) for q in T.PC],'streets')
        for p in d['pieces']:
            i=p['id']
            while i and i not in I: i=i.rpartition('.')[0]
            if i in hs and p['kind']=='shell':
                w=crowd(p,core.SHELL[p.get('mat','rc')]['rho'])
                if w: bad[I[i].get('own','skeleton')].append([i,w])
    print(f'houses on a street with a name: {len(hs)}; wrong crowd or weight: {sum(map(len,bad.values()))}')
    for o,v in bad.items(): print(f'   {o}: {len(v)}',v[:8])
    with open(D+'/streets.json','w') as f: json.dump(dict(version=V['id'],named=n,bare=by,houses=bad),f)
    print(f"city {V['id']}: streets with a name: {dict(n) or 'none yet'}. Decks over {LONG:.0f} m that hang or span and have none: {len(B)}")
    for o,v in by.items(): print(f'   {o}: {len(v)}',dict(collections.Counter(re.sub(r'\d+','N',x['piece']) for x in v).most_common(12)))
