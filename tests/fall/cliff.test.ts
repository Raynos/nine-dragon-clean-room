// What the finished city stands on besides ground, roofs and halls (B4b): bridges with houses, streets let into a cliff, ropes,
// walls that hold earth, bolted cliffs, posts with beams, ribs, a street that winds up. Each is let through, and comes down when
// what holds it is taken away. Beside each, the same thing drawn wrong: refused, and for the right reason. Sizes are the ones
// in SKELETON.md, UPPER.md and UNDER-CITY.md where those give any.
import { describe, expect, it } from 'vitest';
import { settle } from '../../src/fall/graph';
import { tips } from '../../src/fall/steady';
import { compile, type Rule } from '../../src/plan/compile';
import type { Plan, Shelf } from '../../src/plan/plan';
import { house, plan, why } from './plans';

/** rock 200 m up to x = 0, then a drop to 100 */
const cliff = (x: number): number => x < 0 ? 200 : 100;
/** rock on both sides of a gorge, 100 m deep and this wide */
const gorge = (wide: number) => (x: number): number => x < 0 || x > wide ? 200 : 100;
const shelf = (p: Partial<Shelf> = {}): Shelf => ({ id: 'row', line: [[0, 0], [0, 40]], y: 170, out: 7, mat: 'concrete', held: 'strut', off: 6, thick: .8, ...p });
const banks = (wide: number): Pick<Plan, 'streets'> => ({ streets: [{ id: 'west', line: [[-3, -20], [-3, 20]], wide: 6, on: 'ground' }, { id: 'east', line: [[wide + 3, -20], [wide + 3, 20]], wide: 6, on: 'ground' }] });

interface Case { p: () => Plan; /** what is taken away */ gone: RegExp; /** whose every piece must fall */ falls: string[]; /** who must not */ stays?: string[]; bad: Record<string, [Rule, string, (p: Plan) => void]> }
const cases: Record<string, Case> = {
  'houses on a bridge (Goodnight Bridge)': {
    p: () => plan({ ground: gorge(120), ...banks(120), arches: [{ id: 'rib', under: 'bridge', feet: [[-2, 0, 160], [122, 0, 160]], wide: 16, deep: 4.5, solid: .4, mat: 'truss' }],
      spans: [{ id: 'bridge', from: 'street:west', to: 'street:east', line: [[-1, 0], [121, 0]], wide: 20, mat: 'steel', deep: 2.8, piers: { every: 20, on: 'arch:rib', wide: 3, across: 16, mat: 'steel' } }],
      buildings: [house({ id: 'homes', foot: [30, 4, 90, 10], bay: 6, on: 'span:bridge', storeys: 3, mat: 'steel' })] }),
    gone: /^rib\/3$/, falls: ['homes', 'rib'],
    bad: {
      'nine storeys of thick concrete on its deck': ['bend', 'steel deck 0.6 m deep', (p) => { p.buildings[0].storeys = 12; p.buildings[0].mat = 'walled'; p.spans[0].deep = .6; }],
      'on a bridge that is not there': ['rest', 'which is not there', (p) => { p.buildings[0].on = 'span:nothing'; }],
      'past the edge of the deck': ['reach', 'past the last foot', (p) => { p.buildings[0].foot = [30, 4, 90, 28]; }],
      'on a deck that climbs': ['rest', 'which climbs', (p) => { p.ground = (x) => x < 0 ? 200 : x > 120 ? 230 : 100; }],
    },
  },
  'a street let into a cliff, with homes on it (the hung streets)': {
    p: () => plan({ ground: cliff, shelves: [shelf()], streets: [{ id: 'hung', line: [[1.6, 1], [1.6, 39]], wide: 3, on: 'shelf:row' }], buildings: [house({ id: 'homes', foot: [3, 0, 7, 40], bay: 5, on: 'shelf:row', storeys: 2, mat: 'timber' })] }),
    gone: /^row\/strut\//, falls: ['homes'],
    bad: {
      'no rock at that height': ['shelf', 'no face of rock', (p) => { p.shelves![0].y = 205; }],
      'in the air beside the cliff': ['shelf', 'no face of rock', (p) => { p.shelves![0].line = [[9, 0], [9, 40]]; }],
      'in soil': ['earth', 'no rock for its beams', (p) => { p.earth = () => [{ is: 'soil', deep: 100 }]; }],
      'struts too thin for their load': ['load', 'With 2 times to spare', (p) => { p.shelves![0].thick = .3; }],
      'too far out for so short a strut': ['shelf', 'half as much at least', (p) => { p.shelves![0].out = 14; }],
      'ten storeys of brick on it': ['load', 'With 2 times to spare', (p) => { p.buildings[0].mat = 'brick'; p.buildings[0].storeys = 9; p.shelves![0].thick = .6; }],
    },
  },
  'a street held by ropes from above': {
    p: () => plan({ ground: cliff, shelves: [shelf({ held: 'rope', thick: .12, off: 7 })], buildings: [house({ id: 'homes', foot: [2, 0, 7, 40], on: 'shelf:row', storeys: 2, mat: 'timber' })] }),
    gone: /^row\/rope\//, falls: ['homes'],
    bad: { 'ropes too thin': ['load', 'With 2 times to spare', (p) => { p.shelves![0].thick = .03; }], 'no rock above to tie them to': ['earth', 'no rock for its ropes', (p) => { p.shelves![0].y = 195; }] },
  },
  'a landing on the side of a tower': {
    p: () => plan({ buildings: [house({ id: 'tower', storeys: 12 }), house({ id: 'kiosk', foot: [20, 5, 24, 15], bay: 5, on: 'shelf:landing', storeys: 1, mat: 'timber' }), house({ id: 'far', foot: [50, 0, 70, 20], storeys: 12 })], shelves: [{ id: 'landing', line: [[20, 5], [20, 15]], on: 'floor:tower@8', in: 1, out: 6, mat: 'concrete', held: 'strut', off: 4, thick: .8 }],
      spans: [{ id: 'walk', from: 'shelf:landing', to: 'far@8', line: [[24, 10], [55, 10]], wide: 4, mat: 'steel' }] }),
    gone: /^landing\/strut\//, falls: ['kiosk'], stays: ['tower', 'far'],
    bad: { 'beside the tower, not on it': ['shelf', 'not along the side of', (p) => { p.shelves![0].line = [[26, 5], [26, 15]]; }], 'on a floor that is not there': ['rest', 'which is not there', (p) => { p.shelves![0].on = 'floor:tower@40'; }] },
  },
  'the kite cable, 370 m from a mast to the rock': {
    p: () => plan({ ground: (x) => x < 0 ? 160 : 100, masts: [{ id: 'mast', at: [360, 0], on: 'ground', high: 40, wide: 1.2, legs: 12, mat: 'steel', side: 20 }], cables: [{ id: 'kite', from: [-4, 0, 155], to: 'mast:mast', ropes: 1, thick: .05, sag: 18, load: 1 }] }),
    gone: /^mast\/leg0\/2$/, falls: ['kite'],
    bad: {
      'pulled too straight': ['load', 'Let it hang deeper', (p) => { p.cables![0].sag = .5; }], 'tied to nothing': ['end', 'which is not there', (p) => { p.masts = []; }], 'tied to soil': ['end', 'no rock to tie it to', (p) => { p.earth = (x) => [{ is: x < 0 ? 'soil' : 'rock', deep: 200 }]; }],
      'a mast on three legs that stands on soil': ['tips', 'pull a leg up', (p) => { p.earth = (x) => [{ is: x < 0 ? 'rock' : 'soil', deep: 200 }]; }],
    },
  },
  'a mast sunk in rock': { p: () => plan({ ground: () => 100, masts: [{ id: 'pole', at: [0, 0], on: 'ground', high: 24, wide: 1, mat: 'steel', sunk: 3 }], hung: [] }), gone: /^pole\/seat/, falls: ['pole'], bad: { 'not sunk': ['tips', 'Sink it deeper', (p) => { p.masts![0].sunk = 0; }], 'as thin as a stick': ['post', 'over 40 to 1', (p) => { p.masts![0].wide = .4; }] } },
  'a rope between two towers': {
    p: () => plan({ buildings: [house({ id: 'a', foot: [0, 0, 20, 20], storeys: 12 }), house({ id: 'b', foot: [120, 0, 140, 20], storeys: 12 })], cables: [{ id: 'line', from: 'a@roof', to: 'b@roof', ropes: 4, thick: .08, sag: 5, load: 6 }] }), gone: /^a\/0\//, falls: ['line', 'a'], stays: ['b'],
    bad: { 'that pulls a slim one over': ['tips', 'what pulls on it', (p) => { p.buildings[0].foot = [12, 5, 20, 13]; p.buildings[0].storeys = 17; p.buildings[0].bay = 4; p.cables![0] = { ...p.cables![0], sag: 1, ropes: 12, load: 10 }; }], 'more than one floor can take': ['end', 'out with', (p) => { p.cables![0] = { ...p.cables![0], ropes: 40, thick: .1, sag: 1.5, load: 60 }; }] },
  },
  'earth behind a wall': {
    p: () => plan({ ground: (x) => x < 0 ? 107 : 100, earth: (x) => [{ is: 'soil', deep: x < 0 ? 7 : 0 }, { is: 'rock', deep: 200 }], walls: [{ id: 'wall', line: [[0, -40], [0, 60]], thick: 4.5, mat: 'concrete' }], buildings: [house({ id: 'hut', foot: [-18, 0, -8, 10], storeys: 2 })] }),
    gone: /^wall\//, falls: ['hut'],
    bad: { 'too thin': ['wall', 'tips it over', (p) => { p.walls![0].thick = 1.5; }], 'with a gap in it': ['earth', 'steeper than', (p) => { p.walls![0].line = [[0, 20], [0, 60]]; }], 'thin, with bolts that end in the soil': ['wall', 'only rock holds them', (p) => { Object.assign(p.walls![0], { thick: .6, bolts: 4 }); }] },
  },
  'a bolted cliff (the slot’s wall)': {
    p: () => plan({ ground: (x) => x < 0 ? 285 : 17, walls: [{ id: 'bolts', line: [[.5, -160], [.5, 190]], thick: .6, mat: 'concrete', bolts: 12 }], buildings: [house({ id: 'tower', foot: [-33, 0, -6, 27], storeys: 60, mat: 'walled' })] }),
    gone: /^bolts\//, falls: ['tower'],
    bad: { 'without its bolts': ['brow', 'or bolt the cliff', (p) => { p.walls = []; }], 'bolts everywhere but under it': ['brow', 'or bolt the cliff', (p) => { p.walls![0].line = [[.5, 40], [.5, 190]]; }] },
  },
  'a dam': { p: () => plan({ ground: () => 100, walls: [{ id: 'dam', line: [[0, 0], [30, 0]], thick: 26, mat: 'concrete', holds: 'water', high: 30 }] }), gone: /^dam\/2$/, falls: ['dam'], bad: { 'too thin for its height': ['wall', 'the water tips it', (p) => { p.walls![0].thick = 9; }], 'curved, but its ends lean on nothing': ['wall', 'leans on no rock', (p) => { Object.assign(p.walls![0], { line: [[0, 0], [15, 8], [30, 0]], thick: 4 }); }] } },
  'a braced post, 120 m (the great arch’s, the train’s)': {
    p: () => plan({ ground: gorge(80), ...banks(80), spans: [{ id: 'track', from: 'street:west', to: 'street:east', line: [[-1, 0], [81, 0]], wide: 12, mat: 'steel', deep: 2, piers: { at: [28, 54], on: 'ground', wide: 6, across: 12, mat: 'concrete', legs: { thick: 2, every: 14 } } }] }),
    gone: /^track\/pier0\/leg1\/3$/, falls: [],
    bad: { 'without its beams': ['post', 'beam every', (p) => { Object.assign(p.spans[0].piers!, { legs: { thick: 2, every: 500 } }); }], 'on two thin legs only': ['post', 'over 40', (p) => { Object.assign(p.spans[0].piers!, { wide: 2 }); }] },
  },
  'an arch from wall to wall between two towers (Lantern to Prow)': {
    p: () => plan({ buildings: [house({ id: 'a', storeys: 14 }), house({ id: 'b', foot: [48, 0, 68, 20], storeys: 14 })], spans: [{ id: 'way', from: 'a@12', to: 'b@12', line: [[18, 10], [50, 10]], wide: 5, mat: 'concrete', deep: .6, piers: { every: 5, on: 'arch:bow', wide: .6, across: 4 } }], arches: [{ id: 'bow', under: 'way', feet: [{ at: [20, 10], on: 'floor:a@9' }, { at: [48, 10], on: 'floor:b@9' }], wide: 4, deep: 1, mat: 'concrete' }] }),
    gone: /^a\/8\//, falls: ['bow'], bad: { 'from a floor it does not touch': ['rest', 'springs from', (p) => { p.arches![0].feet[0] = { at: [24, 10], on: 'floor:a@9' }; }], 'too heavy for the floor it shoves': ['arch', 'outward with', (p) => { Object.assign(p.arches![0], { deep: 4, clear: 4 }); }] },
  },
  'a street that winds up inside a round tower (the Gauge)': {
    p: () => { const voids = Array.from({ length: 24 }, (_, i) => ({ bays: [i, 0, i + 1, 1] as [number, number, number, number], from: 5, to: 6, why: 'the street' })); return plan({ buildings: [{ id: 'gauge', ring: { mid: [0, 0], in: 20, out: 35, around: 24, climb: 21 }, on: 'ground', storeys: 6, storey: 3.5, bay: 5, mat: 'concrete', voids }], streets: [{ id: 'winding', line: Array.from({ length: 23 }, (_, i) => [22.5 * Math.cos(-2 * Math.PI * (i + .5) / 24), 22.5 * Math.sin(-2 * Math.PI * (i + .5) / 24)] as [number, number]), wide: 3.6, on: 'floor:gauge@5' }] }); },
    gone: /^gauge\/-?\d+\/(\d+),[012]$/, falls: ['gauge'], bad: { 'half a storey a turn': ['steep', 'whole storeys', (p) => { p.buildings[0].ring!.climb = 5; }], 'as steep as a ladder': ['steep', '3 in 10', (p) => { Object.assign(p.buildings[0].ring!, { climb: 42 }); }] },
  },
  'a hall on ribs (the beach)': {
    p: () => plan({ ground: () => 140, halls: [{ id: 'beach', foot: [0, 0, 38, 48], floor: 100, high: 24, bay: 4, ribs: { wide: 3, deep: 2, mat: 'concrete' } }], hung: [{ id: 'lamp', under: 'hall:beach', at: [19, 24], drop: 6, size: [9, 1, 9], weight: 5, ropes: 4 }] }), gone: /^beach\/rib/, falls: ['lamp'],
    bad: { 'without them': ['reach', 'no two supports', (p) => { delete p.halls![0].ribs; }], 'as thin as paper': ['arch', 'too flat or too thin', (p) => { p.halls![0].ribs!.deep = .5; }], 'made of too little': ['load', 'With 2 times to spare', (p) => { p.halls![0].ribs!.wide = .3; }] },
  },
  'a road that bends, on piers of its own': {
    p: () => plan({ streets: [{ id: 'a', line: [[-3, -9], [-3, 9]], wide: 6, on: 'ground' }, { id: 'b', line: [[60, 63], [84, 63]], wide: 6, on: 'ground' }], ground: (x, z) => x < 0 || z > 60 ? 20 : 0, spans: [{ id: 'first', from: 'street:a', to: 'pier@20', line: [[0, 0], [70, 0]], wide: 7, mat: 'concrete', deep: 1.5, piers: { at: [17, 34, 51, 68.5], on: 'ground', wide: 3, across: 5 } }, { id: 'second', from: 'span:first', to: 'street:b', line: [[67, 1], [72, 60]], wide: 5, mat: 'concrete', deep: 1.5, piers: { at: [16, 31, 46], on: 'ground', wide: 2, across: 4 } }] }),
    gone: /^first\/pier3$/, falls: [], bad: { 'its last pier left out': ['reach', 'past the last foot', (p) => { (p.spans[0].piers as { at: number[] }).at.pop(); }], 'each from the end of the other': ['circle', 'in a circle', (p) => { p.spans[0].from = 'span:second'; }] },
  },
  'a house over a street, on two others': {
    p: () => plan({ streets: [{ id: 'way', line: [[13, -20], [13, 40]], wide: 5, on: 'ground' }], buildings: [house({ id: 'over', foot: [0, 0, 26, 10], bay: 5, on: 'roof:west + roof:east', storeys: 2 }), house({ id: 'west', foot: [0, 0, 10, 10], storeys: 2 }), house({ id: 'east', foot: [16, 0, 26, 10], storeys: 2 })] }),
    gone: /^(west|east)\/0\//, falls: ['over'], bad: { 'one of them lower': ['rest', 'not there', (p) => { p.buildings[1].storeys = 3; }], 'one of them gone': ['rest', 'not there', (p) => { p.buildings.pop(); }], 'a wide street, in brick': ['reach', 'past the last foot', (p) => { p.buildings[0].mat = 'brick'; p.buildings[2].foot = [20, 0, 30, 10]; p.buildings[0].foot = [0, 0, 30, 10]; }] },
  },
  'a bar in a hall in the rock': {
    p: () => plan({ ground: () => 170, halls: [{ id: 'cave', foot: [0, 0, 32, 32], floor: 100, high: 20 }], buildings: [house({ id: 'bar', foot: [4, 4, 14, 14], on: 'hall:cave', storeys: 3 }), house({ id: 'loft', foot: [4, 4, 14, 14], on: 'roof:bar', storeys: 1, mat: 'timber' })], streets: [{ id: 'sand', line: [[20, 2], [20, 30]], wide: 6, on: 'hall:cave' }] }),
    gone: /^bar\/0\//, falls: ['bar', 'loft'], bad: { 'through its wall': ['hall', 'does not fit', (p) => { p.buildings[0].foot = [-4, 4, 6, 14]; }], 'through its roof': ['hall', 'does not fit', (p) => { p.buildings[0].storeys = 7; }], 'a street out through the rock': ['air', 'leaves cave', (p) => { p.streets[0].line[1] = [20, 50]; }], 'a street through the bar': ['street', 'runs into', (p) => { p.streets[0].line = [[9, 2], [9, 30]]; }] },
  },
  'a lamp on chains under a bridge of houses': { p: () => plan({ buildings: [house({ id: 'a', storeys: 8 })], hung: [{ id: 'sign', under: 'floor:a@6', at: [22, 10], drop: 3, size: [1, 4, 2], weight: 2, ropes: 2 }] }), gone: /./, falls: [], bad: {} },
};
// (a sign hangs under what is over it, so the good one hangs inside)
cases['a lamp on chains under a bridge of houses'] = { p: () => plan({ buildings: [house({ id: 'a', storeys: 8, voids: [{ bays: [1, 1, 2, 2], from: 3, to: 5, why: 'a lamp well' }] })], hung: [{ id: 'sign', under: 'floor:a@6', at: [7.5, 7.5], drop: 5, size: [1, 2, 1], weight: 2, ropes: 2 }] }), gone: /^a\/5\/1,1$/, falls: ['sign'], stays: [], bad: { 'under a floor that is not over it': ['rest', 'not over it', (p) => { p.hung![0].at = [26, 10]; }], 'too heavy for its ropes': ['load', 'ropes that may take', (p) => { p.hung![0].weight = 90; }] } };

const run = (p: Plan, gone: RegExp): { up: (o: string) => number; hit: number } => { const g = compile(p).graph, m = Uint8Array.from(g.pieces, (q) => gone.test(q.id) ? 1 : 0), f = settle(g, m, { tips }); return { hit: m.reduce((a, b) => a + b, 0), up: (o) => { const ids = g.owners.get(o)!; return ids.filter((i) => f.state.stands[i] && !/seat|\/rock\//.test(g.pieces[i].id)).length / ids.length; } }; };
for (const [name, c] of Object.entries(cases)) describe(name, () => {
  it('is let through, and by itself nothing of it falls', () => { const m = compile(c.p()); expect(why(m)).toBe(''); const { up } = run(c.p(), /^$/); for (const o of m.graph.owners.keys()) expect(up(o), o).toBeGreaterThan(.4); expect(settle(m.graph, new Uint8Array(m.graph.pieces.length), { tips }).dead.includes(1)).toBe(false); });
  it('comes down without what holds it', () => { const { up, hit } = run(c.p(), c.gone); expect(hit).toBeGreaterThan(0); for (const o of c.falls) expect(up(o), o).toBe(0); for (const o of c.stays ?? []) expect(up(o), o).toBeGreaterThan(.9); });
  for (const [n, [rule, says, f]] of Object.entries(c.bad)) it(`refused: ${n}`, () => { const p = c.p(); f(p); const m = compile(p); expect(m.faults.filter((q) => q.rule === rule).map((q) => q.why).join('\n'), why(m)).toContain(says); });
});

it('one leg of a braced post takes that post and the deck over it, and no more', () => { const g = compile(cases['a braced post, 120 m (the great arch’s, the train’s)'].p()).graph, f = settle(g, Uint8Array.from(g.pieces, (q) => /^track\/pier0\/leg1\/3$/.test(q.id) ? 1 : 0), { tips }), up = (re: RegExp): number => g.pieces.filter((q, i) => re.test(q.id) && f.state.stands[i]).length; expect(up(/^track\/pier0\/(leg|beam|side)/)).toBe(0); expect(up(/^track\/pier1\/leg/)).toBeGreaterThan(10); });
it('one length of a hung street goes alone', () => { const g = compile(cases['a street let into a cliff, with homes on it (the hung streets)'].p()).graph, f = settle(g, Uint8Array.from(g.pieces, (q) => q.id === 'row/strut/0' ? 1 : 0), { tips }), decks = g.pieces.flatMap((q, i) => q.owner === 'row' && q.kind === 'deck' ? [f.state.stands[i]] : []); expect(decks).toHaveLength(8); expect(decks.reduce((a, b) => a + b, 0)).toBeGreaterThan(5); });
