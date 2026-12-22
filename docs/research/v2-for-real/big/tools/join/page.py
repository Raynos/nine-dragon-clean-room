"""Write each owner's list into ../../city/JOIN.md, between the two marks.   python page.py
What is mended disappears by itself at the next join. What an owner leaves on purpose goes, with his reason, under "Left on purpose" in the page: that part is written by hand and never touched here."""
import collections, json, os, re, textwrap
from shapes import D, V
C=json.load(open(D+'/clash.json')); U=json.load(open(D+'/untested.json')); T=json.load(open(D+'/tests.json')) if os.path.exists(D+'/tests.json') else None
assert U['version']==V['id'] and (not T or T['version']==V['id']), 'the lists are of another join: run clash.py, untested.py and parts.py first'
PAGE=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/city/JOIN.md'; WHO=dict(skeleton='Skeleton',band='The band at 0 m (skeleton)',under='Under city',upper='Upper city')
at=lambda c:'('+', '.join(str(round(v)) for v in c)+')'; L=collections.defaultdict(lambda:collections.defaultdict(list)); fam=lambda i:re.sub(r'\d+','N',i)
def group(rows,name,where):
    g=collections.defaultdict(list); [g[fam(name(r))].append(r) for r in rows]
    return [f"`{name(r[0])}`"+(f' and {len(r)-1} like it' if len(r)>1 else '')+f' at {where(r[0])}' for r in g.values()]
for k,t in (('A','In no collapse run'),('B','Left out by the export')):
    for key,ids in U[k].items(): o,f=key.split(': ',1); L[o][t].append(f'`{f}`: {len(ids)} pieces, such as `{ids[0]}`')
own=lambda i:'under' if i.startswith('d.') else 'upper' if i.startswith('u.') else 'skeleton'
for a,b in U['C']: L[own(a)]['Tested without what it stands on'].append(f'`{a}` on `{b}`')
g=collections.defaultdict(list); [g[fam(str(r[0]))].append(r) for r in U['D']]
for r in g.values(): L[own(str(r[0][0]))]['Floors that are only drawn: make them real, or put a rail and take them out of the walkable list'].append(f'`{r[0][0]}`: {len(r)}, the first at {at(r[0][1:4])}')
short=lambda s,n=60:s if len(s)<=n else s[:n]+'...'
small=collections.defaultdict(list)
for q in C['inside']:
    for o in sorted(set(q['owners'])):
        if q['volume']<3: small[o].append(f"`{q['a']}` with `{q['b']}`")
        else: L[o]['Pieces inside each other'].append(f"`{q['a']}` and `{q['b']}` at {at(q['at'])}: {q['volume']:.0f} m3, {q['deep']:.1f} m deep")
for o,s in small.items(): L[o]['Pieces inside each other'].append(f'Less than 3 m3 each, {len(s)} pairs: '+', '.join(s))
if os.path.exists(D+'/walked.json'):
    K=json.load(open(D+'/walked.json')); assert K['version']==V['id'],'walk.py is of another join'; g=collections.defaultdict(list)
    for q in K['floors']:
        if q['how']!='reached': i=q['id'].split('.'); g[own(q['id']),re.sub(r'\d+$','','.'.join(i[:2]) if i[0] in('u','d','rise') else i[0])].append(q)
    for (o,f),r in sorted(g.items(),key=lambda t:-len(t[1])):
        c=[q for q in r if q['how']=='cut off']; y=[q['at'][1] for q in r]
        if len(r)>=5: L[o]['Not reached on foot from the start square'].append(f"`{f}`: {len(c)} floors cut off, on {len({q['ground'] for q in c})} separate pieces of ground"+(f', and {len(r)-len(c)} with no room to stand' if len(r)>len(c) else '')+f', y {min(y):.0f} to {max(y):.0f}')
g=collections.defaultdict(list); [g[q['by_owner'],q['by'][0].split('.')[0]+'.'+q['by'][0].split('.')[1] if '.' in q['by'][0] else q['by'][0],q['owner']].append(q) for q in C['street'] if q['narrowest']<1.2 and not (q['by'][0].startswith('square') and q['floor'].startswith('prow'))]
for (o,b,f),r in g.items():
    s=f"`{r[0]['floor']}`"+(f' and {len(r)-1} more' if len(r)>1 else '')+f" at {at(r[0]['at'])}: {r[0]['narrowest']} of {r[0]['width']:.0f} m left beside `{r[0]['by'][0]}`"
    for w in sorted({o,f}): L[w]['Streets with less than 1.2 m left'].append(s)
for q in C['air']: L[q['owner']]['In air that must stay clear'].append(f"`{q['piece']}` at {at(q['at'])}, {q['deep']} m into {q['air']}")
for r in collections.OrderedDict((q['piece'],q) for q in C['hangs']).values(): L[r['owner']]['No touching way to the rock'].append(f"`{r['piece']}` at {at(r['at'])}, said to stand on {', '.join('`'+v+'`' for v in r['on'])}")
g=collections.defaultdict(list); [g[q['owner'],fam(q['floor']) if q['owner']!='upper' else re.sub(r'\.\d+$','.N',q['floor'])].append(q) for q in C['buried']]
for (o,_),r in g.items(): L[o]['Floors inside the rock, with no room cut'].append(f"`{r[0]['floor']}`"+(f' and {len(r)-1} like it' if len(r)>1 else '')+f" at {at(r[0]['at'])}: up to {r[0]['inside']} m in")
for q in C['kept']:
    if q['building']!='u.new': L[q['owner']]['In space the skeleton keeps'].append(f"`{q['piece']}` at {at(q['at'])}: {q['deep']} m into {q['space']}")
OTHER='Tested in another shape, weight or strength than drawn'
S=json.load(open(D+'/asdrawn.json')); assert S['version']==V['id'],'asdrawn.py is of another join'
say={'stand-in':'Another body is tested in their place','shape':'Another shape','hollow box':'Houses, each tested as one hollow box','hand mark':'Bolted by a mark, with a sum by hand','extra block':'Held by a concrete block that is tested but not drawn','weight':'Weight set by hand','material':'Look like another material'}
for k,words in say.items():
    for o in ('skeleton','band','under','upper'):
        b=sorted((q for q in S['buildings'] if q['own']==o and q['sort']==k),key=lambda q:-q['n'])
        if not b: continue
        more=lambda q:(f", {q['volume']:.0f}% of the drawn volume" if q.get('volume') else '')+(f", {q['why'][0][0]}" if k in('material','weight') and q['why'][0][0] else '')
        L[o][OTHER].append(f"{words}: {sum(q['n'] for q in b)} pieces, {sum(q['blocks'] for q in b)} blocks in the test. Most in "+', '.join(f"`{q['building']}` ({q['n']}{more(q)})" for q in b[:5])+(f', and {len(b)-5} more' if len(b)>5 else ''))
FEET='Feet drawn into other feet or buildings'
F=json.load(open(D+'/feet.json')); assert F['version']==V['id'],'feet.py is of another join'; g=collections.defaultdict(list); rest=collections.Counter(); [g[tuple(q['owners']),q['sort'],fam(q['a']),fam(q['b'])].append(q) for q in F['pairs'] if q['tell']]
for (o,s,a,b),r in sorted(g.items(),key=lambda t:(len(set(t[0][0]))<2,-max(q['deep']*q['plan'] for q in t[1]))):
    q=max(r,key=lambda q:q['deep'])
    if len(set(o))==1 and sum(1 for s_ in L[o[0]][FEET] if not s_.startswith('With'))>=15: rest[o[0]]+=len(r); continue
    for w in sorted(set(o)): L[w][FEET].append(('With another owner: ' if len(set(o))>1 else '')+f"{q['a']} in {q['b']}"+(f', and {len(r)-1} like it' if len(r)>1 else '')+f": {q['deep']} m deep over {q['plan']} m2, carrying {q['mn'][0]:.1f} and {q['mn'][1]:.1f} MN, at {at(q['at'])}")
for o,k in rest.items(): L[o][FEET].append(f'{k} more pairs inside this lane; feet.py names them')
n=sum(S['total'].values()); dr,ho=S['total'].get('as drawn',0),S['total'].get('hollow box',0); none=sum(len(l) for k in 'AB' for l in U[k].values()); walked=sum(q['how']=='reached' for q in K['floors'])
four=['Four numbers of this join:','',f"- pairs of buildings inside each other: **{len(C['inside'])}**",f"- pieces that no test sees: **{none}** of {n}",f"- floors reached on foot: **{walked}** of {len(K['floors'])}",f"- pieces tested as they are drawn: **{dr/n*100:.0f}%** ({dr} of {n}). Another {ho/n*100:.0f}% are houses: one box in the drawing, one hollow box in the test",'']
print('\n'.join(four))
out=[f"Joined {V['joined'][11:16]}, city `{V['id']}`: "+', '.join(f"{n} {k}" for k,n in V['pieces'].items())+' pieces.','',*([f"Built from commit `{V['commit']}`. The last change of each lane in it:",'']+[f"- {w}: `{c.split(' ',1)[0]}` {c.split(' ',1)[1]}" for w,c in V['lanes'].items()]+[''] if V.get('lanes') else []),*four]
MUST=('Feet drawn into','In no collapse run','Left out by the export','Tested without what it stands on','Floors that are only drawn')
for o in ('skeleton','band','under','upper'):
    out+=[f'### {WHO[o]}','']
    for t in sorted(L[o],key=lambda t:not t.startswith(MUST)): out+=[f"**{'MUST. ' if t.startswith(MUST) else ''}{t}** ({len(L[o][t])})",'']+[f'- [ ] {s}' for s in L[o][t]]+['']
    if not L[o]: out+=['Nothing is left.','']
wrap=lambda l:textwrap.fill(l,88,subsequent_indent='  ' if l.startswith('- ') else '',break_long_words=False,break_on_hyphens=False) if l else l
t=open(PAGE).read(); a,b='<!-- lists: written by tools/join/page.py -->','<!-- end of lists -->'; assert t.count(a)==1 and t.count(b)==1
with open(PAGE,'w') as f: f.write(t[:t.index(a)+len(a)]+'\n\n'+'\n'.join(wrap(l) for l in out)+'\n'+t[t.index(b):])
print({o:{k:len(v) for k,v in d.items()} for o,d in L.items()})
