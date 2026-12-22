"""Do the bolts that are drawn take what the tester lets each anchored foot hold? core.py allows an "anchor" 1,000 kPa of its area, several times what two or three bars take: a foot over its bolts here has failed, whatever stood in the run.

    JOIN_DIR=<joined city> python bolts.py [FILE]      FILE: the slide.json that slide.py wrote for that city (else JOIN_DIR/slide.json). Seconds, little memory. Ends with 1 if a foot is over
    python bolts.py check                              the cases it must get right

ONE BOLT: a 30 mm bar, 500 MPa, 1.5 m deep in sound rock, on a pad of C40. Against loads x 1.4: pull 150 kN, across 120 kN (the concrete round the bar gives way before the steel's 170), together (pull/150)^2 + (across/120)^2 at most 0.85.
THE ROCK: a row of n bolts s apart lifts one cone of 90 degrees, its face pi x 1.5^2 + 3 (n-1) s; the pull on it at most 35 kPa. That figure is an own assumption, not from a source.
FORCES: the worst load of the first sum, lifted feet let go; friction under a pressed foot is taken off first. Not in it: what changes after something has fallen, and how near the cliff's edge the bolts are.
HOW MANY: "bars": n on the piece in pieces.json, else the upper city's own count (upper/boltsum.py). A piece without a number can't be judged: it is listed with what it would need. A thick wall in a notch or a cast slot isn't bolted: give it "bars": 0 and a sum of its own."""
import collections, json, math, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True
PULL, ACROSS, MOST, LOAD, ROCK, DEEP = 150., 120., .85, 1.4, 35., 1.5


def steel(pull, across, n): return (LOAD*pull/n/PULL)**2+(LOAD*across/n/ACROSS)**2
def cone(pull, n, s, deep=DEEP): return LOAD*pull/(math.pi*deep*deep+2*deep*(n-1)*s)
def need(pull, across): return max(2, math.ceil(math.sqrt(steel(pull, across, 1)/MOST)-1e-9))
def spacing(q, n): L = q['size'][0]; return (min(L*.9, .32*n+.1) if '.pad' in q['id'] else L*.92)/n      # as upper_k.py draws their heads
def family(i): return re.sub(r'-?\d+', '#', i)


def judge(held, pieces, count):
    """held: slide.json's own list; count: {piece: bolts}. Returns those over, those that hold, those without a number"""
    over, good, blank = [], [], []; row = {h['id']: h for h in held if h['how'] == 'anchored'}; ledge = lambda i: i[:-6]+'.cut' if i.endswith('.floor') and count.get(i[:-6]+'.cut') and i not in count else None
    for i in [i for i in row if ledge(i)]:      # a hanging floor is bolted through the ledge at its back: one row of bolts for both. Their worst loads are added, even if they are not the same one
        f = row.pop(i); k = row.get(ledge(i)) or dict(f, pull=0., push=0.); row[ledge(i)] = dict(k, id=ledge(i), pull=k['pull']+f['pull'], push=k['push']+f['push'], load=(k if k['pull']+k['push'] > f['pull']+f['push'] else f)['load'])
    for h in row.values():
        q = pieces.get(h['id']); n = q.get('bars', count.get(h['id'])) if q else None; pull, across = h['pull']*1000, h['push']*1000; x = dict(piece=h['id'], owner=h['own'], at=h['at'], pull=round(pull), across=round(across), load=h['load'], bolts=n, needs=need(pull, across))
        if n is None: blank.append(x); continue
        if n == 0: continue
        x.update(used=steel(pull, across, n)/MOST, rock=cone(pull, n, spacing(q, n))); m = max(n, x['needs']); x['long'] = cone(pull, m, spacing(q, m)) > ROCK; (over if x['used'] > 1 or x['rock'] > ROCK else good).append(x)
    return sorted(over, key=lambda x: -max(x['used'], x['rock']/ROCK)), good, blank


def main(argv):
    D = os.path.abspath(os.environ.get('JOIN_DIR', '.')); file = argv[0] if argv else D+'/slide.json'; d = json.load(open(file)); V = json.load(open(D+'/versions.json'))
    if d['version'] != V.get('id'): raise SystemExit(f"{file} is of city {d['version']}, and {D} holds {V.get('id')}: not the same city, no answer")
    P = json.load(open(D+'/all/pieces.json')); I = {q['id']: q for q in P}; sys.path.insert(0, HERE+'/../upper')
    try: import boltsum
    except ImportError: raise SystemExit('upper/boltsum.py is not here: the bolts of the upper city can not be counted, no answer')
    count = boltsum.count(P); over, good, blank = judge(d['held'], I, {i: 0 if v[4].startswith('wall') else v[0] for i, v in count.items()}); lost = {x['piece'] for x in d['noResult']} | {q['id'] for q in d['feet'] if q.get('tips')}; sure = [x for x in over if x['piece'] not in lost]
    print(f"city {d['version']}: {len(over)+len(good)} bolted pieces judged, {len(sure)} over their bolts, {len(over)-len(sure)} more over whose building had no result in some load")
    for x in over: print(f"{'OVER     ' if x['piece'] not in lost else 'NO RESULT'} {x['owner']:9s}{x['piece']} at {', '.join(format(v, '.0f') for v in x['at'])}: {x['pull']} kN pull, {x['across']} across, {x['load']}; {x['bolts']} bolts, used {x['used']:.2f}, rock {x['rock']:.0f} of {ROCK:.0f} kPa; needs {x['needs']}{', and longer ones' if x['long'] else ''}")
    notch = [i for i, v in count.items() if v[4].startswith('wall')]; print(f"in a notch, not on bolts, to be summed by hand: {len(notch)} {', '.join(notch[:6])}")
    g = collections.defaultdict(list); [g[x['owner'], family(x['piece'])].append(x) for x in blank]; print(f'\nNOT JUDGED, no number of bolts given: {len(blank)} pieces. Family, how many, most bolts one of them would need')
    for (o, k), v in sorted(g.items(), key=lambda t: -max(x['needs'] for x in t[1])): m = max(v, key=lambda x: x['needs']); print(f"   {o:9s}{k}: {len(v)}, {m['needs']} ({m['piece']}: {m['pull']} pull, {m['across']} across, {m['load']})")
    json.dump(dict(version=d['version'], over=over, notJudged=blank, judged=len(over)+len(good)), open(os.path.join(os.path.dirname(os.path.abspath(file)), 'bolts.json'), 'w'), indent=0); return bool(sure)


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
    print(f'\n{bad} wrong'); return bool(bad)


if __name__ == '__main__': sys.exit(check() if sys.argv[1:] == ['check'] else main(sys.argv[1:]))
