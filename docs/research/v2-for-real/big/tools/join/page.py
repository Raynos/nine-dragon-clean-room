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
PN=json.load(open(D+'/pins.json')); assert PN['version']==V['id'],'pins.py is of another join'
for q in PN['bad']: L[q['lane'] if q['lane'] in WHO else 'skeleton']['Pins that hold like clamps'].append((q['lane'].capitalize()+': ' if q['lane'] not in WHO else '')+f"`{q['piece']}` on `{q['on']}`: {q['joints']} joints, {q['metres']} m, at {at(q['at'])}")
if os.path.exists(D+'/hang.json'):
    HG=json.load(open(D+'/hang.json')); assert HG['version']==V['id'],'hang.py is of another join'
    for q in HG['hang']: L[q['owner']]['Hangs from what it should carry'].append(f"`{q['piece']}` at {at(q['at'])}, from {', '.join('`'+v+'`' for v in q['by'][:3])}")
for r in collections.OrderedDict((q['piece'],q) for q in C['hangs']).values(): L[r['owner']]['No touching way to the rock'].append(f"`{r['piece']}` at {at(r['at'])}, said to stand on {', '.join('`'+v+'`' for v in r['on'])}")
g=collections.defaultdict(list); [g[q['owner'],fam(q['floor']) if q['owner']!='upper' else re.sub(r'\.\d+$','.N',q['floor'])].append(q) for q in C['buried']]
for (o,_),r in g.items(): L[o]['Floors inside the rock, with no room cut'].append(f"`{r[0]['floor']}`"+(f' and {len(r)-1} like it' if len(r)>1 else '')+f" at {at(r[0]['at'])}: up to {r[0]['inside']} m in")
for q in C['kept']:
    if q['building']!='u.new': L[q['owner']]['In space the skeleton keeps'].append(f"`{q['piece']}` at {at(q['at'])}: {q['deep']} m into {q['space']}")
OTHER='Tested kinder than drawn: deeper, bigger, stronger or lighter'
S=json.load(open(D+'/asdrawn.json')); assert S['version']==V['id'],'asdrawn.py is of another join'; SIZE={q['id']:(q['own'],q['size']) for q in json.load(open(D+'/all/pieces.json'))}; g=collections.defaultdict(list)
for i,v in S['kinder'].items():
    o=SIZE[i][0]; f=i.split('.'); g[o,re.sub(r'\d+$','','.'.join(f[:2]) if f[0] in('u','d') else f[0]),re.sub(r'[\d-]+$','',f[-1]) or 'N',tuple(sorted(v))].append((min(v.values()) if min(v.values())<1 else max(v.values()),i,v))
for (o,f,e,w),r in sorted(g.items(),key=lambda t:-len(t[1])):
    if sum(1 for _ in L[o][OTHER])>=30: continue
    r.sort(); m=r[len(r)//2]; L[o][OTHER].append(f"`{f}`, `{e}`: {len(r)} pieces, "+'; '.join(k+(f" {v:.2f} times" if v!=1 else '') for k,v in m[2].items())+f". Such as `{m[1]}`")
FEET='Feet drawn into other feet or buildings'
F=json.load(open(D+'/feet.json')); assert F['version']==V['id'],'feet.py is of another join'; g=collections.defaultdict(list); rest=collections.Counter(); [g[tuple(q['owners']),q['sort'],fam(q['a']),fam(q['b'])].append(q) for q in F['pairs'] if q['tell']]
for (o,s,a,b),r in sorted(g.items(),key=lambda t:(len(set(t[0][0]))<2,-max(q['deep']*q['plan'] for q in t[1]))):
    q=max(r,key=lambda q:q['deep'])
    if len(set(o))==1 and sum(1 for s_ in L[o[0]][FEET] if not s_.startswith('With'))>=15: rest[o[0]]+=len(r); continue
    for w in sorted(set(o)): L[w][FEET].append(('With another owner: ' if len(set(o))>1 else '')+f"{q['a']} in {q['b']}"+(f', and {len(r)-1} like it' if len(r)>1 else '')+f": {q['deep']} m deep over {q['plan']} m2, carrying {q['mn'][0]:.1f} and {q['mn'][1]:.1f} MN, at {at(q['at'])}")
for o,k in rest.items(): L[o][FEET].append(f'{k} more pairs inside this lane; feet.py names them')
n=sum(S['total'].values()); none=sum(len(l) for k in 'AB' for l in U[k].values()); FL=json.load(open(D+'/floors.json')); assert FL['version']==V['id'],'floors.py is of another join'; st=FL['street']; pl=FL['places']; AF=D+'/plan-all.json'; AR=json.load(open(AF)).get('sum') if os.path.exists(AF) else None
four=['**First line:** '+V.get('first','no answer yet')+'.','','The numbers of this join:','',f"- pairs of buildings inside each other: **{len(C['inside'])}**",f"- pieces that no test sees: **{none}** of {n}",f"- pieces tested as drawn or on the safe side: **{int(100*S['safe']/n)}%** ({S['safe']} of {n}); tested kinder than drawn: **{len(S['kinder'])}**",f"- streets, galleries, bridges and stairs reached on foot: **{st.get('reached',0)}** of {sum(st.values())}",f"- places of the missions reached on foot: **{sum(p['how']=='reached' for p in pl)}** of {len(pl)}{'' if FL.get('steep') else ' (not sure, see below)'}",f"- house blocks with a reached street at the wall: **{FL['homes'][0]}** of {FL['homes'][1]}"]
if AR: assert AR['version']==V['id'],'the air check is of another join'; four.append(f"- pieces in the air, by what is drawn: **{AR['floating']}**; held at one side only: **{AR['oneSide']}**; on too small a seat: **{AR['other']}**; decks too thin if they were concrete: **{AR['decksAsConcrete']}**")
four+=['','The whole way on foot:','']+([] if FL.get('steep') else ['Not sure yet, and the places of the missions neither: the walker still climbs bare rock','that is too steep for the hero. A yes may be too kind; a no stays a no.',''])+[f"- {'yes' if ok else '**no**'}: {t_}{'; '+d if d else ''}" for t_,ok,d in FL['ways']]+['']
SE_=json.load(open(D+'/stepped.json')) if os.path.exists(D+'/stepped.json') else None
if SE_ and SE_['version']==V['id']:
    four+=[f"Walls cast together whose level joints lie at different heights read too stiff,",f"on the kind side, and with false shear: **{SE_['uneven']:,}** of {SE_['all']:,} upright seams",f"between two carrying blocks. A part over {SE_['tall']:.0f} m high with such seams is OPEN,",'whatever the storm says. The guess of the false shear is on the high side.','','| Part               | Owner    | High, m | Uneven |    Of | Over 2 MPa |      |','|--------------------|----------|--------:|-------:|------:|-----------:|------|']
    four+=[f"| {q['part'][:18]:18s} | {q['own'][:8]:8s} | {q['height']:7d} | {q['n']:6,} | {q['seams']:5,} | {q['over2']:10,} | {'OPEN' if q['height']>SE_['tall'] else '    '} |" for q in SE_['rows'][:25]]+['']+([f"{len(SE_['rows'])-25} more parts have {sum(q['n'] for q in SE_['rows'][25:]):,} between them; stepped.py names them.",''] if len(SE_['rows'])>25 else [])
SR_=json.load(open(D+'/share.json')) if os.path.exists(D+'/share.json') else None
if SR_ and SR_['version']==V['id']:
    four+=[f"**Tested as drawn, for the lock: {int(SR_['share'])}%** of {SR_['pieces']:,} pieces. {SR_['safe']:,} are as drawn or on the",f"safe side, {SR_['rails']:,} are rails, accepted by name with the weight of open bars, and {SR_['summed']:,} of",f"{SR_['bolted']:,} beams held in the rock have a sum by hand{'' if SR_['bolts'] else ' (not worked out yet)'}. Still open: {SR_['weight']:,} pieces",f"weigh less in the test than drawn, {SR_['other']:,} are deeper, stronger or bigger there.",'','| Rule    | Owner    | Part           | Kind       | Pieces | Test / drawn |','|---------|----------|----------------|------------|-------:|-------------:|']+[f"| {q['rule']:7s} | {q['own']:8s} | {q['part'][:14]:14s} | {q['kind'][:10]:10s} | {q['n']:6,} | {q['off']:12} |" for q in SR_['rows'][:30]]+['']
WD_=json.load(open(D+'/wide.json')) if os.path.exists(D+'/wide.json') else None
if WD_ and WD_['version']==V['id']:
    mw=[q for q in WD_['ways'] if q['main']]; red=[q for q in mw if not q['ok']]
    four+=[f"**How wide the ways are.** A way counts only where it is {WD_['body']} m clear everywhere; the main ways need {WD_['main']:.0f} m, and 1.5 m on stairs.",f"{len(mw)-len(red)} of {len(mw)} main ways have that. The narrow places of the others, each one that no other",'way goes round (right to about 0.15 m):','','| Main way              | Width, m | Where (x, height, z)  | Long, m |','|-----------------------|---------:|-----------------------|--------:|']
    sh=lambda t:re.sub(r'^the ','',t).replace('floor of the gorge, beside the open river','gorge floor').replace('highest place he reaches','highest roof')
    for q in mw:
        if q not in red: four.append(f"| {sh(q['to'])[:21]:21s} |    wide  | {'':21s} | {'':7s} |"); continue
        for h in sorted(q['narrow'],key=lambda h:h['width'])[:8]: four.append(f"| {sh(q['to'])[:21]:21s} | {h['width']:8} | {str(tuple(round(v) for v in h['at'])):21s} | {h['metres']:7} |")
    four+=['','Doors and stairs inside houses need 1.2 m; they are not drawn yet, so nothing is said about them.','']
ST_=json.load(open(D+'/stops.json')) if os.path.exists(D+'/stops.json') else None
if ST_ and ST_['version']==V['id']:
    gp=lambda q:f"only {q['width']} m wide"+(' beside '+' and '.join('`'+v+'`' for v in q['by']) if q['by'] else ', between edges') if 'width' in q else ('stopped by '+' and '.join('`'+v+'`' for v in q['by'])) if q['by'] else f"no floor for {q['along']} m along and {abs(q['up'])} m {'up' if q['up']>=0 else 'down'}, to `{q['piece']}`"
    four+=[f"**Places of the missions he does not reach: {len(ST_['places'])}.** The first thing on the way that stops him, and whose it is:",'']
    for r in ST_['places']: four+=textwrap.wrap(f"- {r['place'][0].upper()+r['place'][1:]} (M{r['missions'].replace(' ',', ')}): "+(f"{r['owner']}, at {at(r['at'])}, {gp(r)}"+(f"; {r['links']-1} more behind it" if r['links']>1 else '') if 'along' in r else r['how'])+'.',110,subsequent_indent='  ',break_long_words=False,break_on_hyphens=False)
    four+=['',f"**Closed homes: {ST_['shut']:,}.** The single links that would open most of them:",'','| Owner    | Homes | Behind | Where (x, height, z)  | To                       |','|----------|------:|-------:|-----------------------|--------------------------|']
    four+=[f"| {r['owner'][:8]:8s} | {r['homes']:5,} | {r['behind']-r['homes']:6,} | {str(tuple(round(v) for v in r['at'])):21s} | {r['piece'][:24]:24s} |" for r in ST_['links'][:11] if r['at']]+['','"Homes" open by this link alone; those "behind" it need another one as well.','']
OWES={'the station, its hall':'skeleton','the station, its platform':'skeleton','the terminus in the rock':'skeleton','the company lift':'skeleton','the storm doors':'skeleton','the burial wall and stair':'under','the water main':'upper','the cells':'upper','the New Tower, floor 40':'upper'}      # the lead's decision of 22 December
HF_=D+'/homeways.json'
if os.path.exists(HF_):
    HW=json.load(open(HF_)); assert HW['version']==V['id'],'homeways.py is of another join'; KN=('own floor','inside','cut off','nothing'); tot=lambda c:sum(c[k] for k in KN); al={k:HW['below'][k]+HW['above'][k] for k in KN}
    HS=HW['houses']; xyz_=lambda v:f"{v[0]:.0f}, {v[1]:.0f}, {v[2]:.0f}"
    if HW.get('districts'):
        a_,g_=(sum(q[k] for q in HW['districts']) for k in (1,2))
        four+=[f"**For the lock: {100*g_/a_:.0f}% of all homes are in houses that touch joined ground** ({g_:,} of",f"{a_:,}). Needed are 90%, and 80% in every District. The stairs inside come with each",'District. A big tower counts as one house: '+', '.join(f"{k} {'yes' if v[1] else '**no**'}" for k,v in HW['big'].items())+'.','"In" are homes in reached houses. "Own floor" are homes with a way from their own','floor; that is for later, not for the lock.','','| District             |  Homes |     In | Share | Own floor |            |','|----------------------|-------:|-------:|------:|----------:|------------|']+[f"| {n_:20s} | {t_:6,} | {r_:6,} | {int(100*r_/max(t_,1)):4d}% | {o_:9,} | {'          ' if r_>=.8*t_ else 'under 80% '} |" for n_,t_,r_,o_ in HW['districts']]+['']
    four+=['Houses that touch ground joined to the start, at any storey; the big towers apart:','','| Houses          |   All | Reached | Homes in them | In reached |','|-----------------|------:|--------:|--------------:|-----------:|']+[f"| {n_:15s} | {c['houses']:5,} | {c['reached']:7,} | {c['homes']:13,} | {c['homes_reached']:10,} |" for n_,c in (('Below the start',HS['below']),('Above the start',HS['above']))]+['','Gap from the houses without to the nearest ground he reaches: '+', '.join(f'{k} {v}' for k,v in HW['gaps'].items())+'.',"The big towers' own streets: "+'; '.join(f"`{t}` {s['reached']} of {s['storeys']} storeys reached" if s['storeys'] else f'`{t}` has no street in the model' for t,s in HW['towers'].items())+'.','','The houses without, most homes first:','','| House                  | Homes | At              | Nearest reached | Along |  Up |','|------------------------|------:|-----------------|-----------------|------:|----:|']+[f"| {'`'+r['house']+'`':22s} | {r['homes']:5d} | {xyz_(r['at']):15s} | {xyz_(r['near']):15s} | {r['along']:5.1f} | {r['up']:3.0f} |" for r in HW['shut']]+['']
    four+=[f"Homes with a way on foot from their own floor to the start: **{al['own floor']:,}** of {tot(al):,}. \"Inside\": only",'at another storey of the same house, so it needs a stair in it. "Cut off": a floor at its wall','that is not joined to the start. "Nothing": no floor at its wall at all.','','| Homes            |    All | Own floor | Inside | Cut off | Nothing |','|------------------|-------:|----------:|-------:|--------:|--------:|']+[f"| {n_:16s} | {tot(c):6,} | {c['own floor']:9,} | {c['inside']:6,} | {c['cut off']:7,} | {c['nothing']:7,} |" for n_,c in (('Below the start',HW['below']),('Above the start',HW['above']),*((o.capitalize(),c) for o,c in HW['owner'].items()))]+['',f"Of those cut off, {HW['cutoff']['large']:,} lie on the largest grounds listed below, {HW['cutoff']['small']:,} on small ones.",f"The {len(HW['buildings'])} buildings with most homes without a way:",'','| Building       |    All | Own floor | Inside | Cut off | Nothing |','|----------------|-------:|----------:|-------:|--------:|--------:|']+[f"| {'`'+b['building']+'`':14s} | {tot(b):6,} | {b['own floor']:9,} | {b['inside']:6,} | {b['cut off']:7,} | {b['nothing']:7,} |" for b in HW['buildings']]+['']
GF=D+'/grounds.json'
if os.path.exists(GF):
    GR_=json.load(open(GF)); assert GR_['version']==V['id'],'grounds.py is of another join'; xyz=lambda v:f"{v[0]:.0f}, {v[1]:.0f}, {v[2]:.0f}"
    four+=[f"The largest pieces of ground he can't reach, city `{V['id']}`. Walker: {GR_['walker']}.",f"He reaches {GR_['reached']:,.0f} m2. From and to: the nearest pair a street could join.",'','| Area m2 |  Heights m | From            | To              | Along | Whose    |','|--------:|-----------:|-----------------|-----------------|------:|----------|']+[f"| {g['area']:7,.0f} | {g['low']:4.0f}, {g['high']:4.0f} | {xyz(g['level']['here']):15s} | {xyz(g['level']['there']):15s} | {g['level']['along']:5.1f} | {g['owner']:8s} |" for g in GR_['pieces']]+['',f"{GR_['smaller']['all']} smaller pieces have floors on them too: {GR_['smaller']['homes']} with homes, {GR_['smaller']['missions']} with a place of the missions, {GR_['smaller']['neither']} with neither.",'']
owed=[(OWES.get(p['place'],'nobody yet'),p['place'],p['missions'],p['how']) for p in pl if p['how'] in ('no floor to stand on','not in the model')]; four+=['Mission places still owed, by owner:','']+([f"- [ ] {o}: {n_} (M{m.replace(' ',', ')}), {h}" for o,n_,m,h in sorted(owed)] or ['- none'])+['']
for h in ('planned','cut off'): four+=[f"Mission places, {h}: "+(', '.join(f"{p['place']} (M{p['missions'].replace(' ',', ')})" for p in pl if p['how']==h) or 'none')+'.','']
def of(k): p=f'{D}/{k}.json'; q=json.load(open(p)) if os.path.exists(p) else None; return q if q and q['version']==V['id'] else None
if (AL:=of('alone')):      # both numbers for every building that fell
    four+=[f"{AL.get('stamp','')}Alone and in the whole city, wind x{AL['how']['wind']}{', empty streets' if AL['how'].get('empty')=='1' else ''}: {AL['whole'][0]} of {AL['whole'][1]} blocks fall in the whole. Counted are pieces that lose something:",'','| Building           | Pieces | Lost alone | Lost in the whole | Owner |','|--------------------|-------:|-----------:|------------------:|-------|']+[f"| {'`'+q['building']+'`':18s} | {q['pieces']:6d} | {q['alone']:10d} | {q['whole']:17d} | {'known' if q.get('known') else 'NEW' if q['alone'] else 'none':5s} |" for q in AL['buildings']]+['']
if (BG:=of('big')):
    for o,v in BG['big'].items():
        for q in v[:12]: L[o if o in WHO else 'skeleton'][f'Only painted, but over 3 m: make it a measured piece, or take it away. {len(v)} in all, the largest'].append(f"{q['size'][0]:.0f} x {q['size'][1]:.1f} x {q['size'][2]:.0f} m at {at(q['at'])}, surface {q['surface']}")
if (SN:=of('streets')):
    for o,v in SN['bare'].items(): L[o if o in WHO else 'skeleton']['Hangs or spans over 20 m, and has no street name'].append(', '.join(f'`{k}` ({n_})' for k,n_ in collections.Counter(fam(x['piece']) for x in v).most_common(14)))
    for o,v in SN['houses'].items(): L[o if o in WHO else 'skeleton']['Houses on a named street without a right crowd'].append(f"{len(v)}, such as `{v[0][0]}`: {v[0][1]}")
IF=D+'/islands.json'
if os.path.exists(IF):
    I=json.load(open(IF)); assert I['version']==V['id'],'islands.py is of another join'
    for q in sorted(I['islands'],key=lambda q:-q['brings']):
        o='under' if q['own'].startswith('d.') else 'upper' if q['own'].startswith('u.') else 'skeleton'; T_='Gaps on foot, the ones that bring most first'
        if len(L[o][T_])<20: L[o][T_].append(f"`{q['own']}` at {at(q['at'])}: {q['level']} m along and {q['up']:+.1f} m up to `{q['to']}`; joins {q['brings']} floors")
print('\n'.join(four))
out=[f"Joined {V['joined'][11:16]}, city `{V['id']}`: "+', '.join(f"{n} {k}" for k,n in V['pieces'].items())+' pieces.','',*([f"Built from commit `{V['commit']}`. The last change of each lane in it:",'']+[f"- {w}: `{c.split(' ',1)[0]}` {c.split(' ',1)[1]}" for w,c in V['lanes'].items()]+[''] if V.get('lanes') else []),*four]
MUST=('Pins that hold like clamps','Hangs from what','Feet drawn into','In no collapse run','Left out by the export','Tested without what it stands on','Floors that are only drawn')
for o in ('skeleton','band','under','upper'):
    out+=[f'### {WHO[o]}','']
    for t in sorted(L[o],key=lambda t:not t.startswith(MUST)): out+=[f"**{'MUST. ' if t.startswith(MUST) else ''}{t}** ({len(L[o][t])})",'']+[f'- [ ] {s}' for s in L[o][t]]+['']
    if not L[o]: out+=['Nothing is left.','']
wrap=lambda l:l if l.startswith('|') else textwrap.fill(l,88,subsequent_indent='  ' if l.startswith('- ') else '',break_long_words=False,break_on_hyphens=False) if l else l
t=open(PAGE).read(); a,b='<!-- lists: written by tools/join/page.py -->','<!-- end of lists -->'; assert t.count(a)==1 and t.count(b)==1
with open(PAGE,'w') as f: f.write(t[:t.index(a)+len(a)]+'\n\n'+'\n'.join(wrap(l) for l in out)+'\n'+t[t.index(b):])
print({o:{k:len(v) for k,v in d.items()} for o,d in L.items()})
