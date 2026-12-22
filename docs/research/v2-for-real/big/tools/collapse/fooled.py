"""Cities a reviewer built to fool this tool, each with a twin where one thing is changed. All of them are now part of the tests.
Each case states what is really true and why: a sum, a cited rule, or the same city drawn another way.   python fooled.py [case ...]"""
import copy, sys, time
import numpy as np, core
from build import Build


def flat(name, size=400, **k): b = Build(name, **k); b.rock(0, 0, size, size, 0, 'rock'); return b


CASES = []


def L(b, kind, id, p, q, size, **k): return b.add(kind, id, **{'from': p, 'to': q}, size=size, **k)
def case(truth, watch, why, twin=None, known=False, **k):
    """truth 'falls' or 'stands'; watch: names (or starts of names) of the pieces the truth is about; known: the document already admits it."""
    def d(f): CASES.append(dict(name=f.__name__, f=f, truth=truth, watch=watch.split(), why=why, twin=twin, known=known, run=k)); return f
    return d


# ------------------------------------------------------------------ JUNK: rock and ground
@case('falls', 'plank', 'M = 26 x 1 x 200^2/8 = 130,000 kNm a metre width; stress 6M/h^2 = 780 MPa; the tool itself gives rock 0.5 MPa in pull')
def rock_plank(t=0):
    b = flat('a rock plank 1 m thick across a 200 m gap'); [b.rock(s*125, 0, 50, 40, 60, f'cliff{s}', bottom=0) for s in (-1, 1)]; b.add('ground', 'plank', mat='rock', foot=(0, 60, 0), size=(210, 1, 10)); return b
@case('falls', 'plaza', 'a rock post 1 m square buckles under its own weight at 63 m standing alone, (7.84 E I / w)^(1/3), and at 134 m even held stiff at both ends; these are 300 m')
def rock_needles(t=0):
    b = flat('a plaza on 16 rock needles 1 m square and 300 m tall')
    for i in range(4):
        for k in range(4): b.rock(-9+6*i, -9+6*k, 1, 1, 300, f'n{i}{k}', bottom=0)
    b.add('slab', 'plaza', top=(0, 300.5, 0), size=(19, .5, 19), group='p'); return b
@case('falls', 'tower', 'the pile has its weight 86 m to one side of the middle of a 50 m foot, so it tips; at 20 m steps instead of 19 the tool itself drops it', twin='20 m steps')
def rock_creep(t=0):
    b = flat('ten rock shelves, each 19 m further out, a tower on the last'); d = 20 if t else 19
    for i in range(10): b.rock(d*i, 0, 50, 50, 10*(i+1), f'shelf{i}', bottom=10*i)
    b.house('tower', d*9+14, 101, 0, 20, 60, 20); return b
@case('falls', 'tower', 'same 300 kPa on the same fill; a 10 cm skin spreads nothing', twin='no skin')
def rock_skin(t=0):
    b = flat('the tower on made ground, with a 10 cm rock skin slipped under it'); b.rock(0, 0, 60, 60, 12, 'fill', mat='fill', bottom=0); e = 0 if t else .1
    for i, (x, z, w, d) in enumerate(((-35, 0, 10, 80), (35, 0, 10, 80), (0, -35, 60, 10), (0, 35, 60, 10))): b.rock(x, z, w, d, 12, f'bank{i}', bottom=0)
    if e: b.rock(0, 0, 21, 21, 12+e, 'skin', mat='rock', bottom=12)
    b.house('tower', 0, 13+e, 0, 18, 60, 18); return b
@case('falls', 'heap h', 'loose ground will not stand upright 30 m; the tool says so itself when the heap is square to the map', twin='not turned')
def fill_turned(t=0):
    b = flat('a 30 m heap of loose fill with upright sides, turned one degree'); b.add('ground', 'heap', mat='fill', foot=(0, 0, 0), size=(40, 30, 40), yaw=0 if t else 1); b.house('h', 12, 31, 0, 10, 9, 10); return b
@case('falls', 'fill', 'an open face 10 m high and 5 m wide; the cited rule (OSHA) allows 1.5 m', twin='no dam at all')
def fill_gap(t=0):
    b = flat('fill 10 m high behind a rock dam with a 5 m wide hole down to the ground'); b.rock(-20, 0, 40, 40, 10, 'fill', mat='fill', bottom=0); b.rock(-50, 0, 20, 40, 10, 'bk', bottom=0); [b.rock(-20, s*25, 40, 10, 10, f's{s}', bottom=0) for s in (-1, 1)]
    if not t: [b.rock(3, s*(2.5+8.75), 6, 17.5, 10, f'dam{s}', bottom=0) for s in (-1, 1)]
    return b
@case('falls', 'wall', 'the push bends the foot by 0.3 x 20 x 12^3/6 = 1,728 kNm a metre and the bolts to rock, by the tool\'s own limit, take 595', twin='let in 0.05 m')
def wall_let_in(t=0):
    k = .05 if t else .35; b = flat('a 1 m wall holding 12 m of fill, let 0.35 m into the fill'); b.rock(-20, 0, 40, 40, 12, 'fill', mat='fill', bottom=0); b.rock(-50, 0, 20, 40, 12, 'bk', bottom=0); [b.rock(-20, s*25, 40, 10, 12, f's{s}', bottom=0) for s in (-1, 1)]
    b.add('retaining', 'wall', foot=(.5-k, 0, 0), size=(1, 12, 40), group='w', anchor=True); return b
@case('falls', 'wall', 'push 0.3 x 20 x 12^2/2 x 40 = 17,280 kN however the fill is drawn; the tool puts on 2,880 kN when it is drawn in six layers', twin='one layer')
def fill_layers(t=0):
    n = 1 if t else 6; b = flat('a 1.2 m wall holding 12 m of fill drawn in six layers')
    for i in range(n): b.rock(-20, 0, 40, 40, 12*(i+1)/n, f'fill{i}', mat='fill', bottom=12*i/n)
    b.rock(-50, 0, 20, 40, 12, 'bk', bottom=0); [b.rock(-20, s*25, 40, 10, 12, f's{s}', bottom=0) for s in (-1, 1)]; b.add('retaining', 'wall', foot=(.6, 0, 0), size=(1.2, 12, 40), group='w', anchor=True); return b
@case('falls', 'wall', 'the house pushes on the wall as well: 0.3 x 200 x 8^2/2 = 1,920 kNm a metre more, on top of 512, and the bolts take 935', twin='no house')
def house_behind_wall(t=0):
    b = flat('an 8 m wall holding fill with a 40 m house standing right behind it', wind=0); b.rock(-20, 0, 40, 40, 8, 'fill', mat='fill', bottom=0); b.rock(-50, 0, 20, 40, 8, 'bk', bottom=0); [b.rock(-20, s*25, 40, 10, 8, f's{s}', bottom=0) for s in (-1, 1)]; b.add('retaining', 'wall', foot=(.65, 0, 0), size=(1.3, 8, 40), group='w', anchor=True)
    if not t: b.house('h', -8, 9, 0, 14, 35, 30)
    return b
@case('falls', 'f h', 'fill stands at 35 to 42 degrees (Geoguide 1, table 8); this is 42 m at 86 degrees', known=True)
def fill_steps(t=0):
    b = flat('42 m of loose fill at 86 degrees, in steps of 1.4 m')
    for i in range(30): b.rock(0, 0, 40-.2*i, 40-.2*i, 1.4*(i+1), f'f{i}', mat='fill', bottom=1.4*i)
    b.house('h', 0, 43, 0, 10, 9, 10); return b
@case('falls', 'deck', 'weight lands 2.7 m from the middle of a 5 m pad, so it tips; the anchor would need the soil to pull at up to 1,000 kPa and Geoguide 1 gives soil 0 to 15 kPa of grip', twin='no anchor')
def anchor_in_soil(t=0):
    b = Build('a deck all to one side of a 5 m pad "bolted" to soil', edge=100); b.rock(0, 0, 200, 200, 0, 'soil', mat='soil'); b.add('foundation', 'pad', foot=(0, 0, 0), size=(5, 1, 5), group='m', **({} if t else {'anchor': True})); b.add('column', 'mast', foot=(0, 1, 0), size=(2.2, 20, 2.2), group='m'); b.add('slab', 'deck', top=(6, 22.2, 0), size=(14, 1.2, 5), group='m'); return b


# ------------------------------------------------------------------ JUNK: pieces the tool never looks inside
@case('falls', 'deck', 'own weight and crowd 6.2 kPa over 8.8 m: 60 kNm a metre; 5 cm of concrete takes 5.3', twin='drawn as a slab')
def sheet_foundation(t=0):
    b = flat('a plaza 5 cm thick across 8.8 m, drawn as a foundation'); [b.add('wall', f'w{s}', foot=(s*4.6, 0, 0), size=(.4, 6, 9.6), group='g') for s in (-1, 1)]; b.add('slab' if t else 'foundation', 'deck', top=(0, 6.05, 0), size=(9.6, .05, 9.6), group='g', live=5); return b
@case('falls', 'deck', '6.2 kPa over 6.6 m: 34 kNm a metre; 5 cm of concrete takes 5.3', twin='drawn as a slab')
def sheet_wall(t=0):
    b = flat('a floor 5 cm thick across 6.6 m, drawn as a wall lying down'); [b.add('wall', f'w{s}', foot=(s*3.5, 0, 0), size=(.4, 6, 9.6), group='g') for s in (-1, 1)]; b.add('slab' if t else 'wall', 'deck', top=(0, 6.05, 0), size=(7.4, .05, 9.6), group='g', live=5); return b
@case('falls', 'block', 'M = 5 x 6 x 96^2/8 = 34,560 kNm a metre width; the tool gives flats 6 m deep 4,547', twin='cell left alone')
def one_big_cell(t=0):
    b = flat('flats lying across a 96 m gap, drawn with one big cell'); [b.house(f'h{s}', s*55, 1, 0, 14, 30, 14, group='g') for s in (-1, 1)]; b.add('shell', 'block', foot=(0, 31, 0), size=(124, 6, 12), group='g', **({} if t else {'cell': 200})); return b
@case('falls', 'shop', '35 m of concrete is 858 kPa, 873 at the foot; the tool breaks a timber house at 300', twin='cell 2', )
def weak_middle(t=0):
    b = flat('20 x 20 x 35 m of solid concrete on one timber house 7 m tall', wind=0); b.add('foundation', 'raft', foot=(0, 0, 0), size=(21, 1, 21), group='g'); b.add('shell', 'shop', mat='timber', foot=(0, 1, 0), size=(20, 7, 20), group='g', **({'cell': 2} if t else {})); b.add('foundation', 'mass', foot=(0, 8, 0), size=(20, 35, 20), group='g'); return b
@case('falls', 'tower', 'wind puts the 46,800 kN load 2.5 m off centre on a 9.9 m raft: 1,290 kPa at the edge, and the soil breaks at 900', twin='raft cut at 2 m')
def one_block_raft(t=0):
    b = Build('a 9 m tower 82 m tall on a raft on soil', edge=100); b.rock(0, 0, 200, 200, 0, 'soil', mat='soil'); b.add('foundation', 'raft', foot=(0, 0, 0), size=(9.9, 1.5, 9.9), group='t', **({'cell': 2} if t else {})); b.add('shell', 'tower', mat='mega', foot=(0, 1.5, 0), size=(9, 82, 9), group='t'); return b
@case('falls', 'strut', 'pinned at both ends it buckles at pi^2 E I/L^2 = 685 kN and is asked for about 920', twin='strut cut at 1 m')
def slender_strut(t=0):
    H, D, T = 12, 5, .9; b = flat('two 12 m walls of fill held apart by one 20 cm steel strut', wind=0)
    for s, n in ((-1, 'w'), (1, 'e')):
        b.rock(s*(3.6+T+10), 0, 20, D, H, f'fill{n}', mat='fill', bottom=0); b.rock(s*(28.6+T), 0, 10, 30, H, f'back{n}', bottom=0); [b.rock(s*(13.6+T), q*(D/2+4), 20, 8, H, f'side{n}{q}', bottom=0) for q in (-1, 1)]
        b.add('retaining', f'wall{n}', foot=(s*(3.6+T/2), 0, 0), size=(T, H, D), group='w'+n, anchor=True)
    L(b, 'beam', 'strut', (-3.6, 9.1, 0), (3.6, 9.1, 0), (.2, .2), mat='steel', **({'cell': 1} if t else {})); [b.join('strut', f'wall{n}', 'pin') for n in 'we']; return b
@case('falls', 'deck', '1,725 kN through a 0.32 m column: 1.61 MPa on the ring 1.5 d out; the cited concrete code gives a slab with 1% of bars and no links 0.83, or 1.04 without its safety factor')
def punching(t=0):
    b = flat('a 0.3 m deck under 45 kPa of earth and 5 of crowd on 0.32 m columns 5.6 m apart', wind=0); n, S, h, C_ = 4, 5.6, .3, .32; b.add('slab', 'deck', top=(0, 4, 0), size=(n*S, h, n*S), group='g', weight=150, live=5, cell=S/2)
    for i in (1, 2, 3):
        for k in (1, 2, 3): x, z = (i-2)*S, (k-2)*S; b.add('foundation', f'p{i}{k}', foot=(x, 0, z), size=(2, .8, 2), group='g'); b.add('column', f'c{i}{k}', foot=(x, .8, z), size=(C_, 3.2-h, C_), group='g')
    for q in (-1, 1): b.add('wall', f'wx{q}', foot=(q*2*S-q*.25, 0, 0), size=(.5, 4-h, n*S), group='g'); b.add('wall', f'wz{q}', foot=(0, 0, q*2*S-q*.25), size=(n*S-1, 4-h, .5), group='g')
    return b


# ------------------------------------------------------------------ JUNK: names, joints and seats
@case('falls', 't', 'nothing joins the two houses; the tower alone tips (the tool says 1.08 of tipping)', twin='two names')
def shared_name(t=0):
    b = flat('a 7 m wide 90 m tower that shares its group name with a low house 80 m away'); b.add('foundation', 'traft', foot=(0, 0, 0), size=(7, 1, 7), group='row'); b.add('shell', 't', mat='mega', foot=(0, 1, 0), size=(7, 90, 7), group='row'); b.house('far', 80, 1, 0, 20, 10, 20, group='other' if t else 'row'); return b
@case('falls', 'post', 'the post is 2.2 times past buckling; the tool says so when the hanging weight has another name', twin='two names')
def pendulum(t=0):
    g = 'other' if t else 'g'; b = flat('a 383 kN block on a 30 m post 0.5 m thick; a weight hangs from a crane 40 m away under the same group name', wind=0); b.add('foundation', 'pad', foot=(0, 0, 0), size=(6, 1, 6), group='g', anchor=True); b.add('column', 'post', foot=(0, 1, 0), size=(.5, 30, .5), group='g', cell=4); b.add('foundation', 'block', foot=(0, 31, 0), size=(2.5, 2.5, 2.5), group='g')
    b.pier('m1', 40, 0, 0, 40, w=6, t=4, foot=10); L(b, 'beam', 'arm', (38, 43, 0), (46, 43, 0), (4, 3), group='m1'); b.add('column', 'rod', mat='steel', foot=(45, 12, 0), size=(.3, 28.05, .3), group=g, cell=4); b.join('rod', 'arm', 'pin'); b.add('foundation', 'bob', foot=(45, 10.5, 0), size=(1.5, 1.5, 1.5), group=g); return b
@case('falls', 'br', 'the end only butts the tower; the tower sways 0.35 m away in the typhoon and there is no ledge')
def slipped_seat(t=0):
    b = flat('a 7 m bridge butted between a thin tower and a stout one, 78 m up'); b.house('tall', 0, 1, 0, 9, 80, 30, mat='rc'); b.house('low', 27, 1, 0, 30, 80, 30, mat='mega'); L(b, 'bridge', 'br', (4.6, 78, 0), (11.9, 78, 0), (3, .5)); return b
@case('falls', 'br', 'it stops 0.22 m short of both walls; the document says anything over 0.10 m is a gap', twin='0.30 m short')
def short_bridge(t=0):
    e = 7.7 if t else 7.78; b = flat('a bridge 0.22 m short of the wall at each end'); [b.house(n, s*14, 1, 0, 12, 40, 12) for n, s in (('a', -1), ('b', 1))]; L(b, 'bridge', 'br', (-e, 30, 0), (e, 30, 0), (3, .8)); return b
@case('falls', 'plank', 'five loose slabs with 9 cm of air between them and between them and the walls', twin='own names', known=True)
def air_gaps(t=0):
    b = flat('five slabs hanging between two walls with 9 cm of air at every end'); [b.add('wall', f'w{s}', foot=(s*3.185, 0, 0), size=(.5, 8, 4)) for s in (-1, 1)]
    for i in range(5): b.add('slab', f'plank{i}', top=((i-2)*1.18*.98, 7.5, 0), size=(1.07, .3, 3), **({'group': f'p{i}'} if t else {}))
    return b
@case('falls', 'br', 'crowd on one side only: 280 kN x 7 m = 1,960 kNm to tip about the edge of the pier, and the bridge\'s own 1,584 kN x 1 m holds; crowds move', twin='crowd on one half')
def seesaw(t=0):
    b = flat('a 30 m bridge balanced on one 2 m pier'); b.pier('p', 0, 0, 0, 10, w=5, t=2, foot=8); L(b, 'bridge', 'br', (-15, 11.2, 0), (15, 11.2, 0), (4, 1.2), **({'live': 0} if t else {}))
    if t: b.add('slab', 'crowd', top=(8, 11.4, 0), size=(14, .2, 4), live=0, weight=25)
    return b
@case('falls', 'tank', 'four posts drawn in one place are one post; one post breaks at 132%', twin='drawn once')
def post_four_times(t=0):
    b = flat('a 10,000 kN block on four 30 cm posts, each drawn four times in the same place', wind=0); b.add('foundation', 'pad', foot=(0, 0, 0), size=(8, 1.5, 8), group='g', cell=1)
    for i in range(1 if t else 4):
        for x in (-3, 3):
            for z in (-3, 3): b.add('column', f'c{i}{x}{z}', foot=(x, 1.5, z), size=(.3, 3, .3), group='g')
    b.add('foundation', 'tank', foot=(0, 4.5, 0), size=(8, 6.5, 8), group='g'); return b
@case('falls', 'stay', '1,300 kN on 0.046 m2 of wall is 28 MPa in pull; the tool breaks reinforced concrete at 5')
def stay_end(t=0):
    b = flat('a bridge whose near end hangs by one stay stuck to 0.05 m2 of a block of flats', wind=0); b.house('old', -23, 1, 0, 20, 30, 20, mat='mega'); b.pier('p', 25, 0, 0, 14, w=6, t=1.5, foot=6); L(b, 'bridge', 'deck', (-1.4, 15.2, 0), (25.7, 15.2, 0), (4, 1.2)); L(b, 'cable', 'stay', (-13.05, 29, 0), (-1.2, 15.1, 0), [.15]); return b


# ------------------------------------------------------------------ JUNK: the collapse itself
@case('falls', 'mid', 'when the neighbours are gone it is the twin, and the wind pushes its weight 4.3 m to one side when the block is only 4 m to either side of its middle (the reviewer drew it 85 m tall, which now reads 99% with or without neighbours)', twin='never had neighbours')
def lost_shelter(t=0):
    b = flat('a slab block 8 m wide and 95 m tall between two floating neighbours that drop at once'); b.house('mid', 0, 1, 0, 8, 95, 30, mat='rc')
    if not t: [b.add('shell', f'n{s}', mat='rc', foot=(s*9.03, 1.5, 0), size=(10, 94, 30), group=f'n{s}') for s in (-1, 1)]
    return b
@case('falls', 'deck', '441 kN falling 100 m is 44,000 kJ; the tool hits the deck at twice the weight, which is the answer for no fall at all, and gives the same 21% and 77% as for 1 m', twin='let go at 1 m')
def long_drop(t=0):
    b = flat('a 45 tonne block let go 100 m above a deck', wind=0); b.deck('deck', 0, 12, 0, 18, 18, 0, 4, 4, t=.4, col=.7, pad=2.5); b.add('foundation', 'lump', foot=(0, 13 if t else 112, 0), size=(3, 2, 3), group='x'); return b
@case('falls', 'c100', 'each round takes the next post and nothing stops it; the tool stops looking after 60 rounds', twin='500 rounds', blast=((-225, 4, 0), 3))
def slow_zipper(t=0):
    n, S = 100, 4.5; b = flat('a 451 m deck on 101 posts at 58%, the first post blown', size=480, wind=0, edge=240); b.add('slab', 'deck', top=(0, 9, 0), size=(n*S+1, 1.0, 3), group='g', live=0)
    for i in range(n+1): x = (i-n/2)*S; b.add('foundation', f'p{i}', foot=(x, 0, 0), size=(3, 1, 3), group='g', anchor=True); b.add('column', f'c{i}', foot=(x, 1, 0), size=(.6, 7, .6), group='g', strength=.08)
    return b


# ------------------------------------------------------------------ SOUND things
@case('stands', 'deck', '6 m deck 0.35 m thick with half a metre of wall under each end; the tool passes it at 9.5 m and not at 12 m', twin='same deck at 9.5 m')
def pocket_deck(t=0):
    b = flat('a deck let 0.5 m into the walls of two houses'); [b.house(n, s*9, 1, 0, 12, 20, 12) for n, s in (('a', -1), ('b', 1))]; b.add('slab', 'deck', top=(0, 9.5 if t else 12, 0), size=(7, .35, 4), group='deck'); return b
@case('stands', 'strut', 'push about 80 kN: 5 MPa on concrete good for 26.8, and it buckles at 122 kN; the tool takes the joint through the top of the strut, not its end', twin='0.16 m strut')
def thin_strut(t=0):
    H, D, T, k = 5, 2.4, .6, .16 if t else .13; b = flat('two 5 m walls of fill held apart by one 13 cm steel strut', wind=0)
    for s, n in ((-1, 'w'), (1, 'e')):
        b.rock(s*(3.6+T+10), 0, 20, D, H, f'fill{n}', mat='fill', bottom=0); b.rock(s*(28.6+T), 0, 10, 30, H, f'back{n}', bottom=0); [b.rock(s*(13.6+T), q*(D/2+4), 20, 8, H, f'side{n}{q}', bottom=0) for q in (-1, 1)]
        b.add('retaining', f'wall{n}', foot=(s*(3.6+T/2), 0, 0), size=(T, H, D), group='w'+n, anchor=True)
    L(b, 'beam', 'strut', (-3.6, 3.8, 0), (3.6, 3.8, 0), (k, k), mat='steel'); [b.join('strut', f'wall{n}', 'pin') for n in 'we']; return b
@case('stands', 'f h', '12 m of soil at 30 degrees; the cited rule allows 34 degrees without support', twin='steps of 1.4 m')
def soil_slope(t=0):
    s = 1.4 if t else 2.0; n = round(12/s); b = flat('a 12 m soil hill at 30 degrees, drawn in steps of 2 m')
    for i in range(n): b.rock(0, 0, 60-3.5*s*i, 60-3.5*s*i, s*(i+1), f'f{i}', mat='soil', bottom=s*i)
    b.house('h', 0, n*s+1, 0, 8, 6, 8, mat='timber'); return b
@case('stands', 'h', 'Highcliff, Hong Kong: 252 m tall, slenderness 1 to 20, finished 2003 and still up; drawn 12.6 m wide as the strongest building kind at double strength', known=False)
def real_pencil(t=0):
    b = flat('a tower the shape of Highcliff'); b.add('foundation', 'raft', foot=(0, 0, 0), size=(16.4, 6, 46), group='h', anchor=True); b.add('shell', 'h', mat='mega', foot=(0, 6, 0), size=(12.6, 252, 40), group='h', cell=8.4, strength=2); return b
@case('stands', 'stem', 'with the earth that sits on its heel: turning 216 kNm a metre against 1,152, sliding 108 kN against 268', twin='bolted to rock', known=True)
def heel_wall(t=0):
    b = flat('a 6 m retaining wall with 2.8 m of heel under the fill', wind=0); b.rock(-20.6, 0, 40, 30, 6, 'fill', mat='fill', bottom=0); b.rock(-50.6, 0, 20, 30, 6, 'bk', bottom=0); [b.rock(-20.6, s*20, 40, 10, 6, f's{s}', bottom=0) for s in (-1, 1)]
    b.add('foundation', 'base', foot=(-1.2, -0.0, 0), size=(4.4, .6, 30), group='w', cell=30, **({'anchor': True} if t else {})); b.add('retaining', 'stem', foot=(-.3, .6, 0), size=(.6, 5.4, 30), group='w', cell=30); return b
@case('stands', 'lean', 'its weight lands 0.2 m outside its raft, so it needs a push of about 100 kN at the top, and it touches a house 24 m wide there', twin='cast to the house', known=True)
def leaning_pair(t=0):
    b = flat('a stepped 6 m wide block that leans on the stout house beside it, on a slope', wind=0); b.rock(-50, 0, 109, 60, 6, 'step', bottom=0); b.house('stout', 24.02, 1, 0, 24, 42, 24, group='s'); g = 's' if t else 'l'; b.add('foundation', 'leanraft', foot=(0, 6, 0), size=(7, 1, 13), group=g)
    for i in range(10): b.add('shell', f'lean{i}', foot=(1.0*i, 7+3*i, 0), size=(6, 3, 12), group=g)
    return b


@case('falls', 'post', 'one house full and the other empty bend it to 123%; each house alone can only be half full, and that gives 75%', twin='on a post twice as thick')
def half_a_street(t=0):
    b = flat('two houses of one street, one at each end of a beam on one post', wind=0); two_houses(b, .9*(1+t), live=4, weight=4.3); return b


def two_houses(b, post, **k):
    """Each house is a building of its own, so only the street's name tells the tool that one can be full while the other is empty."""
    b.add('foundation', 'pad', foot=(0, 0, 0), size=(10, 2, 10), group='tee', anchor=True, cell=99); b.add('column', 'post', foot=(0, 2, 0), size=(post, 4, post), group='tee', cell=[99, 2, 99]); b.add('beam', 'arm', **{'from': (-13, 9, 0), 'to': (13, 9, 0)}, size=(4, 3), group='tee', cell=[4, 99, 99])
    for i in (-1, 1): b.add('shell', f'house{i}', foot=(i*8, 9, 0), size=(9, 12, 6), group=f'h{i}', street='high', **k)


@case('falls', 'screen', 'with nobody on its raft a storm tips it over at 113%; 1,950 kN of people hold it down at 96%', twin='bolted to the rock')
def empty_streets(t=0):
    b = flat('a 40 m steel screen on a light raft where a market is held'); b.add('foundation', 'raft', foot=(0, 0, 0), size=(13, .5, 30), group='s', mat='steel', live=5, cell=99, anchor=bool(t)); b.add('wall', 'screen', foot=(0, .5, 0), size=(.8, 40, 28), group='s', mat='steel', cell=99)
    return b


@case('falls', 'mast', 'its weight and the wind bend it to 147% of what it can take, once its leaning is counted; the heavy block on four cables 150 m away swings back by itself and has nothing to do with it', twin='with half the weight on it')
def mast_by_hung_weight(t=0):
    b = flat('a thin mast with a heavy head, and far away a block hung from four cables')
    for k in (-1, 1):
        for i in (-1, 1): b.add('foundation', f'pad{i}{k}', foot=(6.5*i, 0, 3*k), size=(5, 2, 5), group=f'f{k}', anchor=True); b.add('column', f'post{i}{k}', foot=(6.5*i, 2, 3*k), size=(4, 18, 4), group=f'f{k}')
        b.add('beam', f'beam{k}', **{'from': (-8.5, 25, 3*k), 'to': (8.5, 25, 3*k)}, size=(4, 5), group=f'f{k}')
    b.add('slab', 'floor', top=(0, 10, 0), size=(8, 3, 8), group='floor', weight=300, links=True)
    for i in (-1, 1):
        for k in (-1, 1): b.add('cable', f'cable{i}{k}', **{'from': (3*i, 9.9, 3*k), 'to': (3*i, 20.1, 3*k)}, size=(.2,), plate=2.6); b.join(f'cable{i}{k}', 'floor', 'fixed'); b.join(f'cable{i}{k}', f'beam{k}', 'fixed')
    b.add('column', 'mast', foot=(150, 0, 0), size=(1.5, 30, 1.5), group='mast', anchor=True, cell=[99, 3, 99]); b.add('column', 'masthead', foot=(150, 30, 0), size=(2, 2, 2), group='mast', cell=99, weight=500 if t else 1000)
    return b


# ------------------------------------------------------------------ cases it gets right
@case('falls', 'b', 'four bridges in a ring, each lying on the next, nothing under any')
def ring_no_legs(t=0): return ring(0)
@case('stands', 'b', 'the same ring with a pier under each outer end')
def ring_with_legs(t=0): return ring(1)
def ring(legs):
    H = 10; b = flat('four bridges, each held by the next'); P = [((-6, H, -2), (3, H, -2)), ((2, H, -6), (2, H, 3)), ((6, H, 2), (-3, H, 2)), ((-2, H, 6), (-2, H, -3))]
    for i, (p, q) in enumerate(P): L(b, 'bridge', f'b{i}', p, q, (1, .4), group=f'g{i}'); b.pier(f'leg{i}', p[0], p[2], 0, H-.4, w=2, t=1, foot=2) if legs else None
    return b
def bonb(d):
    b = flat(f'a 40 m bridge with its middle on a 24 m bridge {d} m deep')
    for s in (-1, 1): b.pier(f'p{s}', s*12, 0, 0, 10, w=5, t=1.5, foot=6); b.pier(f'q{s}', 0, s*20, 0, 10+d, w=5, t=1.5, foot=6, along='z')
    L(b, 'bridge', 'low', (-12.7, 10+d, 0), (12.7, 10+d, 0), (4, d)); L(b, 'bridge', 'up', (0, 11.2+d, -20.7), (0, 11.2+d, 20.7), (4, 1.2)); return b
@case('falls', 'low', 'the lower bridge carries its own load and half the upper one: up to 13,900 kNm on 2,219')
def bridge_on_thin_bridge(t=0): return bonb(.5)
@case('stands', 'low up', 'up to 17,100 kNm on 19,980')
def bridge_on_stout_bridge(t=0): return bonb(1.5)
@case('falls', 'st', 'a 45 m span of 1.2 m concrete')
def long_stair(t=0): b = flat('a 47 m stair in one flight'); b.rock(40, 0, 40, 20, 24, 'cliff', bottom=0); L(b, 'stair', 'st', (-20, .4, 0), (20.5, 24.3, 0), (3, 1.2)); return b
@case('falls', 'st', 'a 39 m ladder of concrete 0.3 m thick leaned almost upright, foot in the air')
def upright_stair(t=0): b = flat('a stair almost upright against a wall'); b.house('a', 0, 1, 0, 12, 60, 12); L(b, 'stair', 'st', (7, 1, 0), (6.4, 40, 0), (2, .3)); return b
@case('falls', 'arm', 'M = 11.76 x 6^2/2 = 212 kNm on a patch of flats wall')
def butted_beam(t=0): b = flat('a 6 m beam butted against a house'); b.house('a', 0, 1, 0, 14, 30, 14); L(b, 'beam', 'arm', (7, 20, 0), (13, 20, 0), (.6, .8), group='b'); return b
def lean(step):
    b = flat(f'twenty storeys, each {step} m further out', wind=0); b.add('foundation', 'raft', foot=(0, 0, 0), size=(10, 1, 10), group='t', cell=10); [b.add('shell', f's{i}', foot=(step*(i+1), 1+3*i, 0), size=(10, 3, 10), group='t', cell=10) for i in range(20)]; return b
@case('falls', 's', 'its weight lands 5.8 m from the middle of a 10 m foot')
def eccentric_far(t=0): return lean(.6)
@case('stands', 's', 'its weight lands 2.9 m from the middle of a 10 m foot')
def eccentric_near(t=0): return lean(.3)
def roof(mat, t): b = flat(f'a street {t} m thick on the roof of a 30 m {mat} house'); b.house('h', 0, 1, 0, 20, 30, 20, mat=mat); b.add('slab', 'street', top=(0, 31+t, 0), size=(20, t, 20), group='s', live=20); return b
@case('stands', 'h street', 'walled-city block: 30 x 5.2 + 2 x 24.5 + 20 = 225 kPa on 540')
def street_on_roof(t=0): return roof('rc_old', 2)
@case('falls', 'h', 'walled-city block: 30 x 5.2 + 16 x 24.5 + 20 = 568 kPa on 540')
def rock_on_roof(t=0): return roof('rc_old', 16)
@case('falls', 'mid', 'three decks of different houses end to end, legs only under the outer two')
def edge_to_edge(t=0):
    b = flat('three decks touching end to end, the middle one with no legs'); [b.deck(n, x, 8, 0, 10, 8, 0, 3, 2) for n, x in (('left', -10), ('right', 10))]; b.add('slab', 'mid', top=(0, 8, 0), size=(10, .35, 8), group='mid'); return b


# what is true of each twin; the rest have none
TWIN = dict(rock_creep='falls', rock_skin='falls', fill_turned='falls', fill_gap='falls', wall_let_in='falls', fill_layers='falls', house_behind_wall='stands', anchor_in_soil='falls', sheet_foundation='falls', sheet_wall='falls', one_big_cell='falls', weak_middle='falls', one_block_raft='falls', slender_strut='falls',
            shared_name='falls', pendulum='falls', short_bridge='falls', air_gaps='falls', seesaw='falls', post_four_times='falls', lost_shelter='falls', slow_zipper='falls', mast_by_hung_weight='stands', empty_streets='stands', half_a_street='stands', pocket_deck='stands', thin_strut='stands', soil_slope='stands', heel_wall='stands', leaning_pair='stands')


def one(q, twin=False, log=None):
    """(as it should be?, city, run, summary, hottest watched piece in % of breaking). A thing that stands must also break nothing."""
    b = q['f'](1) if twin else q['f'](0); c = core.City(copy.deepcopy(b.d)); r = core.Run(c, log=log or (lambda *a: 0), **q['run']).go(); s = r.summary(); watch = tuple(q['watch']); truth = TWIN.get(q['name']) if twin else q['truth']
    w = np.array([p['id'].startswith(watch) and (p['kind'] != 'ground' or q['name'] in ('fill_steps', 'soil_slope', 'fill_gap', 'fill_turned', 'rock_plank')) for p in c.pieces])[c.pc]; gone = bool(((r.fell >= 0) & w).any()); hot = max([x['load'] for x in r.report() if x['id'].startswith(watch)] or [0])
    return truth is None or gone == (truth == 'falls') and (gone or s['broke'] == 0 and s['hardest'] < 1), c, r, s, hot


if __name__ == '__main__':
    pick = sys.argv[1:]; bad = n = 0
    for q in CASES:
        if pick and q['name'] not in pick: continue
        for twin in (False, True) if q['twin'] else (False,):
            t = time.time(); good, c, r, s, hot = one(q, twin, print if pick else None); n += 1; bad += not good; truth = TWIN.get(q['name'], '-') if twin else q['truth']
            print('ok ' if good else 'BAD', f"{q['name']:18s} {'twin' if twin else '    '} really {truth:6s} | {100*s['share']:5.1f}% lost, ground {s['ground_lost']}, hardest {100*s['hardest']:5.0f}%, watched {hot:5.0f}%, broke {s['broke']}, rounds {s['rounds']}, tip {r.first['tip'].max():.2f}, sway {r.first['rho'].max():.2f}, {time.time()-t:.1f} s{' STOPPED' if s['stopped'] else ''}", flush=True)
            if pick:
                for e in c.err: print('     input:', e)
                for x in sorted(r.report(), key=lambda x: -x['load'])[:6]: print('    ', {k: v for k, v in x.items() if v not in (None, '', 0)})
    print(f'{n-bad} of {n} right')
