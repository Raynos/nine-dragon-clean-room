// The look of any street, from its list of fronts (row L14g): `dress(plan)` cuts it into pieces of 30 to 40 m that load and go by
// themselves. A piece says what hangs in it as a plain list (`hung`), draws its own walls and ground, and gives the boxes that stand
// in the way of light. All of it follows from the plan and its seed, so two players see the same street.
//
// Two rules hold for every plan (tests/look/street.test.ts): nothing stands in the free way, nothing stands before a door.
import { type Ask, type Block, type PartName } from '../kit/block';
import type { Turned } from '../light/boxes';
import { WARM, coveredBridge, hangSign, rail, wallWith, type Hole } from '../parts/parts';
import type { Paint, Shape, V3 } from '../parts/shape';
import { TRADES } from '../doors/fronts';
import { dice, type RGB } from '../stand/street';
import { HEAD, faults, footAt, longOf, onWay, turnOf, type BridgeOver, type Front, type FrontDoor, type StreetPlan, type WayPoint } from './plan';

/** One thing that hangs on a wall or stands before it. The origin is on the wall, +z is the street. */
export interface Hung {
  part: PartName | 'neon' | 'bridge'; at: V3; turn: number; ask: Ask;
  /** the name of the place behind an open door */ leads?: string;
  /** a neon's character and its two colours */ word?: string; colour?: RGB; edge?: RGB;
  /** a bridge's width, and whether it has a roof */ deep?: number; roof?: boolean;
}
export interface Piece { id: string; /** metres along the way */ from: number; to: number; middle: V3; /** the farthest it reaches from its middle, across the ground */ reach: number; hung: Hung[]; solids: Turned[]; /** `ground` takes what is level or sloped and wet */ draw(walls: Shape, ground: Shape): void }
export interface Dressed { pieces: Piece[]; solids: Turned[] }

type Dice = () => number;
interface Bay { x0: number; x1: number; base: number; low: number; kind: 'door' | 'shop' | 'shut' | 'home' | 'blank'; door?: FrontDoor; seed: number }
interface House { front: Front; at: V3; turn: number; wide: number; low: number; ground: number; top: number; deep: number; storey: number; floors: number; bays: Bay[]; /** metres between the wall and the free way */ room: number; /** and across to the free way's far side */ over: number; seed: number }

export const PIECE = 35, GROUND = 3.7;
const WALLS: readonly [string, RGB][] = [['concrete-stained', [1.05, 1.02, .98]], ['plaster-mossy', [1, 1, .95]], ['concrete-cast', [1, 1, 1]], ['tile-white', [.72, .8, .76]], ['plaster-pink', [.8, .78, .76]], ['concrete-boards', [1.05, 1.02, 1]], ['plaster-teal', [.8, .86, .84]], ['tile-worn', [1.4, 1.36, 1.3]], ['concrete-plain', [.92, .88, .82]]];
const LOWER: readonly [string, RGB][] = [['tile-white', [.6, .7, .64]], ['tile-brown', [.95, .88, .82]], ['concrete-stained', [.95, .92, .88]], ['tile-worn', [1.5, 1.45, 1.4]], ['concrete-cast', [.85, .84, .82]]];
const FRAMES: readonly RGB[] = [[.3, .5, .42], [.55, .28, .2], [.32, .32, .34], [.7, .66, .56]], LIT: readonly RGB[] = [[1.5, .92, .46], [1.5, 1, .55], [1.45, 1.08, .7], [1.5, .8, .36], [.8, 1.15, 1.4]];
const PINK: RGB = [1, .16, .5], RED: RGB = [1, .12, .07], GREEN: RGB = [.1, 1, .4], GOLD: RGB = [1, .66, .16], TEAL: RGB = [.1, .9, .85];
const NEONS: readonly [string, RGB, RGB][] = [['麵', RED, GOLD], ['茶', PINK, PINK], ['藥', PINK, TEAL], ['酒', GREEN, GREEN], ['押', GOLD, RED], ['冰', TEAL, TEAL]];
const TIN: Paint = { scan: 'roof-tin', tint: [1, 1.05, 1.1], wet: 1, grime: .8 }, SLAB: Paint = { scan: 'concrete-stained', tint: [.7, .7, .7], wet: .9, grime: 1 }, IRON: Paint = { scan: 'metal-flaking', tint: [.8, .74, .7], wet: .9, grime: .9 };
const pick = <T>(r: Dice, of: readonly T[]): T => of[Math.floor(r() * of.length)]!;
const from = (h: House, x: number, y: number, z: number): V3 => { const t = h.turn * Math.PI / 180; return [h.at[0] + Math.cos(t) * x + Math.sin(t) * z, y, h.at[2] - Math.sin(t) * x + Math.cos(t) * z]; };

/** A long front is a row of narrow houses that lean on each other, each of its own width, height, storeys and colour. No party wall runs through a door. */
function houses(plan: StreetPlan, f: Front): House[] {
  const long = longOf(f), seed = [...f.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, plan.seed), r = dice(seed), turn = turnOf(f), t = turn * Math.PI / 180, cuts = [0], blocked = (x: number): FrontDoor | undefined => f.doors.find((d) => Math.abs(d.at - x) < d.wide / 2 + .5);
  while (long - cuts[cuts.length - 1]! > 9.5) { let x = cuts[cuts.length - 1]! + 5 + r() * 3.5; for (let d = blocked(x); d; d = blocked(x)) x = d.at + d.wide / 2 + .51; if (long - x < 3.2) break; cuts.push(x); }
  cuts.push(long);
  return cuts.slice(1).map((x1, i): House => {
    const x0 = cuts[i]!, wide = x1 - x0, own = seed + i * 101, d = dice(own), feet = [footAt(f, x0), footAt(f, x1)], at: V3 = [f.left[0] + Math.cos(t) * x0, 0, f.left[1] - Math.sin(t) * x0], doors = f.doors.filter((q) => q.at > x0 && q.at < x1).map((q) => ({ ...q, at: q.at - x0 })).sort((a, b) => a.at - b.at);
    let room = Infinity, over = Infinity; for (let x = 0; x <= wide + .01; x += wide / 6) { const q = onWay(plan.way, at[0] + Math.cos(t) * x, at[2] - Math.sin(t) * x); room = Math.min(room, q.off - q.free / 2); over = Math.min(over, q.off + q.free / 2); }
    const ground = Math.max(...feet, ...doors.map((q) => q.y + q.high - GROUND + .5)) + GROUND, top = Math.max(ground + .4, f.top - d() * Math.min(1.4, (f.top - ground) * .15)), storey = 2.75 + d() * .4, floors = Math.max(0, Math.round((top - ground) / storey)), h: House = { front: f, at, turn, wide, low: Math.min(...feet) - .4, ground, top, deep: f.deep, storey: floors ? (top - ground) / floors : 0, floors, bays: [], room, over, seed: own };
    const bay = (a: number, b: number, kind: Bay['kind'], door?: FrontDoor): void => { const g = [footAt(f, x0 + a), footAt(f, x0 + b)]; h.bays.push({ x0: a, x1: b, low: Math.min(...g) - .4, base: door ? door.y : Math.max(...g) + .04, kind, door, seed: own + h.bays.length * 7 }); };
    const fill = (a: number, b: number): void => {
      const w = b - a; if (w < .02) return; const shops = (f.ground ?? 'shops') === 'shops', n = shops ? Math.max(1, Math.round(w / 3.9)) : Math.max(1, Math.round(w / 3));
      for (let k = 0; k < n; k++) bay(a + w * k / n, a + w * (k + 1) / n, w / n < 2.3 || f.ground === 'blank' ? 'blank' : !shops ? 'home' : d() < .8 ? 'shop' : 'shut');
    };
    let done = 0; for (const q of doors) { const a = Math.max(done, q.at - q.wide / 2 - .45), b = Math.min(wide, q.at + q.wide / 2 + .45); fill(done, a); bay(a, b, 'door', q); done = b; } fill(done, wide);
    return h;
  });
}

interface Opening { /** somebody stands at it: how far to the side, 0 to 1 */ who?: number; x: number; y: number; w: number; h: number; z: number; lit: number; room: number; colour: RGB; frame: RGB }
interface Upper { storeys: { y: number; tall: number; holes: Opening[]; rooms: { x0: number; x1: number; y0: number; y1: number; out: number; paint: Paint; holes: Opening[] }[] }[]; paint: Paint; lower: Paint }
/** The floors over the shops: which windows, which rooms hung on the front, and what people have put outside. */
function upper(h: House, hung: Hung[]): Upper {
  const r = dice(h.seed + 5), skin = pick(r, WALLS), tone = 1.1 + r() * .4, tint = skin[1].map((c) => c * tone) as unknown as RGB, paint: Paint = { scan: skin[0], tint, wet: .85, grime: .75 }, below = pick(r, LOWER), n = Math.max(1, Math.round(h.wide / 2.3)), step = h.wide / n, frame = pick(r, FRAMES), out: Upper = { storeys: [], paint, lower: { scan: below[0], tint: below[1], wet: .8, grime: .9 } };
  // (over a narrow way the houses may come close to each other, but daylight and a washing line must still find through)
  const most = Math.max(0, Math.min(1.25, h.over / 2 - 1)); let one = h.seed * 13;
  const put = (part: PartName, x: number, y: number, z: number, o: Partial<Ask> = {}): void => { hung.push({ part, at: from(h, x, y, z), turn: h.turn, ask: { seed: ++one, ...o } }); };
  for (let f = 0; f < h.floors; f++) {
    const y = h.ground + f * h.storey, tall = h.storey, row: Upper['storeys'][number] = { y, tall, holes: [], rooms: [] };
    for (let c = 0; c < n; c++) {
      const x = step * (c + .5), k = r(), open = (w: number, t: number, sill: number, z = 0): Opening => ({ x: x - w / 2, y: y + sill, w, h: Math.min(t, tall - sill - .3), z, lit: r() < (f < 3 ? .62 : .48) ? .5 + r() * r() * 1.6 : 0, room: Math.floor(r() * 8), colour: pick(r, LIT), frame });
      if (k < .2 && most > .45 && f > 0) { // a room hung on the front, with a tin roof of its own
        const w = step * (.72 + r() * .24), o = .45 + r() * (most - .45), coat: Paint = { scan: pick(r, ['metal-sheet', 'plaster-mossy', 'roof-tin', 'wood-planks', 'concrete-dark', 'metal-green']), tint: [1.1, 1.1, 1.08], wet: .9, grime: .75 };
        row.rooms.push({ x0: x - w / 2, x1: x + w / 2, y0: y + .08, y1: y + tall - .3, out: o, paint: coat, holes: [{ ...open(w * .62, 1.15, .75), z: o }] }); continue;
      }
      if (k < (f > 3 ? .27 : .34) && most > .6) { row.holes.push(open(Math.min(1.5, step * .6), 2, .12)); put('balcony', x, y + .1, 0, { wide: Math.min(step * .92, 2.7) }); continue; }
      const w = step * (.42 + r() * .2), sill = .72 + r() * .2, hole = open(w, 1.2 + r() * .3, sill); if (hole.lit && r() < .2) hole.who = .2 + r() * .6; row.holes.push(hole); const q = r();
      const up = f > 3; /* (from the fourth floor on nobody counts what hangs there: fewer things, and no leaves) */ if (q < (up ? .1 : .24)) put('cage', x, y + sill, 0, { wide: w, high: hole.h }); else if (q < .42) put('roof', x, y + sill + hole.h + .1, 0, { wide: w + .4 }); else if (q < .5 && f < 2) put('pot', x, y + sill, .12);
      if (r() < (up ? .16 : .28)) put('cooler', x + (r() < .5 ? -1 : 1) * step * .3, y + .08, 0); if (r() < (up ? .08 : .17) && most > .3) put('washing', x, y + sill + hole.h + .02, 0, { wide: Math.min(1.9, step * .85) });
    }
    out.storeys.push(row);
  }
  if (r() < .5) put(r() < .5 ? 'cistern' : 'aerial', h.wide * (.25 + r() * .5), h.top, -1.6);
  return out;
}

/** The ground floor: what is hung over the shops and in the doors. */
function lower(h: House, hung: Hung[]): void {
  const r = dice(h.seed + 9), out = Math.max(0, h.room);
  for (const b of h.bays) {
    const x = (b.x0 + b.x1) / 2, wide = b.x1 - b.x0, put = (part: PartName, y: number, o: Partial<Ask>): void => { hung.push({ part, at: from(h, x, y, 0), turn: h.turn, ask: { seed: b.seed, ...o } }); };
    if (b.door?.through) continue; if (b.door) { hung.push({ part: 'door', at: from(h, b.door.at, b.door.y, 0), turn: h.turn, leads: b.door.to, ask: { seed: b.seed, wide: b.door.wide, high: b.door.high, open: b.door.open } }); continue; }
    if (b.kind === 'shop' || b.kind === 'shut') { const trade = h.front.sells?.[(b.seed - h.seed) / 7 % h.front.sells.length] ?? TRADES[(b.seed * 3) % TRADES.length]; put('shop', b.base, { wide: wide - .5, high: 2.6, open: b.kind === 'shop', trade }); if (r() < .8) put('board', b.base + 3.02, { wide: Math.min(wide - .5, 3.2), high: .6, open: b.kind === 'shop', trade }); if (b.kind === 'shut' && out > .75) { const side = r() < .5 ? -1 : 1; hung.push({ part: r() < .6 ? 'crates' : 'gas', at: from(h, x + side * wide * .27, Math.min(b.low + .4, b.base), .36), turn: h.turn, ask: { seed: b.seed, out } }); } if (b.kind === 'shop' && out > .5 && r() < .5) put('stall', Math.min(...[b.low + .4, b.base]), { wide: Math.min(2.2, wide - 1.6), out }); }
  }
  // one great character on a bracket for every second house: above all heads, and never farther out than the middle of the way
  if (r() < .5 && h.floors > 0) { const [word, colour, edge] = pick(r, NEONS), size = 1.2 + r() * .5; hung.push({ part: 'neon', at: from(h, h.wide * (.2 + r() * .6), h.ground + .35, 0), turn: h.turn, ask: { seed: h.seed, high: size, out: Math.min(1.3, h.over / 2) }, word, colour, edge }); }
}

const windowIn = (s: Shape, o: Opening): void => {
  const trim: Paint = { scan: 'metal-flaking', tint: o.frame, wet: .8, grime: .7 }, z = o.z - (o.z ? 0 : .13); s.pane({ at: [o.x, o.y, z + .01], wide: o.w, tall: o.h, room: o.room, lit: o.lit, colour: o.colour });
  // head and shoulders, dark against the room
  if (o.who !== undefined) { const dark: Paint = { scan: 'plain', tint: [.03, .025, .022] }, x = o.x + .25 + (o.w - .5) * o.who, h = Math.min(.95, o.h * .8), Z = z + .02; s.quad([x - .24, o.y, Z], [x + .24, o.y, Z], [x + .17, o.y + h * .62, Z], [x - .17, o.y + h * .62, Z], dark); s.tube([[x, o.y + h * .6, Z], [x, o.y + h, Z]], .085, dark, 7, true); }
  const m = o.x + o.w * .5; s.box([m - .03, o.y, z + .01], [m + .03, o.y + o.h, z + .06], trim, { skip: 'yYz' }); s.box([o.x, o.y + o.h * .66, z + .01], [o.x + o.w, o.y + o.h * .66 + .05, z + .055], trim, { skip: 'xXz' });
};
function drawHouse(s: Shape, h: House, u: Upper): void {
  const r = dice(h.seed + 21), W = h.wide, roofed = (x0: number, x1: number, y: number, z: number): void => s.box([x0 - .1, y, 0], [x1 + .1, y + .06, z + .22], TIN, { skip: 'z' });
  s.at(h.at, h.turn, () => {
    // the body: sides, back and roof. What stands higher than its neighbour shows them
    s.box([0, h.low, -h.deep], [W, h.top, 0], u.paint, { skip: h.front.doors.some((q) => q.through) ? 'yzZ' : 'yZ' });
    for (const b of h.bays) {
      const mid = (b.x0 + b.x1) / 2, wide = b.x1 - b.x0, hole: Hole | null = b.door ? [b.door.at - b.door.wide / 2, b.door.y, b.door.at + b.door.wide / 2, b.door.y + b.door.high] : b.kind === 'shop' || b.kind === 'shut' ? [mid - wide / 2 + .25, b.base, mid + wide / 2 - .25, b.base + 2.6] : b.kind === 'home' ? [mid - .75, b.base + 1.1, mid + .75, b.base + 2.4] : null;
      wallWith(s, [b.x0, b.low, b.x1, h.ground], hole ? [hole] : [], u.lower, .3);
      if (b.kind === 'home' && hole) windowIn(s, { x: hole[0], y: hole[1], w: 1.5, h: 1.3, z: 0, lit: r() < .4 ? .8 : 0, room: Math.floor(r() * 8), colour: pick(r, LIT), frame: pick(r, FRAMES) });
      if (b.kind === 'blank' && wide > .6) for (let i = 0; i < 2 + r() * 3; i++) s.bill(Math.floor(r() * 12), [mid + (r() - .5) * (wide - .5), b.base + 1.2 + r() * .8, .008 + i * .002], .34 + r() * .1);
      // on a slope the shop's floor is level and the street is not: a step makes up for it
      if ((b.kind === 'shop' || b.kind === 'shut') && b.base - b.low - .4 > .1 && h.room > .12) s.box([hole![0] - .1, b.low, 0], [hole![2] + .1, b.base - .02, Math.min(.34, h.room - .02)], SLAB, { bevel: .02, skip: 'yz' });
    }
    s.box([0, h.ground - .12, 0], [W, h.ground + .1, .2], SLAB, { skip: 'z' });
    for (const f of u.storeys) {
      wallWith(s, [0, f.y, W, f.y + f.tall], f.holes.map((q): Hole => [q.x, q.y, q.x + q.w, q.y + q.h]), u.paint, .16); for (const q of f.holes) { windowIn(s, q); s.box([q.x - .08, q.y - .09, 0], [q.x + q.w + .08, q.y, .11], SLAB, { skip: 'z' }); }
      for (const q of f.rooms) { s.box([q.x0, q.y0, 0], [q.x1, q.y1, q.out], q.paint, { skip: 'z' }); roofed(q.x0, q.x1, q.y1, q.out); for (const o of q.holes) windowIn(s, o); }
    }
    // pipes and wires from the roof to the shops, and the edge of the roof
    for (let i = 0, n = 1 + Math.floor(r() * 2.5); i < n; i++) { const x = r() < .5 ? .14 + i * .15 : W - .14 - i * .15; s.tube([[x, h.ground + .1, .08], [x, h.top - r() * 1.5, .08]], .035 + r() * .035, IRON, 5); }
    for (let i = 0; i < 3; i++) { const sag = .06 + r() * .16; s.tube(Array.from({ length: 5 }, (_, j): V3 => [W * j / 4, h.ground - .22 - i * .06 - Math.sin(j / 4 * Math.PI) * sag, .05 + i * .015]), .012, { scan: 'plain', tint: [.025, .025, .028] }, 3); }
    s.box([-.02, h.top, -.22], [W + .02, h.top + .45 + r() * .5, .06], u.paint, { skip: 'y' }); if (r() < .5) { const x = r() * W * .4; s.box([x, h.top, -4], [x + W * .45, h.top + 2.2, -1.2], { scan: pick(r, ['metal-sheet', 'roof-tin', 'concrete-dark']), tint: [.9, .9, .9], wet: .9, grime: .8 }, { skip: 'y' }); }
    for (const b of h.bays) if (b.kind === 'shop') s.lamp({ at: [(b.x0 + b.x1) / 2, b.base + 2.45, 1.15], colour: b.seed % 5 === 0 ? PINK : WARM, power: 32, reach: 8, kind: 'room' });
    // where nothing is open, somebody has hung a lamp: no stretch of a street is black from end to end
    for (const b of h.bays) if (b.kind !== 'shop' && b.kind !== 'door' && b.x1 - b.x0 > 1.6) { const x = (b.x0 + b.x1) / 2, y = b.base + 2.82; s.tube([[x, y + .12, 0], [x, y + .2, .3], [x, y + .05, .48]], .014, IRON, 5); s.tube([[x, y - .06, .48], [x, y + .06, .48]], .11, { scan: 'metal-green', tint: [.8, .9, .85], grime: .7 }, 8, true); s.tube([[x, y - .1, .48], [x, y - .05, .48]], .05, { scan: 'plain', tint: [1, .72, .4], glow: .8 }, 6, true); s.lamp({ at: [x, y - .25, .55], colour: b.seed % 4 === 0 ? [.75, .95, 1] : WARM, power: 20, reach: 7, kind: 'lamp' }); }
  });
}
function solidsOf(h: House, u: Upper): Turned[] {
  const half = h.turn * Math.PI / 360, rot = { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }, box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Turned => { const [x, y, z] = from(h, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return { x, y, z, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot }; };
  // (a shop stands back behind its front, so that its light gets out)
  const low = h.deep > 1.7 ? [box(0, h.wide, h.low, h.ground - .8, -h.deep, -1.6)] : h.bays.filter((b) => !b.door && b.kind !== 'shop').map((b) => box(b.x0, b.x1, h.low, h.ground - .8, -h.deep, -.1)); return [...low, box(0, h.wide, h.ground - .8, h.top, -h.deep, 0), ...h.bays.filter((b) => b.kind === 'shop').map((b) => box(b.x0, b.x1, b.base + 2.75, b.base + 2.95, 0, .9)), ...u.storeys.flatMap((f) => f.rooms.filter((q) => q.out > .6).map((q) => box(q.x0, q.x1, q.y0, q.y1, 0, q.out)))];
}

/** Across the way at one of its points: the direction that halves the bend, as long as it must be there for a strip of even width. */
function across(way: readonly WayPoint[], i: number): readonly [number, number] {
  const dir = (a: WayPoint, b: WayPoint): [number, number] => { const x = b.at[0] - a.at[0], z = b.at[2] - a.at[2], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }, p = way[i]!, a = i ? dir(way[i - 1]!, p) : dir(p, way[i + 1]!), b = i + 1 < way.length ? dir(p, way[i + 1]!) : a, m = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...m) || 1, x = -m[1]! / l, z = m[0]! / l, k = Math.max(.35, x * -a[1] + z * a[0]);
  return [x / k, z / k];
}
interface Strip { a: WayPoint; b: WayPoint; from: number; to: number; na: readonly [number, number]; nb: readonly [number, number]; half: number }
const PAVED = 4.5, STONE: Paint = { scan: 'paving-slabs', tint: [.62, .6, .6], wet: .8, grime: .55 };
function drawStrip(s: Shape, ground: Shape, q: Strip, seed: number): void {
  const { a, b, na, nb } = q, at = (t: number, side: number, y = 0): V3 => { const w = (a.free + (b.free - a.free) * t) / 2 + PAVED, n = [na[0] + (nb[0] - na[0]) * t, na[1] + (nb[1] - na[1]) * t]; return [a.at[0] + (b.at[0] - a.at[0]) * t + n[0]! * w * side, a.at[1] + (b.at[1] - a.at[1]) * t + y, a.at[2] + (b.at[2] - a.at[2]) * t + n[1]! * w * side]; };
  if (a.steps) {
    const n = a.steps, up = (b.at[1] - a.at[1]) / n, flat = (t: number, side: number, y: number): V3 => { const p = at(t, side); return [p[0], y, p[2]]; };
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, y = a.at[1] + up * (up > 0 ? i + 1 : i), y0 = up > 0 ? y - up : y + up, t = up > 0 ? t0 : t1, stone: Paint = { ...STONE, tint: [.74, .72, .7] }; ground.quad(flat(t0, 1, y), flat(t1, 1, y), flat(t1, -1, y), flat(t0, -1, y), stone); if (up > 0) s.quad(flat(t, 1, y0), flat(t, -1, y0), flat(t, -1, y), flat(t, 1, y), stone); else s.quad(flat(t, -1, y0), flat(t, 1, y0), flat(t, 1, y), flat(t, -1, y), stone); }
  } else { const n = Math.max(1, Math.round((q.to - q.from) / 6)); for (let i = 0; i < n; i++) ground.quad(at(i / n, 1), at((i + 1) / n, 1), at((i + 1) / n, -1), at(i / n, -1), STONE); }
  // the street above is this one's ceiling: its slab, the beams under it, and a lamp every 8 m
  if (a.over !== undefined) { const r = dice(seed + Math.round(q.from * 10)), H = a.over, n = Math.max(1, Math.round((q.to - q.from) / 4)); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; s.quad(at(t0, -1, H), at(t1, -1, H), at(t1, 1, H), at(t0, 1, H), SLAB); const m = (t0 + t1) / 2, p = at(m, 1, H - .16), e = at(m, -1, H - .16); s.tube([p, e], .14, SLAB, 4); if (i % 2 === 0) s.lamp({ at: at(m, (r() - .5) * .3, H - .5), colour: WARM, power: 30, reach: 9, kind: 'lamp' }); } s.tube([at(0, .3, H - .4), at(1, .3, H - .4)], .09, IRON, 6); }
}

export function dress(plan: StreetPlan, o: { piece?: number } = {}): Dressed {
  const wrong = faults(plan); if (wrong.length) throw new Error(`${plan.id} cannot be dressed: ${wrong.slice(0, 3).join('; ')}`);
  let run = 0; const strips: Strip[] = [];
  plan.way.forEach((a, i) => { const b = plan.way[i + 1]; if (!b) return; const long = Math.hypot(b.at[0] - a.at[0], b.at[2] - a.at[2]), na = across(plan.way, i), nb = across(plan.way, i + 1), n = a.steps ? 1 : Math.max(1, Math.ceil(long / 12)), mid = (t: number): WayPoint => ({ at: [a.at[0] + (b.at[0] - a.at[0]) * t, a.at[1] + (b.at[1] - a.at[1]) * t, a.at[2] + (b.at[2] - a.at[2]) * t], free: a.free + (b.free - a.free) * t, steps: a.steps, over: a.over }), bent = (t: number): readonly [number, number] => [na[0] + (nb[0] - na[0]) * t, na[1] + (nb[1] - na[1]) * t]; for (let k = 0; k < n; k++) strips.push({ a: mid(k / n), b: mid((k + 1) / n), from: run + long * k / n, to: run + long * (k + 1) / n, na: bent(k / n), nb: bent((k + 1) / n), half: 0 }); run += long; });
  const count = Math.max(1, Math.round(run / (o.piece ?? PIECE))), size = run / count, of = (along: number): number => Math.min(count - 1, Math.floor(along / size)), all = plan.fronts.flatMap((f) => houses(plan, f)), pieces: Piece[] = [];
  for (let i = 0; i < count; i++) {
    const mine = all.filter((h) => { const [x, , z] = from(h, h.wide / 2, 0, 0); return of(onWay(plan.way, x, z).along) === i; }), ways = plan.bare ? [] : strips.filter((q) => of((q.from + q.to) / 2) === i), hung: Hung[] = [], drawn = mine.map((h) => { lower(h, hung); return { h, u: upper(h, hung) }; });
    for (const b of (plan.bridges ?? []).filter((q) => of(onWay(plan.way, (q.from[0] + q.to[0]) / 2, (q.from[2] + q.to[2]) / 2).along) === i)) hung.push(over(b));
    lines(plan, drawn, hung);
    const solids = [...drawn.flatMap(({ h, u }) => solidsOf(h, u)), ...ways.flatMap(floorBox), ...hung.filter((q) => q.part === 'bridge').map(bridgeBox)], ends = drawn.flatMap(({ h }) => [from(h, 0, h.ground, 0), from(h, h.wide, h.ground, 0), from(h, 0, h.ground, -h.deep), from(h, h.wide, h.ground, -h.deep)]).concat(ways.flatMap((q) => [q.a.at, q.b.at])), low = (k: 0 | 1 | 2): number => Math.min(...ends.map((p) => p[k])), high = (k: 0 | 1 | 2): number => Math.max(...ends.map((p) => p[k])), middle: V3 = ends.length ? [(low(0) + high(0)) / 2, (low(1) + high(1)) / 2, (low(2) + high(2)) / 2] : [0, 0, 0];
    pieces.push({ id: `${plan.id} ${i}`, from: size * i, to: size * (i + 1), middle, reach: Math.max(0, ...ends.map((p) => Math.hypot(p[0] - middle[0], p[2] - middle[2]))), hung, solids, draw: (s, ground) => { for (const { h, u } of drawn) drawHouse(s, h, u); for (const q of ways) drawStrip(s, ground, q, plan.seed); } });
  }
  return { pieces, solids: pieces.flatMap((p) => p.solids) };
}
const over = (b: BridgeOver): Hung => { const x = b.to[0] - b.from[0], z = b.to[2] - b.from[2]; return { part: 'bridge', at: [(b.from[0] + b.to[0]) / 2, (b.from[1] + b.to[1]) / 2, (b.from[2] + b.to[2]) / 2], turn: Math.atan2(-z, x) * 180 / Math.PI, ask: { seed: Math.round(Math.abs(b.from[0] * 7 + b.from[2] * 13)), wide: Math.hypot(x, z) }, deep: b.wide, roof: b.roof }; };
const turned = (turn: number): Turned['rot'] => ({ x: 0, y: Math.sin(turn * Math.PI / 360), z: 0, w: Math.cos(turn * Math.PI / 360) });
const bridgeBox = (q: Hung): Turned => ({ x: q.at[0], y: q.at[1] - .2, z: q.at[2], hx: q.ask.wide! / 2, hy: .3, hz: q.deep! / 2, rot: turned(q.turn) });
/** the ground, and a ceiling where there is one, as boxes in steps of a few metres */
function floorBox(q: Strip): Turned[] {
  const x = q.b.at[0] - q.a.at[0], z = q.b.at[2] - q.a.at[2], long = Math.hypot(x, z), n = Math.max(1, Math.round(long / 4)), turn = Math.atan2(-z, x) * 180 / Math.PI, half = Math.max(q.a.free, q.b.free) / 2 + PAVED;
  return Array.from({ length: n }, (_, i) => (i + .5) / n).flatMap((t) => { const y = q.a.at[1] + (q.b.at[1] - q.a.at[1]) * t, at = (Y: number): Turned => ({ x: q.a.at[0] + x * t, y: Y, z: q.a.at[2] + z * t, hx: long / n / 2, hy: .5, hz: half, rot: turned(turn) }); return q.a.over === undefined ? [at(y - .5)] : [at(y - .5), at(y + q.a.over + .5)]; });
}
/** Washing lines and lanterns from house to house, where two look at each other across the way. */
function lines(plan: StreetPlan, all: readonly { h: House }[], hung: Hung[]): void {
  all.forEach(({ h }, i) => {
    const r = dice(h.seed + 77); if (r() > .6 || h.floors < 1) return; const x = h.wide * (.3 + r() * .4), y = h.ground + .8 + r() * Math.min(9, h.top - h.ground - 1.4), a = from(h, x, y, .1), t = h.turn * Math.PI / 180, far = all.find(({ h: q }, j) => j !== i && Math.abs(((q.turn - h.turn) % 360 + 360) % 360 - 180) < 25 && q.top > y + 1 && ((): boolean => { const u = q.turn * Math.PI / 180, dx = a[0] - q.at[0], dz = a[2] - q.at[2], along = dx * Math.cos(u) - dz * Math.sin(u), off = dx * Math.sin(u) + dz * Math.cos(u); return along > .5 && along < q.wide - .5 && off > 2 && off < 14; })())?.h;
    if (!far) return; const u = far.turn * Math.PI / 180, off = (a[0] - far.at[0]) * Math.sin(u) + (a[2] - far.at[2]) * Math.cos(u), end: V3 = [a[0] + Math.sin(t) * (off - .2), y + (r() - .5) * .8, a[2] + Math.cos(t) * (off - .2)]; if (y - onWay(plan.way, a[0], a[2]).y > HEAD + 1.6) hung.push({ part: r() < .3 ? 'lanterns' : 'line', at: a, turn: 0, ask: { seed: h.seed, open: true, to: [end[0] - a[0], end[1] - a[1], end[2] - a[2]] } });
  });
}
/** Draws a piece into a block: its walls, and all that hangs on them. The wet ground goes into a shape of its own if one is given. Says how many parts had no room. */
export function build(p: Piece, b: Block, ground: Shape = b.walls): number {
  let none = 0; p.draw(b.walls, ground);
  for (const q of p.hung) {
    if (q.part === 'neon') b.walls.at(q.at, q.turn, () => hangSign(b.walls, q.word!, { size: q.ask.high!, colour: q.colour!, edge: q.edge, power: 24, off: q.ask.out, turn: q.ask.seed % 2 ? 52 : -52 }));
    else if (q.part === 'bridge') b.walls.at(q.at, q.turn, () => { const s = b.walls, w = q.ask.wide! / 2, d = q.deep! / 2; if (q.roof) { coveredBridge(s, { long: w * 2, wide: d * 2, seed: q.ask.seed }); return; } s.box([-w, -.4, -d], [w, 0, d], SLAB); for (const z of [-d + .06, d - .06]) rail(s, [[-w, 0, z], [w, 0, z]], { every: 1.8, paint: IRON }); });
    else if (!b.hang(q.part, q.at, q.turn, q.ask)) none++;
  }
  return none;
}
