// The look of any street, from its list of fronts (row L14g): `dress(plan)` cuts it into pieces of 30 to 40 m that load and go by
// themselves. A piece says what hangs in it as a plain list (`hung`), draws its own walls and ground, and gives the boxes that stand
// in the way of light. All of it follows from the plan and its seed, so two players see the same street.
//
// Two rules hold for every plan (tests/look/street.test.ts): nothing stands in the free way, nothing stands before a door.
import * as THREE from 'three/webgpu';
import { PARTS, type Ask, type Block, type PartName } from '../kit/block';
import type { Turned } from '../light/boxes';
import { WARM, coveredBridge, hangSign, rail, wallWith, type Hole } from '../parts/parts';
import type { Paint, Shape, V3 } from '../parts/shape';
import { TRADES } from '../doors/fronts';
import { dice, type RGB } from '../stand/street';
import { drawStretch, hangOn, onStretch, stretches, type Stretch, shrine } from './edges';
import { BY_DOORS, CUT, HUNG_OUT, PAINTED, TUBES, type SignName, type StreetPrint } from './signs';
import { HOME_LIGHT, homeLit, quiet } from './tones';
import { HEAD, onSteps, faults, footAt, joinRails, longOf, onWay, turnOf, type BridgeOver, type Front, type FrontDoor, type StreetPlan, type WayPoint } from './plan';

/** One thing that hangs on a wall or stands before it. The origin is on the wall, +z is the street. */
export interface Hung {
  part: PartName | 'neon' | 'bridge' | 'painted' | 'wire' | 'shrine'; at: V3; turn: number; ask: Ask;
  /** the name of the place behind an open door */ leads?: string;
  /** a neon's character and its two colours */ word?: string; colour?: RGB; edge?: RGB;
  /** a painted sign: which one, whether it hangs out over the street or lies on the wall, whether it is cut to a shape, how crooked it is (degrees) */ sign?: SignName; out?: boolean; shape?: boolean; tilt?: number;
  /** a bridge's width, and whether it has a roof */ deep?: number; roof?: boolean;
}
export interface Piece { id: string; /** metres along the way */ from: number; to: number; middle: V3; /** the farthest it reaches from its middle, across the ground */ reach: number; hung: Hung[]; solids: Turned[]; /** its houses' roofs, there once it has been drawn */ roofs: Roof[]; /** `ground` takes what is level or sloped and wet */ draw(walls: Shape, ground: Shape): void }
/** The top of one house, for whoever lets him up there. `at`, `turn`, `wide` and `deep`: its front's left end, as `Hung` counts them; `y` its floor, `edge` how high the
 *  wall at its front stands over that, `shed` what stands on it: from and to along the front, and how high. That one goes from 1.2 to 4 m behind the front */
export interface Roof { front: string; at: V3; turn: number; wide: number; deep: number; y: number; edge: number; shed: readonly [x0: number, x1: number, high: number] | null }
export interface Dressed { pieces: Piece[]; solids: Turned[] }

type Dice = () => number;
interface Bay { x0: number; x1: number; base: number; low: number; kind: 'door' | 'shop' | 'shut' | 'home' | 'blank' | /* one walks through under the house */ 'free'; door?: FrontDoor; seed: number }
interface House { front: Front; at: V3; turn: number; wide: number; low: number; ground: number; top: number; deep: number; storey: number; floors: number; bays: Bay[]; /** metres between the wall and the free way */ room: number; /** and across to the free way's far side */ over: number; seed: number }

export const PIECE = 35, GROUND = 3.7;
const WALLS: readonly [string, RGB][] = [['concrete-stained', [1.05, 1.02, .98]], ['plaster-mossy', [1, 1, .95]], ['concrete-cast', [1, 1, 1]], ['tile-white', [.72, .8, .76]], ['plaster-pink', [.8, .78, .76]], ['concrete-boards', [1.05, 1.02, 1]], ['plaster-teal', [.8, .86, .84]], ['tile-worn', [1.4, 1.36, 1.3]], ['concrete-plain', [.92, .88, .82]]];
const LOWER: readonly [string, RGB][] = [['tile-white', [.6, .7, .64]], ['tile-brown', [.95, .88, .82]], ['concrete-stained', [.95, .92, .88]], ['tile-worn', [1.5, 1.45, 1.4]], ['concrete-cast', [.85, .84, .82]]];
const FRAMES: readonly RGB[] = [[.3, .5, .42], [.55, .28, .2], [.32, .32, .34], [.7, .66, .56]];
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
    const ground = Math.max(...feet, ...doors.map((q) => q.y + q.high - GROUND + .5)) + GROUND, sinks = d() * Math.min(1.4, (f.top - ground) * .15), top = Math.max(ground + .4, f.walked ? f.top : f.top - sinks), storey = 2.75 + d() * .4, floors = Math.max(0, Math.round((top - ground) / storey)), h: House = { front: f, at, turn, wide, low: Math.min(...feet) - .4, ground, top, deep: Math.max(2.6, f.deep) /* (or its shops look out at its back) */, storey: floors ? (top - ground) / floors : 0, floors, bays: [], room, over, seed: own };
    const bay = (a: number, b: number, kind: Bay['kind'], door?: FrontDoor): void => { const g = [footAt(f, x0 + a), footAt(f, x0 + b)]; h.bays.push({ x0: a, x1: b, low: Math.min(...g) - .4, base: door ? door.y : Math.max(...g) + .04, kind, door, seed: own + h.bays.length * 7 }); };
    const fill = (a: number, b: number): void => {
      const w = b - a; if (w < .02) return; const shops = (f.ground ?? 'shops') === 'shops', n = shops ? Math.max(1, Math.round(w / 3.9)) : Math.max(1, Math.round(w / 3));
      /* (open at its front: no shop goes for the way through, they stand closer together, and where they would get too narrow there is none) */ if (f.open === 'through' && !shops) { bay(a, b, 'free'); return; } const free = f.open === 'through' && (w - WAYS) / n >= 2.4, all = free ? w - WAYS : w;
      for (let k = 0; k < n; k++) bay(a + all * k / n, a + all * (k + 1) / n, w / n < 2.3 || f.ground === 'blank' ? 'blank' : !shops ? 'home' : d() < .8 ? 'shop' : 'shut'); if (free) bay(b - WAYS, b, 'free');
    };
    let done = 0; for (const q of doors) { const a = Math.max(done, q.at - q.wide / 2 - .45), b = Math.min(wide, q.at + q.wide / 2 + .45); fill(done, a); bay(a, b, 'door', q); done = b; } fill(done, wide);
    return h;
  });
}

interface Opening { /** somebody stands at it: how far to the side, 0 to 1 */ who?: number; grille?: boolean; x: number; y: number; w: number; h: number; z: number; lit: number; room: number; colour: RGB; frame: RGB }
interface Upper { storeys: { y: number; tall: number; holes: Opening[]; rooms: { x0: number; x1: number; y0: number; y1: number; out: number; paint: Paint; holes: Opening[] }[] }[]; paint: Paint; lower: Paint }
/** The floors over the shops: which windows, which rooms hung on the front, and what people have put outside. */
function upper(h: House, hung: Hung[]): Upper {
  const r = dice(h.seed + 5), skin = pick(r, WALLS), tone = 1.1 + r() * .4, tint = skin[1].map((c) => c * tone) as unknown as RGB, paint = quiet({ scan: skin[0], tint, wet: .85, grime: .75 }), below = pick(r, LOWER), n = Math.max(1, Math.round(h.wide / 2.3)), step = h.wide / n, frame = pick(r, FRAMES), out: Upper = { storeys: [], paint, lower: { scan: h.front.base?.scan ?? below[0], tint: h.front.base?.tint ?? below[1], wet: .8, grime: .9 } };
  // (over a narrow way the houses may come close to each other, but daylight and a washing line must still find through)
  const most = Math.max(0, Math.min(1.25, h.over / 2 - 1)); let one = h.seed * 13;
  const put = (part: PartName, x: number, y: number, z: number, o: Partial<Ask> = {}): void => { hung.push({ part, at: from(h, x, y, z), turn: h.turn, ask: { seed: ++one, ...o } }); };
  for (let f = 0; f < h.floors; f++) {
    const first = hung.length;
    const y = h.ground + f * h.storey, tall = h.storey, row: Upper['storeys'][number] = { y, tall, holes: [], rooms: [] };
    for (let c = 0; c < n; c++) {
      const x = step * (c + .5), k = r(), open = (w: number, t: number, sill: number, z = 0): Opening => ({ x: x - w / 2, y: y + sill, w, h: Math.min(t, tall - sill - .3), z, lit: r() < .42 ? homeLit(r()) : 0, room: Math.floor(r() * 8), colour: pick(r, HOME_LIGHT), frame });
      if (isPlain(h, x, step / 2)) { row.holes.push(open(step * .5, 1.3, .8)); continue; }
      if (k < .2 && most > .45 && f > 0) { // a room hung on the front, with a tin roof of its own
        const w = step * (.72 + r() * .24), o = .45 + r() * (most - .45), coat: Paint = { scan: pick(r, ['metal-sheet', 'plaster-mossy', 'roof-tin', 'wood-planks', 'concrete-dark', 'metal-green']), tint: [1.1, 1.1, 1.08], wet: .9, grime: .75 };
        row.rooms.push({ x0: x - w / 2, x1: x + w / 2, y0: y + .08, y1: y + tall - .3, out: o, paint: coat, holes: [{ ...open(w * .62, 1.15, .75), z: o }] }); continue;
      }
      if (k < (f > 3 ? .27 : .34) && most > .6) { row.holes.push(open(Math.min(1.5, step * .6), 2, .12)); put('balcony', x, y + .1, 0, { wide: Math.min(step * .92, 2.7) }); continue; }
      const w = step * (.42 + r() * .2), sill = .72 + r() * .2, hole = open(w, 1.2 + r() * .3, sill); if (hole.lit && r() < .3) hole.who = .2 + r() * .6; row.holes.push(hole); const q = r();
      const up = f > 3; /* (from the fourth floor on nobody counts what hangs there: fewer things, and no leaves) */ if (q < (up ? .1 : .24)) put('cage', x, y + sill, 0, { wide: w, high: hole.h }); else if (q < .42) put('roof', x, y + sill + hole.h + .1, 0, { wide: w + .4 }); else if (q < .5 && f < 2) put('pot', x, y + sill, .12);
      if (r() < (up ? .16 : .28)) put('cooler', x + (r() < .5 ? -1 : 1) * step * .3, y + .08, 0); if (r() < (up ? .12 : .2) && most > .3) put('washing', x, y + sill + hole.h + .02, 0, { wide: Math.min(1.9, step * .85) });
    }
    if (!f && h.front.grilles) {
      // Keep the same windows and the same households above them.
      // This row has no projecting balconies, cages or coolers.
      hung.length = first;
      for (const hole of row.holes) hole.grille = true;
    }
    out.storeys.push(row);
  }
  /* (no dice here: all else on the house stays as it was) */ const dim = out.storeys.flatMap((q) => [...q.holes, ...q.rooms.flatMap((m) => m.holes)]).filter((q) => !q.lit), wakes = Math.min(h.front.wakes ?? 0, dim.length); for (let i = 0; i < wakes; i++) Object.assign(dim[Math.floor((i + .5) * dim.length / wakes)]!, { lit: 1.5, colour: WARM });
  if (r() < .5 && !h.front.walked) put(r() < .5 ? 'cistern' : 'aerial', h.wide * (.25 + r() * .5), h.top, -1.6);
  return out;
}

/** The ground floor: what is hung over the shops and in the doors. */
function lower(h: House, hung: Hung[]): void {
  const r = dice(h.seed + 9), out = Math.max(0, h.room);
  for (const b of h.bays) {
    const x = (b.x0 + b.x1) / 2, wide = b.x1 - b.x0, put = (part: PartName, y: number, o: Partial<Ask>): void => { hung.push({ part, at: from(h, x, y, 0), turn: h.turn, ask: { seed: b.seed, ...o } }); };
    if (b.door?.through) continue; if (b.door) { hung.push({ part: 'door', at: from(h, b.door.at, b.door.y, 0), turn: h.turn, leads: b.door.to, ask: { seed: b.seed, wide: b.door.wide, high: b.door.high, open: b.door.open, ...(b.door.recess && { recess:b.door.recess }) } }); continue; }
    if (b.kind === 'shop' || b.kind === 'shut') { const trade = h.front.sells?.[(b.seed - h.seed) / 7 % h.front.sells.length] ?? TRADES[(b.seed * 3) % TRADES.length]; put('shop', b.base, { wide: wide - .5, high: 2.6, open: b.kind === 'shop', trade, ...(h.front.shopDepth && { recess:h.front.shopDepth }) }); const art = PAINTED[trade]; if (art && b.seed % 4 !== 1 && wide > 2.7) hung.push({ part: 'painted', at: from(h, x, b.base + 3.36, 0), turn: h.turn, ask: { seed: b.seed, open: b.kind === 'shop' }, sign: art, tilt: crooked(b.seed) }); else if (r() < .8) put('board', b.base + 3.02, { wide: Math.min(wide - .5, 3.2), high: .6, open: b.kind === 'shop', trade }); if (b.kind === 'shut' && out > .75) { const side = r() < .5 ? -1 : 1; hung.push({ part: r() < .6 ? 'crates' : 'gas', at: from(h, x + side * wide * .27, Math.min(b.low + .4, b.base), .36), turn: h.turn, ask: { seed: b.seed, out } }); } if (b.kind === 'shop' && out > .5 && r() < .5 && !h.front.tidy) put('stall', Math.min(...[b.low + .4, b.base]), { wide: Math.min(2.2, wide - 1.6), out }); }
  }
  // what people leave before their homes, close to the wall: a grille on the window, a pipe, a pot, crates, a gas bottle
  const live = dice(h.seed + 63);
  for (const b of h.bays) {
    if (b.kind !== 'home' && b.kind !== 'blank') continue; const mid = (b.x0 + b.x1) / 2, wide = b.x1 - b.x0, foot = Math.min(b.low + .4, b.base), put = (part: PartName, x: number, y: number, z: number, o: Partial<Ask> = {}): void => { hung.push({ part, at: from(h, x, y, z), turn: h.turn, ask: { seed: b.seed + Math.round(x * 10), ...o } }); };
    /* (none over steps: whoever climbs them would have his head in it) */ if (b.kind === 'home' && live() < .4 && b.base - b.low < .75) put('cage', mid, b.base + 1.1, 0, { wide: 1.5, high: 1.3, out });
    if (live() < .68 && wide > 1.2) put('pipes', b.x1 - .2, b.base + .05, 0, { high: h.ground - b.base - .3, out });
    // (it stands clear of the doors to its left and right)
    const free = !h.front.tidy && !h.bays.some((c) => c.door && Math.min(Math.abs(c.x0 - b.x1), Math.abs(c.x1 - b.x0)) < .05), x = b.x0 + wide * (live() < .5 ? .2 : .72); if (free && wide > 1.8 && out > .58 && live() < .8) { if (live() < .28) hung.push({ part: 'shrine', at: from(h, x, foot + .06, .02), turn: h.turn, ask: { seed: b.seed } }); else put(pick(live, ['pot', 'pot', 'crates', 'basket', 'gas']), x, foot, .3); }
  }
  // somebody's own sign on an iron arm, and a small one beside a door or on a wall where nobody sells anything
  const own = dice(h.seed + 41), arm = own() < .42 && h.over / 2 > 1.1; if (arm) { const q = pick(own, HUNG_OUT), tall = CUT[q.name].size[1], b = h.bays[Math.floor(own() * h.bays.length)]!; if (h.ground - b.base > tall + HEAD - .2 || h.floors) hung.push({ part: 'painted', at: from(h, own() < .5 ? .5 : h.wide - .5, Math.max(...h.bays.map((c) => c.base)) + HEAD + .3 + tall / 2, 0), turn: h.turn, ask: { seed: h.seed }, sign: q.name, out: true, shape: q.shape, tilt: crooked(h.seed) }); }
  for (const b of h.bays) { const x = b.door ? b.door.at + b.door.wide / 2 + .32 : b.x0 + .4; if (b.door?.through || b.kind === 'shop' || b.kind === 'shut' || b.x1 - b.x0 < 1 || x > h.wide - .25 || own() > .45) continue; hung.push({ part: 'painted', at: from(h, x, b.base + 1.62, 0), turn: h.turn, ask: { seed: b.seed }, sign: pick(own, BY_DOORS), tilt: crooked(b.seed) }); }
  // one great character on a bracket for every second house: above all heads, and never farther out than the middle of the way
  if (r() < .5 && h.floors > 0) { if (h.seed % 3 === 0 && h.over / 2 > 1.5) { hung.push({ part: 'painted', at: from(h, h.wide * (.25 + r() * .5), h.ground + 1.1, 0), turn: h.turn, ask: { seed: h.seed }, sign: pick(r, TUBES), out: true }); return; } const [word, colour, edge] = pick(r, NEONS), size = 1.2 + r() * .5, x = h.wide * (.2 + r() * .6); if (!isPlain(h, x, 1)) hung.push({ part: 'neon', at: from(h, x, h.ground + .35, 0), turn: h.turn, ask: { seed: h.seed, high: size, out: Math.min(1.3, h.over / 2) }, word, colour, edge }); }
}

/** does something so wide (half, m) at `x` of this house reach into the stretch its front keeps plain? */
function isPlain(h: House, x: number, half: number): boolean { const { plain, left } = h.front, along = Math.hypot(h.at[0] - left[0], h.at[2] - left[1]) + x; return !!plain && along + half > plain[0] && along - half < plain[1]; }
/** nobody hangs a sign quite straight: 1 to 3 degrees, and neighbours to different sides */
const crooked = (seed: number): number => (Math.floor(seed / 7) % 2 ? 1 : -1) * (1 + (seed % 5) / 2.5);
/** What carries a painted sign, and the sign itself, once or back to back */
function paintedSign(s: Shape, q: Hung, prints: StreetPrint[]): void {
  const cut = CUT[q.sign!], [w, h] = cut.size, seen = (x: number, y: number, z: number, turn: number, tilt: number): void => { prints.push({ name: q.sign!, at: new THREE.Matrix4().makeRotationY((q.turn + turn) * Math.PI / 180).multiply(new THREE.Matrix4().makeRotationZ(tilt * Math.PI / 180)).setPosition(q.at[0] + Math.cos(q.turn * Math.PI / 180) * x + Math.sin(q.turn * Math.PI / 180) * z, q.at[1] + y, q.at[2] - Math.sin(q.turn * Math.PI / 180) * x + Math.cos(q.turn * Math.PI / 180) * z) }); }, tilt = q.tilt ?? 0, wood: Paint = { scan: 'wood-dark', tint: [.7, .6, .5], grime: .8 };
  const lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), tilt * Math.PI / 180);
  if (!q.out) {
    if (w > 1) { s.at(q.at, q.turn, () => { s.at([0, 0, 0], 0, () => s.box([-w / 2 + .015, -h / 2 + .015, .03], [w / 2 - .015, h / 2 - .015, .085], wood, { skip: 'z' }), lean); for (const a of q.ask.open ? [-1, 1] : []) { const x = a * w * .28, y = h / 2 + .1; s.tube([[x, y, 0], [x, y + .2, .08], [x, y + .2, .42], [x, y + .1, .5]], .012, IRON, 5); s.tube([[x, y, .5], [x, y + .11, .5]], .085, { scan: 'metal-green', tint: [.8, .9, .85], grime: .7 }, 8, true); s.lamp({ at: [x, y - .06, .5], colour: WARM, power: 9, reach: 3.5, kind: 'sign' }); } }); seen(0, 0, .092, 0, tilt); }
    else seen(0, 0, .014, 0, tilt); return;
  }
  // out over the street: it hangs from an arm, across the way, so that people who come along read it
  const o = .28 + w / 2, over = h / 2 + .1; s.at(q.at, q.turn, () => {
    s.tube([[0, over, 0], [0, over, o + w / 2 + .06]], .02, IRON, 6); s.tube([[0, over - .32, 0], [0, over, .36]], .012, IRON, 5); for (const a of [-1, 1]) s.tube([[0, over, o + a * w * .3], [0, h / 2 - .02, o + a * w * .3]], .006, IRON, 4);
    if (!q.shape) s.at([0, 0, o], 90, () => s.box([-w / 2 + .012, -h / 2 + .012, -.03], [w / 2 - .012, h / 2 - .012, .03], wood), lean);
    const light = 'light' in cut ? cut.light : null; if (light) for (const a of [-1, 1]) s.lamp({ at: [a * .5, 0, o], colour: light, power: 16, reach: 6, kind: 'sign' });
  });
  const z = q.shape ? .006 : .036; seen(z, 0, o, 90, tilt); seen(-z, 0, o, -90, -tilt);
}

const windowIn = (s: Shape, o: Opening): void => {
  // The street's outer skin can sit just 30 mm off a solid wall.
  // A deep reveal buries the glass in the house. Leave 18 mm of air
  // at the back and let the steel sections project over the sill.
  const trim: Paint = { scan: 'metal-flaking', tint: o.frame, wet: .8, grime: .7 }, z = o.z || -.022;
  s.pane({ at: [o.x, o.y, z + .01], wide: o.w, tall: o.h, room: o.room, lit: o.lit, colour: o.colour, who: o.who });
  // Two slopes of pressed steel meet on a raised seam. Mitred corners
  // shut out the light without end caps buried in the adjoining jamb.
  const lip = (out: number, depth: number): V3[] => {
    const x = o.x-out, y = o.y-out, X = o.x+o.w+out, Y = o.y+o.h+out;
    return [[x,y,z+depth],[X,y,z+depth],[X,Y,z+depth],[x,Y,z+depth]];
  };
  const wall = lip(.048,.003), ridge = lip(.024,.061), glass = lip(-.018,.009);
  for (let i = 0; i < 4; i++) {
    const j = (i+1)%4;
    s.quad(wall[i],wall[j],ridge[j],ridge[i],trim);
    s.quad(ridge[i],ridge[j],glass[j],glass[i],trim);
  }
  if (o.grille) {
    const bars = Math.ceil(o.w / .145), y = o.y + Math.min(o.h * .72, .96);
    for (let i = 1; i < bars; i++) {
      const x = o.x + o.w * i / bars;
      s.tube([[x, o.y, .055], [x, o.y + o.h, .055]], .009, IRON, 5);
    }
    for (const rail of [o.y + .12, y]) {
      s.box([o.x - .065, rail - .019, -.005], [o.x + o.w + .065, rail + .019, .069], trim);
      for (const x of [o.x - .036, o.x + o.w + .036])
        s.tube([[x, rail, .069], [x, rail, .077]], .011, IRON, 6, true);
    }
  }
  const m = o.x + o.w * .5; s.box([m - .03, o.y, z + .01], [m + .03, o.y + o.h, z + .06], trim, { skip: 'yYz' }); s.box([o.x, o.y + o.h * .66, z + .01], [o.x + o.w, o.y + o.h * .66 + .05, z + .055], trim, { skip: 'xXz' });
};
/** how far behind its front a shop reaches back (m) */ const SHOP = 1.6;
/** does this place lie in that house, and how far behind its front? */
const within = (h: House, x: number, z: number): number | null => { const t = h.turn * Math.PI / 180, dx = x - h.at[0], dz = z - h.at[2], a = Math.cos(t) * dx - Math.sin(t) * dz, b = Math.sin(t) * dx + Math.cos(t) * dz; return a > 0 && a < h.wide && b < 0 && b > -h.deep ? -b : null; };
/** so far within the solid house its walls lie (m): where the city has drawn that wall already, the city's is the one that is seen, and the two don't flicker */ const IN = .03;
/** Under a house whose ground storey is open (Front.open), m: how thick the wall behind its shops is, how thick its posts are and how far apart at most, and how far its floor hangs below the first storey */
const BACK = .2, POST = .5, APART = 6, HANGS = .8;
/** where one walks through between its shops (Front.open, 'through'), m wide */ const WAYS = 2.2;
/** is it open air there, `ox`, `oz` out of this house's wall, and does no other front look out where the wall is? */
type Bare = (x: number, z: number, ox: number, oz: number) => boolean;
const bareOf = (h: House, all: readonly House[]): Bare => {
  const mine = all.indexOf(h), others = all.filter((o) => o !== h && Math.abs(o.ground - h.ground) < 2);
  return (x, z, ox, oz) => { const [ax, , az] = from(h, x + ox * .12, 0, z + oz * .12), [ix, , iz] = from(h, x - ox * .3, 0, z - oz * .3); return others.every((o) => { if (within(o, ax, az) !== null) return false; const deep = within(o, ix, iz); return deep === null || (deep > SHOP && all.indexOf(o) > mine); }); };
};
/** Where the posts of an open house stand: at its corners, and between them so that none is more than 6 m from the next. In a row of houses, even one that is a step out of line, each has only the one on its left */
function postsOf(h: House, all: readonly House[]): (readonly [x: number, z: number])[] {
  const bare = bareOf(h, all), W = h.wide, D = h.deep, e = POST / 2 + .05, between = (a: number, b: number): number[] => { const n = Math.ceil(Math.abs(b - a) / APART); return Array.from({ length: Math.max(0, n - 1) }, (_, i) => a + (b - a) * (i + 1) / n); };
  const left = (z: number): boolean => bare(0, z, -1, 0), right = (z: number): boolean => bare(W, z, 1, 0), back = (x: number): boolean => bare(x, -D, 0, -1), rows = between(-D, -SHOP - BACK);
  // (a post at the corner of two fronts is the second one's)
  const [cx, cz] = h.front.right, corner = all.some((o) => o.front !== h.front && o.front.open === 'through' && Math.hypot(o.front.left[0] - cx, o.front.left[1] - cz) < 1), mine = all.indexOf(h), first = all[mine - 1]?.front !== h.front, last = all[mine + 1]?.front !== h.front, front = h.bays.flatMap((b) => (b.kind !== 'free' ? [] : [...(b.x0 < .01 && first ? [e] : []), ...between(b.x0, b.x1), ...(b.x1 > W - .01 && last && !corner ? [W - e] : [])]));
  return [...front.map((x) => [x, -e] as const), ...(back(e) || left(e - D) ? [[e, e - D] as const] : []), ...(right(e - D) && bare(W + .6, e - D, 1, 0) ? [[W - e, e - D] as const] : []), ...between(0, W).filter(back).map((x) => [x, e - D] as const), ...rows.filter(left).map((z) => [e, z] as const), ...rows.filter(right).map((z) => [W - e, z] as const)];
}
/** what stands under a house that is open at its front too, from x to x: its shops, and what is behind a door of it. And how thick the shops' side walls are */
const SIDE = .15, stalls = (h: House): (readonly [number, number])[] => h.bays.filter((b) => b.kind !== 'free').map((b) => [b.x0, b.x1] as const);
/** What is solid under an open house: the wall behind its shops (a front of homes is one with it), and its posts */
function under(h: House, all: readonly House[]): Turned[] {
  const top = h.ground - HANGS, shops = (h.front.ground ?? 'shops') === 'shops', through = h.front.open === 'through'; return [...(through ? stalls(h).flatMap(([a, b]) => !shops ? [boxOf(h, a, b, h.low, top, -SHOP - BACK, -.1)] : [boxOf(h, a, b, h.low, top, -SHOP - BACK, -SHOP), boxOf(h, a, a + SIDE, h.low, top, -SHOP, 0), boxOf(h, b - SIDE, b, h.low, top, -SHOP, 0)]) : [boxOf(h, 0, h.wide, h.low, top, -SHOP - BACK, shops ? -SHOP : -.1)]), ...postsOf(h, all).map(([x, z]) => boxOf(h, x - POST / 2, x + POST / 2, h.low, top, z - POST / 2, z + POST / 2))];
}
/** The same for a whole street, where the houses' own bodies are the city's */
export const arcades = (plan: StreetPlan): Turned[] => { const all = plan.fronts.filter((f) => (f.kind ?? 'house') === 'house').flatMap((f) => houses(plan, f)); return all.filter((h) => h.front.open).flatMap((h) => under(h, all)); };
/** The back or the side of a house, where nobody sells anything: barred windows, a shutter, a back door, bills, and a lamp if it is long. In its own metres: along x from 0, and +z is outside */
function backWall(s: Shape, long: number, low: number, base: number, top: number, paint: Paint, seed: number, /** with a lamp on it */ lit = true): void {
  const r = dice(seed), n = Math.max(1, Math.round(long / 2.7)), w = long / n, first = Math.floor(r() * 4), kinds = Array.from({ length: n }, (_, i) => (w < 1.3 ? 'blank' as const : (['window', 'door', 'window', 'shutter'] as const)[(first + i) % 4]!));
  const holes = kinds.map((k, i): Hole | null => { const m = (i + .5) * w, half = k === 'door' ? .5 : k === 'window' ? Math.min(.62, w * .3) : Math.min(1.05, w * .4); return k === 'blank' ? null : k === 'window' ? [m - half, base + 1.1, m + half, base + 2.2] : [m - half, base, m + half, base + 2.25]; });
  wallWith(s, [0, low, long, top], holes.filter((q) => q !== null), paint, .16);
  for (const [i, q] of holes.entries()) {
    if (q) { const [x0, y0, x1, y1] = q, leaf: Paint = { scan: 'metal-flaking', tint: pick(r, FRAMES), wet: .7, grime: .85 };
      if (kinds[i] === 'window') { windowIn(s, { x: x0, y: y0, w: x1 - x0, h: y1 - y0, z: 0, lit: r() < .55 ? homeLit(r()) : 0, room: Math.floor(r() * 8), colour: pick(r, HOME_LIGHT), frame: pick(r, FRAMES) }); for (let k = 1; k < 5; k++) s.tube([[x0 + (x1 - x0) * k / 5, y0, .02], [x0 + (x1 - x0) * k / 5, y1, .02]], .012, IRON, 4); s.box([x0 - .07, y0 - .08, 0], [x1 + .07, y0, .1], SLAB, { skip: 'z' }); }
      else { s.box([x0, y0, -.15], [x1, y1, -.09], leaf, { skip: 'z' }); if (kinds[i] === 'door') { s.box([x0 + .12, y0 + .2, -.09], [x1 - .12, y0 + .95, -.07], leaf, { skip: 'z' }); s.box([x0 + .12, y0 + 1.1, -.09], [x1 - .12, y1 - .2, -.07], leaf, { skip: 'z' }); s.box([x1 - .13, y0 + .98, -.09], [x1 - .07, y0 + 1.1, -.03], IRON, { skip: 'z' }); } else for (let y = y0 + .14; y < y1; y += .19) s.box([x0, y, -.09], [x1, y + .05, -.06], leaf, { skip: 'xz' }); } }
    if (r() < .5 || !q) s.bill(Math.floor(r() * 12), [Math.min(long - .25, Math.max(.25, i * w + .2)), base + 1.35 + r() * .4, .008], .32 + r() * .08);
  }
  if (lit && long > 3.2) { const x = Math.floor(n / 2) * w, y = base + 2.52; s.tube([[x, y + .12, 0], [x, y + .2, .3], [x, y + .05, .48]], .014, IRON, 5); s.tube([[x, y - .06, .48], [x, y + .06, .48]], .11, { scan: 'metal-green', tint: [.8, .9, .85], grime: .7 }, 8, true); s.tube([[x, y - .1, .48], [x, y - .05, .48]], .05, { scan: 'plain', tint: [1, .72, .4], glow: .8 }, 6, true); s.lamp({ at: [x, y - .25, .55], colour: WARM, power: 16, reach: 6.5, kind: 'lamp' }); }
}
/** The ground floor of a corner house behind its shops: its sides and its back. Where it is solid it has a wall there, and where it is open posts, a ceiling, and the back wall of its shops. Left out
 *  where another front of the same house looks out, where a neighbour stands against it, and where one of the two would draw the same wall once more */
function groundFloor(s: Shape, h: House, u: Upper, all: readonly House[]): void {
  const bare = bareOf(h, all), D = h.deep, W = h.wide, { open } = h.front, y = h.ground - HANGS, base = h.low + .44, Z = open ? -SHOP - BACK : -SHOP;
  for (const [x0, z0, x1, z1, ox, oz] of [[0, -D, 0, Z, -1, 0], [W, Z, W, -D, 1, 0], [W, -D, 0, -D, 0, -1]] as const) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / .25)), at = (k: number): readonly [number, number] => [x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]; let since = -1;
    for (let k = 0; k <= n; k++) {
      const free = k < n && bare(...at(k + .5), ox, oz); if (free && since < 0) since = k; if (free || since < 0) continue; const [ax, az] = at(since), [bx, bz] = at(k), long = Math.hypot(bx - ax, bz - az), seed = h.seed + 83 + since * 7 + (ox + 2 * oz) * 31; since = -1;
      s.at([ax - ox * IN, 0, az - oz * IN], Math.atan2(ox, oz) * 180 / Math.PI, () => { if (open) s.quad([0, y, 0], [long, y, 0], [long, h.ground, 0], [0, h.ground, 0], u.lower); else backWall(s, long, h.low, base, h.ground, u.lower, seed, !h.front.dark); });
    }
  }
  if (!open) return; const stone: Paint = { ...SLAB, tint: [.85, .84, .82] }; const through = open === 'through', pale: Paint = through ? { ...stone, tint: [1.5, 1.42, 1.28] } : stone, under = y - all.indexOf(h) * .004;
  // (two fronts of one house each have a ceiling: a few millimetres apart, or they flicker)
  s.quad([0, under, -D], [W, under, -D], [W, under, through ? 0 : Z], [0, under, through ? 0 : Z], pale);
  for (const [a, b] of through ? stalls(h) : [[0, W] as const]) { s.box([a, h.low, Z], [b, y, -SHOP], u.lower, { skip: 'yYzZ' }); s.at([b, 0, Z], 180, () => { backWall(s, b - a, h.low, base, y, u.lower, h.seed + 89); }); if (through) for (const x of [a, b - SIDE]) s.box([x, h.low, -SHOP], [x + SIDE, y, -.02], u.lower, { skip: 'yYz' }); }
  if (through) { for (const b of h.bays) if (b.kind === 'free') s.box([b.x0, y, -.3], [b.x1, h.ground, 0], u.lower, { skip: 'Y' }); const x = W / 2, z = (Z - D) / 2; s.tube([[x, y, z], [x, y - .3, z]], .014, IRON, 5); s.tube([[x, y - .42, z], [x, y - .3, z]], .2, { scan: 'metal-green', tint: [.8, .9, .85], grime: .7 }, 10, true); s.tube([[x, y - .47, z], [x, y - .42, z]], .1, { scan: 'plain', tint: [1, .8, .5], glow: .9 }, 8, true); s.lamp({ at: [x, y - .6, z], colour: WARM, power: 26, reach: 10, kind: 'lamp' }); }
  for (const [x, z] of postsOf(h, all)) { const p = POST / 2; s.box([x - p, h.low, z - p], [x + p, y, z + p], stone, { bevel: .03, skip: 'yY' }); s.box([x - p - .05, h.low, z - p - .05], [x + p + .05, base + .22, z + p + .05], SLAB, { bevel: .02, skip: 'y' }); s.box([x - p - .06, y - .18, z - p - .06], [x + p + .06, y, z + p + .06], stone, { skip: 'Y' }); }
}
function drawHouse(s: Shape, h: House, u: Upper, all: readonly House[] = [h], rooms?: Turned[]): Roof {
  const roof: Roof = { front: h.front.id, at: [h.at[0], h.top, h.at[2]], turn: h.turn, wide: h.wide, deep: h.deep, y: h.top, edge: .45, shed: null }, r = dice(h.seed + 21), W = h.wide, roofed = (x0: number, x1: number, y: number, z: number): void => {
    s.box([x0 - .1, y, 0], [x1 + .1, y + .06, z + .22], TIN, { skip: 'z' });
    rooms?.push(boxOf(h, x0 - .1, x1 + .1, y, y + .06, 0, z + .22));
  };
  s.at(h.at, h.turn, () => {
    // the body: sides, back and roof. What stands higher than its neighbour shows them
    s.box([0, h.front.corner ? h.ground : h.low, -h.deep], [W, h.top, 0], u.paint, { skip: (h.front.doors.some((q) => q.through) ? 'yzZ' : 'yZ') + (h.front.lid === false ? 'Y' : '') + (h.front.sides === false ? 'xX' : '') });
    if (h.front.corner) groundFloor(s, h, u, all);
    for (const b of h.bays) {
      if (b.kind === 'free') continue;
      const mid = (b.x0 + b.x1) / 2, wide = b.x1 - b.x0, hole: Hole | null = b.door ? [b.door.at - b.door.wide / 2, b.door.y, b.door.at + b.door.wide / 2, b.door.y + b.door.high] : b.kind === 'shop' || b.kind === 'shut' ? [mid - wide / 2 + .25, b.base, mid + wide / 2 - .25, b.base + 2.6] : b.kind === 'home' ? [mid - .75, b.base + 1.1, mid + .75, b.base + 2.4] : null;
      wallWith(s, [b.x0, b.low, b.x1, h.ground], hole ? [hole] : [], u.lower, .3);
      if (b.kind === 'home' && hole) windowIn(s, { x: hole[0], y: hole[1], w: 1.5, h: 1.3, z: 0, lit: r() < .75 ? homeLit(.6) : 0, room: Math.floor(r() * 8), colour: pick(r, HOME_LIGHT), frame: pick(r, FRAMES), ...(r() < .25 ? { who: .2 + r() * .6 } : {}) });
      // bills beside the window, one half over another
      if (b.kind === 'home' && wide > 2.3 && r() < .75) for (let i = 0, n = 1 + Math.floor(r() * 3), x = mid - .75 - Math.min(.45, (wide / 2 - .75) / 2); i < n; i++) s.bill(Math.floor(r() * 12), [x + (r() - .5) * .3, b.base + 1.15 + i * .34 + r() * .1, .008 + i * .002], .32 + r() * .08);
      if (b.kind === 'blank' && wide > .6) for (let i = 0; i < 2 + r() * 3; i++) s.bill(Math.floor(r() * 12), [mid + (r() - .5) * (wide - .5), b.base + 1.2 + r() * .8, .008 + i * .002], .34 + r() * .1);
      // on a slope the shop's floor is level and the street is not: a step makes up for it
      if ((b.kind === 'shop' || b.kind === 'shut') && b.base - b.low - .4 > .1 && h.room > .12) s.box([hole![0] - .1, b.low, 0], [hole![2] + .1, b.base - .02, Math.min(.34, h.room - .02)], SLAB, { bevel: .02, skip: 'yz' });
    }
    s.box([0, h.ground - .12, 0], [W, h.ground + .1, .2], SLAB, { skip: 'z' });
    for (const f of u.storeys) {
      wallWith(s, [0, f.y, W, f.y + f.tall], f.holes.map((q): Hole => [q.x, q.y, q.x + q.w, q.y + q.h]), u.paint, 0);
      for (const q of f.holes) { windowIn(s, q); s.box([q.x - .08, q.y - .09, 0], [q.x + q.w + .08, q.y, .11], SLAB, { skip: 'z' }); }
      for (const q of f.rooms) {
        rooms?.push(boxOf(h, q.x0, q.x1, q.y0, q.y1, 0, q.out));
        s.box([q.x0, q.y0, 0], [q.x1, q.y1, q.out], q.paint, { skip: 'z' }); roofed(q.x0, q.x1, q.y1, q.out); for (const o of q.holes) windowIn(s, o); }
    }
    // pipes and wires from the roof to the shops, and the edge of the roof
    for (let i = 0, n = 1 + Math.floor(r() * 2.5); i < n; i++) { const x = r() < .5 ? .14 + i * .15 : W - .14 - i * .15; s.tube([[x, h.ground + .1, .08], [x, h.top - r() * 1.5, .08]], .035 + r() * .035, IRON, 5); }
    for (let i = 0; i < 3; i++) { const sag = .06 + r() * .16; s.tube(Array.from({ length: 5 }, (_, j): V3 => [W * j / 4, h.ground - .22 - i * .06 - Math.sin(j / 4 * Math.PI) * sag, .05 + i * .015]), .012, { scan: 'plain', tint: [.025, .025, .028] }, 3); }
    roof.edge = .45 + r() * .5; s.box([-.02, h.top, -.22], [W + .02, h.top + roof.edge, .06], u.paint, { skip: 'y' }); if (r() < .5 && !h.front.corner && !h.front.walked) { const x = r() * W * .4, scan = pick(r, ['metal-sheet', 'roof-tin', 'concrete-dark']); /* (4 m behind the front ends on the far side of a shallow house, over the way there) */ if (h.deep >= 4) { roof.shed = [x, x + W * .45, 2.2]; s.box([x, h.top, -4], [x + W * .45, h.top + 2.2, -1.2], { scan, tint: [.9, .9, .9], wet: .9, grime: .8 }, { skip: 'y' }); } }
    for (const b of h.bays) if (b.kind === 'shop') s.lamp({ at: [(b.x0 + b.x1) / 2, b.base + 2.45, 1.15], colour: b.seed % 5 === 0 ? PINK : WARM, power: 32, reach: 8, kind: 'room' });
    // where nothing is open, somebody has hung a lamp: no stretch of a street is black from end to end
    for (const b of h.bays) if (b.kind !== 'shop' && b.kind !== 'door' && b.kind !== 'free' && b.x1 - b.x0 > 1.6) { const x = (b.x0 + b.x1) / 2, y = b.base + 2.82; s.tube([[x, y + .12, 0], [x, y + .2, .3], [x, y + .05, .48]], .014, IRON, 5); s.tube([[x, y - .06, .48], [x, y + .06, .48]], .11, { scan: 'metal-green', tint: [.8, .9, .85], grime: .7 }, 8, true); s.tube([[x, y - .1, .48], [x, y - .05, .48]], .05, { scan: 'plain', tint: [1, .72, .4], glow: .8 }, 6, true); s.lamp({ at: [x, y - .25, .55], colour: b.seed % 4 === 0 ? [.75, .95, 1] : WARM, power: 20, reach: 7, kind: 'lamp' }); }
  });
  return roof;
}
/** The upper floors of a street's house on any wall, for a tower that rises over a street: windows with rooms, curtains and people, balconies, cages, washing,
 *  coolers, rooms hung out, pipes and the roof's edge. `left` and `right` as somebody sees them who stands before the wall; `from` and `top` are heights.
 *  `reach`: how far it may stand out over the way, 1.25 m at most. Long walls are cut into houses 5 to 8.5 m wide. Says what stands in the way of light. */
export function facade(b: Block, o: { left: readonly [number, number]; right: readonly [number, number]; from: number; top: number; seed: number; reach?: number; /** somebody walks on its roof: neither tank, aerial nor shed up there */ bare?: boolean; /** from there to there (heights) nothing is hung on it: a gallery runs along it */ clear?: readonly [number, number]; /** volumes and lids of the projecting rooms, where a runner can reach them */ rooms?: Turned[] }): Turned[] {
  const front: Front = { id: `facade ${o.seed}`, left: o.left, right: o.right, foot: [o.from, o.from], top: o.top, deep: 2.6, doors: [], ...(o.bare && { walked: true as const }) }, long = longOf(front), n = Math.max(1, Math.round(long / 6.8)), t = turnOf(front) * Math.PI / 180, out: Turned[] = [];
  for (let i = 0; i < n; i++) {
    const seed = o.seed * 97 + i * 101, d = dice(seed), x = long * i / n, top = i ? o.top - d() * Math.min(1.4, (o.top - o.from) * .15) : o.top, floors = Math.max(1, Math.round((top - o.from) / (2.75 + d() * .4))), h: House = { front, at: [o.left[0] + Math.cos(t) * x, 0, o.left[1] - Math.sin(t) * x], turn: turnOf(front), wide: long / n, low: o.from, ground: o.from, top, deep: 2.6, storey: (top - o.from) / floors, floors, bays: [], room: 9, over: 2 * ((o.reach ?? 1.25) + 1), seed }, hung: Hung[] = [], u = upper(h, hung); if (o.bare && ['cistern', 'aerial'].includes(hung.at(-1)?.part ?? '')) hung.pop();
    drawHouse(b.walls, h, u, undefined, o.rooms); for (const q of hung) if (!o.clear || q.at[1] < o.clear[0] || q.at[1] > o.clear[1]) b.hang(q.part as PartName, q.at, q.turn, q.ask); out.push(solidsOf(h, u)[1]!);
  }
  return out;
}
const boxOf = (h: House, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Turned => { const [x, y, z] = from(h, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), half = h.turn * Math.PI / 360; return { x, y, z, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) } }; };
function solidsOf(h: House, u: Upper, all: readonly House[] = [h]): Turned[] {
  const box = (...at: [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number]): Turned => boxOf(h, ...at);
  // (a shop stands back behind its front, so that its light gets out)
  const low = h.front.open ? under(h, all) : h.deep > 1.7 ? [box(0, h.wide, h.low, h.ground - HANGS, -h.deep, -SHOP)] : h.bays.filter((b) => !b.door && b.kind !== 'shop').map((b) => box(b.x0, b.x1, h.low, h.ground - .8, -h.deep, -.1)); return [...low, box(0, h.wide, h.ground - .8, h.top, -h.deep, 0), ...h.bays.filter((b) => b.kind === 'shop').map((b) => box(b.x0, b.x1, b.base + 2.75, b.base + 2.95, 0, .9)), ...u.storeys.flatMap((f) => f.rooms.filter((q) => q.out > .6).map((q) => box(q.x0, q.x1, q.y0, q.y1, 0, q.out)))];
}

/** Across the way at one of its points: the direction that halves the bend, as long as it must be there for a strip of even width. */
function across(way: readonly WayPoint[], i: number): readonly [number, number] {
  const dir = (a: WayPoint, b: WayPoint): [number, number] => { const x = b.at[0] - a.at[0], z = b.at[2] - a.at[2], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }, p = way[i]!, a = i ? dir(way[i - 1]!, p) : dir(p, way[i + 1]!), b = i + 1 < way.length ? dir(p, way[i + 1]!) : a, m = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...m) || 1, x = -m[1]! / l, z = m[0]! / l, k = Math.max(.35, x * -a[1] + z * a[0]);
  return [x / k, z / k];
}
/** Does the way pass over itself, as a stair does that winds up a tower? Then its paving is no wider than it must be, and it is seen from below. */
const winds = new WeakMap<StreetPlan, boolean>();
export function winding(plan: StreetPlan): boolean {
  const had = winds.get(plan); if (had !== undefined) return had; const at: V3[] = [];
  plan.way.forEach((a, i) => { const b = plan.way[i + 1]; if (!b) return; const n = Math.max(1, Math.ceil(Math.hypot(b.at[0] - a.at[0], b.at[2] - a.at[2]) / 2)); for (let k = 0; k <= n; k++) at.push([a.at[0] + (b.at[0] - a.at[0]) * k / n, a.at[1] + (b.at[1] - a.at[1]) * k / n, a.at[2] + (b.at[2] - a.at[2]) * k / n]); });
  const out = at.some((p, i) => at.some((q, j) => j > i && Math.abs(q[1] - p[1]) > 2.4 && Math.hypot(q[0] - p[0], q[2] - p[2]) < 5)); winds.set(plan, out); return out;
}
/** How far the paving goes at one point of the way, to one side: PAVED behind the free way, or up to the rail that stands there. */
function paved(plan: StreetPlan, p: V3, n: readonly [number, number], half: number, side: number): number {
  let best = half + (winding(plan) ? .35 : PAVED); const dx = n[0] * side, dz = n[1] * side;
  for (const f of plan.fronts) { if (f.kind !== 'rail') continue; const ex = f.right[0] - f.left[0], ez = f.right[1] - f.left[1], d = dx * ez - dz * ex; if (Math.abs(d) < 1e-6) continue; const wx = f.left[0] - p[0], wz = f.left[1] - p[2], t = (wx * ez - wz * ex) / d, u = (wx * dz - wz * dx) / d; if (t > 0 && t < best && u > -.02 && u < 1.02) best = t; }
  return best;
}
/** Cuts a strip where the rails beside it stand nearer or farther all at once: paving that ran straight on from end to end stuck out past them in a point. */
function finer(plan: StreetPlan, q: Strip): Strip[] {
  const long = q.to - q.from; if (q.a.steps || long < .24) return [q]; const { a, b } = q, mix = (x: number, y: number, t: number): number => x + (y - x) * t;
  const point = (t: number): WayPoint => ({ ...a, at: [mix(a.at[0], b.at[0], t), mix(a.at[1], b.at[1], t), mix(a.at[2], b.at[2], t)], free: mix(a.free, b.free, t) }), n = (t: number): readonly [number, number] => [mix(q.na[0], q.nb[0], t), mix(q.na[1], q.nb[1], t)], out = (t: number): readonly [number, number] => { const p = point(t); return [paved(plan, p.at, n(t), p.free / 2, -1), paved(plan, p.at, n(t), p.free / 2, 1)]; };
  if (![.25, .5, .75].some((t) => { const o = out(t); return ([0, 1] as const).some((e) => Math.abs(o[e] - mix(q.out[0][e], q.out[1][e], t)) > .08); })) return [q];
  const m = out(.5), p = point(.5), half = mix(q.from, q.to, .5); return [...finer(plan, { ...q, b: p, nb: n(.5), to: half, out: [q.out[0], m] }), ...finer(plan, { ...q, a: p, na: n(.5), from: half, out: [m, q.out[1]] })];
}
/** How far it is from a point of the way straight on to a wall, 0 if there is none within `best` metres that is as high as `tall`. */
function toWall(plan: StreetPlan, end: V3, dx: number, dz: number, best: number, tall = -Infinity): number {
  let hit = 0;
  for (const f of plan.fronts) { if (f.kind === 'rail' || f.top < tall) continue; const ex = f.right[0] - f.left[0], ez = f.right[1] - f.left[1], d = dx * ez - dz * ex; if (Math.abs(d) < Math.hypot(ex, ez) * .5) continue; const wx = f.left[0] - end[0], wz = f.left[1] - end[2], t = (wx * ez - wz * ex) / d, u = (wx * dz - wz * dx) / d; if (t > .02 && t < best && u > 0 && u < 1) best = hit = t; }
  return hit;
}
/** How much higher the way gets within the lens's reach: a wire hung by the stair under it went across the picture of whoever stood on the landing, as a black bar. */
function above(plan: StreetPlan, p: V3): number {
  let top = p[1]; for (let i = 1; i < plan.way.length; i++) for (let k = 0; k <= 8; k++) { const a = plan.way[i - 1]!.at, b = plan.way[i]!.at, at = (j: 0 | 1 | 2): number => a[j] + (b[j] - a[j]) * k / 8; if (Math.hypot(at(0) - p[0], at(2) - p[2]) < 6 && at(1) - p[1] < 4) top = Math.max(top, at(1)); } return top - p[1];
}
/** A lamp on a wire from wall to wall, every 9 m or so where the way has walls on both sides: without it a wide stair is black in its middle. */
function wires(plan: StreetPlan, q: Strip, hung: Hung[]): void {
  const long = q.to - q.from; if (q.a.over !== undefined || !long) return; const EVERY = 9, r = dice(plan.seed + Math.round(q.from * 13));
  for (let k = Math.ceil((q.from - 4.5) / EVERY); k * EVERY + 4.5 < q.to; k++) {
    const t = (k * EVERY + 4.5 - q.from) / long, mix = (a: number, b: number): number => a + (b - a) * t, p: V3 = [mix(q.a.at[0], q.b.at[0]), mix(q.a.at[1], q.b.at[1]), mix(q.a.at[2], q.b.at[2])], n = [mix(q.na[0], q.nb[0]), mix(q.na[1], q.nb[1])], l = Math.hypot(n[0]!, n[1]!) || 1, x = n[0]! / l, z = n[1]! / l, low = 4.6 + r() * .5, walls = (h: number): readonly [number, number] => [toWall(plan, p, x, z, 9, p[1] + h + .3), toWall(plan, p, -x, -z, 9, p[1] + h + .3)], over = low + above(plan, p), up = walls(over), high = up[0] && up[1] ? over : low, [a, b] = walls(high);
    if (a && b && !(plan.sky && p[1] + high > plan.sky(p[0], p[2]))) hung.push({ part: 'wire', at: [p[0] - x * b, p[1] + high, p[2] - z * b], turn: Math.atan2(-z, x) * 180 / Math.PI, ask: { seed: Math.round(r() * 1e4), wide: a + b, out: b + (r() - .5) * 1.6, open: r() < .25 } });
  }
}
/** wire, enamel shade and bulb: along x from the wall it starts on */
export function drawWire(s: Shape, q: { ask: { wide?: number; out?: number; open?: boolean } }): void {
  const W = q.ask.wide!, X = q.ask.out!, cold = !!q.ask.open, y = (x: number): number => -.32 * Math.sin(x / W * Math.PI), h = y(X), [tint, light]: readonly [RGB, RGB] = cold ? [[.8, .95, 1], [.72, .9, 1]] : [[1, .74, .42], WARM];
  s.tube(Array.from({ length: 9 }, (_, i): V3 => [W * i / 8, y(W * i / 8), 0]), .011, IRON, 4); s.tube([[X, h, 0], [X, h - .2, 0]], .012, IRON, 4);
  s.tube([[X, h - .2, 0], [X, h - .3, 0]], .06, IRON, 9, true); s.tube([[X, h - .3, 0], [X, h - .37, 0]], .21, { scan: 'metal-green', tint: [.9, 1, .9], grime: .6, wet: .5 }, 12, true); s.tube([[X, h - .46, 0], [X, h - .37, 0]], .05, { scan: 'plain', tint, glow: .9 }, 7, true);
  s.lamp({ at: [X, h - .55, 0], colour: light, power: 105, reach: 14, kind: 'lamp' });
}
interface Strip { /** how far it is paved at both ends, to the side -1 and to the side 1 */ out: readonly [readonly [number, number], readonly [number, number]]; a: WayPoint; b: WayPoint; from: number; to: number; na: readonly [number, number]; nb: readonly [number, number]; half: number }
const PAVED = 4.5, STONE: Paint = { scan: 'paving-slabs', tint: [.62, .6, .6], wet: .8, grime: .55 };
function drawStrip(s: Shape, ground: Shape, q: Strip, seed: number, /** it is seen from below and from its sides too */ hangs = false): void {
  const { a, b, na, nb } = q, at = (t: number, side: number, y = 0): V3 => { const e = side < 0 ? 0 : 1, w = q.out[0][e] + (q.out[1][e] - q.out[0][e]) * t, n = [na[0] + (nb[0] - na[0]) * t, na[1] + (nb[1] - na[1]) * t]; return [a.at[0] + (b.at[0] - a.at[0]) * t + n[0]! * w * side, a.at[1] + (b.at[1] - a.at[1]) * t + y, a.at[2] + (b.at[2] - a.at[2]) * t + n[1]! * w * side]; };
  if (a.steps) {
    const n = a.steps, up = (b.at[1] - a.at[1]) / n, flat = (t: number, side: number, y: number): V3 => { const p = at(t, side); return [p[0], y, p[2]]; };
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, y = a.at[1] + up * (up > 0 ? i + 1 : i), y0 = up > 0 ? y - up : y + up, t = up > 0 ? t0 : t1, stone: Paint = { ...STONE, tint: [.74, .72, .7] }; ground.quad(flat(t0, 1, y), flat(t1, 1, y), flat(t1, -1, y), flat(t0, -1, y), stone); if (up > 0) s.quad(flat(t, -1, y0), flat(t, 1, y0), flat(t, 1, y), flat(t, -1, y), stone); else s.quad(flat(t, 1, y0), flat(t, -1, y0), flat(t, -1, y), flat(t, 1, y), stone); }
  } else { /* (the stones run on from strip to strip, measured from the middle of the way) */ const n = Math.max(1, Math.round((q.to - q.from) / 6)), l = Math.hypot(b.at[0] - a.at[0], b.at[2] - a.at[2]), u0 = q.to > q.from || q.from > 0 ? q.from : -l, u = (t: number): number => u0 + l * t, w = (t: number, e: 0 | 1): number => q.out[0][e] + (q.out[1][e] - q.out[0][e]) * t; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; ground.quad(at(t0, 1), at(t1, 1), at(t1, -1), at(t0, -1), STONE, { uv: [[u(t0), -w(t0, 1)], [u(t1), -w(t1, 1)], [u(t1), w(t1, 0)], [u(t0), w(t0, 0)]] }); } }
  if (hangs) { const T = -.42, up = b.at[1] >= a.at[1], sides = [-1, 1] as const; s.quad(at(0, -1, T), at(1, -1, T), at(1, 1, T), at(0, 1, T), SLAB); for (const k of sides) { const rise = a.steps ? Math.abs(b.at[1] - a.at[1]) / a.steps : 0, u0 = at(0, k, up ? rise : 0), u1 = at(1, k, up ? 0 : rise), d0 = at(0, k, T), d1 = at(1, k, T); if (k > 0) s.quad(d0, d1, u1, u0, SLAB); else s.quad(d1, d0, u0, u1, SLAB); } }
  // the street above is this one's ceiling: its slab, the beams under it, and a lamp every 8 m
  if (a.over !== undefined) { const r = dice(seed + Math.round(q.from * 10)), H = a.over, n = Math.max(1, Math.round((q.to - q.from) / 4)); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; s.quad(at(t0, -1, H), at(t1, -1, H), at(t1, 1, H), at(t0, 1, H), SLAB); const m = (t0 + t1) / 2, p = at(m, 1, H - .16), e = at(m, -1, H - .16); s.tube([p, e], .14, SLAB, 4); if (i % 2 === 0) s.lamp({ at: at(m, (r() - .5) * .3, H - .5), colour: WARM, power: 30, reach: 9, kind: 'lamp' }); } s.tube([at(0, .3, H - .4), at(1, .3, H - .4)], .09, IRON, 6); }
}

export function dress(told: StreetPlan, o: { piece?: number } = {}): Dressed {
  const wrong = faults(told); if (wrong.length) throw new Error(`${told.id} cannot be dressed: ${wrong.slice(0, 3).join('; ')}`);
  // (a street 66 m further up is no ceiling: the way lies in the open, with lamps on wires where it has walls)
  const plan: StreetPlan = { ...told, way: told.way.map((p) => (p.over !== undefined && p.over > 16 ? { ...p, over: undefined } : p)), fronts: [...told.fronts, ...joinRails(told)] };
  let run = 0; const strips: Strip[] = [];
  plan.way.forEach((a, i) => { const b = plan.way[i + 1]; if (!b) return; const long = Math.hypot(b.at[0] - a.at[0], b.at[2] - a.at[2]), na = across(plan.way, i), nb = across(plan.way, i + 1), n = a.steps ? 1 : Math.max(1, Math.ceil(long / 12)), mid = (t: number): WayPoint => ({ at: [a.at[0] + (b.at[0] - a.at[0]) * t, a.at[1] + (b.at[1] - a.at[1]) * t, a.at[2] + (b.at[2] - a.at[2]) * t], free: a.free + (b.free - a.free) * t, steps: a.steps, over: a.over }), bent = (t: number): readonly [number, number] => [na[0] + (nb[0] - na[0]) * t, na[1] + (nb[1] - na[1]) * t]; for (let k = 0; k < n; k++) { const A = mid(k / n), B = mid((k + 1) / n), ends = [k / n, (k + 1) / n].map((t, e) => { const p = mid(t + (e ? -1 : 1) * .02 / n), m = bent(t); return [paved(plan, p.at, m, p.free / 2, -1), paved(plan, p.at, m, p.free / 2, 1)] as const; }) as unknown as Strip['out']; strips.push({ a: A, b: B, from: run + long * k / n, to: run + long * (k + 1) / n, na: bent(k / n), nb: bent((k + 1) / n), half: 0, out: ends }); } run += long; });
  // the paving goes on to the wall that closes the way off, or one sees the sky before its door
  for (const last of [false, true]) {
    const q = strips[last ? strips.length - 1 : 0]; if (!q) continue; const p = last ? q.b : q.a, o = last ? q.a : q.b, l = Math.hypot(p.at[0] - o.at[0], p.at[2] - o.at[2]) || 1, dx = (p.at[0] - o.at[0]) / l, dz = (p.at[2] - o.at[2]) / l, far = toWall(plan, p.at, dx, dz, 3.5); if (!far) continue;
    const e: WayPoint = { at: [p.at[0] + dx * far, p.at[1], p.at[2] + dz * far], free: p.free, over: p.over }, near: WayPoint = { at: p.at, free: p.free, over: p.over }, n = last ? q.nb : q.na, w = q.out[last ? 1 : 0];
    strips.push({ ...q, a: last ? near : e, b: last ? e : near, from: last ? q.to : q.from, to: last ? q.to : q.from, na: n, nb: n, out: [w, w] });
  }
  const posts: V3[] = [];
  const count = Math.max(1, Math.round(run / (o.piece ?? PIECE))), size = run / count, of = (along: number): number => Math.min(count - 1, Math.floor(along / size)), all = plan.fronts.filter((f) => (f.kind ?? 'house') === 'house').flatMap((f) => houses(plan, f)), bare = plan.fronts.filter((f) => f.kind === 'rock' || f.kind === 'rail').flatMap((f) => stretches(plan, f)), pieces: Piece[] = [];
  // where several short rails meet there is one post and not one of each
  for (const q of bare) if (q.front.kind === 'rail') q.posts = ([0, 1] as const).map((e) => { if (e && !q.last) return false; const p = onStretch(q, e ? q.wide - .06 : .06, 0, -.14); if (posts.some((o) => Math.hypot(o[0] - p[0], o[2] - p[2]) < .5)) return false; posts.push(p); return true; }) as [boolean, boolean];
  for (let i = 0; i < count; i++) {
    const mine = all.filter((h) => { const [x, , z] = from(h, h.wide / 2, 0, 0); return of(onWay(plan.way, x, z).along) === i; }), ways = plan.bare ? [] : strips.filter((q) => of((q.from + q.to) / 2) === i), hung: Hung[] = [], drawn = mine.map((h) => { const had = hung.length; lower(h, hung); const u = upper(h, hung), c = h.front.clear; if (c) hung.splice(had, Infinity, ...hung.slice(had).filter((q) => { if (q.part === 'door') return true; const x = Math.hypot(q.at[0] - h.front.left[0], q.at[2] - h.front.left[1]), w = q.sign ? CUT[q.sign].size[0] / 2 : ((q.ask.wide ?? (q.part in PARTS ? PARTS[q.part as PartName].size[0] : 1)) / 2); return x + w < c[0] || x - w > c[1]; })); return { h, u }; }), edges = bare.filter((q) => { const [x, , z] = onStretch(q, q.wide / 2, 0, 0); return of(onWay(plan.way, x, z).along) === i; });
    for (const q of edges) hung.push(...hangOn(plan, q));
    for (const b of (plan.bridges ?? []).filter((q) => of(onWay(plan.way, (q.from[0] + q.to[0]) / 2, (q.from[2] + q.to[2]) / 2).along) === i)) hung.push(over(b));
    for (const q of ways) wires(plan, q, hung);
    lines(plan, drawn, hung);
    const solids = [...drawn.flatMap(({ h, u }) => solidsOf(h, u, all)), ...edges.flatMap(rockBox), ...ways.flatMap(floorBox), ...hung.filter((q) => q.part === 'bridge').map(bridgeBox)], ends = drawn.flatMap(({ h }) => [from(h, 0, h.ground, 0), from(h, h.wide, h.ground, 0), from(h, 0, h.ground, -h.deep), from(h, h.wide, h.ground, -h.deep)]).concat(ways.flatMap((q) => [q.a.at, q.b.at]), edges.flatMap((q) => [onStretch(q, 0, q.low, 0), onStretch(q, q.wide, q.top, 0)])), low = (k: 0 | 1 | 2): number => Math.min(...ends.map((p) => p[k])), high = (k: 0 | 1 | 2): number => Math.max(...ends.map((p) => p[k])), middle: V3 = ends.length ? [(low(0) + high(0)) / 2, (low(1) + high(1)) / 2, (low(2) + high(2)) / 2] : [0, 0, 0];
    const roofs: Roof[] = []; pieces.push({ roofs, id: `${plan.id} ${i}`, from: size * i, to: size * (i + 1), middle, reach: Math.max(0, ...ends.map((p) => Math.hypot(p[0] - middle[0], p[2] - middle[2]))), hung, solids, draw: (s, ground) => { roofs.length = 0; for (const { h, u } of drawn) roofs.push(drawHouse(s, h, u, all)); for (const q of edges) drawStretch(s, plan, q); for (const q of ways) for (const e of q.a.over === undefined ? finer(plan, q) : [q]) drawStrip(s, ground, e, plan.seed, winding(plan)); } });
  }
  return { pieces, solids: pieces.flatMap((p) => p.solids) };
}
const over = (b: BridgeOver): Hung => { const x = b.to[0] - b.from[0], z = b.to[2] - b.from[2]; return { part: 'bridge', at: [(b.from[0] + b.to[0]) / 2, (b.from[1] + b.to[1]) / 2, (b.from[2] + b.to[2]) / 2], turn: Math.atan2(-z, x) * 180 / Math.PI, ask: { seed: Math.round(Math.abs(b.from[0] * 7 + b.from[2] * 13)), wide: Math.hypot(x, z) }, deep: b.wide, roof: b.roof }; };
const turned = (turn: number): Turned['rot'] => ({ x: 0, y: Math.sin(turn * Math.PI / 360), z: 0, w: Math.cos(turn * Math.PI / 360) });
const bridgeBox = (q: Hung): Turned => ({ x: q.at[0], y: q.at[1] - .2, z: q.at[2], hx: q.ask.wide! / 2, hy: .3, hz: q.deep! / 2, rot: turned(q.turn) });
const rockBox = (q: Stretch): Turned[] => { if (q.front.kind !== 'rock') return []; const deep = Math.max(2, q.front.deep), [x, y, z] = onStretch(q, q.wide / 2, (q.low + q.top) / 2, -.9 - deep / 2); return [{ x, y, z, hx: q.wide / 2, hy: (q.top - q.low) / 2, hz: deep / 2, rot: turned(q.turn) }]; };
/** the ground, and a ceiling where there is one, as boxes in steps of a few metres; on a flight one for every two steps, no higher than the lower of them, or it would take the light off the steps below */
function floorBox(q: Strip): Turned[] {
  const x = q.b.at[0] - q.a.at[0], z = q.b.at[2] - q.a.at[2], long = Math.hypot(x, z), s = q.a.steps ?? 0, n = s ? Math.ceil(s / 2) : Math.max(1, Math.round(long / 4)), turn = Math.atan2(-z, x) * 180 / Math.PI, up = s ? (q.b.at[1] - q.a.at[1]) / s : 0, half = Math.max(q.a.free, q.b.free) / 2 + PAVED;
  return Array.from({ length: n }, (_, i) => (i + .5) / n).flatMap((t) => { const i = Math.round(t * n - .5), y = !s ? q.a.at[1] + (q.b.at[1] - q.a.at[1]) * t : up > 0 ? q.a.at[1] + up * (Math.floor(i / n * s + 1e-6) + 1) : q.b.at[1] - up * (s - Math.ceil((i + 1) / n * s - 1e-6)), at = (Y: number): Turned => ({ x: q.a.at[0] + x * t, y: Y, z: q.a.at[2] + z * t, hx: long / n / 2, hy: .5, hz: half, rot: turned(turn) }); return q.a.over === undefined ? [at(y - .5)] : [at(y - .5), at(y + q.a.over + .5)]; });
}
/** What sticks out over the way low enough to come between a lens and him: awnings, tin roofs, the roofs and boards of shops, balconies, cages, signs. For the lens alone, nobody walks into them. */
export function inTheLens(plan: StreetPlan, pieces: readonly Piece[]): Turned[] {
  const out: Turned[] = [];
  for (const q of pieces.flatMap((p) => p.hung)) {
    let w = 0, d = 0, down = 0, up = 0; const a = q.ask;
    // (the lamp on its wire, and not the wire: a hand's breadth before the lens its light was a third of the picture)
    if (q.part === 'wire') { const t = q.turn * Math.PI / 180, x = a.out!, y = q.at[1] - .32 * Math.sin(x / a.wide! * Math.PI) - .33, at = [q.at[0] + Math.cos(t) * x, q.at[2] - Math.sin(t) * x] as const; if (y - onWay(plan.way, at[0], at[1]).y < 5.5) out.push({ x: at[0], y, z: at[1], hx: .26, hy: .2, hz: .26, rot: turned(q.turn) }); continue; }
    if (q.part === 'awning') { w = a.wide ?? 3.9; d = a.reach ?? 2.6; down = 1.4; } else if (q.part === 'roof') { w = a.wide ?? 2.4; d = 1; down = .5; } else if (q.part === 'shop') { w = (a.wide ?? 3.6) + .5; d = 1.4; down = -2.45; up = 3.35; } else if (q.part === 'balcony') { w = a.wide ?? 2.6; d = 1.1; down = .2; up = 1.1; } else if (q.part === 'cage') { w = a.wide ?? 1.6; d = .55; up = a.high ?? 1.5; } else if (q.part === 'cooler') { w = .85; d = .45; up = .6; }
    else if (q.part === 'painted' && q.out) { const [wide, high] = CUT[q.sign!].size; w = .12; d = wide + .4; down = up = high / 2; } else if (q.part === 'neon') { w = d = a.high! * 1.2; down = up = a.high! / 2; } else continue;
    if (q.at[1] - down - onWay(plan.way, q.at[0], q.at[2]).y > 5.5) continue; const t = q.turn * Math.PI / 180;
    out.push({ x: q.at[0] + Math.sin(t) * d / 2, y: q.at[1] + (up - down) / 2, z: q.at[2] + Math.cos(t) * d / 2, hx: w / 2, hy: (up + down) / 2, hz: d / 2, rot: turned(q.turn) });
  }
  return out;
}
/** Washing lines and lanterns from house to house, where two look at each other across the way. */
function lines(plan: StreetPlan, all: readonly { h: House }[], hung: Hung[]): void {
  all.forEach(({ h }, i) => {
    const r = dice(h.seed + 77); if (r() > .6 || h.floors < 1) return; const x = h.wide * (.3 + r() * .4), y = h.ground + .8 + r() * Math.min(9, h.top - h.ground - 1.4), a = from(h, x, y, .1), t = h.turn * Math.PI / 180, far = all.find(({ h: q }, j) => j !== i && Math.abs(((q.turn - h.turn) % 360 + 360) % 360 - 180) < 25 && q.top > y + 1 && ((): boolean => { const u = q.turn * Math.PI / 180, dx = a[0] - q.at[0], dz = a[2] - q.at[2], along = dx * Math.cos(u) - dz * Math.sin(u), off = dx * Math.sin(u) + dz * Math.cos(u); return along > .5 && along < q.wide - .5 && off > 2 && off < 14; })())?.h;
    if (!far) return; const u = far.turn * Math.PI / 180, off = (a[0] - far.at[0]) * Math.sin(u) + (a[2] - far.at[2]) * Math.cos(u), end: V3 = [a[0] + Math.sin(t) * (off - .2), y + (r() - .5) * .8, a[2] + Math.cos(t) * (off - .2)]; if (plan.sky && y + .5 > plan.sky(a[0], a[2])) return; /* (over steps there are fights, and the lens stands among them: what hangs there hangs higher) */ if (y - onWay(plan.way, a[0], a[2]).y > HEAD + (onSteps(plan.way, a[0], a[2]) ? 3 : 1.6)) hung.push({ part: r() < .3 ? 'lanterns' : 'line', at: a, turn: 0, ask: { seed: h.seed, open: true, to: [end[0] - a[0], end[1] - a[1], end[2] - a[2]] } });
  });
}
/** Draws a piece into a block: its walls, and all that hangs on them. The wet ground goes into a shape of its own if one is given. Says how many parts had no room. */
export function build(p: Piece, b: Block, ground: Shape = b.walls, /** the painted signs go here: one mesh for all of a street (signs.ts) */ prints: StreetPrint[] = []): number {
  let none = 0; p.draw(b.walls, ground);
  for (const q of p.hung) {
    if (q.part === 'neon') b.walls.at(q.at, q.turn, () => hangSign(b.walls, q.word!, { size: q.ask.high!, colour: q.colour!, edge: q.edge, power: 24, off: q.ask.out, turn: q.ask.seed % 2 ? 52 : -52 }));
    else if (q.part === 'painted') paintedSign(b.walls, q, prints);
    else if (q.part === 'shrine') b.walls.at(q.at, q.turn, () => shrine(b.walls));
    else if (q.part === 'wire') b.walls.at(q.at, q.turn, () => drawWire(b.walls, q));
    else if (q.part === 'bridge') b.walls.at(q.at, q.turn, () => { const s = b.walls, w = q.ask.wide! / 2, d = q.deep! / 2; if (q.roof) { coveredBridge(s, { long: w * 2, wide: d * 2, seed: q.ask.seed }); return; } s.box([-w, -.4, -d], [w, 0, d], SLAB); for (const z of [-d + .06, d - .06]) rail(s, [[-w, 0, z], [w, 0, z]], { every: 1.8, paint: IRON }); });
    else if (!b.hang(q.part, q.at, q.turn, q.ask)) none++;
  }
  return none;
}
