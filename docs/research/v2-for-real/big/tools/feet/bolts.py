"""Do the bolts that are drawn take what the tester lets each anchored foot hold? core.py allows an "anchor" 1,000 kPa of its area, several times what two or three bars take: a foot over its bolts here has failed, whatever stood in the run.

    JOIN_DIR=<joined city> python bolts.py [FILE]      FILE: the slide.json that slide.py wrote for that city (else JOIN_DIR/slide.json). Seconds, little memory. Ends with 1 if a foot is over
    python bolts.py check                              the cases it must get right

ONE BOLT: a 30 mm bar, 500 MPa, 1.5 m deep in sound rock, on a pad of C40. Against loads x 1.4: pull 150 kN, across 120 kN (the concrete round the bar gives way before the steel's 170), together (pull/150)^2 + (across/120)^2 at most 0.85.
A LONGER BAR: 270 kN of pull from 3 m deep on, a straight line from 150 between 1.5 and 3 m (the coordinator's word, 22 December). Not twice 150: the first metre of a long bar carries most of the grip, and the steel takes 307. Across stays at 120.
THE ROCK: a row of n bolts s apart lifts one cone of 90 degrees, its face pi x 1.5^2 + 3 (n-1) s; the pull on it at most 35 kPa. That figure is an own careful assumption, not from a source; kept by the coordinator's word, since the cure is only a longer bar. Where to look for a better one (neither read here): Littlejohn and Bruce, Rock anchors, state of the art, part 1: design (Ground Engineering, 1975); Rock Mechanics and Rock Engineering, 2023, doi 10.1007/s00603-023-03689-2.
FORCES: the worst load of the first sum, lifted feet let go; friction under a pressed foot is taken off first. Not in it: what changes after something has fallen, and how near the cliff's edge the bolts are.
HOW MANY: "bars": n on the piece in pieces.json, and "deep": metres if they are longer than 1.5; else the upper city's own count (upper/boltsum.py). What is cast into the rock and not bolted gets "bars": 0 and a sum of its own by hand, in the part's notes.
  A prop's block (stub.X, 2 x 2 m) takes the number of X, a strut's block (pad.X, 1.2 x 1.2 m) that of its strut; there the bars are spread over the block, and the cone starts at its edges.
NEEDLES: a steel beam grouted into the rock ("peg": depth) needs no number, its drawn size says it: grout 500 kPa over its skin (1,000 in sound rock, halved for weathered), and the cone from its edges at 35 kPa.
WRITES bolts.json beside slide.json. "summed": the names, as drawn, of all that hold with a result in every load. Only those count as summed; a piece in none of the lists had no forces in this run, and nobody has summed it.
NO NUMBER: listed with what it would need. By the coordinator's word of 22 December that is a fault too, from the second new city after f37db57e on; which cities have come by is kept in bolts-seen.json beside the joined city."""
import collections, json, math, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True
PULL, ACROSS, MOST, LOAD, ROCK, DEEP, GROUT, LONG = 150., 120., .85, 1.4, 35., 1.5, 500., 270.


def bar(deep): return PULL*deep/DEEP if deep < DEEP else min(LONG, PULL+(LONG-PULL)*(deep-DEEP)/1.5)      # kN of pull one bar takes
def steel(pull, across, n, deep=DEEP): return (LOAD*pull/n/bar(deep))**2+(LOAD*across/n/ACROSS)**2
def cone(pull, n, s, deep=DEEP): return LOAD*pull/(math.pi*deep*deep+2*deep*(n-1)*s)
def need(pull, across, deep=DEEP): return max(2, math.ceil(math.sqrt(steel(pull, across, 1, deep)/MOST)-1e-9))
def spacing(q, n): L = q['size'][0]; return (min(L*.9, .32*n+.1) if '.pad' in q['id'] else L*.92)/n      # as upper_k.py draws their heads
def block(pull, b, h, deep): return LOAD*pull/(b*h+2*deep*(b+h)+math.pi*deep*deep)
def grout(pull, b, h, deep): return LOAD*pull/(2*(b+h)*deep)
def drawn(i, pieces):
    """the drawn piece that a block of the test belongs to, and the block's face"""
    if i.startswith('stub.'): return pieces.get(i[5:]), (2., 2.)
    if i.startswith('pad.') and i not in pieces: return pieces.get(f'{i[4:-1]}.strut{i[-1]}'), (1.2, 1.2)
    if i.startswith('grout.'): return pieces.get(i[6:]), None
    return pieces.get(i), None
def family(i): return re.sub(r'-?\d+', '#', i)


def judge(held, pieces, count, long={}):
    """held: slide.json's own list; count: {piece: bolts}, long: {piece: their length}. Returns those over, those that hold, those without a number"""
    over, good, blank = [], [], []; row = {h['id']: h for h in held if h['how'] == 'anchored'}; ledge = lambda i: i[:-6]+'.cut' if i.endswith('.floor') and count.get(i[:-6]+'.cut') and i not in count else None
    for i in [i for i in row if ledge(i)]:      # a hanging floor is bolted through the ledge at its back: one row of bolts for both. Their worst loads are added, even if they are not the same one
        f = row.pop(i); k = row.get(ledge(i)) or dict(f, pull=0., push=0.); row[ledge(i)] = dict(k, id=ledge(i), pull=k['pull']+f['pull'], push=k['push']+f['push'], load=(k if k['pull']+k['push'] > f['pull']+f['push'] else f)['load'])
    for h in row.values():
        q, face = drawn(h['id'], pieces); n = q.get('bars', count.get(h['id'])) if q else None; deep = (q or {}).get('deep', long.get(h['id'], DEEP)); pull, across = h['pull']*1000, h['push']*1000; x = dict(piece=h['id'], drawn=q['id'] if q else None, owner=h['own'], at=h['at'], pull=round(pull), across=round(across), force=h.get('force'), load=h['load'], bolts=n, needs=need(pull, across, deep))
        if q and q.get('peg') and n is None:
            b, l = q['size'][1:3], q['peg']; x.update(bolts=f'needle {l} m', used=max(grout(pull, *b, l)/GROUT, block(pull, *b, l)/ROCK), rock=block(pull, *b, l), needs=f'{next(k/10 for k in range(15, 200) if max(grout(pull, *b, k/10)/GROUT, block(pull, *b, k/10)/ROCK) <= 1)} m', long=False); (over if x['used'] > 1 else good).append(x); continue
        if n is None: blank.append(x); continue
        if n == 0: continue
        x.update(used=steel(pull, across, n, deep)/MOST, rock=block(pull, *face, deep) if face else cone(pull, n, spacing(q, n), deep)); m = max(n, x['needs']); x['long'] = (x['rock'] if face else cone(pull, m, spacing(q, m), deep)) > ROCK; (over if x['used'] > 1 or x['rock'] > ROCK else good).append(x)
    return sorted(over, key=lambda x: -max(x['used'], x['rock']/ROCK)), good, blank


def late(D, city, first='f37db57e'):
    """is this at least the second new city since the first one of the rule?"""
    f = os.path.join(os.path.dirname(D), 'bolts-seen.json'); seen = json.load(open(f)) if os.path.exists(f) else []
    if city not in seen and (seen or city == first): seen.append(city); json.dump(seen, open(f, 'w'))
    return city in seen and seen.index(city) >= 2


def main(argv):
    D = os.path.abspath(os.environ.get('JOIN_DIR', '.')); file = argv[0] if argv else D+'/slide.json'; d = json.load(open(file)); V = json.load(open(D+'/versions.json'))
    if d['version'] != V.get('id'): raise SystemExit(f"{file} is of city {d['version']}, and {D} holds {V.get('id')}: not the same city, no answer")
    P = json.load(open(D+'/all/pieces.json')); I = {q['id']: q for q in P}; sys.path.insert(0, HERE+'/../upper')
    try: import boltsum
    except ImportError: raise SystemExit('upper/boltsum.py is not here: the bolts of the upper city can not be counted, no answer')
    count = boltsum.count(P); over, good, blank = judge(d['held'], I, {i: 0 if v[4].startswith('wall') else v[0] for i, v in count.items()}, {i: boltsum.length(I[i], v) for i, v in count.items()} if hasattr(boltsum, 'length') else {}); lost = {x['piece'] for x in d['noResult']} | {q['id'] for q in d['feet'] if q.get('tips')}; sure = [x for x in over if x['piece'] not in lost]
    print(f"city {d['version']}, forces by {d.get('tester', 'a tester not named')}: {len(over)+len(good)} bolted pieces judged, {len(sure)} over their bolts, {len(over)-len(sure)} more over whose building had no result in some load")
    g = collections.defaultdict(list); [g[x['owner'], family(x['piece'])].append(x) for x in over if str(x['bolts']).startswith('needle')]
    for (o, k), v in g.items(): m = max(v, key=lambda x: x['used']); print(f"NEEDLES   {o:9s}{k}: {len(v)} over, the worst {m['piece']}: {m['pull']} kN pull, {m['load']}, {m['rock']:.0f} kPa on the cone, {m['bolts']} and needs {m['needs']}")
    for x in over:
        if not str(x['bolts']).startswith('needle'): print(f"{'OVER     ' if x['piece'] not in lost else 'NO RESULT'} {x['owner']:9s}{x['piece']} at {', '.join(format(v, '.0f') for v in x['at'])}: {x['pull']} kN pull, {x['across']} across, {x['load']}; {x['bolts']} bolts, used {x['used']:.2f}{', pushes '+', '.join(format(v, '.2f') for v in x['force'])+' MN east, up, south' if x['force'] else ''}, rock {x['rock']:.0f} of {ROCK:.0f} kPa; needs {x['needs']}{', and longer ones' if x['long'] else ''}")
    notch = [i for i, v in count.items() if v[4].startswith('wall')]; print(f"in a notch, not on bolts, to be summed by hand: {len(notch)} {', '.join(notch[:6])}")
    g = collections.defaultdict(list); [g[x['owner'], family(x['piece'])].append(x) for x in blank]; print(f'\nNOT JUDGED, no number of bolts given: {len(blank)} pieces. Family, how many, most bolts one of them would need')
    for (o, k), v in sorted(g.items(), key=lambda t: -max(x['needs'] for x in t[1])): m = max(v, key=lambda x: x['needs']); print(f"   {o:9s}{k}: {len(v)}, {m['needs']} ({m['piece']}: {m['pull']} pull, {m['across']} across, {m['load']})")
    bad = {x['drawn'] for x in over+blank} | lost; json.dump(dict(version=d['version'], tester=d.get('tester'), parts=d['sum'].get('parts', 'all'), summed=sorted({x['drawn'] for x in good}-bad), noResult=sorted(x['drawn'] or x['piece'] for x in good if x['drawn'] in lost or x['piece'] in lost), over=over, notJudged=blank, judged=len(over)+len(good)), open(os.path.join(os.path.dirname(os.path.abspath(file)), os.path.basename(file).replace('slide', 'bolts', 1)), 'w'), indent=0)
    must = late(D, d['version']) and blank; print('' if not blank else 'A fault: no anchor without a number' if must else 'Not a fault yet: it becomes one from the second new city after f37db57e on'); return bool(sure or must)


def check():
    bad = 0
    def ask(what, got, want): nonlocal bad; bad += got != want; print('ok   ' if got == want else 'WRONG', what+':', got, '' if got == want else f'and it must be {want}')
    H = lambda pull, across, how='anchored': dict(id='u.a.pad1', how=how, own='upper', at=[0, 0, 0], pull=pull/1000, push=across/1000, load='wind to east'); Q = lambda n=None, L=3.: {'u.a.pad1': dict(id='u.a.pad1', size=[L, 1., 1.4], **({} if n is None else dict(bars=n)))}
    say = lambda h, q, c={}: ('over', 'good', 'blank', 'left out')[next((k for k, v in enumerate(judge([h], q, c)) if v), 3)]
    ask('one bolt in pull alone, kN before the 1.4, by hand 150/1.4 x root 0.85 = 98.8', round(math.sqrt(MOST/steel(1, 0, 1)), 1), 98.8); ask('across alone, by hand 79.0', round(math.sqrt(MOST/steel(0, 1, 1)), 1), 79.0)
    ask('two bolts, 190 kN pull', say(H(190, 0), Q(2)), 'good'); ask('two bolts, 200 kN pull: the steel', say(H(200, 0), Q(2)), 'over'); ask('either alone would do, both together do not', [say(H(*f), Q(2)) for f in ((150, 0), (0, 130), (150, 130))], ['good', 'good', 'over'])
    ask('eight bolts 0.33 m apart have steel enough, but share one cone of rock: 1.4 x 600 / 14.0 = 60 kPa', (say(H(600, 0), Q(8)), round(cone(600, 8, 2.66/8)), steel(600, 0, 8) < MOST), ('over', 60, True))
    ask('the pad found on 22 December, 384 pull and 214 across: over with 2, and needs', (say(H(384, 214), Q(2)), need(384, 214)), ('over', 5)); ask('no number given is not a pass', say(H(1, 1), Q()), 'blank'); ask('the count of upper/boltsum.py is used', say(H(200, 0), Q(), {'u.a.pad1': 2}), 'over'); ask('cast pieces are left out, and those in a notch', (say(H(9e3, 0, 'cast'), Q(2)), say(H(9e3, 0), Q(0))), ('left out', 'left out'))
    two = [dict(H(150, 0), id='u.a.cut'), dict(H(150, 0), id='u.a.floor')]; I = {i: dict(id=i, size=[6., 1., 1.4]) for i in ('u.a.cut', 'u.a.floor')}; ask('a floor and the ledge it is bolted through share the bolts: 150 kN each on two bolts', [[x['piece'] for x in v] for v in judge(two, I, {'u.a.cut': 2})], [['u.a.cut'], [], []]); ask('   and with four', [[x['pull'] for x in v] for v in judge(two, I, {'u.a.cut': 4})], [[], [300], []])
    N = lambda l: {'d.a.needlea': dict(id='d.a.needlea', size=[6., .8, .7], peg=l)}; G = lambda pull: dict(H(pull, 200), id='grout.d.a.needlea'); r = judge([G(1242)], N(2.5), {})[0]
    ask('the worst needle of 22 December, 1,242 kN on 2.5 m: by hand 1739 / 27.7 m2 = 63 kPa on the cone, 232 on the grout', (round(r[0]['rock']), round(grout(1242, .8, .7, 2.5))), (63, 232)); ask('   over, and holds with the depth it asks for', (r[0]['needs'], len(judge([G(1242)], N(float(r[0]['needs'][:-2])), {})[1])), ('3.6 m', 1)); ask('   half the pull is good at 2.5 m', len(judge([G(621)], N(2.5), {})[1]), 1)
    S = lambda **k: judge([dict(H(1400, 60), id='stub.d.b.prop')], {'d.b.prop': dict(id='d.b.prop', size=[3., 1., 1.], **k)}, {}); ask('a prop\'s block takes the number of its prop: none, 16 short bars, 16 of 3 m', [[len(v) for v in S(**k)] for k in ({}, dict(bars=16), dict(bars=16, deep=3.))], [[0, 0, 1], [1, 0, 0], [0, 1, 0]])
    ask('one bar in pull, kN at 1, 1.5, 2.25, 3 and 5 m: by hand', [bar(l) for l in (1., 1.5, 2.25, 3., 5.)], [100., 150., 210., 270., 270.]); ask('the worst prop, 2,152 pull and 65 across: by hand 3013 / 270 / 0.922 = 12.1, so 13 bars of 4 m, not 12; 22 short ones', (need(2152, 65, 4.), need(2152, 65)), (13, 22))
    W = lambda n: [len(v) for v in judge([dict(H(2152, 65), id='stub.d.b.prop')], {'d.b.prop': dict(id='d.b.prop', size=[3., 1., 1.], bars=n, deep=4.)}, {})]; ask('   the whole way through: over with 12, good with 13', (W(12), W(13)), ([1, 0, 0], [0, 1, 0]))
    ask('a needle in the test is named as it is drawn', judge([G(100)], N(2.5), {})[1][0]['drawn'], 'd.a.needlea')
    import tempfile
    with tempfile.TemporaryDirectory() as w: ask('no number is a fault from the second new city on', [late(w+'/now', c) for c in ('old', 'f37db57e', 'one', 'one', 'f37db57e', 'two', 'three')], [False, False, False, False, False, True, True])
    print(f'\n{bad} wrong'); return bool(bad)


if __name__ == '__main__': sys.exit(check() if sys.argv[1:] == ['check'] else main(sys.argv[1:]))
