// The city's own houses as fronts (form.ts), out of the boxes it is made of. Today they are bare boxes, and a shader paints windows on them (pages/city/facade.ts). Every window
// it paints is thrown by dice out of three whole numbers: which window along the wall, which storey, and the wall's own number. The same dice are thrown here, so a window that is
// barred and lit from afar is barred and lit when one stands before it, and nothing jumps where the one picture takes over from the other.
//
// Where a floor runs along a wall (around.ts) there are shops, doors and shutters instead. The city's designer had set shop fronts before many houses, thin boards that a shader
// cuts into bays (pages/city/fronts.ts): those are fronts too, and open where that shader opens them.
import type { Bay, Behind, Fill, Front, Home, Hung } from './form';
import { TRADES, type Trade } from '../look/doors/fronts';
import { cellOf, type CellId } from '../core/space';
import { Around, type Box } from './around';
import { footFronts } from './feet';
import { live, played, taped, type Eyes, type House, type Side } from './eyes';

/** three's `hash` (three/src/nodes/math/Hash.js), bit for bit: a whole number in, 0 to 1 out */
export function hash(seed: number): number { const state = (Math.imul(seed >>> 0, 747796405) + 2891336453) >>> 0, word = Math.imul(((state >>> ((state >>> 28) + 4)) ^ state) >>> 0, 277803737) >>> 0; return (((word >>> 22) ^ word) >>> 0) / 2 ** 32; }
const fract = (v: number): number => v - Math.floor(v), more = (h: number, k: number): number => fract(Math.fround(Math.fround(h) * k));

/** how colourful the city is at this height, 0 to 1 (facade.ts) */
const upOf = (y: number): number => { const t = Math.min(1, Math.max(0, (y - 70) / 230)); return t * t * (3 - 2 * t); };
const HOMES: readonly Home[] = ['living', 'bedroom', 'kitchen', 'workshop'];

/** What the dice say about one window: the same names and numbers as in facade.ts */
export interface Thrown { kind: 'none' | 'barred' | 'wide' | 'balcony' | 'shutters'; /** the opening: from left to right (0 to 1 of the bay), from below to above (m) */ x0: number; x1: number; y0: number; y1: number; cooler: boolean; hood: boolean; washing: boolean; solid: boolean; behind: Behind; pipe: boolean; /** its flat's number, how bright it is when lit, and whether one would see somebody then */ lamp: number; bright: number; figure: boolean }
const shiftOf = (own: number): number => Math.floor(Math.fround(own * Math.fround(1.7)));
/** whose house it is: four windows wide on most walls and seven storeys high, then another begins (facade.ts, H) */
const houseAt = (no: number, storey: number, own: number): number => hash(Math.floor((no + shiftOf(own)) / 4) * 13 + Math.floor((storey + own * 3) / 7) * 71 + own * 29 + 1700);
const WASH = [[1.02, .72, .36], [.5, .82, .66], [1, .6, .54], [.52, .72, .96], [1.02, .94, .74], [.86, .42, .32], [.36, .68, .7], [.84, .84, .82]] as const;
/** The New Tower's homes over its gate (src/districts/new-tower/plan.ts; its ring stands 24 to 45 m from its middle, and nothing else up there within 50): one sees them from the start square and from all over the gorge, and walks up to them. So near by they keep
 *  the colours they have from afar, and whoever is up there is still up here: no window goes dark as he comes nearer */
export const ofTower = (x: number, y: number, z: number): boolean => y > 259 && Math.abs(Math.hypot(x - 120, z - 140) - 35) < 15;
/** the colour of that house's wall (as light), out of what its designer painted it, 0xrrggbb: as facade.ts mixes it */
export function washOf(H: number, y: number, rgb: number, tower = false): [number, number, number] {
  const base = [16, 8, 0].map((n) => Math.min(.85, (((rgb >> n) & 255) / 255) ** 2 * 1.2)), grey = Math.max(.16, base[0]! * .3 + base[1]! * .55 + base[2]! * .15), wash = WASH[Math.min(7, Math.floor(more(H, 7) * 8))]!, up = upOf(y) * .6 + .32;
  // (quieter than there: the houses lie closer to each other in tone, and what makes the wall a city is its light)
  const c = base.map((v, i) => { const a = v * (more(H, 19) * .35 + .62), b = grey * wash[i]! * (more(H, 23) * .5 + .95); return a + (b - a) * up; }), mean = c[0]! * .3 + c[1]! * .55 + c[2]! * .15, dull = mean * .45 + .1; if (tower) return c.map((v, i) => (v * .85 + dull * [.93, .99, 1.1][i]! * .15) * .85) as [number, number, number]; return c.map((v, i) => (v * .27 + dull * [.93, .99, 1.1][i]! * .73) * .66) as [number, number, number];
}
export function thrown(no: number, storey: number, own: number, y: number): Thrown {
  const shift = shiftOf(own), H = houseAt(no, storey, own), C = hash(no * 3 + storey * 127 + own * 31 + 500), h = (k: number): number => more(H, k), c = (k: number): number => more(C, k);
  const K = c(53) >= .8 ? c(131) : h(37), some = c(17) >= .1, kind = K <= .24 ? 'barred' : K <= .5 ? 'wide' : K <= .78 ? 'balcony' : 'shutters', [a, b, low] = ({ barred: [.3, .68, 1.3], wide: [.14, .84, .92], balcony: [.16, .82, .12], shutters: [.32, .66, .8] } as const)[kind];
  const flat = hash(Math.floor(no / 2) + storey * 29 + own * 53 + 7), l = (k: number): number => more(flat, k), lamp = l(91), awake = flat >= .67 - .03 * upOf(y), warm = l(37), dim = l(23) * l(23) * 1.9 + .35;
  const hue: Behind['hue'] = lamp < .62 ? [1, .48 + .24 * warm, .17 + .23 * warm] : lamp < .8 ? [.62, .86, 1] : lamp < .9 ? [1, .24, .12] : [.5, 1, .74];
  return { kind: some ? kind : 'none', x0: a + h(91) * .06, x1: b, y0: low, y1: 2.36 + h(57) * .2, cooler: some && c(229) >= .74 && (kind === 'barred' || kind === 'wide'), hood: some && h(101) >= .62 && kind !== 'balcony', washing: some && kind === 'balcony' && c(173) >= .5, solid: h(83) >= .45, pipe: ((no + shift) % 4 + 4) % 4 === 0,
    behind: { home: HOMES[Math.floor(l(151) * HOMES.length)]!, lit: awake ? Math.min(1, dim / 2.25) : 0, hue, curtain: Math.min(1, l(17) * 1.6), ...(awake && l(307) < .22 && { somebody: true as const }) }, lamp: flat, bright: Math.min(1, dim / 2.25), figure: l(307) < .3 };
}
/** Low over a street or a deck people are still up, high over it they sleep: so the light gathers where the stalls are. And it gathers by houses: in some nearly everybody is at home, others are dark, so that the wall is no
 *  salt and pepper. Nearly all of it is amber. `over`: m from the nearest floor below it; `house`, `storey`: whose window it is */
export function wakes(t: Thrown, over: number, house: number, storey: number, tower = false): Behind {
  /* (those that are lit from afar, and a few more: .45 of all) */ if (tower) return { ...t.behind, lit: t.behind.lit || t.lamp >= .55 ? Math.max(.6, t.bright) : 0, ...(t.figure && t.lamp >= .55 && { somebody: true as const }) };
  const { somebody: _, ...b } = t.behind, most = over < 4 ? .82 : over < 8 ? .6 : over < 14 ? .48 : .4, share = Math.min(.92, most * (hash(Math.round(house * 1e6) + Math.floor(storey / 2) * 17) < .4 ? .3 : 1.47)), lit = t.lamp >= 1 - share ? Math.max(.3, t.bright) : 0;
  const odd = b.hue[0] < .9 ? (b.hue[2] > .9 ? .5 : .3) : b.hue[1] < .3 ? .3 : 1, hue: Behind['hue'] = more(t.lamp, 331) < odd ? b.hue : [1, .56, .24]; return { ...b, hue, lit, ...(lit > 0 && t.figure && { somebody: true as const }) };
}
/** a shop that is shut for the night: two of three have their light on behind glass, so that a ring has one bright band along its floor. The others have their shutter down, and only the box with their sign burns */
function nightly(b: Pick<Bay, 'seed' | 'x' | 'hole'>): Pick<Bay, 'fill' | 'hole'> {
  if (hash(b.seed + 12) < .34) return { fill: { is: 'shutter' }, ...(b.hole && { hole: b.hole }) }; const { x, wide, high } = b.hole!;
  return { hole: { x: x + .1, y: .55, wide: wide - .2, high: Math.min(2, high - .7) }, fill: { is: 'window', kind: 'wide', behind: { home: 'workshop', lit: .6 + .4 * hash(b.seed + 13), hue: [1, .52 + .16 * hash(b.seed + 14), .2 + .16 * hash(b.seed + 14)], curtain: 0 } } };
}

/** the number a box has in its mesh (src/page/cells.ts, joinMesh) */
export const ownOf = (b: Pick<Box, 'x' | 'y' | 'z'>): number => (Math.abs(Math.round(b.x * 7.3 + b.y * 13.7 + b.z * 5.9)) * 37) % 256;
const level = (b: Box): boolean => !b.rot || (Math.abs(b.rot.x) < 1e-4 && Math.abs(b.rot.z) < 1e-4);
/** is this box a house with windows? Or one of the shop fronts that its designer set before a house? */
export const isHouse = (b: Box): boolean => !!b.paint?.pitch && b.paint.as >= 64 && level(b);
export const isBoard = (b: Box): boolean => b.paint?.as === 24 && level(b) && 2 * b.hy >= 2.7 && 2 * b.hy <= 4.5 && Math.min(b.hx, b.hz) < .3 && Math.max(b.hx, b.hz) > .9;
/** m: from window to window (src/page/pieces.ts, paintOf) */
export const PITCH = 2.9;
/** what fronts need to know of such a box, with no more digits than its file keeps */
export function houseOf(b: Box): House { const f = Math.fround; return { x: f(b.x), y: f(b.y), z: f(b.z), hx: f(b.hx), hy: f(b.hy), hz: f(b.hz), yaw: f(2 * Math.atan2(b.rot?.y ?? 0, b.rot?.w ?? 1)), as: b.paint?.as ?? 0, own: ownOf(b) }; }

/** m: how high a shop's hole is, a shutter's and a door's; from where on things may hang out over a street (form.ts, HEAD); how far back a room goes at most, and what it needs; how far out a balcony stands */
const SHOP = 2.6, DOOR = 2.15, OVER = 2.35, ROOM = 5, LEAST = 2.2, COUNTER = 1, STANDS = .9;
/** how many of the bays on a floor are a shop, a home one can go into, a shutter, a door that is shut. The rest are windows and bare wall. Busy: a shop front of the designer's is near */
const SHARE = { busy: { shop: .22, home: .07, shutter: .36, door: .13 }, quiet: { shop: .07, home: .055, shutter: .16, door: .2 }, roof: { shop: 0, home: .03, shutter: 0, door: .16 } } as const;
const KINDS = ['shop', 'home', 'shutter', 'door'] as const;
export const tradeOf = (seed: number): Trade => TRADES[Math.floor(hash(seed) * TRADES.length)]!;

/** the upright sides of a box: the way out of each, its middle, and whether its windows are counted from the left */
export function sidesOf(b: House): Side[] {
  return ([[0, 1], [0, -1], [2, 1], [2, -1]] as const).map(([axis, sign]) => {
    const off = axis ? b.hz : b.hx, a = b.yaw + (axis ? (sign > 0 ? 0 : Math.PI) : sign * Math.PI / 2), nx = Math.sin(a), nz = Math.cos(a);
    return { a, nx, nz, deep: 2 * off, wide: 2 * (axis ? b.hx : b.hz), x: b.x + nx * off, z: b.z + nz * off, forward: axis ? sign > 0 : sign < 0, name: `${axis ? 'z' : 'x'}${sign > 0 ? '+' : '-'}` };
  });
}
/** (its name is made of where the box stands: it stays the same for as long as nobody moves the house) */
export const nameOf = (b: Pick<Box, 'x' | 'y' | 'z'>): string => `${Math.fround(b.x).toFixed(2)} ${Math.fround(b.y).toFixed(2)} ${Math.fround(b.z).toFixed(2)}`;
/** the house a front belongs to: the name of its box */
export const keyOf = (f: Pick<Front, 'id'>): string => f.id.slice(0, f.id.lastIndexOf(' '));
const frontAt = (b: House, s: Side, foot: number): Pick<Front, 'id' | 'at' | 'turn' | 'wide' | 'deep'> => ({ id: `${nameOf(b)} ${s.name}`, at: [s.x - Math.cos(s.a) * s.wide / 2, foot, s.z + Math.sin(s.a) * s.wide / 2], turn: s.a * 180 / Math.PI, wide: s.wide, deep: s.deep });

/** what stands in a bay on a floor, `high` m of it; null: what would be there without the floor */
function atStreet(seed: number, share: Record<typeof KINDS[number], number>, wide: number, high: number): Pick<Bay, 'fill' | 'hung' | 'hole'> | null {
  let k = hash(seed); const is = KINDS.find((q) => (k -= share[q]) < 0); if (!is) return null;
  const lit = .4 + .4 * hash(seed + 2), trade = tradeOf(seed + 5), hung: Hung[] = [];
  if (is === 'home') return { fill: { is: 'door', lit: Math.max(.4, lit), home: HOMES[Math.floor(hash(seed + 9) * HOMES.length)]! }, hung, hole: { x: wide / 2 - .5, y: 0, wide: 1, high: DOOR } };
  const shop = is === 'door' && wide > 2.2 && hash(seed + 15) < .5;
  if (is === 'door' && !shop) return { fill: { is, lit }, hung, hole: { x: wide / 2 - .5, y: 0, wide: 1, high: DOOR } };
  hung.push({ is: 'board', x: 0, y: SHOP + .02, wide: wide - .3, high: Math.max(.08, Math.min(.5, high - SHOP - .04)), out: .12, seed: seed + 3, trade, lit: true });
  if (is === 'shop' && hash(seed + 4) < .55) hung.push({ is: 'awning', x: 0, y: OVER, wide: wide - .2, high: .35, out: 1.1, seed: seed + 6 });
  // (half of the wide doors without a room are shop fronts too)
  if (shop || (is === 'shutter' && hash(seed + 7) >= .15)) return { hung, ...nightly({ seed, x: 0, hole: { x: .25, y: 0, wide: wide - .5, high: SHOP } }) };
  return { fill: is === 'shop' ? { is, trade, enter: true } : { is: 'shutter', ...(hash(seed + 7) < .15 && { up: .3 + .3 * hash(seed + 8) }) }, hung, hole: { x: .25, y: 0, wide: wide - .5, high: SHOP } };
}

/** One front for each upright side of a house. Without `w` all of it is there, and no street */
export function frontsOf(b: House, w?: Eyes): Front[] {
  const { own } = b, back = b.as >= 80, tall = back ? 3.2 : 3, up = back ? 0 : (b.as - 64) / 12, foot = b.y - b.hy, top = b.y + b.hy, out: Front[] = [], first = Math.floor(foot / tall - up + 1e-4);
  for (const side of sidesOf(b)) {
    /* (too narrow for a window, but a wall) */ const narrow = side.wide < 1.6, { wide, forward } = side, n = Math.min(255, Math.max(1, Math.round(wide / PITCH))), bay = wide / n, bays: Bay[] = [];
    for (let col = 0; col < n; col++) {
      const no = forward ? col : n - 1 - col, x = col * bay, taken: [number, number][] = [], floors = w && bay > 1.9 ? w.along(side, x, bay, foot - .15, top - SHOP - .1) : [];
      if (w) for (const { y, kind } of floors) {
        const t = Math.max(foot, y), last = taken.at(-1); if ((last && t < last[1]) || w.seen(side, x, t + .15, bay, SHOP - .15) < 2) continue;
        // up to the next storey, or a storey of its own if that is too far
        const next = (Math.ceil((t + SHOP + .1) / tall - up - 1e-6) + up) * tall, end = Math.min(top, next - t > 3.6 ? t + 3 : next), seed = no * 7 + Math.round(t * 4) * 131 + own * 31 + 3300;
        const what = atStreet(seed, SHARE[kind], bay, end - t); if (!what) continue;
        bays.push({ col, row: Math.max(0, Math.floor(t / tall - up + 1e-4) - first), x, y: t - foot, wide: bay, high: end - t, seed, walk: true, dice: { no, forward, as: b.as, house: houseAt(no, Math.floor(t / tall - up + 1e-4), own) }, ...what }); taken.push([t, end]);
      }
      for (let s = first, row = 0; (s + up) * tall < top - 1e-3; s++, row++) {
        const y0 = (s + up) * tall, low = Math.max(foot, y0), high = Math.min(top, y0 + tall), seed = no * 3 + s * 127 + own * 31 + 500; if (high - low < .05) { row--; continue; } const dice = { no, forward, as: b.as, house: houseAt(no, s, own) };
        const cuts = taken.filter(([p, q]) => p < high - 1e-4 && q > low + 1e-4);
        if (cuts.length) {
          // what a shop has left of this storey is bare wall
          let from = low; for (const [p, q] of [...cuts, [high, high] as const]) { const h = Math.min(p, high) - from; if (h > .02 && (!w || w.seen(side, x, from, bay, h))) bays.push({ col, row, x, y: from - foot, wide: bay, high: h, seed, dice, fill: { is: 'wall' }, hung: [] }); from = Math.max(from, q); }
          continue;
        }
        const open = w ? w.seen(side, x, low, bay, high - low) : 2; if (!open) continue;
        const t = thrown(no, s, own, y0), behind = w ? wakes(t, Math.min(...floors.map((q) => (q.y < low + 1 ? low - q.y : Infinity)), 99), dice.house, s, ofTower(b.x, y0, b.z)) : t.behind, [l, r] = forward ? [t.x0, t.x1] : [1 - t.x1, 1 - t.x0], view = !w || open === 2 ? 2 : w.seen(side, x + l * bay, y0 + t.y0, (r - l) * bay, t.y1 - t.y0), clear = view === 2, whole = clear && y0 + t.y0 >= foot + .02 && y0 + t.y1 <= top - .05 && !narrow, hung: Hung[] = [];
        const stands = t.kind === 'balcony' && (!w || w.seen(side, x + .1 * bay, y0 + .15, bay * .8, 1.6, STANDS) === 2);
        // (what is partly covered, or cut by a floor, has a plain window with nothing before it: without those half of such a wall was blank)
        const y1 = Math.max(y0 + t.y0, low + .25, foot + .12), y2 = Math.min(y0 + t.y1, high - .1, top - .1), some = !whole && view > 0 && !narrow && t.kind !== 'none' && y2 - y1 >= .7;
        const fill: Fill = some ? { is: 'window', kind: 'wide', behind } : !whole || t.kind === 'none' ? { is: 'wall' } : t.kind !== 'balcony' ? { is: 'window', kind: t.kind, behind } : stands ? { is: 'balcony', rail: t.solid ? 'wall' : 'bars', behind } : { is: 'window', kind: 'wide', behind };
        if (fill.is !== 'wall' && !some) {
          const mid = ((l + r) / 2 - .5) * bay, wd = (r - l) * bay, dy = y0 - low;
          if (t.kind === 'barred') hung.push({ is: 'cage', x: mid, y: dy + t.y0 - .05, wide: wd + .1, high: t.y1 - t.y0 + .1, out: .35, seed });
          if (t.hood) hung.push({ is: 'hood', x: mid, y: dy + t.y1 + .06, wide: wd + .3, high: .2, out: .5, seed });
          if (t.cooler) hung.push({ is: 'airbox', x: (forward ? .16 : -.16) * bay, y: dy + .3, wide: .8, high: .5, out: .4, seed });
          if (t.washing && stands) hung.push({ is: 'washing', x: 0, y: dy + 1.1, wide: bay * .84, high: .8, out: 1, seed });
        }
        if (t.pipe && !narrow && high - low > tall - .1) hung.push({ is: 'pipe', x: (forward ? -.5 : .5) * bay, y: 0, wide: .12, high: high - low, out: .14, seed: own });
        bays.push({ col, row, x, y: low - foot, wide: bay, high: high - low, seed, dice, fill, hung, ...(fill.is !== 'wall' && { hole: some ? { x: l * bay, y: y1 - low, wide: (r - l) * bay, high: y2 - y1 } : { x: l * bay, y: y0 + t.y0 - low, wide: (r - l) * bay, high: t.y1 - t.y0 } }) });
      }
    }
    if (bays.length) { const street = bays.some((q) => q.walk); out.push({ ...frontAt(b, side, foot), high: top - foot, seed: own, street, free: street ? 1 : 0, reach: 1.2, bays }); }
  }
  return out;
}

/** A shop front of the designer's: bays of about 2.7 m, one of four open, by the dice of pages/city/fronts.ts. The house it stands before gives the room behind it */
export function boardFronts(b: House, w: Eyes): Front[] {
  const { own } = b, no = own % 64, high = 2 * b.hy, foot = b.y - b.hy, out: Front[] = [];
  for (const side of sidesOf(b)) {
    if (side.wide < 1.8 || side.deep > .6 || !w.seen(side, 0, foot + .1, side.wide, high - .2)) continue;
    const long = Math.max(1, Math.min(31, Math.round(side.wide / high * 6)) / 6), n = Math.max(1, Math.floor(long * 3.4 / 2.7 + .5)), bay = side.wide / n, bays: Bay[] = [];
    for (let col = 0; col < n; col++) {
      const id = no * 11 + col * 3 + no % 7, x = col * bay, seed = id + own * 977, trade = tradeOf(seed + 5), hole = { x: .11, y: 0, wide: bay - .22, high: Math.min(high - .2, high * 2.85 / 3.4) }, walk = w.along(side, x, bay, foot - .5, foot + .5).length > 0;
      const deep = w.behind(side, x, bay, foot + 1.2, ROOM * 2) / 2;
      const open = walk && hash(id + 4) <= .25;
      bays.push({ col, row: 0, x, y: 0, wide: bay, high, seed, deep: side.deep + deep, ...(walk && { walk: true as const }), ...(open ? { hole, fill: { is: 'shop' as const, trade, enter: deep >= LEAST } } : nightly({ seed, x, hole })), hung: [{ is: 'board', x: 0, y: hole.high + .02, wide: bay - .2, high: Math.max(.1, high - hole.high - .06), out: .12, seed: seed + 3, trade, lit: true }] });
    }
    out.push({ ...frontAt(b, side, foot), high, seed: own, street: bays.some((q) => q.walk), free: 1, reach: 1.2, bays });
  }
  return out;
}

/** a room behind a bay, as a rectangle on the ground: its middle, half its width and depth, its turn, and from where to where it is high */
interface Room { x: number; z: number; w: number; d: number; a: number; low: number; high: number }
function apart(p: Room, q: Room): boolean {
  if (p.low >= q.high || q.low >= p.high) return true; const dx = q.x - p.x, dz = q.z - p.z;
  const half = (o: Room, a: number): number => Math.abs(Math.cos(o.a - a)) * o.w + Math.abs(Math.sin(o.a - a)) * o.d;
  return [p.a, p.a + Math.PI / 2, q.a, q.a + Math.PI / 2].some((a) => Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) >= half(p, a) + half(q, a));
}
const goesIn = ({ fill }: Bay): boolean => (fill.is === 'shop' && fill.enter) || (fill.is === 'door' && !!fill.home);
/** a shop or an open home: the file says of each whether one may go in, and how much space it has */
const isRoom = ({ fill }: Bay): boolean => fill.is === 'shop' || (fill.is === 'door' && !!fill.home);
/** the name of a room: the same in src/zone/city/cuts, which says which houses are cut open */
export const roomName = (f: Pick<Front, 'id'>, b: Pick<Bay, 'col' | 'y'>): string => `${f.id} ${b.col} ${b.y.toFixed(2)}`;
/** A room one can't go into. A shop with a metre or more behind its wall sells over its counter; a home has its door shut. Without that metre, its light on behind glass, or a shutter that is down (`nightly`).
 *  `cut`: the house stays whole behind it, though there is space: then two of five sell over the counter and the others are shut */
function shutOff(b: Bay, deep: number, cut: boolean): Bay {
  const { deep: _, ...rest } = b, { fill } = b; if (fill.is !== 'shop') return { ...rest, fill: { is: 'door', lit: .4 + .4 * hash(b.seed + 2) } };
  if (deep >= COUNTER && (!cut || hash(b.seed + 11) < .4)) return { ...b, deep, fill: { ...fill, enter: false } };
  const hung = b.hung.filter((h) => h.is !== 'awning'); return { ...rest, hung, ...nightly(b) };
}
/** no two rooms in the same place: who comes first keeps it, a little shallower if that helps */
/** m of space that is free behind a bay, `least` or more, and taken from now on; 0: there is less */
function roomFor(rooms: Map<string, Room[]>, front: Front, b: Bay, least: number): number {
  const a = front.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), mid = b.x + b.wide / 2, low = front.at[1] + b.y, most = Math.min(ROOM, (b.deep ?? front.deep) - .3);
  for (let deep = most; deep >= least; deep -= .7) {
    const r: Room = { x: front.at[0] + mid * c - s * deep / 2, z: front.at[2] - mid * s - c * deep / 2, w: b.wide / 2 - .02, d: deep / 2, a, low, high: low + b.high - .05 }, i = Math.floor(r.x / 12), j = Math.floor(r.z / 12);
    const free = [-1, 0, 1].every((u) => [-1, 0, 1].every((v) => (rooms.get(`${i + u} ${j + v}`) ?? []).every((q) => apart(r, q)))); if (!free) continue;
    const list = rooms.get(`${i} ${j}`); if (list) list.push(r); else rooms.set(`${i} ${j}`, [r]); return deep;
  }
  return 0;
}

/** the wall a house stands on (feet.ts). In the file its own number is the row of that house */ const FOOT = 16;
const allOf = (h: House, w: Eyes): Front[] => (h.as === 24 ? boardFronts(h, w) : frontsOf(h, w));

/** bytes: nine numbers of a house, and where its tape begins */
const ROW = 44, HEADER = 8;
/** `opens`: the rooms one may go into, by name (src/zone/city/cuts); left out, all that have the space.
 *  `feet`: the walls under houses that get something too (feet.ts, feetOf).
 *  The fronts of the plain city as a file: for each house its box, and all that was asked of its surroundings (eyes.ts). `ground`: how high the bare ground is. To make it takes seconds: a tool does it, not the page */
export function packFronts(boxes: readonly Box[], ground?: (x: number, z: number) => number, opens?: ReadonlySet<string>, feet: readonly (readonly [foot: Box, house: Box])[] = []): Uint8Array<ArrayBuffer> {
  const w = new Around(boxes, ground), boards = boxes.filter(isBoard), rooms = new Map<string, Room[]>();
  const eyes = live(w, isHouse, (x, y, z) => boards.some((b) => Math.abs(b.y - b.hy - y) < 4 && (b.x - x) ** 2 + (b.z - z) ** 2 < 625));
  // (the designer's own shops first: theirs is the better claim to a room)
  // (and the rooms before the counters: these take what is left. A room's byte: twentieths of a metre, and 128 if one may go in)
  const all = [...boards, ...boxes.filter(isHouse)].map(houseOf).map((h) => { const tape: number[] = [], fronts = allOf(h, taped(eyes, tape)), in_ = fronts.flatMap((f) => f.bays.filter(isRoom).map((b) => ({ f, b, deep: goesIn(b) ? roomFor(rooms, f, b, LEAST) : 0 }))); return { h, tape, in_, any: fronts.length > 0 }; }).filter((q) => q.any)
    .map(({ h, tape, in_ }) => ({ h, tape, deep: in_.map(({ f, b, deep }) => { const may = deep > 0 && (!opens || opens.has(roomName(f, b))), space = deep || (b.fill.is === 'shop' ? roomFor(rooms, f, b, COUNTER) : 0); return Math.min(127, Math.floor(space * 20 + 1e-6)) + (may ? 128 : 0); }) }));
  if (feet.length) { const rows = new Map(all.map(({ h }, i) => [nameOf(h), i])); for (const [foot, over] of feet) { const own = rows.get(nameOf(over)), h = houseOf(foot), tape: number[] = []; if (own !== undefined && footFronts(h, taped(eyes, tape), nameOf(over)).some((f) => f.street)) all.push({ h: { ...h, as: FOOT, own }, tape, deep: [] }); } }
  const size = all.reduce((n, q) => n + q.tape.length + q.deep.length, 0), out = new Uint8Array(HEADER + all.length * ROW + size), view = new DataView(out.buffer); view.setUint32(0, all.length, true); view.setUint32(4, size, true); let at = HEADER + all.length * ROW;
  all.forEach(({ h, tape, deep }, i) => { [h.x, h.y, h.z, h.hx, h.hy, h.hz, h.yaw, h.as, h.own].forEach((v, k) => view.setFloat32(HEADER + i * ROW + k * 4, v, true)); view.setUint32(HEADER + i * ROW + 36, at, true); view.setUint32(HEADER + i * ROW + 40, at + tape.length, true); out.set(tape, at); at += tape.length; out.set(deep, at); at += deep.length; });
  return out;
}

/** That file, read a cell at a time: in a worker as well as on the page */
export class CityFronts {
  private readonly rows = new Map<CellId, number[]>(); private readonly view: DataView;
  constructor(private readonly file: Uint8Array) {
    this.view = new DataView(file.buffer, file.byteOffset, file.byteLength); const n = this.view.getUint32(0, true); if (file.byteLength !== HEADER + n * ROW + this.view.getUint32(4, true)) throw new Error('The file of the fronts is cut off or is another one');
    for (let i = 0; i < n; i++) { const q = this.house(i), h = q.as === FOOT ? this.house(q.own) : q, id = cellOf(h.x, h.y, h.z), list = this.rows.get(id); if (list) list.push(i); else this.rows.set(id, [i]); }
  }
  private house(i: number): House { const f = (k: number): number => this.view.getFloat32(HEADER + i * ROW + k * 4, true); return { x: f(0), y: f(1), z: f(2), hx: f(3), hy: f(4), hz: f(5), yaw: f(6), as: f(7), own: f(8) }; }
  /** the cells that have fronts */
  get cells(): CellId[] { return [...this.rows.keys()]; }
  /** The fronts of the houses whose middle lies in this cell (a long house reaches into the next). The same names, bays and dice every time; a cell without a house has none */
  in(cell: CellId): Front[] {
    return (this.rows.get(cell) ?? []).flatMap((i) => {
      const at = HEADER + i * ROW, eyes = played(this.file, this.view.getUint32(at + 36, true)); let next = this.view.getUint32(at + 40, true);
      const h = this.house(i); if (h.as === FOOT) return footFronts({ ...h, own: ownOf(h) }, eyes, nameOf(this.house(h.own)));
      return allOf(h, eyes).map((f) => ({ ...f, bays: f.bays.map((b) => { if (!isRoom(b)) return b; const q = this.file[next++]!, deep = (q & 127) / 20; return q > 127 ? { ...b, deep, fill: b.fill.is === 'shop' ? { ...b.fill, enter: true } : b.fill } : shutOff(b, deep, goesIn(b)); }) }));
    });
  }
}
