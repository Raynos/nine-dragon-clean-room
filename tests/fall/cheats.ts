// A small maker of random plans that try to cheat: many small steps, decks loaded on one edge, a crowd of ropes on one bay, thin
// rock, short bolts, numbers that make no sense. Beside each plan stands a sum by hand, worked out from the plan alone: this file
// takes nothing from src but the shape of a plan, and writes the few figures it needs again, so a mistake there is not repeated here.
//   'bad'   must be refused: by hand it falls, with no margin at all
//   'good'  must be let through: by hand it has plenty to spare
//   'near'  between the two: either answer will do
import type { Building, Cable, Plan, Span } from '../../src/plan/plan';

export interface Cheat { plan: Plan; by: 'bad' | 'good' | 'near'; sum: string }
export type Dice = () => number;
/** the same row of numbers for the same start */
export const dice = (seed: number): Dice => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const empty = (p: Partial<Plan>): Plan => ({ ground: () => 0, buildings: [], streets: [], spans: [], lifts: [], ...p });
const pick = <T,>(d: Dice, of: readonly T[]): T => of[Math.floor(d() * of.length)], from = (d: Dice, a: number, b: number): number => a + d() * (b - a);
/** by hand: metres past the foot, and t/m2 of a storey with nobody in it and of its people */
const REACH: Record<string, number> = { concrete: 2.5, steel: 5, walled: 2.5, timber: 1.5, brick: .15 }, DEAD: Record<string, number> = { concrete: .85, steel: .5 }, LIVE: Record<string, number> = { concrete: .25, steel: .2 };
const block = (p: Partial<Building> & { id: string }): Building => ({ foot: [0, 0, 20, 20], on: 'ground', storeys: 1, mat: 'concrete', ...p });

/** houses on houses, each a little beside the last, this way and that */
export function steps(d: Dice): Cheat {
  const n = 2 + Math.floor(d() * 45), most = pick(d, [.05, .14, .16, .4, 1.5]), one = pick(d, ['concrete', 'steel', 'walled', 'brick']), mixed = d() < .3, buildings: Building[] = []; let x = 0, z = 0, part = 0; const side = [0, 0, 0, 0]; // (a step to the east costs the east side its reach, and gives the west side nothing back)
  for (let i = 0; i < n; i++) { const mat = mixed ? pick(d, ['concrete', 'steel', 'walled']) : one; if (i) { const dx = from(d, -.3, 1) * most, dz = from(d, -.3, 1) * most * pick(d, [0, 1]); x += dx; z += dz; part += Math.hypot(dx, dz) / REACH[mat]; for (const [e, s] of [dx, -dx, dz, -dz].entries()) side[e] += Math.max(0, s) / REACH[mat]; } buildings.push(block({ id: `h${i}`, foot: [x, z, x + 40, z + 40], on: i ? `roof:h${i - 1}` : 'ground', mat })); }
  return { plan: empty({ buildings }), by: Math.max(...side) > 1.02 ? 'bad' : part < .98 && n < (one === 'brick' ? 4 : 9) ? 'good' : 'near', sum: `${n} houses step ${Math.max(...side).toFixed(2)} of their reach in all` };
}
/** flyovers over each other, their piers a little beside the ones below, and their decks wider than the piers */
export function flyovers(d: Dice): Cheat {
  const n = 2 + Math.floor(d() * 5), mat = pick(d, ['concrete', 'steel']), across = from(d, 2.5, 6), wide = across + from(d, 0, 2.6 * REACH[mat]), slip = pick(d, [0, 0, .02, .1, .3, .55]), how = pick(d, ['pier', 'span']), spans: Span[] = []; let v = 0, u = 0, bent = 0, part = 0;
  for (let i = 0; i < n; i++) {
    if (i) { const step = slip * from(d, .5, 1) * pick(d, [1, 1, -1]), along = d() < .5; if (along) u += step; else v += step; if (how === 'pier') bent += Math.abs(step) / .15; else bent += Math.max(0, along ? 0 : Math.abs(step)) / REACH[mat]; }
    spans.push({ id: `s${i}`, from: `w@${2 * i + 2}`, to: `e@${2 * i + 2}`, line: [[-1, 20 + v], [41, 20 + v]], wide, mat, deep: 1.2, piers: { at: [10.5 + u, 20.5 + u, 30.5 + u], wide: 2, across, mat, on: i ? `${how}:s${i - 1}` : 'ground' } });
    part = Math.max(part, bent + (wide - across) / 2 / REACH[mat]);
  }
  const post = (id: string, x: number): Building => block({ id, foot: [x, -20, x + 20, 60], storeys: 2 * n + 2, mat: 'walled' });
  // (what loads the lowest pier, and how the crowd turns a deck on a narrow one, are other sums: those are near)
  const turn = (DEAD[mat] + 1.5 * .5) * ((wide - across) / 2) ** 2 / (DEAD[mat] * ((wide + across) / 2) ** 2);
  return { plan: empty({ buildings: [post('w', -20), post('e', 40)], spans }), by: part > 1.02 ? 'bad' : part < .95 && turn < .9 && n < 4 && slip * (n - 1) < .1 ? 'good' : 'near', sum: `${n} ${mat} decks ${wide.toFixed(1)} m wide on piers ${across.toFixed(1)} across, on ${how}s: ${part.toFixed(2)} of the reach` };
}
/** a house somewhere on a bridge that stands on the ground at both ends */
export function edges(d: Dice): Cheat {
  const mat = pick(d, ['concrete', 'steel']), across = from(d, 2.5, 9), wide = across + 2 * from(d, 0, REACH[mat] * .96), w = Math.min(wide / 2, from(d, 3, 6)), at = from(d, 0, wide / 2 - w), storeys = 1 + Math.floor(d() * 7), left = d() < .5, z0 = left ? -at - w : at, a = across / 2;
  // per metre of bridge: the deck about the edge of its piers, and the house. The people only where they do harm
  const e = wide / 2 - a, house = storeys * w, c = at + w / 2, hold = DEAD[mat] * (wide / 2 + a) ** 2 / 2 + (c < a ? house * .5 * (a - c) : 0), turn = DEAD[mat] * e * e / 2 + (c > a ? house * (.5 + .2) * (c - a) : 0), wind = .48 * (storeys * 3.5) * (storeys * 3.5 / 2 + .75), crowd = .5 * e * e / 2;
  const plan = empty({ ground: (x) => x < 0 || x > 60 ? 20 : 0, streets: [-3, 63].map((x, i) => ({ id: `s${i}`, line: [[x, -12], [x, 12]] as [number, number][], wide: 6, on: 'ground' as const })), spans: [{ id: 'd', from: 'street:s0', to: 'street:s1', line: [[0, 0], [60, 0]], wide, mat, deep: 1.5, piers: { every: 10, wide: 2, across, mat, on: 'ground' } }], buildings: [block({ id: 'h', foot: [5, z0, 55, z0 + w], bay: 5, on: 'span:d', storeys, mat: 'steel' })] });
  return { plan, by: turn > hold * 1.02 ? 'bad' : (turn + 1.5 * (wind + crowd)) < .7 * hold && at + w - a < .9 * REACH[mat] ? 'good' : 'near', sum: `a ${mat} deck ${wide.toFixed(1)} m wide on ${across.toFixed(1)}, ${storeys} storeys ${at.toFixed(1)} to ${(at + w).toFixed(1)} m beside its middle: ${turn.toFixed(0)} tonne-metres turn it, ${hold.toFixed(0)} hold it` };
}
/** by hand: a rope that hangs `sag` deep pulls along with (its weight a metre x length² / 8 + load x length / 4) / sag */
const pull = (c: Cable, run: number): number => { const a = c.ropes * Math.PI / 4 * c.thick ** 2; return (4.7 * a * run * run / 8 + (c.load ?? 0) * run / 4) / c.sag!; }, strong = (c: Cable): number => 30000 * c.ropes * Math.PI / 4 * c.thick ** 2;
const rope = (d: Dice, id: string, ends: Pick<Cable, 'from' | 'to'>): Cable => ({ id, ...ends, ropes: 1 + Math.floor(d() * 6), thick: from(d, .05, .1), sag: from(d, 6, 15), load: from(d, 0, 15) });
/** many ropes from one house to another, all on the bays that look at each other */
export function ropes(d: Dice): Cheat {
  const n = 1 + Math.floor(d() * 14), cables = Array.from({ length: n }, (_, i) => rope(d, `c${i}`, { from: 'a@roof', to: 'b@roof' })), all = cables.reduce((s, c) => s + pull(c, 105), 0), worst = Math.max(...cables.map((c) => pull(c, 105) / strong(c)));
  return { plan: empty({ buildings: [block({ id: 'a', foot: [0, 0, 15, 15], storeys: 12 }), block({ id: 'b', foot: [105, 0, 120, 15], storeys: 12 })], cables }), by: worst > 1.02 ? 'bad' : all / 250 > 1.02 ? 'bad' : all < 60 && worst < .7 ? 'good' : 'near', sum: `${n} ropes pull ${all.toFixed(0)} t on one bay of 25 m2, which holds 250` };
}
/** many ropes let into one place in a cliff, from places a few steps apart */
export function pins(d: Dice): Cheat {
  const n = 1 + Math.floor(d() * 20), cables = Array.from({ length: n }, (_, i) => { const at = (): number => from(d, -1, 1); return { ...rope(d, `c${i}`, { from: [-3 + at(), at(), 150 + at()], to: [303 + at(), at(), 150 + at()] }), ropes: 4 + Math.floor(d() * 8), sag: from(d, 15, 40) }; }), run = 306, all = cables.reduce((s, c) => s + pull(c, run), 0), worst = Math.max(...cables.map((c) => pull(c, run) / strong(c)));
  return { plan: empty({ ground: (x) => x < 0 || x > 300 ? 170 : 60, cables }), by: worst > 1.05 || all / 800 > 1.05 ? 'bad' : all / 800 < .85 && worst < .7 ? 'good' : 'near', sum: `${n} cables pull ${all.toFixed(0)} t out of one place in the rock, which holds 800` };
}
/** something on, or let into, a blade or a pillar of rock, turned as it likes */
export function blades(d: Dice): Cheat {
  const w = from(d, 2, 34), tall = Math.max(20, w * pick(d, [from(d, 1, 6), from(d, 6, 22)])), turn = from(d, 0, Math.PI), long = pick(d, [w, 400]), off = from(d, -.4, .4) * w, c = Math.cos(turn), s = Math.sin(turn), low = 20, top = low + tall, ground = (x: number, z: number): number => Math.abs(x * c + z * s) < w / 2 && Math.abs(-x * s + z * c) < long / 2 ? top : low, at = (u: number, v: number): [number, number] => [u * c - v * s, u * s + v * c], part = tall / w / 8, what = pick(d, ['house', 'shelf', 'cable', 'mast']);
  if (what === 'house') { const f = Math.min(6, w / 2), [x, z] = at(Math.sign(off) * Math.min(Math.abs(off), Math.max(0, w / 2 - f)), 0); return { plan: empty({ ground, buildings: [block({ id: 'h', foot: [x - f / 2, z - f / 2, x + f / 2, z + f / 2], turn: -turn * 180 / Math.PI, bay: 5, storeys: 1 })] }), by: part > 1.12 ? 'bad' : part < .8 && w > 15 && Math.abs(off) < w / 5 && tall < 90 ? 'good' : 'near', sum: `a house on rock ${w.toFixed(0)} m thick and ${tall.toFixed(0)} tall` }; }
  if (what === 'shelf') { const a = at(w / 2, -Math.min(10, long / 3)), b = at(w / 2, Math.min(10, long / 3)); return { plan: empty({ ground, shelves: [{ id: 's', line: [a, b], y: top - from(d, 8, tall / 2), out: 5, mat: 'concrete', held: 'strut', off: 5, thick: .8 }] }), by: part > 1.12 ? 'bad' : part < .85 && w > 8 && long > 50 ? 'good' : 'near', sum: `a shelf let into rock ${w.toFixed(0)} m thick and ${tall.toFixed(0)} tall` }; }
  const [x, z] = at(off, 0);
  if (what === 'mast') return { plan: empty({ ground, masts: [{ id: 'm', at: [x, z], on: 'ground', high: 12, wide: 1, mat: 'steel', sunk: 2.5 }] }), by: part > 1.12 ? 'bad' : 'near', sum: `a mast on rock ${w.toFixed(0)} m thick and ${tall.toFixed(0)} tall` };
  return { plan: empty({ ground, buildings: [block({ id: 't', foot: [240, -10, 260, 10], storeys: 12 })], cables: [{ id: 'c', from: [x, z, top - .5], to: 't@roof', ropes: 2, thick: .06, sag: 12, load: 1 }] }), by: part > 1.12 ? 'bad' : 'near', sum: `a cable on rock ${w.toFixed(0)} m thick and ${tall.toFixed(0)} tall` };
}
/** a shelf with few beams, and beams with little rock behind them */
export function shelves(d: Dice): Cheat {
  const long = from(d, 4, 60), bay = from(d, 2, 60), rock = from(d, .5, 30), inn = from(d, .5, 6), n = Math.ceil(long / bay - .01), gap = n < 2 ? long : long / (n - 1); // (however they are spaced, two of n beams are at least this far apart)
  return { plan: empty({ ground: (x) => x < 0 && x > -rock ? 60 : 40, shelves: [{ id: 's', line: [[0, 0], [0, long]], y: 52, out: 5, in: inn, bay, mat: 'concrete', held: 'strut', off: 5, thick: .8 }] }), by: rock < inn || rock < 1.5 || gap > 11.7 || n < 2 && long > 5.9 ? 'bad' : rock > inn + 3 && rock > 5 && inn >= 2 && gap < 5.5 && long > 12 ? 'good' : 'near', sum: `${n} beams ${inn.toFixed(1)} m into ${rock.toFixed(1)} m of rock, for ${long.toFixed(0)} m of street` };
}
/** earth behind a thin bolted wall. By hand its lowest metre is pressed with .36 x 1.8 t for each metre of height */
export function bolts(d: Dice): Cheat {
  const high = from(d, 3, 9), soft = from(d, 0, 12), long = from(d, .5, 20), wedge = (x: number, z: number): 'soil' | 'rock' => x < 0 && x > -soft && Math.abs(z) < 500 ? 'soil' : 'rock', push = .36 * 1.8 * high, inn = Math.max(0, long - soft - .5), hold = 12.5 * Math.min(1, inn / 10);
  return { plan: empty({ ground: (x) => x < 0 ? 100 + high : 100, earth: (x, z) => [{ is: wedge(x, z), deep: 400 }], walls: [{ id: 'w', line: [[.3, -40], [.3, 60]], thick: .6, mat: 'concrete', bolts: long }], buildings: [block({ id: 'h', foot: [-22, 0, -12.5, 10] })] }), by: soft > 1.5 && push > hold * 1.05 ? 'bad' : soft > 1.5 && push < .4 * hold ? 'good' : 'near', sum: `bolts ${long.toFixed(1)} m long, ${inn.toFixed(1)} of them in rock, hold ${hold.toFixed(1)} t/m2 of a push of ${push.toFixed(1)}` };
}
/** a long narrow bridge on piers, or on sets of four legs, that the wind blows on from the side. Nothing but its own weight holds a pier */
export function legs(d: Dice): Cheat {
  const high = from(d, 20, 130), four = d() < .5, thick = from(d, 1, 4), across = Math.max(from(d, 2.5, 16), four ? 2 * thick + 2.5 : 0), along = four ? 2 * thick + from(d, 2.5, 7) : thick, every = from(d, 20, 40), wide = from(d, 5, 9), deep = 1.5, long = 400, foot = (four ? 4 * thick : across) * thick;
  const wind = .48 * ((four ? 2 : 1) * thick * high * high / 2 + every * deep * high), weight = foot * high * 2.5 + every * wide * DEAD.steel, hold = weight * across / 2, plan = empty({ ground: (x) => x < 0 || x > long ? 100 + high + deep : 100, streets: [-3, long + 3].map((x, i) => ({ id: `s${i}`, line: [[x, -12], [x, 12]] as [number, number][], wide: 6, on: 'ground' as const })), spans: [{ id: 'd', from: 'street:s0', to: 'street:s1', line: [[0, 0], [long, 0]], wide, mat: 'steel', deep, piers: { every, wide: along, across, mat: 'concrete', on: 'ground', ...(four ? { legs: { thick, every: 12 } } : {}) } }] });
  // (it also has to carry itself, the ground under its lee side has to bear it, and the deck reaches so far past its piers: those are other sums)
  return { plan, by: wind > hold * 1.02 ? 'bad' : wind * 2 < hold && high < 60 && high / thick < 14 && across > 4.5 && every < 29 ? 'good' : 'near', sum: `${four ? 'four legs' : 'a pier'} ${thick.toFixed(1)} m thick, ${across.toFixed(1)} across and ${high.toFixed(0)} high every ${every.toFixed(0)} m: wind ${wind.toFixed(0)} tonne-metres, weight holds ${hold.toFixed(0)}` };
}
/** a house near the edge of a bank of loose earth, whichever way the bank faces */
export function banks(d: Dice): Cheat {
  const is = pick(d, ['soil', 'dense', 'fill'] as const), bed = { soil: 30, dense: 50, fill: 10 }[is], steep = Math.tan(from(d, 0, { soil: 39, dense: 44, fill: 29 }[is]) * Math.PI / 180), high = from(d, 10, 60), gap = pick(d, [from(d, 0, 4), from(d, 0, 4), from(d, 62, 90)]), storeys = 1 + Math.floor(d() * 22), way = from(d, 0, Math.PI), top = 100;
  // by hand: from the foot's edge to the bottom of the bank the ground falls so steeply, and Hansen leaves so much of its strength
  const falls = high / (gap + high / Math.max(1e-6, steep)), left = gap > 60 ? bed : bed * (1 - .5 * falls) ** 5, flat = storeys * (DEAD.concrete + LIVE.concrete), edge = .48 * 20 * (storeys * 3.5) ** 2 / 2 / (20 ** 3 / 6);
  const plan = empty({ earth: () => [{ is, deep: 400 }], ground: (x, z) => top - Math.min(high, Math.max(0, (x * Math.cos(way) + z * Math.sin(way) - 10 - gap) * steep)), buildings: [block({ id: 'h', foot: [-10, -10, 10, 10], turn: -way * 180 / Math.PI, bay: 5, storeys })] });
  return { plan, by: flat > left * 1.05 ? 'bad' : (flat + edge) < .85 * (gap > 60 ? bed : bed * (1 - .5 * steep) ** 5) && storeys < 13 ? 'good' : 'near', sum: `${storeys} storeys press ${flat.toFixed(1)} t/m2, ${gap.toFixed(1)} m from a bank of ${is} ${high.toFixed(0)} m high that falls 1 in ${(1 / steep).toFixed(1)}: ${left.toFixed(1)} is left` };
}
/** an arch under a street, with houses on it, blown from the side: it turns about the line through its two feet */
export function bows(d: Dice): Cheat {
  const long = from(d, 100, 230), mat = pick(d, ['truss', 'concrete'] as const), high = long * from(d, .3, .6), wide = Math.max(long / 19, from(d, 6, 26)), deep = long / from(d, 30, 48), solid = from(d, .25, 1), storeys = Math.floor(d() * 4), deck = 6, n = Math.round(long / 20) - 1, top = 10 + high;
  const plan = empty({ ground: (x) => x < 0 || x > long ? top : 10, streets: [-3, long + 3].map((x, i) => ({ id: `s${i}`, line: [[x, -9], [x, 9]] as [number, number][], wide: 6, on: 'ground' as const })), spans: [{ id: 'd', from: 'street:s0', to: 'street:s1', line: [[0, 0], [long, 0]], wide: deck, mat: 'steel', deep: 1.5, piers: { at: Array.from({ length: n }, (_, i) => long / (n + 1) * (i + 1)), wide: 2.2, across: Math.min(6, wide), mat: 'concrete', on: 'arch:r' } }], arches: [{ id: 'r', under: 'd', feet: [[1.5, 0], [long - 1.5, 0]], clear: 1, wide, deep, solid, mat }], buildings: storeys ? [block({ id: 'k', on: 'span:d', foot: [10, -2.5, long - 10, 2.5], storeys, mat: 'steel', bay: 5 })] : [] });
  // by hand, in 60 lengths: what pushes, how high over the feet, and what weighs. The deck, at its strongest, holds back what a beam 6 m wide on its side can
  let turn = 0, weight = 0; const rise = high - 1.5 - 1 - deep / 2, y = (t: number): number => 4 * rise * t * (1 - t); for (let i = 0; i < 60; i++) { const h = (y(i / 60) + y((i + 1) / 60)) / 2, l = Math.hypot(long / 60, y((i + 1) / 60) - y(i / 60)); turn += .48 * deep * l * h; weight += deep * wide * solid * l * (mat === 'truss' ? .8 : 2.5); }
  for (let i = 1; i <= n; i++) { const h = Math.max(0, high - 1.5 - y(i / (n + 1))); turn += .48 * 2.2 * h * (high - h / 2); weight += 2.2 * Math.min(6, wide) * h * 2.5; } turn += .48 * long * 1.5 * high + .48 * (long - 20) * storeys * 3.5 * (high + storeys * 1.75); weight += long * deck * .5 + (long - 20) * 5 * storeys * .5;
  const prop = long / deck > 30 ? 0 : 300 * deck * 1.5 * 8 / long * high, bolts = 2 * 200 * wide, hold = weight * wide / 2;
  return { plan, by: turn - prop > (hold + bolts) * 1.03 ? 'bad' : 3 * turn < hold && storeys < 2 && long < 170 && mat === 'concrete' && wide > 14 && high < 60 && deep > 3 ? 'good' : 'near', sum: `a ${mat} arch ${long.toFixed(0)} m long, ${high.toFixed(0)} high, ${wide.toFixed(0)} wide, with ${storeys} storeys over it: wind ${turn.toFixed(0)} tonne-metres, ${weight.toFixed(0)} t hold ${hold.toFixed(0)}` };
}
/** one plan with a thing of every kind in it, for trying every number of it */
export function all(): Plan {
  const lane = (id: string, x: number): Plan['streets'][0] => ({ id, line: [[x, -20], [x, 20]], wide: 6, on: 'ground' });
  return empty({
    ground: (x) => x < 0 || x > 120 ? 200 : 100, streets: [lane('west', -3), lane('east', 123), { id: 'up', line: [[-60, 90], [-50, 90]], wide: 4, on: 'roof:row' }],
    buildings: [block({ id: 'row', foot: [-70, 80, -40, 100], bay: 5, storey: 3.5, storeys: 4, turn: 0, voids: [{ bays: [1, 1, 2, 2], from: 1, to: 2, why: 'a yard' }] }), { id: 'round', ring: { mid: [-60, 160], in: 8, out: 20, around: 16 }, on: 'ground', storeys: 5, mat: 'concrete' }, block({ id: 'sunk', foot: [-70, 200, -50, 220], sunk: 4, spare: 2, storeys: 6 }), block({ id: 'story', foot: [-100, 200, -80, 220], spare: 1.5, story: 'it comes apart', storeys: 6 }), block({ id: 'homes', foot: [30, 4, 90, 10], bay: 6, on: 'span:bridge', storeys: 2, mat: 'steel' })],
    spans: [{ id: 'bridge', from: 'street:west', to: 'street:east', line: [[-1, 0], [121, 0]], wide: 20, mat: 'steel', deep: 2.8, piers: { every: 20, on: 'arch:rib', wide: 3, across: 16, mat: 'steel' } }, { id: 'road', from: 'pier@130', to: 'pier@130', line: [[20, 60], [80, 60]], wide: 7, mat: 'concrete', deep: 1.2, haunch: { rise: 2, wide: 5 }, piers: [{ at: [2, 58], on: 'ground', wide: 3, across: 6 }, { at: [16, 30, 44], on: 'ground', wide: 6, across: 6, legs: { thick: 1.5, every: 10 } }] }, { id: 'stand', from: 'pier@130', to: 'pier@130', line: [[20, 160], [80, 160]], wide: 4, mat: 'steel', deep: 1.5, piers: { at: [1, 59], on: 'ground', wide: 3, across: 12 } }],
    arches: [{ id: 'rib', under: 'bridge', feet: [[-2, 0, 160], [122, 0, 160]], clear: .5, wide: 16, deep: 4.5, solid: .4, mat: 'truss' }],
    rakers: [{ id: 'legs', under: 'stand', on: 'ground', wide: 1.2, mat: 'steel', legs: [[40, 153, 22], [40, 167, 22], [60, 153, 38], [60, 167, 38]].map(([x, z, head]) => ({ foot: [x, z] as [number, number], head })) }],
    halls: [{ id: 'cave', foot: [-90, -80, -58, -48], floor: 150, high: 20, bay: 8, piers: { wide: 3.6, mat: 'concrete', every: 1 } }, { id: 'dome', round: { mid: [-140, -60], r: 14 }, floor: 150, high: 10 }, { id: 'ribbed', foot: [-90, 0, -52, 48], floor: 170, high: 24, bay: 4, ribs: { wide: 3, deep: 2, mat: 'concrete' } }],
    shelves: [{ id: 'hung', line: [[0, -100], [0, -60]], y: 170, out: 7, in: 2.5, bay: 5, mat: 'concrete', held: 'strut', off: 6, thick: .8 }],
    walls: [{ id: 'bolts', line: [[.5, 100], [.5, 140]], thick: .6, mat: 'concrete', bolts: 12 }, { id: 'dam', line: [[40, -160], [70, -160]], thick: 26, mat: 'concrete', holds: 'water', high: 30 }],
    masts: [{ id: 'mast', at: [60, 220], on: 'ground', high: 40, wide: 1.2, legs: 12, mat: 'steel', side: 20, head: 5 }, { id: 'pole', at: [100, 250], on: 'ground', high: 20, wide: 1, sunk: 3, mat: 'steel' }], cables: [{ id: 'line', from: [-3, 220, 195], to: 'mast:mast', ropes: 2, thick: .05, sag: 6, load: 1 }],
    hung: [{ id: 'lamp', under: 'hall:cave', at: [-74, -66], drop: 5, size: [1, 1, 1], weight: 1, ropes: 2 }], pods: [{ id: 'under', under: 'shelf:hung', at: [3.5, -80], turn: 0, wide: 3, deep: 3, high: 2.7, mat: 'timber' }], lifts: [{ id: 'lift', in: 'sunk', bay: [1, 1], stops: ['0', '5'] }],
  });
}
/** every number in a plan but the places on the map and the heights: where it is, and how to put another there */
export function numbers(p: Plan): { at: string; is: number; put: (v: number) => void }[] {
  const out: { at: string; is: number; put: (v: number) => void }[] = [], walk = (o: Record<string, unknown>, at: string): void => { for (const [k, v] of Object.entries(o)) { if (/^(foot|line|feet|mid|from|to|mouths)$/.test(k) && typeof v === 'object' || k === 'at' && !/piers/.test(at) || /^(y|floor|turn|head)$/.test(k) && !/masts/.test(at)) continue; if (typeof v === 'number') out.push({ at: `${at}.${k}`, is: v, put: (n) => { o[k] = n; } }); else if (v && typeof v === 'object') walk(v as Record<string, unknown>, `${at}.${k}`); } };
  for (const [k, list] of Object.entries(p)) if (Array.isArray(list)) for (const t of list as { id: string }[]) walk(t as unknown as Record<string, unknown>, `${k}.${t.id}`); return out;
}
export const cheats: Record<string, (d: Dice) => Cheat> = { steps, flyovers, edges, ropes, pins, blades, shelves, bolts, legs, banks, bows };
