"""Which streets hang or span and do not say which street they are?   python streets.py [try]
A deck over 20 m long that does not lie on rock needs the word "street" (JOIN.md, Rules): arch, rail, goodnight, one short name per street. The game and the pictures go by it, no test reads it.
Writes streets.json: the streets that have a name with the number of their pieces, and the decks without one by owner. "try" gives it one deck with the word, one without, one on rock and a short one."""
import collections, json, os, re, sys
LONG=20.; DECK=re.compile(r'(deck|span|road|street|bridge)[ .\w-]*$')
def bare(P):
    """decks that hang or span and have no word"""
    return [q for q in P if (q['kind'] in('bridge','truss') or DECK.search(q['id'])) and max(q['size'][0],q['size'][2])>LONG and 'rock' not in q.get('on',()) and not q.get('street')]
if __name__=='__main__':
    if sys.argv[1:]==['try']:
        p=lambda i,l,**k:dict(dict(id=i,kind='bridge',size=[l,1.,6.],on=['pier']),**k); P=[p('a.deck0',30.,street='arch'),p('b.deck0',30.),p('c.deck0',30.,on=['rock']),p('d.deck0',12.)]
        got=[q['id'] for q in bare(P)]; print('without a name:',got,'as it should' if got==['b.deck0'] else 'WRONG'); sys.exit(got!=['b.deck0'])
    D=os.environ['JOIN_DIR'].rstrip('/'); V=json.load(open(D+'/versions.json')); P=json.load(open(D+'/all/pieces.json')); n=collections.Counter(q['street'] for q in P if q.get('street')); B=bare(P); by=collections.defaultdict(list)
    for q in B: by[q.get('own','skeleton')].append(dict(piece=q['id'],long=round(max(q['size'][0],q['size'][2]),1),at=[round(v,1) for v in q['c']]))
    with open(D+'/streets.json','w') as f: json.dump(dict(version=V['id'],named=n,bare=by),f)
    print(f"city {V['id']}: streets with a name: {dict(n) or 'none yet'}. Decks over {LONG:.0f} m that hang or span and have none: {len(B)}")
    for o,v in by.items(): print(f'   {o}: {len(v)}',dict(collections.Counter(re.sub(r'\d+','N',x['piece']) for x in v).most_common(12)))
