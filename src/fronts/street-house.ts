// The front of a street house in The Well, from the paving to the edge of the roof: in place of the one that src/districts/the-well/house.ts draws. Its holes, its counters, its upper door and all its dice
// are the same, so that whoever serves, climbs or hangs a rope there finds all of it where it was; the house's sides, back, roof and solids are not drawn here.
//
// `far` says that a house stands in the ring that is seen across the middle. One walks past those too, so they get the whole front, only no lamps of their own:
// src/districts/the-well/middle.ts has hung those.
//
//   houseFront(s, house)     drawn round the middle of the front's foot, front to +z, as `house` itself
//
// What it does otherwise: windows in the colour of their own lamps, with the kit's cages, balconies and coolers; a shut shop has a frame, its board and a tube of light under it; an open one has goods, not a
// picture of them; a plinth, a ledge at each storey, and what a hundred years of tenants have screwed to the wall. Below 2.3 m nothing stands out further than 15 cm but the counters that did so before.
import { hash2 } from '../core/rng';
import { chandler } from '../districts/the-well/chandler';
import { STAND, openOf, type House } from '../districts/the-well/house';
import { homes, quiet } from './homes';
import { aside } from './small';
import { SELLS, front as shopfront, shopBoard, type Trade } from '../look/doors/fronts';
import { P } from '../look/hall/paints';
import { shutter } from '../look/kit/wreck';
import { ROOMS } from '../look/parts/panes';
import { TEAL, WARM, awning, door, hangSign, pipes, shop, wallWith, type Hole } from '../look/parts/parts';
import type { Paint, Shape } from '../look/parts/shape';
import { dyed, p } from '../look/things/make';

/** m, as in house.ts: the first storey's floor, and from one to the next */
const FLOOR = 3.5, UP = 3.1;
const WALLS: readonly Paint[] = [P.plaster, P.pink, P.cast, P.teal, P.brick, { ...P.plaster, tint: [.86, .74, .55] }, { ...P.cast, tint: [.95, .88, .76] }];
const STEEL = p('metal-sheet', [.5, .5, .5], { wet: .6, grime: 1 }), LEDGE = p('concrete-stained', [.62, .63, .66], { wet: .8, grime: 1 }), BOX = p('metal-green', [.8, .85, .8], { wet: .4, grime: .8 });
const TUBE: Paint = { scan: 'plain', tint: [1, .72, .42], glow: .8 };
const TRADE = new Map<number, Trade>([[ROOMS.tea, 'tea'], [ROOMS.repairs, 'electric'], [ROOMS.noodleShop, 'noodles'], [ROOMS.roast, 'roast'], [ROOMS.herbs, 'herbs']]);
/** a shop with goods: which, by its number. (Fruit and cakes are not among them: heaps of round things take 12,000 triangles, these 2,000 to 3,000) */
const GOODS: readonly Trade[] = ['herbs', 'tea', 'electric', 'tailor', 'hardware'], goodsOf = (n: number): Trade => GOODS[Math.floor(hash2(n, 77) * GOODS.length)]!;

/** A shop with a counter, as it stands in a front of this file, for whoever puts a room one walks into in its place: the middle of its threshold and its turn as `Shape` has them, its opening (m), how much of the house lies free behind the wall, and what hangs before it */
export interface Counter { key: string; at: readonly [number, number, number]; turn: number; wide: number; high: number; deep: number; trade: Trade; sign: boolean; awning: boolean }
/** set a list here before drawing, and every counter tells itself to it */
export const told: { shops?: Counter[] } = {};
function tell(s: Shape, c: Omit<Counter, 'key' | 'at' | 'turn'>): void {
  if (!told.shops) return; s.pane({ at: [0, 0, 0], wide: 0, tall: 0, room: 0, lit: 0 }); const q = s.panes.pop()!, at = q.at.map((v) => Math.round(v * 100) / 100) as [number, number, number]; told.shops.push({ key: at.map((v) => Math.round(v)).join(' '), at, turn: Math.round(Math.atan2(-q.right[2], q.right[0]) * 18000 / Math.PI) / 100, ...c });
}

/** A house of the two rings under The Well's street, which one walks past just the same: in place of `front` in src/districts/the-well/middle.ts, with its dice for the holes, for who is still open and for the roof of tin. Its body too.
 *  `free`: somebody walks in there, so a room of its own stands behind the opening (src/zone/rooms/open): this draws only what is round it, and the body from `over` (m) up. Nothing stands before the opening below 3 m; the window at the left stays bare, because the room's own sign hangs before it */
export function ringFront(s: Shape, wide: number, high: number, deep: number, seed: number, free?: { over: number }): void {
  const w = wide / 2, /* (it can be below 0, which the shop kit can't take) */ own = Math.abs(seed), r = (k: number): number => hash2(seed + 1500, k), hole: Hole = [-w + .6, 0, w - .6, 2.6], across = wide - 1.2, rows: { hole: Hole; i: number }[] = []; for (let y = 3.6; y + 1.7 < high; y += 3) for (const x of [-2, 0, 2]) if (r(y * 3 + x) < .8) rows.push({ hole: [x - .75, y, x + .75, y + 1.4], i: rows.length + 1 });
  const wall = quiet([P.plaster, P.cast, P.teal, P.pink][Math.floor(r(1) * 4)]!), awake = r(3) < .65, trade: Trade = r(2) < .5 ? goodsOf(own) : r(7) < .5 ? 'noodles' : 'roast', back = awake ? Math.min(1.5, deep - .1) : .3, body: Paint = { ...P.cast, tint: [.5, .48, .45] };
  wallWith(s, [-w, 0, w, high], [hole, ...rows.map((q) => q.hole)], wall, .25); homes(s, rows.map((q) => ({ ...q, bare: !!free && q.hole[0] < -2 && q.hole[1] < 5 })), { seed: own, wide, out: .7, balconies: .22, simple: 4, foot: 3.2 });
  if (awake && !free) tell(s, { wide: across, high: 2.6, deep, trade, sign: true, awning: r(5) < .6 });
  if (free) { /* the room draws it */ } else if (awake) {
    // (one lamp for a shop, not three: there are many of them)
    const from = s.lamps.length; for (const q of shopfront(s, { seed: own + 3, open: true, wide: across, high: 2.6, trade, deep: back - .05, small: aside(s) })) s.at(q.at, 0, () => q.draw(aside(s))); s.lamps.length = Math.min(s.lamps.length, from + 1);
  } else { shutter(s, { seed: own + 3, wide: across, high: 2.6 }); s.quad([-w + .5, -.05, -.24], [w - .5, -.05, -.24], [w - .5, 2.65, -.24], [-w + .5, 2.65, -.24], { scan: 'plain', tint: [.012, .012, .014] }); }
  if (!free) { for (const x of [hole[0] - .12, hole[2]]) s.box([x, 0, 0], [x + .12, 2.66, .07], STEEL, { skip: 'zy' }); s.tube([[hole[0] + .25, 2.56, .09], [hole[2] - .25, 2.56, .09]], .022, TUBE, 6, true); s.at([0, 2.68, 0], 0, () => shopBoard(s, SELLS[trade].word, { wide: across + .1, tall: .34, seed: own + 5, lit: false })); }
  /* (beside the room's own sign, and higher than its hood) */ if (free) s.at([.37, 3.36, .02], 0, () => awning(s, { wide: 5.7, out: 1.15, drop: .14, tin: true })); else if (r(5) < .6) s.at([0, 3.12, .02], 0, () => awning(s, { wide: wide - .1, out: 1.28, drop: .4, tin: true }));
  for (let y = 3.44; y + 1.7 < high; y += 3) s.box([-w, y, 0], [w, y + .11, .07], LEDGE, { skip: 'zxX' }); for (const [a, b] of [[-w, hole[0] - .12], [hole[2] + .12, w]] as const) s.box([a, 0, 0], [b, .42, .045], LEDGE, { skip: 'z' });
  s.at([free ? w - .24 : -w + .14, 0, .02], 0, () => pipes(s, { from: 0, to: high, count: 2, radius: .045, small: aside(s) })); for (let i = 0; i < 3; i++) aside(s).tube(Array.from({ length: 5 }, (_, j) => [-w + wide * j / 4, 3.38 - i * .05 - Math.sin(j / 4 * Math.PI) * (.05 + r(50 + i) * .1), .05 + i * .015] as const), .012, dyed([.03, .03, .034]), 3);
  // the body behind it, set back where a shop has its counter; over a room it begins above the ceiling, and beside it only its two sides are there
  if (free) { s.box([-w, free.over, -deep], [w, high, -.3], body); for (const k of [-1, 1]) s.quad([k * w, 0, k > 0 ? -.3 : -deep], [k * w, 0, k > 0 ? -deep : -.3], [k * w, free.over, k > 0 ? -deep : -.3], [k * w, free.over, k > 0 ? -.3 : -deep], body); } else if (awake) { s.box([-w, 0, -deep], [w, 2.9, -back], body); s.box([-w, 2.9, -deep], [w, high, -.3], body); for (const [a, b] of [[-w, hole[0]], [hole[2], w]] as const) s.box([a, 0, -back], [b, 2.9, -.25], body, { skip: 'zZ' }); } else s.box([-w, 0, -deep], [w, high, -.3], body);
}

export function houseFront(s: Shape, h: House): void {
  const { wide, high, seed, below = 'shut', far: ring = false } = h, r = (k: number): number => hash2(seed + 700, k), w = wide / 2, base = WALLS[Math.floor(r(1) * WALLS.length)]!, wall = quiet(h.tint ? { ...base, tint: h.tint } : base);
  const free = below === 'room', open = free || below === 'shop' || below === 'serves' || below === 'rope', isDoor = below === 'door', across = h.way?.[1] ?? (isDoor ? 1.05 : openOf(wide)), tall = h.way?.[2] ?? (isDoor ? 2.2 : 2.75), mid = h.way?.[0] ?? (isDoor ? -w + 1.3 : 0), main: Hole = [mid - across / 2, 0, mid + across / 2, tall];
  // the windows: the same dice as in house.ts
  const storeys = Math.max(0, Math.floor((high - FLOOR + .3) / UP)), rows: { hole: Hole; i: number; own?: true }[] = [], cells = Math.max(1, Math.round((wide - .5) / 2.1)), cell = (wide - .5) / cells;
  for (let k = 0; k < storeys; k++) for (let n = 0; n < cells; n++) {
    const x = -w + .25 + cell * (n + .5), y = FLOOR + k * UP + .7, i = k * 7 + n; if (h.upper !== undefined && y < h.upper + 2.3 && y + 1.45 > h.upper && Math.abs(x - .4) < cell * .75) continue; if (r(i + 10) < (ring ? .22 : .12)) continue;
    const half = Math.min(.85, cell / 2 - .2) * (r(i + 25) < .3 ? .65 : 1); rows.push({ hole: [x - half, y, x + half, y + 1.45], i });
  }
  if (isDoor) rows.push({ hole: [.2, .95, Math.min(w - .4, 2.2), 2.3], i: 9, own: true });
  const more: Hole[] = h.upper === undefined ? [] : [[-.12, h.upper, .93, h.upper + 2.2]]; wallWith(s, [-w, 0, w, high], [main, ...more, ...rows.map((q) => q.hole)], wall, .3);

  // the street's own storey
  const trade = TRADE.get(h.room ?? -1) ?? goodsOf(seed);
  if (below === 'shop') tell(s, { wide: across, high: tall, deep: h.deep, trade, sign: across > 1.4, awning: true });
  if (below === 'serves') s.at([0, 0, 0], 0, () => shop(s, { wide: across, high: tall, room: h.room ?? ROOMS.noodleShop, lit: 1, stand: STAND }));
  else if (below === 'rope') chandler(s, { wide: across, high: tall, stand: STAND });
  else if (free) { /* the room draws it, its posts and its sign */ }
  // (what swings in it hangs still here: the district draws it once)
  else if (open) for (const q of shopfront(s, { seed: seed + 3, open: true, wide: across, high: tall, trade, small: aside(s) })) s.at(q.at, 0, () => q.draw(aside(s)));
  else if (isDoor) s.at([mid, 0, 0], 0, () => door(s, { open: r(6) < .6, tint: r(7) < .5 ? [.7, .42, .3] : undefined }));
  else shutter(s, { seed: seed + 3, wide: across, high: tall });
  if (h.upper !== undefined) s.at([.405, h.upper, 0], 0, () => door(s, { open: true }));
  if (!isDoor && !free) {
    // a frame round the hole, the shop's board, and a tube of light under it: shut or open, the street has one band of light along its foot. The tube is no lamp: the street's lamps are said below, as before
    for (const x of [-across / 2 - .12, across / 2]) s.box([x, 0, 0], [x + .12, tall + .06, .07], STEEL, { skip: 'zy' }); s.tube([[-across / 2 + .25, tall - .02, .09], [across / 2 - .25, tall - .02, .09]], .022, TUBE, 6, true);
    if (across > 1.4) s.at([0, tall + .08, 0], 0, () => shopBoard(s, SELLS[trade].word, { wide: across + .1, tall: .3, seed: seed + 5, lit: false }));
  }
  if (free && h.way) { /* (an open room brings its own hood) */ } else if (free) s.at([.34, 3.47, .02], 0, () => awning(s, { wide: across + .12, out: 1.15, drop: .14, tin: !h.cloth, tint: h.cloth })); else if (open || r(8) < .4) s.at([0, 3.18, .02], 0, () => awning(s, { wide: across + .5, out: ring ? 1.4 : 1.15, drop: .4, tin: !h.cloth, tint: h.cloth }));
  if (h.word) s.at([w - .12, 3.7, .3], 0, () => hangSign(s, h.word!, { size: .85, colour: r(9) < .6 ? WARM : TEAL, power: 9 }));

  homes(s, rows.map(({ hole, i, own }) => ({ hole, i, bare: own || (free && hole[0] < -across / 2 + .6 && hole[1] < 5) })), { seed, wide, out: h.flat ? 0 : .7, balconies: ring ? .18 : .24, foot: 3.25 });

  // the wall itself: a plinth beside the hole, a ledge under each storey, meters and their pipes
  for (const [a, b] of [[-w, main[0] - .12], [main[2] + .12, w]] as const) if (b - a > .12) s.box([a, 0, 0], [b, .42, .045], LEDGE, { skip: 'z' });
  for (let k = 0; k < storeys; k++) { const y = FLOOR + k * UP - .06; if (h.upper !== undefined && Math.abs(y - h.upper) < .4) continue; s.box([-w, y, 0], [w, y + .11, .07], LEDGE, { skip: 'zxX' }); }
  const bare = main[0] - .12 + w; if (bare > .42 && !isDoor) for (let i = 0; i < 2 + Math.floor(r(41) * 2); i++) { const y = 1.35 + i * .34; aside(s).box([-w + .24, y, 0], [-w + .24 + Math.min(.26, bare - .3), y + .28, .13], BOX, { skip: 'z', bevel: .01 }); }
  if (!h.under) s.at([w - .2, 0, .02], 0, () => pipes(s, { from: open ? FLOOR + .1 : .45, to: high, count: 1, radius: .05, small: aside(s) })); s.at([-w + .14, 0, .02], 0, () => pipes(s, { from: 0, to: high, count: 2, radius: .045, small: aside(s) }));
  // cables from side to side over the shops, sagging, as nobody ever takes one down
  for (let i = 0; i < 3; i++) { const sag = .05 + r(50 + i) * .1; aside(s).tube(Array.from({ length: 5 }, (_, j) => [-w + wide * j / 4, FLOOR - .16 - i * .05 - Math.sin(j / 4 * Math.PI) * sag, .05 + i * .015] as const), .012, dyed([.03, .03, .034]), 3); }
  if (!open && r(37) < .7) { const x = w - .5, y = 2.95; s.tube([[x, y + .2, 0], [x, y + .24, .3], [x, y + .08, .42]], .014, P.iron, 5); s.tube([[x, y - .05, .42], [x, y + .08, .42]], .12, BOX, 10, true); s.tube([[x, y - .1, .42], [x, y - .05, .42]], .055, TUBE, 8, true); if (!ring) s.lamp({ at: [x, y - .25, .5], colour: WARM, power: 20, reach: 7, kind: 'room' }); }
}
