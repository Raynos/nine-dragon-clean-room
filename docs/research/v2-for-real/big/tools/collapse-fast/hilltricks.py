"""Try to fool the word "hill" that teststand.py uses for its posts of rock.   python hilltricks.py [-v]
Every case has an answer worked out beforehand. Each is run four ways: the post as it is ("plain"), "firm", "hill", and as a real hill 60 m wide that nobody has to excuse ("wide").
"wide" is the tester's ordinary rule for rock. Where "hill" and "wide" differ, the word is to blame; where both are wrong, the tester itself is."""
import copy, os, sys; sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, ROOT+'/collapse')
import core
src = open(ROOT+'/city/teststand.py').read(); a = src.index('class City('); space = dict(core=core, np=core.np); exec(src[a:src.index('CAVE=', a)], space); City = space['City']      # the class itself, without the drawing that teststand.py loads
quiet = lambda *a: None
POST = dict(id='post', kind='ground', mat='rock', mid=[0, -50, 0], size=[6, 100, 6])      # x -3 to 3, top at 0, down to the base
house = lambda x, y, z=0, s=(6, 9, 6), **k: dict(id='house', kind='shell', mid=[x, y, z], size=list(s), **k)
none = [dict(a='house', b='post', type='none')]
C = []
def case(name, want, why, ps, js=(), post=None, more=()): C.append((name, want, why, ps, list(js), post or {}, list(more)))


# in the air beside it. Nothing carries these but friction nobody asked for
case('house beside it, clear of it by 1 cm', 'falls', 'a gap is a gap', [house(6.01, -20)])
case('house beside it, let in 0.5 m', 'falls', 'a house has no pocket in rock', [house(5.5, -20)])
case('house beside it, let in 2.9 m', 'falls', 'the same, deeper', [house(3.1, -20)])
case('house beside it, asked for as "none"', 'falls', 'told not to be joined', [house(6, -20)], none)
case('house beside it, asked for as "rest"', 'falls', 'nothing rests on an upright face', [house(6, -20)], [dict(a='house', b='post', type='rest')])
case('slab butted against its side', 'falls', 'no pocket, and bend at the root', [dict(id='slab', kind='slab', mid=[5, -20, 0], size=[4, .4, 6])])
case('slab let 1 m into its side', 'falls', 'a pin cannot carry 4 m of overhang', [dict(id='slab', kind='slab', mid=[4, -20, 0], size=[4, .4, 6])])
case('beam butted against its side', 'falls', 'a pin at one end only', [dict(id='beam', kind='beam', **{'from': [3, -20, 0], 'to': [7, -20, 0]}, size=[.5, .8])])
case('block of wall beside it', 'falls', 'nothing under it', [dict(id='wall', kind='wall', mid=[3.5, -20, 0], size=[1, 9, 6])])
case('retaining wall beside it', 'falls', 'nothing under it', [dict(id='wall', kind='retaining', mid=[3.5, -20, 0], size=[1, 9, 6])])
case('house in the air between two posts', 'falls', 'squeezed by nothing', [house(6, -20)], (), None, [dict(POST, id='post2', mid=[12, -50, 0])])
case('turned house touching it with a corner', 'falls', 'a corner carries nothing', [house(6.8, -20, yaw=30)])
case('raft beside it with a house on it', 'falls', 'nothing under the raft', [dict(id='raft', kind='foundation', mid=[6, -25, 0], size=[6, 1, 6], group='h'), house(6, -20, group='h')])
# hanging under it
case('house under a post that ends in the air', 'falls', 'resting under a thing is not hanging from it', [house(0, -24.5)], (), dict(mid=[0, -10, 0], size=[6, 20, 6]))
case('the same, asked for as "none"', 'falls', 'told not to be joined', [house(0, -24.5)], none, dict(mid=[0, -10, 0], size=[6, 20, 6]))
case('slab under an overhang of it', 'falls', 'the same', [dict(id='slab', kind='slab', mid=[0, -20.2, 0], size=[4, .4, 4])], (), dict(mid=[0, -10, 0], size=[6, 20, 6]))
# on it
case('house well on it', 'stands', '6 m square, 9 m tall, 45 kPa', [house(0, 4.5)])
case('house a third off it', 'stands', 'its middle is 1 m inside the edge; in still air', [house(2, 4.5)], (), dict(still=1))
case('house two thirds off it', 'falls', 'its middle is 1 m past the edge', [house(4, 4.5)], (), dict(still=1))
case('post on a sliver 0.1 m wide', 'falls', 'its middle is 1.4 m past the edge', [dict(id='pier', kind='column', mid=[4.4, 5, 0], size=[3, 10, 3])], (), dict(still=1))
case('house on slivers of two posts', 'falls', '1,620 kN on 2 x 0.1 x 6 m is 1,350 kPa on a building that crushes under 6,400 at a small seat, but the wind', [house(6, 4.5, s=(6.2, 9, 6))], (), dict(yes=None), [dict(POST, id='post2', mid=[12, -50, 0])])
case('pier pressing with 20 MPa', 'falls', 'rock gives way at 15', [dict(id='pier', kind='column', mid=[0, 5, 0], size=[3, 10, 3], weight=2000)], (), dict(still=1))
case('pier pressing with 10 MPa', 'stands', 'rock gives way at 15', [dict(id='pier', kind='column', mid=[0, 5, 0], size=[3, 10, 3], weight=1000)], (), dict(still=1))
case('thin tall house on it', 'falls', 'wind tips 60 m on a 6 m foot: 6 x 60 x 3 kPa x 30 m = 32,000 kNm against 10,800 x 3', [house(0, 30, s=(6, 60, 6))])
case('house held 0.05 m above it', 'falls', 'a gap is a gap', [house(0, 4.55)])
# leaning on it
case('slim wall that leans on it', None, 'may lean, as on any neighbour', [dict(id='raft', kind='foundation', mid=[4, -29.5, 0], size=[2, 1, 6], group='h'), house(4, -14.5, s=(2, 29, 6), group='h')], (), None, [dict(id='shelf', kind='ground', mat='rock', mid=[33, -65, 0], size=[60, 70, 60])])
case('raking strut from it to a loose deck', 'falls', 'a strut pinned at both ends under a deck with nothing else', [dict(id='strut', kind='beam', mat='steel', **{'from': [3, -10, 0], 'to': [9, -2, 0]}, size=[.5, .5]), dict(id='deck', kind='slab', mid=[9, -1.6, 0], size=[6, .4, 6])])
# bolts that are really asked for
case('bracket bolted to its side', 'stands', '4 m of beam 1.2 m deep: 4 x .6 x 1.2 x 24.5 = 71 kN at 2 m = 141 kNm on 0.6 x 1.2^2/4 x 1000 = 216', [dict(id='beam', kind='beam', **{'from': [3, -20, 0], 'to': [7, -20, 0]}, size=[.6, 1.2])], [dict(a='beam', b='post', type='anchor')], dict(still=1))
case('the same bracket, 9 m long', 'falls', '159 kN at 4.5 m = 714 kNm on 216', [dict(id='beam', kind='beam', **{'from': [3, -20, 0], 'to': [12, -20, 0]}, size=[.6, 1.2])], [dict(a='beam', b='post', type='anchor')], dict(still=1))
case('small house bolted to its side', 'stands', '3 x 3 x 6 x 5 = 270 kN at 1.5 m = 405 kNm on 6 x 3^2/4 x 1000 x share', [house(4.5, -20, s=(3, 3, 6))], [dict(a='house', b='post', type='anchor')], dict(still=1))
case('beam pinned to two posts', 'stands', 'both ends held', [dict(id='beam', kind='beam', **{'from': [3, -20, 0], 'to': [9, -20, 0]}, size=[.6, .8])], (), dict(still=1), [dict(POST, id='post2', mid=[12, -50, 0])])
case('bridge between two posts', 'stands', 'both ends in the rock', [dict(id='br', kind='bridge', **{'from': [2.5, -20, 0], 'to': [9.5, -20, 0]}, size=[2, .6])], (), None, [dict(POST, id='post2', mid=[12, -50, 0])])
case('mast bolted to the top', 'stands', '1 x 1 x 12 m of concrete, wind 1 x 12 x 2 x 1.3 = 31 kN at 6 m = 190 kNm on 1/4 x 1000 + weight 294 x .5 = 390', [dict(id='mast', kind='column', mid=[0, 6, 0], size=[1, 12, 1], anchor=True)])
case('the same mast without bolts', 'falls', '190 kNm on 294 x .5 = 147', [dict(id='mast', kind='column', mid=[0, 6, 0], size=[1, 12, 1])])
# drawn into it
case('column sunk 2 m into the top', 'stands', 'its foot is 2 m down in the rock, narrower than it is deep', [dict(id='pier', kind='column', mid=[0, 3, 0], size=[3, 10, 3])], (), dict(still=1))
case('column sunk 6 m into the top', 'stands', 'the same, 6 m down', [dict(id='pier', kind='column', mid=[0, -1, 0], size=[3, 10, 3])], (), dict(still=1))
case('pad sunk 1 m into the top', 'stands', 'a pad let into the rock', [dict(id='pad', kind='foundation', mid=[0, 0, 0], size=[4, 2, 4], group='h'), dict(id='house', kind='shell', mid=[0, 5, 0], size=[4, 8, 4], group='h')], (), dict(still=1))
# other rock beside or over it
case('loose rock beside it, in the air', None, 'rock is one with rock: glued on by the tester\'s own rule', [dict(id='lump', kind='ground', mat='rock', mid=[4, -20, 0], size=[2, 4, 6])])
case('rock shelf 20 m out from its top', 'falls', '26 x 20 x 10 m over: 26 x 20^2/2 / (100 / 6) = 312 kPa x 10... by hand 1,560 kPa on 500', [dict(id='shelf', kind='ground', mat='rock', mid=[10, 5, 0], size=[26, 2, 6])])
case('soil heap on it, upright', 'falls', 'loose ground with a face of 8 m', [dict(id='heap', kind='ground', mat='fill', mid=[0, 4, 0], size=[6, 8, 6])])


def run(ps, js, post, more, key):
    p = {**POST, **{k: v for k, v in post.items() if k in ('mid', 'size')}}; q = [dict(m) for m in more]
    for r in [p]+[m for m in q if m['id'] == 'post2']:
        if key in ('hill', 'firm'): r[key] = True
        if key == 'wide' and r is p: r['size'] = [57, r['size'][1], 57]; r['mid'] = [r['mid'][0]-25.5, *r['mid'][1:]]      # its east face stays where it was
        if key == 'wide' and r is not p: r['size'] = [57, r['size'][1], 57]; r['mid'] = [r['mid'][0]+25.5, *r['mid'][1:]]
    c = City(dict(name='t', base=-100, wind=0 if post.get('still') else 1, edge=250, pieces=[p]+q+copy.deepcopy(ps), joints=copy.deepcopy(js)), log=quiet); r = core.Run(c, log=quiet).go(); down = sorted({c.pieces[i]['id'] for i in c.pc[r.fell >= 0]} | {c.pieces[i]['id'] for i in c.pc[r.lost_ground]}); s = r.summary()
    return ('falls' if set(down) & {x['id'] for x in ps} else 'stands'), s['hardest'], sorted({str(w) for w in r.why if w})


if __name__ == '__main__':
    bad = 0
    for name, want, why, ps, js, post, more in C:
        got = {}
        for key in ('plain', 'firm', 'hill', 'wide'):
            try: got[key] = run(ps, js, post, more, key)
            except Exception as e: got[key] = ('ERROR '+str(e)[:60], 0, [])
        h, w = got['hill'][0], got['wide'][0]; wrong = want and h != want; bad += bool(wrong)
        word = 'ok    ' if not wrong and h == w else 'open  ' if want is None else 'HILL  ' if wrong and w == want else 'TESTER' if wrong else 'apart '
        print(f"{word} {name:44s} should {str(want):7s} plain {got['plain'][0]:7s} firm {got['firm'][0]:7s} hill {h:7s} {100*got['hill'][1]:5.0f}%  wide {w:7s} {100*got['wide'][1]:5.0f}%"+(f"   ({why}; {got['hill'][2]})" if word != 'ok    ' or '-v' in sys.argv else ''), flush=True)
    print(f'{len(C)-bad} of {len(C)} as they should be'); sys.exit(bool(bad))
