// Goodnight Bridge: no edge without a railing or a net, the way through is free, a fall through an opening ends in the net, and it costs what it may.
import { RACK, RACKS } from '../../src/districts/goodnight-bridge/loft-where';
import { expect, test } from 'vitest';
import crews from '../../story/crews.json';
import { card } from '../../src/districts/goodnight-bridge/card';
import { ROBE } from '../../src/districts/goodnight-bridge/cart';
import { FURNITURE, ROW, SIZE, furniture, struck, under } from '../../src/districts/goodnight-bridge/furniture';
import { HANDS } from '../../src/districts/goodnight-bridge/hands';
import { bare, edges } from '../../src/districts/goodnight-bridge/edges';
import { floors } from '../../src/districts/goodnight-bridge/floors';
import { INSIDE, LINE, inRoom } from '../../src/districts/goodnight-bridge/home';
import { hooks } from '../../src/districts/goodnight-bridge/hooks';
import { story as tongs } from '../../src/one/stories/goodnight-bridge/half-a-house';
import { people } from '../../src/districts/goodnight-bridge/people';
import { PLAN } from '../../src/districts/goodnight-bridge/plan';
import { Sort, WRONG, deal } from '../../src/districts/goodnight-bridge/sort';
import { START } from '../../src/districts/goodnight-bridge/sort-play';
import { byHand, softsOf, solidsOf } from '../../src/districts/goodnight-bridge/shapes';
import { BAYS, COVERED, DECK, DRAWN, FROM, HATCHES, HOMES, MID, NET, NETS, STAIR, STALL, ROOFWAY, STUDIO, TO, WARDS, WESTERN, YARD } from '../../src/districts/goodnight-bridge/where';
import { zone } from '../../src/districts/goodnight-bridge/zone';
import { streetLook } from '../../src/look/street/look';
import { faults } from '../../src/look/street/plan';

type Flat = ReturnType<typeof solidsOf>[number];
/** the city's own houses, which stay solid under ours: as its file has them (54ab8281, pieces 19471, 19492, 19508 and 19509), and not as where.ts says */
const HOUSES: Flat[] = [{ x: -53.45, y: 341, z: -54.6, hx: 4.875, hy: 3.25, hz: 3.15 }, { x: -53.75, y: 345.5, z: -67.4, hx: 2.675, hy: 7.75, hz: 3.15 }, { x: -62, y: 341, z: -54.6, hx: 4.8, hy: 3.25, hz: 3.05 }, { x: -62, y: 341, z: -67.4, hx: 4.8, hy: 3.25, hz: 3.05 }];
/** those in the west, without 19489 and the beam 30672, which the card takes out (19466 to 19470, 19488, 19490, 19491, and the north foot of 19504 and 19505. The south one is the stair to the loft, and the houses beside it end at its walls: loft-where.ts) */
const WEST: Flat[] = [[-95.01, 8.38, 15.5, 1], [-87.5, 6.15, 12.5, 1], [-81.5, 5.35, 6.5, 1], [-75.5, 6.15, 12.5, 1], [-69.1, 6.15, 12.5, 1], [-95.14, 8.12, 12.5, -1], [-77.75, 6.15, 6.5, -1], [-69.55, 9.75, 6.5, -1], [-104, 9.6, 6.5, -1]].map(([x, w, h, side]) => ({ x: x!, y: 337.75 + h! / 2, z: MID + side! * 6.4, hx: w! / 2, hy: h! / 2, hz: 3.15 }));
/** (the low one in the south is taken out of the city: a room stands there, in `solidsOf`) */
const CITY: Flat[] = [...HOUSES.slice(1), ...WEST, ...BAYS.map(({ x, side }) => ({ x, y: 339.5, z: MID + side * 6.15, hx: STALL.half, hy: 1.75, hz: 2.3 }))];
const gap = (b: Flat, x: number, y: number, z: number): number => { if (y + 1.8 < b.y - b.hy || y > b.y + b.hy) return 99; const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz)); };
const yawOf = (r?: { y: number; w: number }): number => (r ? 2 * Math.atan2(r.y, r.w) : 0), SOFT = softsOf().map((b) => ({ ...b, yaw: yawOf(b.rot) }));
const OAK: Flat[] = FURNITURE.filter((f) => f.wood === 'oak' && !ROW.includes(f)).map(({ kind, x, q, turn }) => ({ x, y: DECK + SIZE[kind][1] / 2, z: MID + q, hx: SIZE[kind][0] / 2, hy: SIZE[kind][1] / 2, hz: SIZE[kind][2] / 2, yaw: turn * Math.PI / 180 }));
const all: Flat[] = [...solidsOf(), ...CITY, ...SOFT, ...OAK], clear = (x: number, y: number, z: number): number => Math.min(...all.map((b) => gap(b, x, y, z)));

test('our two homes are as wide as the city built them, so that none of its bare walls shows', () => { for (const [i, h] of HOMES.entries()) { const c = HOUSES[i]!; expect(h.x1).toBeCloseTo(c.x + c.hx, 1); expect(card.covers!.some(({ min, max }) => c.x - c.hx > min.x && c.x + c.hx < max.x && c.y - c.hy > min.y && c.z - c.hz > min.z && c.z + c.hz < max.z), h.id).toBe(true); } });
test('the west: every home as wide as the city built it, the yard open from the street to its railing, and the plank way lies on both low roofs', () => {
  for (const h of WESTERN) { const c = WEST.find((b) => (b.z > MID) === h.side > 0 && b.x !== -104 && b.x > h.x0 && b.x < h.x1)!; expect(c, h.id).toBeTruthy(); expect(c.y + c.hy, h.id).toBeCloseTo(h.top, 1); if (h.x1 !== FROM) expect(h.x1, h.id).toBeCloseTo(c.x + c.hx, 1); }
  for (let q = -1; q > -9.3; q -= .2) expect(clear(-85.2, DECK, MID + q), `yard, ${q.toFixed(1)}`).toBeGreaterThan(.45); expect(YARD.x1 - YARD.x0).toBeGreaterThan(10);
  for (const [x, q] of [ROOFWAY.from, ROOFWAY.to]) { const h = WESTERN.find((w) => w.side === Math.sign(q) && x > w.x0 + .6 && x < w.x1 - .6)!; expect(h, `${x}`).toBeTruthy(); expect(Math.abs(q)).toBeGreaterThan(h.from); expect(ROOFWAY.up - h.top).toBeLessThan(.3); }
});
test('what the card takes out of the city is really out, and not only unseen: the yard\'s house, the beam over the street, the low house at the gap', () => {
  // (as src/zone/city/undress.ts measures them: round, by half the diagonal. Pieces 19489, 30672 and 19471 of 878defec: their middle and their size)
  for (const [x, y, z, wide, high, deep] of [[-85.95, 341, -67.4, 9.75, 6.5, 6.3], [-79.63, 344.67, -61, 8.57, .8, 2.2], [-53.45, 341, -54.6, 9.75, 6.5, 6.3]] as const) { const r = Math.hypot(wide, deep) / 2;
    expect(card.gone!.some(({ min, max }) => x - r > min.x && x + r < max.x && z - r > min.z && z + r < max.z && y - high / 2 > min.y && y + high / 2 < max.y), `${x}`).toBe(true); }
});
test('the plan has no faults', () => { expect(faults(PLAN)).toEqual([]); });
test('nobody walks off the deck: at every edge a house, a railing, the way to the White Wards, or an opening with the net under it', () => {
  for (const side of [-1, 1] as const) for (let x = DRAWN + .7; x <= TO - .4; x += .1) {
    // (houses stand .25 m apart: nobody gets through there)
    let q = 3; while (q < 10 && clear(x, DECK + .3, MID + side * q) > (x < FROM ? .2 : .02)) q += .04; if (q < 10) continue;
    const free = side < 0 && Math.abs(x - WARDS.x) < WARDS.half + .1, hatch = HATCHES.some((h) => h.side === side && Math.abs(h.x - x) < .75) && NETS.some((n) => n.side === side && x > n.x0 && x < n.x1);
    expect(free || hatch, `${x.toFixed(1)} on side ${side}`).toBe(true);
  }
});
test('whoever steps through an opening goes down by steps he can climb again, into a net with a rim and two ends', () => {
  for (const { side, x } of HATCHES) { const floor = (q: number): number => Math.max(-9, ...all.filter((b) => gap({ ...b, y: 0, hy: 99 }, x, 0, MID + side * q) === 0 && b.y + b.hy < DECK + .1).map((b) => b.y + b.hy - DECK)); let was = 0; for (let q = 10.2; q < NET.out - .1; q += .05) { const y = floor(q); expect(Math.abs(y - was), `${x}, ${q.toFixed(2)} m out`).toBeLessThan(.36); was = y; } expect(clear(x, DECK - NET.down, MID + side * (NET.out + .1))).toBe(0); }
});
test('the way through is free, 1.4 m to each side: down the middle, and past the studio stair on the side of the square', () => {
  const by = (x: number): number => (x > STAIR.x0 - 2.6 && x < STAIR.x1 + 1.5 ? 1.8 : 0); for (let x = DRAWN; x <= TO - 2; x += .2) expect(clear(x, DECK, MID + by(x)), `middle, ${x.toFixed(1)}`).toBeGreaterThan(1.4);
  for (const side of [-1, 1]) for (let x = -33; x <= 32.4; x += .2) expect(clear(x, DECK, MID + side * 9.05), `walk ${side}, ${x.toFixed(1)}`).toBeGreaterThan(.38);
});
test('the studio is shut: the foot of its stair is boarded, and whoever jumps up to the porch meets a wall over its whole width', () => { for (let x = -40.4; x < -35.1; x += .3) for (let z = -64.4; z < -61.2; z += .3) expect(clear(x, DECK, z), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(0); for (let q = -8.4; q < 8.4; q += .4) for (const y of [345.3, 349, 355]) expect(clear(STUDIO.x0 + .1, y, MID + q)).toBe(0); });
test('no leap ends in the square: over each rim of a net and over each railing without one stands the unseen edge, with the drop on its outer side', () => {
  const all = edges(), at = (x: number, q: number, up: number) => all.find((e) => !e.yaw && Math.abs(e.x - x) <= e.hx && Math.abs(e.z - MID - q) < .2 && DECK + up > e.y - e.hy && DECK + up < e.y + e.hy);
  for (const side of [-1, 1] as const) for (let x = HOMES[0]!.x0 + .1; x < TO - .5; x += .25) {
    if (side < 0 && Math.abs(x - WARDS.x) < WARDS.half + .1) { expect(at(x, -10.4, 4), 'on the roof of the covered way').toBeTruthy(); expect(at(x, -10.4, 1.8), 'and he walks in under it').toBeUndefined(); continue; }
    const net = NETS.some((n) => n.side === side && x > n.x0 && x < n.x1), e = at(x, side * (net ? NET.out + .3 : 9.95), net ? 1 : 3); expect(e, `${x.toFixed(1)} on side ${side}`).toBeTruthy(); expect(e!.edge).toBe(side); if (NETS.some((n) => n.side === side && x > n.x0 + .2 && x < n.x1 - .2)) for (const up of [0, 6, 15]) expect(at(x, side * 9.95, up), `the leap into the net is free, ${x.toFixed(1)}`).toBeUndefined();
  }
  for (const n of NETS) for (const [x, edge] of [[n.x0, -1], [n.x1, 1]] as const) expect(all.some((e) => e.yaw && Math.abs(e.x - x) < .01 && e.edge === edge && (e.z > MID) === n.side > 0)).toBe(true); expect(bare().length).toBeGreaterThan(1);
});
test('whoever stands or walks in the crowd has room, and nobody of it in the gang\'s end', () => { for (const { along } of people.crowd!.places) for (let i = 0; i + 1 < along.length; i++) for (let t = 0; t <= 1; t += .05) { const a = along[i]!, b = along[i + 1]!, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; expect(clear(x, DECK, z), `${x.toFixed(1)}, ${(z - MID).toFixed(1)}`).toBeGreaterThan(.3); expect(x).toBeLessThan(12); } });
test('the men know the railings and the oak, and nothing that is unseen', () => { const all = floors(); expect(all.length).toBeGreaterThan(60); expect(all.some((q) => (q as { edge?: number }).edge)).toBe(false); });
test('the covered way is free from the walk to the White Wards, and nothing hangs lower than a head in it', () => {
  for (let z = -108.5; z < -71; z += .3) expect(clear(WARDS.x, DECK, z), z.toFixed(1)).toBeGreaterThan(1.2); const [way] = card.ways!.filter((w) => w.to === 'white-wards'); expect(way!.at.z).toBeCloseTo(-109); expect(COVERED.high).toBeGreaterThan(3);
});
test('nobody is put into something solid at a named place', () => { for (const [name, { at }] of Object.entries(card.spots)) expect(clear(at.x, at.y, at.z), name).toBeGreaterThan(.4); });
test('the house of the Tongs is hollow: in by its door, room at the line and where he stands in their story, and none of the city left in it', () => {
  // (a piece is taken out when a circle of half its diagonal lies in the box)
  const h = HOUSES[0]!, r = Math.hypot(h.hx, h.hz); expect(card.gone!.some(({ min, max }) => h.x - r > min.x && h.x + r < max.x && h.z - r > min.z && h.z + r < max.z && h.y - h.hy > min.y && h.y + h.hy < max.y)).toBe(true);
  const free = (x: number, z: number): number => { const q = inRoom(x, z); return clear(q.x, DECK, q.z); };
  for (let z = -4; z <= 1.2; z += .1) expect(free(-.7, z), `in by the door, ${z.toFixed(1)}`).toBeGreaterThan(.4); for (let x = INSIDE.x0 + .5; /* (at the far end stands her wardrobe) */ x < INSIDE.x1 - .95; x += .1) expect(free(x, 1.25), `along the line, ${x.toFixed(1)}`).toBeGreaterThan(.3);
  // (the way to the wire and back leads through no wall; between deck and net it goes by the steps)
  for (const [step, way] of Object.entries(tongs.ways!)) for (let i = 0; i + 1 < way.length; i++) { const a = way[i]!, b = way[i + 1]!; if (Math.abs(a.y - b.y) > .5) { expect(HATCHES.some((h) => h.x === a.x && h.x === b.x && h.side > 0)).toBe(true); continue; } for (let t = 0; t <= 1; t += .02) { const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; expect(clear(x, a.y + .15, z), `${step}, ${x.toFixed(1)} ${(z - MID).toFixed(1)}`).toBeGreaterThan(.3); } }
  for (const [id, { at }] of Object.entries(tongs.stands!)) expect(clear(at.x, DECK, at.z), id).toBeGreaterThan(.35); expect(LINE.now).toBeLessThan(INSIDE.z1 - 1); expect(clear(inRoom(0, 0).x, HOMES[0]!.top + .05, inRoom(0, 0).z)).toBeGreaterThan(.02);
});
test('the gangs, the guards on their whole walk, the counters and the finds have room, and no two gangs are nearer than 7 m', () => {
  const men = zone.camps.map((c) => ({ c, at: c.bands.flatMap((b) => b.flatMap(({ at }) => (c.walks ? Array.from({ length: 31 }, (_, i) => ({ x: at.x + c.walks!.by.x * i / 30, z: at.z })) : [{ x: at.x, z: at.z }]))) }));
  for (const { c, at } of men) for (const { x, z } of at) { expect(clear(x, DECK, z), `${c.id}, ${x.toFixed(1)} ${(z - MID).toFixed(1)}`).toBeGreaterThan(.45); expect(x > c.box.min.x + .5 && x < c.box.max.x - .5 && z > c.box.min.z + .5 && z < c.box.max.z - .5, `${c.id} in its box`).toBe(true); for (const o of men) if (o.c !== c) for (const b of o.at) expect(Math.hypot(b.x - x, b.z - z), `${c.id} and ${o.c.id}`).toBeGreaterThan(7); for (const id of ['stop', 'rise', 'trader', 'tea']) { const s = zone.spots![id]!.at; expect(Math.hypot(s.x - x, s.z - z), `${c.id} and ${id}`).toBeGreaterThan(12); } }
  for (const id of ['trader', 'trader-keeper', 'tea', 'tea-keeper']) { const { at } = zone.spots![id]!; expect(clear(at.x, DECK, at.z), id).toBeGreaterThan(.35); } expect(zone.jobs.length).toBeGreaterThan(4);
  const { hidden = [], views = [] } = zone.finds!; expect(hidden.length).toBeGreaterThan(5); expect(views.length).toBe(1); for (const f of hidden) expect(clear(f.on!.at.x, f.on!.at.y + .1, f.on!.at.z), f.id).toBeGreaterThan(.25);
  // the robe: from the street to the steps in the railing, and along the net to it; and from the street into the yard, for whom the felt floors end
  const free = (a: readonly [number, number], b: readonly [number, number], y: number, room: number): void => { for (let t = 0; t <= 1; t += .02) { const x = a[0] + (b[0] - a[0]) * t, q = a[1] + (b[1] - a[1]) * t; expect(clear(x, y, MID + q), `${x.toFixed(1)}, ${q.toFixed(1)}`).toBeGreaterThan(room); } };
  const hatch = HATCHES.find((h) => h.side > 0 && h.x > 0)!; free([hatch.x, 8.9], [hatch.x, 9.9], DECK + .05, .25); free([hatch.x - 1.4, 11.4], [ROBE.x, ROBE.q], DECK - NET.down + .1, .25); free([-70, .6], [-86, .6], DECK, .6); free([-86, .6], [-86, -8], DECK, .6);
  // (nobody of the street stands or walks in a gang's ground)
  const all = [...people.stands.map((s) => s.at), ...[...people.crowd!.places, ...people.rounds].flatMap(({ along }) => along.flatMap((a, i) => (along[i + 1] ? Array.from({ length: 11 }, (_, k) => ({ x: a.x + (along[i + 1]!.x - a.x) * k / 10, z: a.z + (along[i + 1]!.z - a.z) * k / 10 })) : [a])))]; for (const { box, id } of zone.camps) for (const { x, z } of all) expect(x > box.min.x && x < box.max.x && z > box.min.z && z < box.max.z, `${id}: ${x.toFixed(1)}, ${(z - MID).toFixed(1)}`).toBe(false);
});
test('no art piece stands inside a house or a stall', () => { for (const [name, x, q, , up = 0] of HANDS) /* (the chairs on the loft's racks stand on their shelves) */ if (!RACKS.some(([rx, rz]) => Math.abs(x - rx) < RACK.deep / 2 && Math.abs(MID + q - rz) < RACK.half)) expect(Math.min(...CITY.map((b) => gap(b, x, DECK + up + .05, MID + q))), `${name} at ${x}, ${q}`).toBeGreaterThan(.1); });
test('the people have room where they stand and on their way', () => {
  // (somebody who is at the same place twice a day is not in his own way)
  for (const { id, at, is } of people.stands) { expect(clear(at.x, at.y, at.z), id).toBeGreaterThan(.2); for (const o of people.stands) if (o.id !== id && !(is && o.is === is)) expect(Math.hypot(o.at.x - at.x, o.at.z - at.z), `${id} and ${o.id}`).toBeGreaterThan(.9); }
  for (const { id, along } of people.rounds) for (let i = 0; i + 1 < along.length; i++) for (let t = 0; t <= 1; t += .1) { const a = along[i]!, b = along[i + 1]!, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; expect(clear(x, DECK, z), `${id}, ${x.toFixed(1)} ${(z - MID).toFixed(1)}`).toBeGreaterThan(.45); }
});
test('three of them have a day: at every hour each is in one place, and in three or more over the day', () => {
  const days = new Map<string, (typeof people.stands)[number][]>(); for (const s of people.stands) if (s.is) days.set(s.is, [...(days.get(s.is) ?? []), s]); expect(days.size).toBeGreaterThan(2);
  for (const [who, all] of days) { for (let h = .5; h < 24; h++) expect(all.filter(({ hours: [a, b] = [0, 24] }) => (a < b ? h >= a && h < b : h >= a || h < b)).length, `${who} at ${h}`).toBe(1); expect(new Set(all.map(({ at }) => `${at.x} ${at.z}`)).size, who).toBeGreaterThan(2); }
});
test('the gang stands free, apart, in its own box, and far from where he arrives, eats and leaves', () => {
  for (const { box, bands, mark } of zone.camps) {
    for (const b of bands) for (const { at, own } of b) { expect(own).toBeTruthy(); expect(clear(at.x, at.y, at.z)).toBeGreaterThan(.45); expect(at.x > box.min.x && at.x < box.max.x && at.z > box.min.z && at.z < box.max.z).toBe(true); for (const o of b) if (o.at !== at) expect(Math.hypot(o.at.x - at.x, o.at.z - at.z)).toBeGreaterThan(1.4); }
    for (const k of ['stop', 'tea', 'window', 'wards']) expect(Math.abs(zone.spots![k]!.at.x - mark.x), k).toBeGreaterThan(18);
    for (const { id, at } of people.stands) expect(at.x < box.min.x - 2 || at.x > box.max.x + 2 || at.z < box.min.z - 2 || at.z > box.max.z + 2, id).toBe(true);
  }
});
test('half of the furniture is balsa and half oak, one of either looks like the other, and none stands in something else', () => {
  const n = (wood: string): number => FURNITURE.filter((f) => f.wood === wood).length; expect(Math.abs(n('balsa') - n('oak'))).toBeLessThan(2); for (const k of ['chair', 'table', 'crate', 'chest']) expect(new Set(FURNITURE.filter((f) => f.kind === k).map((f) => f.wood)).size, k).toBe(2);
  const own = [...SOFT.filter((s) => s.kind === 'awning'), ...OAK]; for (const f of FURNITURE) { const at = own.find((b) => Math.hypot(b.x - f.x, b.z - MID - f.q) < .01)!; expect(at, f.id).toBeTruthy(); for (const b of all) if (Math.hypot(b.x - at.x, b.z - at.z) > .01 && b.y + b.hy > DECK + .1 && b.y - b.hy < DECK + .8) for (const [i, k] of [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, 0]] as const) { const c = Math.cos(at.yaw ?? 0), s = Math.sin(at.yaw ?? 0), lx = i * at.hx, lz = k * at.hz; expect(gap(b, at.x + lx * c + lz * s, DECK + .05, at.z - lx * s + lz * c), `${f.id} at ${b.x.toFixed(1)}, ${(b.z - MID).toFixed(1)}`).toBeGreaterThan(0); } }
});
test('a blow meets what stands before him and nothing behind him, and he knows what he stands on', () => {
  const g1 = FURNITURE.find((f) => f.id === 'g1')!, before = { x: g1.x - 1.2, y: DECK, z: MID + g1.q }; expect(struck(before, 1, 0).map((f) => f.id)).toContain('g1'); expect(struck(before, -1, 0)).toEqual([]);
  expect(under({ x: g1.x, y: DECK + SIZE.crate[1], z: MID + g1.q })?.id).toBe('g1'); expect(under({ x: g1.x, y: DECK, z: MID + g1.q })).toBeNull(); expect(furniture().states.size).toBe(FURNITURE.length);
});
test('the iron at the gap lands on the low roof, where the viewpoint is', () => {
  const [h] = hooks, a = h!.turn * Math.PI / 180, x = h!.at[0] + Math.sin(a) * h!.in!, z = h!.at[2] + Math.cos(a) * h!.in!, home = HOMES[0]!, [view] = zone.finds!.views; expect(h!.floor).toBe(home.top);
  for (const [X, Z] of [[x, z], [view!.on!.at.x, view!.on!.at.z]] as const) { expect(X > home.x0 + .5 && X < home.x1 - .5, 'over the roof').toBe(true); expect((Z - MID) * home.side > home.from + .5 && (Z - MID) * home.side < home.to - .5).toBe(true); expect(clear(X, home.top + .05, Z)).toBeGreaterThan(.4); }
});
test('balsa or oak: half of the row is dealt balsa, breaking all of it ends the round, and oak costs seconds', () => {
  const seen = new Set<string>(); for (let n = 0; n < 40; n++) { let k = n; const wood = deal(ROW.map((f) => f.id), () => ((k = (k * 9301 + 49297) % 233280) / 233280)); expect([...wood.values()].filter((w) => w === 'balsa')).toHaveLength(4); seen.add(ROW.map((f) => wood.get(f.id)![0]).join('')); } expect(seen.size, 'never twice the same for long').toBeGreaterThan(12);
  const q = new Sort(deal(ROW.map((f) => f.id), () => .3)), of = (w: string): string[] => ROW.map((f) => f.id).filter((id) => q.wood.get(id) === w), [oak] = of('oak'); q.tick(2); expect(q.strikes(oak!)).toBe('holds'); expect(q.t).toBe(2 + WRONG); for (const id of of('balsa')) expect(q.strikes(id)).toBe('breaks'); expect(q.over).toBe(true); q.tick(5); expect(q.t).toBe(2 + WRONG); expect(q.strikes(of('balsa')[0]!)).toBeNull();
});
test('the row stands so far apart that he meets one at a time, and there is room to walk round each', () => { expect(clear(START.x, START.y, START.z)).toBeGreaterThan(.5); for (const f of ROW) for (const g of ROW) if (f !== g) expect(Math.hypot(f.x - g.x, f.q - g.q), `${f.id} and ${g.id}`).toBeGreaterThan(2.4); });
test('what is hidden lies where he can stand, and there is room at the tea', () => {
  for (const { id, on } of zone.finds!.hidden) expect(clear(on!.at.x, on!.at.y, on!.at.z), id).toBeGreaterThan(.35);
  for (const k of ['tea', 'tea-keeper']) { const { at } = zone.spots![k]!; expect(clear(at.x, at.y, at.z), k).toBeGreaterThan(.3); }
});
test('it costs no more than it may', () => {
  const { look, lamps } = streetLook(PLAN, byHand), all = [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods].reduce((n, s) => n + (s?.triangles ?? 0), 0);
  console.log('triangles', all, 'walls', look.shapes[PLAN.id]!.triangles, 'lamps', lamps.length, 'panes', look.shapes[PLAN.id]!.panes.length); expect(all).toBeLessThan(620_000); expect(lamps.length).toBeLessThan(300);
}, 60_000);
test('the camps that take a card and the oak from Tsui are here', () => { const ids = zone.camps.map((c) => c.id); expect(Object.keys(crews.tsui)).toEqual(['card', 'oak']); for (const id of Object.values(crews.tsui)) expect(ids).toContain(id); });
