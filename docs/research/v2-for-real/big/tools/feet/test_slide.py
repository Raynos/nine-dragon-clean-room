"""What slide.py must call sliding and what it must let stand, before anybody believes a list of it.   python test_slide.py
Every case is small enough for a sum by hand, and the pairs differ in one thing only. After each: what core.py's own sum over the whole building says, to show what it misses."""
import os; os.environ['VECLIB_MAXIMUM_THREADS'] = '1'      # before numpy is loaded: with more threads the tester's last digits, and now and then its answer, change from run to run. Set outright, whatever the shell says
import json, math, sys
import numpy as np
sys.dont_write_bytecode = True
import slide
from slide import core, solve

BASE = -20.
def flat(id='rock', at=(0, 0), size=(160, 160), top=0., mat='rock'): return dict(id=id, kind='ground', mat=mat, foot=[at[0], BASE, at[1]], size=[size[0], top-BASE, size[1]])
def pad(id, x, z=0., s=2., h=1., g=None, y=0., **k): return dict(id=id, group=g or id, kind='foundation', foot=[x, y, z], size=[s, h, k.pop('w', s)], **k)
def line(id, a, b, wide, deep, g, **k): return dict(id=id, group=g, kind='beam', mat='steel', **{'from': list(a), 'to': list(b)}, size=[wide, deep], **k)
def frame(half, high, s=2., h=1., load=2000., y=0., g='f'):
    """two steel legs that lean on each other, each cast into its pad, with a weight of `load` kN on top"""
    W = load/27; return [pad('padW', -half, s=s, h=h, g=g, y=y), pad('padE', half, s=s, h=h, g=g, y=y), line('legW', (-half, y+h-.3, 0), (0, high, 0), .6, .6, g), line('legE', (half, y+h-.3, 0), (0, high, 0), .6, .6, g), dict(id='top', group=g, kind='foundation', mat='stone', foot=[0, high-1., 0], size=[3., W/9, 3.])]
def pit(x, s, deep): return [flat('low', top=-deep, size=(160, 160))]+[flat(f'side{k}', (a, b), size, 0.) for k, (a, b, size) in enumerate([(-(x+s/2+20), 0, (40, 160)), (0, 0, (2*x-s, 160)), (x+s/2+20, 0, (40, 160))])]      # two trenches as wide as the pads
def corner(both):
    """the flat frame set cornerwise, so that its pads push west and north, east and south at once. There is rock to the north and south of them; to the west and east only if both"""
    out = [flat('low', top=-1.5), flat('north', (0, -28), (160, 40), 0.), flat('south', (0, 28), (160, 40), 0.)]+([flat('west', (-28, 0), (40, 16), 0.), flat('east', (28, 0), (40, 16), 0.)] if both else [])
    return out+[pad('padW', -7., -7., h=1.5, g='f', y=-1.5), pad('padE', 7., 7., h=1.5, g='f', y=-1.5), line('legW', (-7, -.3, -7), (0, 6., 0), .6, .6, 'f'), line('legE', (7, -.3, 7), (0, 6., 0), .6, .6, 'f'), dict(id='top', group='f', kind='foundation', mat='stone', foot=[0, 5., 0], size=[3., 2000/27/9, 3.])]
def vault(rise, block, span=30., deep=0.):
    """an arch between two blocks"""
    s = block; x = span/2+s/2-.3; return [pad('blockW', -x, s=s, h=3.+deep, g='a', y=-deep, w=4.), pad('blockE', x, s=s, h=3.+deep, g='a', y=-deep, w=4.), dict(id='arch', group='a', kind='arch', mat='rc', **{'from': [-span/2, 2., 0], 'to': [span/2, 2., 0]}, rise=rise, size=[4., .9], parts=10)]
def slope(turn, half=10., high=6.):
    """the same flat frame on two faces of rock turned `turn` degrees towards the push, square to the push if that is its own slope"""
    out = []; t = math.radians(turn); W = 2000/27
    for e, n in ((-1, 'W'), (1, 'E')):
        u = np.array([math.cos(t), -e*math.sin(t), 0])*1.; up = np.array([e*math.sin(t)*-1, math.cos(t), 0]); m = np.array([e*half, 0, 0])      # outwards the face rises, so it looks inwards at the push
        u = np.array([math.cos(t), e*math.sin(t), 0]); up = np.array([-e*math.sin(t), math.cos(t), 0]); a, b = m-u*4, m+u*4; out.append(dict(id='face'+n, kind='ground', mat='rock', firm=True, **{'from': a.tolist(), 'to': b.tolist()}, size=[8., 6.]))
        a, b = m-u*1.5+up*1., m+u*1.5+up*1.; out.append(dict(id='pad'+n, group='f', kind='foundation', **{'from': a.tolist(), 'to': b.tolist()}, size=[3., 1.])); out.append(line('leg'+n, (m+up*.8).tolist(), (0, high, 0), .6, .6, 'f'))
    return out+[dict(id='top', group='f', kind='foundation', mat='stone', foot=[0, high-1., 0], size=[3., W/9, 3.])]
def gable(rise, tied=False):
    """a roof of two slabs that lean on each other over 12 m, hinged at the ridge, on two sills that lie on the rock. tied: a steel tie between the sills"""
    out = [dict(id=f'sill{n}', group='r'+n, kind='foundation', foot=[e*6.2, 0, 0], size=[1., .6, 8.]) for e, n in ((-1, 'W'), (1, 'E'))]
    out += [dict(id=f'roof{n}', group='r'+n, kind='beam', mat='rc', **{'from': [e*6.2, .75, 0], 'to': [0, .75+rise, 0]}, size=[8., .3]) for e, n in ((-1, 'W'), (1, 'E'))]
    return out+([line('tie', (-6.2, .55, 0), (6.2, .55, 0), 1., .4, 'tie')] if tied else [])
def ridge(tied=False): return [dict(a='roofW', b='roofE', type='pin')]+([dict(a='tie', b='sillW', type='fixed'), dict(a='tie', b='sillE', type='fixed')] if tied else [])
def tower(weight, sail=1., wide=7., leg=1.):
    """a low room on nine short legs, each with its own pad. A strong wind lifts the row it blows on, if the room is light, and the building still does not tip"""
    out = []
    for a in (-1, 0, 1):
        for b in (-1, 0, 1): n = f'{a}{b}'; out += [pad('pad'+n, a*wide/2, b*wide/2, s=1.2, h=.6, g='t', weight=weight), dict(id='leg'+n, group='t', kind='column', mat='rc', foot=[a*wide/2, .6, b*wide/2], size=[.8, leg, .8], weight=weight)]
    return out+[dict(id='floor', group='t', kind='slab', foot=[0, .6+leg, 0], size=[wide+1, .8, wide+1], live=0, weight=weight), dict(id='room', group='t', kind='shell', foot=[0, 1.4+leg, 0], size=[wide, 3., wide], weight=weight, live=0, gust=[sail, sail])]


def run(pieces, joints=(), wind=0., tries=None):
    d = dict(name='case', base=BASE, wind=wind, edge=80, pieces=json.loads(json.dumps(pieces)), joints=list(joints)); c = core.City(json.loads(json.dumps(d)), log=lambda *a: None); boxes = {p['id']: [(c.pcen[i], c.psize[i]/2, c.prot[i])] for i, p in enumerate(c.pieces) if p['kind'] != 'ground'}; G = [(c.pcen[i], c.psize[i]/2, c.prot[i]) for i, p in enumerate(c.pieces) if p['kind'] == 'ground']
    def rock(p): out = np.zeros(len(p), bool); [np.logical_or(out, (np.abs((p-m)@R) < h).all(1), out=out) for m, h, R in G]; return out
    r = solve(c, lambda i: boxes.get(i, []), rock, tries=tries); free, tied = r.free, r.tied; whole = core.Run(core.City(json.loads(json.dumps(d)), log=lambda *a: None), log=lambda *a: None).go(); return free, tied, c, r, whole


BAD = []
def ask(name, got, want, more=''):
    if got != want: BAD.append(name)
    print(f"{'ok   ' if got == want else 'WRONG'} {name}: {got}{'' if got == want else f', and it must be {want}'}{'  | '+more if more else ''}")
def case(name, want, pieces, joints=(), wind=0., hand=None, tol=.12, lifts=None):
    """want: what the worst foot must be called. hand: its share by hand"""
    free, tied, c, r, whole = run(pieces, joints, wind); q = free[0]; own = whole.first['tip'][whole.first['slides']].max(initial=0.)*.6; fell = whole.summary()['fell']
    ask(name, q['say'], want, f"{q['id']} share {q['share']:.2f}{f', by hand {hand:.2f}' if hand is not None else ''}, {q['load']}{', slips '+str({k: round(v, 3) for k, v in q['slips'].items()}) if 'slips' in q else ''}; core.py: {fell} blocks fall, whole building {own:.2f}")
    if hand is not None: ask('   its share as by hand', abs(q['share']-hand) <= tol*hand+.01, True)
    if lifts is not None: ask('   feet that lift', sorted(x['id'] for x in free if x['lifts']) != [], lifts)
    e = [x for x in c.err if 'drawn in the same place' not in x and 'NOT COMPARED' not in x]      # a leg that runs into its pad
    if e: ask('   input errors', e[:2], [])
    return free, tied, c, r
def legs(half, high, s, h, load=2000.):
    """by hand: half of the load down each leg along its line, and the pad and leg themselves straight down"""
    rise = high-.3-(h-.3); leg = math.hypot(half, rise)*.36*10; return (load/2+leg/2)*half/rise/(load/2+leg+s*s*h*24.5)


if __name__ == '__main__':
    F = [flat()]
    # 1. a leaning frame: flat it pushes its feet out, steep it does not
    case('a flat frame, 10 m half span and 6 m high', 'fails', F+frame(10., 6.), hand=legs(10., 6., 2., 1.)); case('the same, steep: 4 m and 14 m', 'holds', F+frame(4., 14.), hand=legs(4., 14., 2., 1.)); case('in between: near', 'near', F+frame(6., 12.), hand=legs(6., 12., 2., 1.))
    case('the flat one with its pads sunk 1.5 m into rock', 'keyed', pit(10., 2., 1.5)+frame(10., 6., h=1.5, y=-1.5)); case('sunk, but only 20 cm', 'fails', pit(10., 2., .2)+frame(10., 6., y=-.2)); case('sunk 40 cm: under half a metre does not count', 'fails', pit(10., 4., .4)+frame(10., 6., s=4., y=-.4, load=3000.)); case('the same sunk 60 cm', 'keyed', pit(10., 4., .6)+frame(10., 6., s=4., y=-.6, load=3000.))
    for lip, say in ((1., 'fails'), (2.7, 'fails'), (3.4, 'keyed')): k = pit(10., 2., 1.5); k[1]['size'][0] = k[3]['size'][0] = lip; k[1]['foot'][0], k[3]['foot'][0] = -11-lip/2, 11+lip/2; case(f'sunk 1.5 m, and {lip} m of rock is left in front', say, k+frame(10., 6., h=1.5, y=-1.5))
    case('a frame that pushes cornerwise, rock on both sides of the corner', 'keyed', corner(True)); case('the same with rock at the side only, and air in front', 'fails', corner(False))
    for turn, say in ((0, 'fails'), (35, 'holds'), (-20, 'fails')): case(f'the flat one on faces of rock turned {turn} degrees to the push', say, slope(turn), hand=None if turn < 0 else math.tan(math.atan(1.5)-math.radians(turn)))
    x, z = np.eye(3)[[0, 2]]; got = slide.lean_on(np.array([-300., 0, -400.]), 200., [(x, 2.), (z, 4.)])      # by hand: friction takes 200 of the 500, and at 70 kPa the walls take 140 and 280, which leaves 160 and 120: just 200
    ask('two walls and friction share a push as by hand', round(got[0], 0), 70.); ask('one wall square to half of it can not', slide.lean_on(np.array([-300., 0, -400.]), 200., [(z, 4.)])[0], math.inf)
    # 2. an arch on flat rock
    case('a flat arch between small blocks', 'fails', F+vault(3., 2.)); case('the same arch between blocks of 22 m', 'holds', F+vault(3., 22.)); case('a high arch between small blocks', 'holds', F+vault(15., 3.)); case('the flat arch, its small blocks sunk 1.5 m', 'keyed', pit(15.7, 2., 1.5)+vault(3., 2., deep=1.5))
    # 3. a gable roof
    case('a low gable roof on its sills', 'fails', F+gable(2.), ridge()); case('a steep one', 'holds', F+gable(9.), ridge()); case('the low one with a steel tie between its sills', 'settles', F+gable(2., True), ridge(True))
    # 4. a tower with a lifted foot
    free, _, _, r = case('a heavy tower in the wind', 'holds', F+tower(12.), wind=1., lifts=False)
    free, _, _, r = case('a light tower: a row of feet lifts, the other two hold the push', 'settles', F+tower(5., 7.3, leg=3.), wind=1., lifts=True); up = [q for q in free if q['lifts']]; ask('   worked out again with those feet off the ground', len(r.caught) > 0, True)
    m = r.names.index('wind to east'); print('      ', {q['id']: (round(q['least'], 2), round(q['share'], 2), q['tips'][:1]) for q in free}); c = r.c; j = np.flatnonzero(c.outer & c.isground[c.ja]); T = np.einsum('jk,jkx->jx', r.forces[m][j, :3], c.jf[j]); push, W = float(r.f[1][~c.isground, 0].sum()), float(c.dead[~c.isground].sum()); ask('   the ground gives back the whole wind (and the tester\'s lean of 1 in 200) and the whole weight', (abs(-T[:, 0].sum()-push) < .02*push, abs(T[:, 1].sum()-W) < .03*W), (True, True), f'{-T[:, 0].sum():.0f} of {push:.0f} kN, {T[:, 1].sum():.0f} of {W:.0f}'); ask('   and no foot is pulled down by the rock', bool(T[:, 1].min() > -1.), True)
    free = run(F+tower(5., 7.3, leg=3.), wind=1., tries=1)[0]; ask('a sum that the tester could not bring to rest is no result, and is called that and not "goes over"', ({q['say'] for q in free}, all(q['unrest'] == q['tips'] and q['unrest'] for q in free)), ({'tips'}, True), str(free[0]['unrest'][:2])); free = run(F+tower(5., 7.3, leg=3.), wind=1.)[0]; ask('   and with all its tries it is at rest', [q['id'] for q in free if q['unrest']], [])
    case('the same in more wind: all its feet together are not enough', 'fails', F+tower(5., 10.), wind=1.)
    # a good frame, and tied to it by a rod a thin post with a sail that goes over: the frame is still judged, by forces that weigh what it weighs
    P = F+frame(4., 14.)+[pad('postpad', 20., s=.6, h=.4, g='post'), dict(id='post', group='post', kind='column', mat='rc', foot=[20., .4, 0], size=[.4, 6., .4]), dict(id='sail', group='post', kind='shell', foot=[20., 6.4, 0], size=[4., 6., 4.], weight=1., live=0, gust=[8., 8.]), dict(id='rod', group='f', kind='beam', mat='steel', **{'from': [4., 1.2, 0], 'to': [20., 1.2, 0]}, size=[.1, .1])]
    free, _, c, r, _ = run(P, wind=1.); q = {x['id']: x for x in free}; ask('something tied to a good frame goes over', bool(r.tips), True); ask('   the frame is judged all the same', (q['padW']['say'], q['padE']['say']), ('holds', 'holds'), f"shares {q['padW']['share']:.2f} and {q['padE']['share']:.2f}")
    m = min(r.tips); j = np.flatnonzero(c.outer & c.isground[c.ja]); down = float(np.einsum('jk,jk->', r.forces[m][j, :3], c.jf[j][:, :, 1])); W = float(c.dead[~c.isground].sum()); ask('   and the ground carries what stands on it', abs(down-W) < .2*W, True, f'{down:.0f} of {W:.0f} kN')
    own = np.isin(c.pc, [i for i, x in enumerate(c.pieces) if x['id'] in ('padW', 'padE', 'legW', 'legE', 'top')]); ask('   the forces on the frame balance, those on what goes over do not', (float(r.miss[m][own].max()) < 5., float(r.miss[m][~own & ~c.isground].max()) > 100., q['postpad']['say']), (True, True, 'tips'))
    street = F+tower(12.); street[-2] = dict(street[-2], live=4.); r = run(street, wind=1.)[3]; want = ['weight and crowd', 'weight, streets empty']+[f'wind to {x}{y}' for x in ('east', 'west', 'south', 'north') for y in ('', ', streets empty')]; ask('with a crowd on it: every load once, and each wind with the streets full and empty', (len(set(r.names)) == len(r.names), [x for x in want if x not in r.names]), (True, []), f'{len(r.names)} loads'); full, bare = (float(np.abs(np.einsum('jk,jkx->x', r.forces[r.names.index(x)][:, :3], r.c.jf*(r.c.outer & r.c.isground[r.c.ja])[:, None, None])[1])) for x in want[:2]); ask('   and empty streets weigh less', full-bare > 100, True, f'{full:.0f} and {bare:.0f} kN')
    # 5. what holds by more than friction
    J = [dict(a='padW', b='rock', type='anchor'), dict(a='padE', b='rock', type='anchor')]; d = run(F+frame(10., 6.), J)[1]; ask('a flat frame bolted to flat rock, no bolt drawn', d[0]['say'], 'nothing drawn', f"{d[0]['push']:.2f} MN of push past friction")
    peg = [flat('low', top=-10.), flat('hill', (-30, 0), (60, 60), 10.), dict(id='arm', kind='beam', mat='rc', group='arm', **{'from': [-2.5, 6., 0], 'to': [5., 6., 0]}, size=[1., 1.])]; d = run(peg, [dict(a='arm', b='hill', type='anchor')])[1]; ask('a beam let 2.5 m into a cliff', d[0]['say'] if d else 'not found', 'let in', f"{d[0]['into']:.1f} m2 in rock" if d else '')
    peg[2]['from'][0] = 0.; d = run(peg, [dict(a='arm', b='hill', type='anchor')])[1]; ask('the same beam bolted flat to its face', d[0]['say'] if d else 'not found', 'nothing drawn')
    # 6. other ground, and a lump of several pieces
    soft = [flat(top=-3.), dict(id='soil', kind='ground', mat='soil', foot=[0, -3., 0], size=[160, 3., 160])]; q = run(soft+frame(6., 12., s=5.))[0][0]; ask('on soil the limit is lower', q['limit'], .45)
    two = F+[pad('a', -1., s=2., g='x'), pad('b', 1., s=2., g='x')]; q = run(two)[0]; ask('two pads cast side by side are one foot', [len(x['pieces']) for x in q], [2]); two[2]['group'] = 'y'; q = run(two)[0]; two[1] = pad('a', -1., s=2., g='x'); ask('two that only lie side by side are two', [len(x['pieces']) for x in q], [1, 1])
    q = {x['id']: x for x in run(F+frame(10., 6.))[0]}['padW']; ask('and it says who pushes it', (q['pushed'][0]['by'], q['pushed'][0]['force'][0] < -1), ('legW', True), f"{q['pushed'][0]['force'][0]:.2f} MN to the west")
    print(f"\n{len(BAD)} wrong{': '+', '.join(BAD) if BAD else ''}"); sys.exit(bool(BAD))
