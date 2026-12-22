"""More planted junk, above all houses that step out past their foot and decks held on one side or on sticks. Each has a sound twin."""
from build import Build


def flat(name, **k): b = Build(name, **k); b.rock(0, 0, 200, 200, 0, 'rock'); return b


def corbel(good, one=True):
    """Ten floors, each pushed out over the one below."""
    b = flat(f'houses stepping out {".3" if good else "2.5"} m a floor, {"cast together" if one else "stacked loose"}'); step = .3 if good else 2.5; b.add('foundation', 'raft', foot=(0, 0, 0), size=(11, 1, 11), group='h' if one else 'raft')
    for i in range(10): b.add('shell', f'floor{i}', foot=(i*step, 1+3.5*i, 0), size=(10, 3.5, 10), group='h' if one else f'h{i}')
    return b


def corbel_loose(good): return corbel(good, False)


def ledge(good):
    """A house with most of its floor in the air."""
    b = flat('house with two thirds of its floor on the cliff' if good else 'house with a sixth of its floor on the cliff'); b.rock(-20, 0, 40, 40, 20, 'cliff', bottom=0); on = 8 if good else 2; b.add('shell', 'house', foot=(6-on, 20, 0), size=(12, 15, 12), group='h'); return b


def sticks(good):
    b = flat('deck on stout legs' if good else 'deck on sticks'); w = .7 if good else .12; b.add('slab', 'deck', top=(0, 14, 0), size=(18, .5, 12), group='d')
    for i, (x, z) in enumerate([(x, z) for x in (-8, 0, 8) for z in (-5, 5)]): b.add('foundation', f'pad{i}', foot=(x, 0, z), size=(2.4, .8, 2.4), group='d'); b.add('column', f'leg{i}', foot=(x, .8, z), size=(w, 12.7, w), group='d')
    return b


def one_side(good):
    """A street deck with legs down one edge only."""
    b = flat('street deck with legs on both edges' if good else 'street deck with legs on one edge'); b.add('slab', 'deck', top=(0, 10, 0), size=(30, .4, 9), group='d')
    for i in range(6):
        for z in ((-4, 4) if good else (-4,)): x = -14+5.6*i; b.add('foundation', f'pad{i}.{z}', foot=(x, 0, z), size=(1.8, .8, 1.8), group='d'); b.add('column', f'leg{i}.{z}', foot=(x, .8, z), size=(.5, 8.8, .5), group='d')
    return b


def tray(good):
    """A deck that only rests on its supports, with its middle beyond them."""
    b = flat('deck resting across both walls' if good else 'deck resting past its last wall')
    for i, x in enumerate((-6, 6) if good else (-6, -2)): b.add('foundation', f'pad{i}', foot=(x, 0, 0), size=(3, 1, 10), group=f'w{i}'); b.add('wall', f'wall{i}', foot=(x, 1, 0), size=(.6, 8, 8), group=f'w{i}')
    b.add('slab', 'deck', foot=(0 if good else 2, 9, 0), size=(14, .5, 8), group='deck'); return b


def bracket(good):
    """Houses hung out from a tower on a slab, well past its foot."""
    b = flat('houses three metres out from the tower' if good else 'houses twelve metres out from the tower'); b.house('tower', 0, 1, 0, 16, 60, 16); w = 3 if good else 12
    b.add('slab', 'shelf', top=(8+w/2, 40, 0), size=(w, .6, 12), group='tower'); b.add('shell', 'nest', mat='rc', foot=(8+w/2, 40, 0), size=(w-.2, 2.7 if good else 12, 11), group='nest'); return b


def mushroom(good):
    """A wide block on a narrow stalk, off to one side."""
    b = flat('wide block on a stalk in the middle' if good else 'wide block on a stalk at its edge'); x = 0 if good else 13; b.add('foundation', 'pad', foot=(0, 0, 0), size=(16, 2, 16), group='m', anchor=good); b.add('column', 'stalk', foot=(0, 2, 0), size=(8, 20, 8), group='m'); b.add('slab', 'cap', top=(x, 25, 0), size=(30, 3, 16), group='m'); b.add('shell', 'block', foot=(x, 25, 0), size=(30, 15, 16), group='m'); return b


ALL = dict(corbel=(corbel, 'floor9'), corbel_loose=(corbel_loose, 'floor9'), ledge=(ledge, 'house'), sticks=(sticks, 'deck'), one_side=(one_side, 'deck'), tray=(tray, 'deck'), bracket=(bracket, 'shelf'), mushroom=(mushroom, 'block'))
