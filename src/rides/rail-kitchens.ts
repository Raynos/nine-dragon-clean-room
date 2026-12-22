// The flats a railway goes through (row K28): a hundred metres of kitchens at arm's length, on both sides, over and under the roof of the
// train. Those level with the roof are real rooms: tiles, a stove with its wok, shelves, a lamp, somebody at it. The rows above and below
// are panes with painted rooms behind them. The same rooms are passed three times; who is up changes from one time to the next.
// Everything is in the line's own metres: x along the rails, y 0 at the rails' foot here, z across. Nothing below a man's height over the
// roof stands out from the wall further than the sills do.
//
// Cost: nine draws: walls, rooms, panes, washing, plants, signs, steam, and two for the catalogue's things (60,200 triangles).
import * as THREE from 'three/webgpu';
import { positionLocal, uniformArray } from 'three/tsl';
import { Rng } from '../core/rng';
import { ball, turned } from '../look/things/make';
import { Green } from '../look/green/green';
import { leafPot } from '../look/green/plants';
import { line as washing } from '../look/green/washing';
import { wallWith } from '../look/parts/parts';
import { Shape, type Paint, type V3 } from '../look/parts/shape';
import { abs, dot, float, floor, length, max, mix, smoothstep, step, vec3 } from '../look/tsl';
import { kitchenRooms, type KitchenKind } from '../look/catalogue/kitchen-line';
import type { Print } from '../look/kit/prints';
import type { Steam } from '../look/parts/steam';
import { CEILING, GAP, LINE } from './line';
import { CAR } from './train';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export const BAY = 3.4, BAYS = 29, FIRST = LINE.west + 1.2;
/** the face of the walls from the middle of the line, the middle of the windows level with the roof over the rails, and half a window */
export const FACE = CAR.hx + GAP.flats, ROOF = CAR.roof + CAR.rails, LEVEL = ROOF + 1.35, WIN = { x: 1.12, y: 0.82 } as const;
/** the family's window: always the same one */
export const FAMILY = { bay: 14, side: -1 } as const;
export const bayAt = (i: number): number => FIRST + (i + 0.5) * BAY;
const Y0 = LINE.high - CAR.rails, TOP = ROOF + CEILING.flats, HUES: readonly V3[] = [[1.5, 0.86, 0.42], [1.35, 0.95, 0.6], [0.8, 1.05, 0.98], [1.5, 0.74, 0.34]];
const p = (scan: string, tint: V3 = [1, 1, 1], more: Partial<Paint> = {}): Paint => ({ scan, tint, ...more }), flat = (tint: V3, more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, ...more });

/** Who is up: 0 to 1 for every room level with the roof, by how often the train has come */
export const awake = (crossing: number, bay: number, side: number): boolean => { if (bay === FAMILY.bay && side === FAMILY.side) return crossing > 1; const h = Math.abs(Math.sin((bay * 7 + (side > 0 ? 3 : 0) + 1) * 127.1) * 43758.5453) % 1; return h < [0, 0.14, 0.9, 0.66][crossing]; };

/** Somebody at home, from the hips up mostly: `arm` 0 hangs, 1 is held out before them */
export function person(b: Shape, where: V3, turn: number, o: { tall?: number; coat: V3; skin?: V3; hair?: V3; bun?: boolean; arm?: number; bow?: number; apron?: V3 }): void {
  const k = o.tall ?? 1, coat = flat(o.coat), skin = flat(o.skin ?? [0.5, 0.29, 0.18]), hair = flat(o.hair ?? [0.018, 0.015, 0.014]), arm = o.arm ?? 0, w = o.bow ?? 0, at = (x: number, y: number, z: number): V3 => [x * k, y * k, (z + Math.max(0, y - 0.95) * w) * k];
  b.at(where, turn, () => {
    b.tube([at(0, 0.5, 0), at(0, 0.95, 0)], 0.15 * k, flat([0.05, 0.055, 0.075]), 8); turned(b, at(0, 0.9, 0), [[0.15 * k, 0], [0.145 * k, 0.12 * k], [0.18 * k, 0.4 * k], [0.15 * k, 0.5 * k], [0.05 * k, 0.56 * k]], coat, 12); if (o.apron) b.box([-0.12 * k, 0.6 * k, 0.13 * k], [0.12 * k, 1.25 * k, 0.175 * k], flat(o.apron), { bevel: 0.02 });
    b.tube([at(0, 1.42, 0), at(0, 1.54, 0.01)], 0.045 * k, skin, 7); ball(b, at(0, 1.64, 0.025), 0.095 * k, skin, 11, 1.25); ball(b, at(0, 1.68, -0.015), 0.104 * k, hair, 11, 1.12); if (o.bun) ball(b, at(0, 1.74, -0.11), 0.05 * k, hair, 8);
    for (const e of [-1, 1]) { b.tube([at(e * 0.19, 1.36, 0), at(e * 0.24, 1.12, 0.03 + 0.05 * arm), at(e * (0.23 - 0.08 * arm), 0.9 + 0.2 * arm, 0.06 + 0.32 * arm)], 0.045 * k, coat, 7); ball(b, at(e * (0.23 - 0.08 * arm), 0.88 + 0.21 * arm, 0.08 + 0.36 * arm), 0.045 * k, skin, 7); }
  });
}

/** One kitchen, seen from the train: its origin is the middle of the bay on the wall, +z the train */
function kitchen(b: Shape, i: number, side: number, rng: Rng, /** what the catalogue puts there instead of a stove */ theirs?: KitchenKind): boolean {
  const r = (a: number, c: number): number => a + (c - a) * rng.next(), lo = LEVEL - 1.38, hi = LEVEL + 1.24, W = BAY / 2 - 0.05, D = 2.25, tiled = rng.next() < 0.7, wall = tiled ? p('tile-white', [1, 0.97, 0.9], { grime: 0.9 }) : p(['plaster-teal', 'plaster-pink', 'plaster-mossy'][Math.floor(r(0, 3))], [1.5, 1.4, 1.2], { grime: 0.7 });
  b.quad([-W, lo, -D], [W, lo, -D], [W, hi, -D], [-W, hi, -D], wall, { u0: i * 0.7 }); b.quad([-W, lo, -0.2], [-W, lo, -D], [-W, hi, -D], [-W, hi, -0.2], wall); b.quad([W, lo, -D], [W, lo, -0.2], [W, hi, -0.2], [W, hi, -D], wall);
  b.quad([-W, lo, -0.2], [W, lo, -0.2], [W, lo, -D], [-W, lo, -D], p('tile-brown', [1.4, 1.3, 1.2])); b.quad([-W, hi, -D], [W, hi, -D], [W, hi, -0.2], [-W, hi, -0.2], p('plaster-mossy', [1.6, 1.5, 1.35], { grime: 1 }));
  // the bench along the back with the stove on it
  const steel = flat([0.34, 0.34, 0.33], { metal: 0.6, wet: 0.5 }), black = flat([0.02, 0.02, 0.022], { wet: 0.4 }), sx = r(-0.7, 0.7), top = lo + 0.86; b.box([-W, lo, -D], [W, top - 0.05, -D + 0.55], p('tile-mosaic', [1.3, 1.3, 1.2])); b.box([-W, top - 0.05, -D], [W, top, -D + 0.6], steel);
  const away = sx > 0 ? -1 : 1; if (!theirs) {
  b.box([sx - 0.36, top, -D + 0.1], [sx + 0.36, top + 0.09, -D + 0.55], black, { bevel: 0.02 }); for (const e of [-0.18, 0.18]) turned(b, [sx + e, top + 0.09, -D + 0.32], [[0.08, 0], [0.085, 0.015]], flat([0.25, 0.5, 1], { glow: 0.25 }), 10);
  turned(b, [sx - 0.18, top + 0.12, -D + 0.32], [[0.05, 0], [0.15, 0.05], [0.21, 0.13]], black, 14); b.tube([[sx - 0.18, top + 0.24, -D + 0.5], [sx - 0.18, top + 0.3, -D + 0.75]], 0.014, p('wood-dark'), 5); turned(b, [sx + 0.18, top + 0.11, -D + 0.32], [[0.13, 0], [0.14, 0.2], [0.13, 0.22], [0.02, 0.27]], steel, 14);
  b.box([sx - 0.45, top + 0.95, -D], [sx + 0.45, top + 1.12, -D + 0.5], steel, { bevel: 0.02 }); b.tube([[sx, top + 1.1, -D + 0.2], [sx, hi, -D + 0.2]], 0.07, steel, 8);
  // a shelf of jars and bowls, pans on a rail, a cloth, a calendar
  for (const y of [top + 0.5, top + 0.88]) { b.box([away * 0.95 - 0.6, y, -D], [away * 0.95 + 0.6, y + 0.03, -D + 0.24], p('wood-planks')); for (let x = -0.5; x < 0.55; x += r(0.12, 0.2)) { const hue: V3 = [[0.55, 0.1, 0.05], [0.6, 0.42, 0.12], [0.75, 0.72, 0.62], [0.12, 0.3, 0.2], [0.1, 0.2, 0.42]][Math.floor(r(0, 5))] as unknown as V3; turned(b, [away * 0.95 + x, y + 0.03, -D + 0.12], [[r(0.035, 0.055), 0], [r(0.04, 0.06), r(0.08, 0.18)], [0.02, 0.2]], flat(hue, { wet: 0.4 }), 8); } }
  for (let k = 0; k < 4; k++) if (rng.next() < 0.75) turned(b, [sx - 0.35 + k * 0.24 * away, top + 0.52, -D + 0.05], [[0.02, 0], [r(0.07, 0.11), 0.02], [r(0.05, 0.07), 0.04]], k % 2 ? steel : flat([0.4, 0.17, 0.06], { metal: 0.5, wet: 0.4 }), 10);
  }
  // a table at the window with breakfast on it, and the lamp over it
  if (theirs !== 'barrel') b.box([-0.62 + away * 0.3, lo + 0.72, -1.05], [0.62 + away * 0.3, lo + 0.76, -0.42], p('wood-planks', [1.3, 1.2, 1])); if (theirs !== 'barrel') for (let k = 0; k < 3; k++) turned(b, [away * 0.3 + r(-0.45, 0.45), lo + 0.76, r(-0.92, -0.55)], [[0.03, 0], [0.065, 0.05], [0.07, 0.065]], flat(k ? [0.75, 0.73, 0.66] : [0.12, 0.2, 0.5], { wet: 0.5 }), 10);
  b.tube([[0, hi, -1], [0, hi - 0.35, -1]], 0.008, black, 3); turned(b, [0, hi - 0.47, -1], [[0.17, 0], [0.06, 0.09], [0.03, 0.13]], p('metal-green', [1.6, 1.6, 1.5]), 12); ball(b, [0, hi - 0.47, -1], 0.055, flat([1, 0.8, 0.5], { glow: 0.9 }), 8);
  if (i === FAMILY.bay && side === FAMILY.side) return true;
  const coat = [[0.42, 0.12, 0.09], [0.16, 0.24, 0.36], [0.5, 0.46, 0.38], [0.2, 0.32, 0.22], [0.46, 0.3, 0.1]][Math.floor(r(0, 5))] as unknown as V3, what = rng.next();
  if (what < 0.36) person(b, [sx, lo, -1.32], 180, { coat, arm: 0.8, bow: 0.18, bun: rng.next() < 0.6, apron: [0.6, 0.58, 0.5], tall: r(0.93, 1.02) }); else if (what < 0.62) person(b, [r(-0.6, 0.6), lo, -0.62], r(-35, 35), { coat, arm: r(0.2, 0.9), hair: rng.next() < 0.3 ? [0.4, 0.39, 0.37] : undefined, tall: r(0.92, 1.03) });
  return what < 0.62;
}

/** where the catalogue's woks, boilers and steamers stand (look/catalogue/kitchen-line.ts): there this file draws no stove of its own */
export const PROPS = { bayAt, bays: BAYS, face: FACE, level: LEVEL, foot: Y0, not: FAMILY } as const;

export interface Kitchens { walls: THREE.BufferGeometry; rooms: THREE.BufferGeometry; /** at breakfast, and later all of them at the window */ family: readonly [THREE.BufferGeometry, THREE.BufferGeometry]; panes: Shape['panes']; cloth: Green; plants: Green; signs: (Omit<Print, 'url'> & { id: string })[]; steam: Steam[]; /** the lamps under the ceiling */ lamps: V3[]; /** the rooms with somebody in them, as `bay side` */ folk: ReadonlySet<string> }
export function kitchens(): Kitchens {
  const b = new Shape(), rooms = new Shape(), cloth = new Green(), plants = new Green(), rng = new Rng('kitchens'), r = (a: number, c: number): number => a + (c - a) * rng.next(), signs: { id: string; at: V3; wide: number; tall: number; turn: number }[] = [], steam: Steam[] = [], lamps: V3[] = [], folk = new Set<string>(), theirs = new Map(kitchenRooms(PROPS).map((q) => [`${q.bay} ${q.side}`, q.kind]));
  const steel = p('metal-flaking', [1.6, 1.4, 1.3]), frame = p('metal-green', [2, 2, 1.9]), concrete = p('concrete-stained', [0.75, 0.72, 0.68], { grime: 1 });
  for (const side of [1, -1] as const) for (let i = 0; i < BAYS; i++) {
    const at = (s: Shape, draw: () => void): void => s.at([bayAt(i), Y0, side * FACE], side > 0 ? 180 : 0, draw), flatNo = Math.floor((i + (side > 0 ? 40 : 0)) / 2), paint = [p('plaster-teal', [0.95, 0.95, 0.95]), p('plaster-pink', [1.15, 1.1, 1.05]), p('plaster-mossy', [1.3, 1.22, 1.08]), p('tile-mosaic', [1.25, 1.2, 1.1]), p('concrete-cast', [0.95, 0.95, 0.95])][(flatNo * 7 + (flatNo % 3)) % 5], wall = { ...paint, grime: 0.9, wet: 0.15 };
    at(b, () => {
      const holes = [-1, 0, 1].map((row) => [-WIN.x, LEVEL + row * 3 - WIN.y, WIN.x, LEVEL + row * 3 + WIN.y] as const); wallWith(b, [-BAY / 2, -3, BAY / 2, TOP], holes, wall, 0.2);
      for (const row of [-1, 0, 1]) {
        const y = LEVEL + row * 3; b.box([-WIN.x - 0.1, y - WIN.y - 0.07, -0.05], [WIN.x + 0.1, y - WIN.y, 0.12], concrete, { bevel: 0.012 }); b.box([-WIN.x - 0.08, y + WIN.y, -0.02], [WIN.x + 0.08, y + WIN.y + 0.17, 0.09], frame, { bevel: 0.015 });
        for (const e of [-1, 1]) b.box([e * (WIN.x - 0.02) - 0.03, y - WIN.y, -0.04], [e * (WIN.x - 0.02) + 0.03, y + WIN.y, 0.06], frame);
        b.box([-BAY / 2, y - 1.5 - 0.06, -0.02], [BAY / 2, y - 1.5 + 0.06, 0.05], concrete);
        if (row) { const lit = rng.next() < 0.72 ? r(0.5, 1.25) : 0; b.at([0, 0, -0.12], 0, () => { b.pane({ at: [-WIN.x, y - WIN.y, 0], wide: WIN.x * 2, tall: WIN.y * 2, room: rng.next() < 0.5 ? 0 : Math.floor(r(0, 4)), lit }); b.box([-0.025, y - WIN.y, 0], [0.025, y + WIN.y, 0.04], frame); b.box([-WIN.x, y + 0.34, 0], [WIN.x, y + 0.38, 0.04], frame); }); }
      }
      // pipes and wires on the piers, cooler and gas bottles where nobody can walk into them
      if (i % 3 === 0) for (let k = 0; k < 2; k++) b.tube([[BAY / 2 - 0.16 - k * 0.14, -3, 0.07], [BAY / 2 - 0.16 - k * 0.14, TOP, 0.07]], 0.045 - k * 0.012, k ? steel : p('metal-green', [1.4, 1.4, 1.4]), 7);
      if (rng.next() < 0.5) { const x = r(-0.6, 0.6); b.box([x - 0.42, LEVEL - 2.42, 0.02], [x + 0.42, LEVEL - 1.86, 0.42], p('metal-sheet', [1.9, 1.85, 1.7]), { bevel: 0.03 }); turned(b, [x, LEVEL - 2.14, 0.42], [[0.02, 0], [0.2, 0.001]], flat([0.03, 0.03, 0.03]), 12); }
      b.tube([[-BAY / 2, LEVEL + 1.32, 0.05], [0, LEVEL + 1.27, 0.05], [BAY / 2, LEVEL + 1.32, 0.05]], 0.014, flat([0.015, 0.015, 0.016]), 4); b.tube([[-BAY / 2, LEVEL + 1.39, 0.04], [0, LEVEL + 1.35, 0.04], [BAY / 2, LEVEL + 1.39, 0.04]], 0.01, flat([0.02, 0.02, 0.02]), 4);
      if (rng.next() < 0.3) b.bill(Math.floor(r(0, 12)), [-BAY / 2 + 0.1, LEVEL - 0.3 + r(-0.3, 0.3), 0.01], 0.42);
    });
    at(rooms, () => { if (kitchen(rooms, i, side, rng, theirs.get(`${i} ${side}`))) folk.add(`${i} ${side}`); });
    if (rng.next() < 0.42 && !(i === FAMILY.bay && side === FAMILY.side)) { const where: V3 = [bayAt(i) + r(-0.9, 0.9), Y0 + LEVEL - WIN.y, side * (FACE + 0.02)], draw = (): void => leafPot(plants, b, { seed: i * 9 + (side > 0 ? 400 : 0), size: 0.26, near: 0 }); plants.at(where, side > 0 ? 180 : 0, () => b.at(where, side > 0 ? 180 : 0, draw)); }
    if (i % 2 === (side > 0 ? 0 : 1) && awake(2, i, side)) steam.push({ at: [bayAt(i) + r(-0.6, 0.6), Y0 + LEVEL + 0.7, side * (FACE + 0.05)], high: 2.6, wide: 0.42, thick: r(0.35, 0.6) });
  }
  // over it all the slab, beams on it, washing from side to side, and a lamp every third bay
  const len = BAY * BAYS; b.box([FIRST, Y0 + TOP, -FACE - 0.4], [FIRST + len, Y0 + TOP + 0.3, FACE + 0.4], concrete);
  // what is under the train there, and both ends of it closed against the rock and against the valley
  b.box([FIRST - 1.5, Y0 - 3.05, -FACE - 0.3], [FIRST + len, Y0 - 2.96, FACE + 0.3], p('concrete-stained', [0.3, 0.29, 0.28], { grime: 1 })); for (const [x0, x1] of [[FIRST - 1.5, FIRST + 0.03], [FIRST + len - 0.03, FIRST + len + 0.5]] as const) { for (const s of [1, -1]) b.box([x0, Y0 - 4, Math.min(s * (FACE + 0.01), s * (FACE + 3.2))], [x1, Y0 + TOP + 1.4, Math.max(s * (FACE + 0.01), s * (FACE + 3.2))], concrete); b.box([x0, Y0 + TOP, -FACE - 0.1], [x1, Y0 + TOP + 1.4, FACE + 0.1], concrete); }
  for (let i = 0; i <= BAYS; i++) {
    const x = FIRST + i * BAY; b.box([x - 0.14, Y0 + TOP - 0.3, -FACE], [x + 0.14, Y0 + TOP, FACE], i % 3 ? concrete : steel, { skip: 'zZY' });
    if (i % 3 === 1) { const z = i % 2 ? 0.9 : -0.9, X = bayAt(i); if (i < BAYS) { b.box([X - 0.5, Y0 + TOP - 0.16, z - 0.07], [X + 0.5, Y0 + TOP - 0.1, z + 0.07], steel); b.box([X - 0.46, Y0 + TOP - 0.2, z - 0.025], [X + 0.46, Y0 + TOP - 0.16, z + 0.025], flat([1, 0.86, 0.62], { glow: 0.8 })); lamps.push([X, Y0 + TOP - 0.35, z]); } }
    else if (i % 4 !== 2 && i < BAYS) washing(cloth, b, [bayAt(i), Y0 + TOP - 0.4, -FACE + 0.1], [bayAt(i), Y0 + TOP - 0.4, FACE - 0.1], { seed: 31 + i, near: 0, size: 0.82 });
  }
  // the banners across the track, and small signs on the piers
  ['noodles', 'congee', 'pancake'].forEach((id, k) => { const x = FIRST + len * (0.9 - k * 0.32) + 0.3; for (const turn of [90, -90]) signs.push({ id: `food-banner-${id}`, at: [x + (turn > 0 ? 0.012 : -0.012), Y0 + ROOF + 4.35, 0], wide: 1.55, tall: 1.5, turn }); b.tube([[x, Y0 + ROOF + 5.12, -FACE], [x, Y0 + ROOF + 5.12, FACE]], 0.025, p('wood-planks', [1.6, 1.4, 1]), 6); });
  (['chilli', 'pan', 'potlid', 'steamer', 'cleaver', 'tofu', 'neon-bowl', 'neon-crab'] as const).forEach((id, k) => { const [w, h] = { chilli: [0.49, 0.8], pan: [0.8, 0.53], potlid: [0.7, 0.7], steamer: [0.62, 0.7], cleaver: [0.8, 0.36], tofu: [0.4, 0.8], 'neon-bowl': [0.7, 0.7], 'neon-crab': [0.7, 0.7] }[id], side = k % 2 ? 1 : -1, i = 2 + k * 3; signs.push({ id: `food-${id}`, at: [FIRST + i * BAY, Y0 + LEVEL + 0.15, side * (FACE - 0.14)], wide: w, tall: h, turn: side > 0 ? 180 : 0 }); });
  // the family: first a child at its breakfast and its mother behind it, and the last time all three at the window
  const family = [0, 1].map((later) => { const s = new Shape(); s.at([bayAt(FAMILY.bay), Y0, FAMILY.side * FACE], FAMILY.side > 0 ? 180 : 0, () => { const lo = LEVEL - 1.38, red: V3 = [0.62, 0.09, 0.06], blue: V3 = [0.16, 0.28, 0.42], grey: V3 = [0.42, 0.4, 0.34];
    if (!later) { person(s, [0.25, lo + 0.22, -0.6], 0, { coat: red, tall: 0.72, arm: 0.55 }); person(s, [-0.7, lo, -1.5], 150, { coat: blue, arm: 0.7, bun: true }); } else { person(s, [0.1, lo + 0.3, -0.42], 0, { coat: red, tall: 0.72, arm: 1 }); person(s, [-0.42, lo, -0.62], 12, { coat: blue, bun: true }); person(s, [0.66, lo, -0.66], -14, { coat: grey, tall: 1.04 }); } }); return s.build(); }) as unknown as readonly [THREE.BufferGeometry, THREE.BufferGeometry];
  return { walls: b.build(), rooms: rooms.build(), family, panes: b.panes, cloth, plants, signs, steam, lamps, folk };
}

/** The light in the rooms level with the roof: each has its own lamp, and it's on or not */
export class RoomLight {
  private readonly on = Array.from({ length: BAYS * 2 }, () => new THREE.Vector4()); private readonly table: N = uniformArray(this.on); private crossing = -1;
  set(crossing: number): void {
    if (crossing === this.crossing) return; this.crossing = crossing; const k = crossing === 3 ? 1.1 : crossing === 2 ? 2 : 1.5;
    for (let i = 0; i < BAYS; i++) for (const side of [1, -1]) { const h = HUES[(i * 5 + (side > 0 ? 1 : 0)) % HUES.length], on = awake(crossing, i, side) ? k : [0, 0.03, 0.06, 0.2][crossing]; this.on[i * 2 + (side > 0 ? 1 : 0)].set(h[0] * on, h[1] * on, h[2] * on, on > 0.1 ? 1 : 0); }
  }
  /** TSL: what light does in there. `n` in the line's own metres */
  lit(colour: N, own: N, n: N): N {
    const P: N = positionLocal, bay: N = floor(P.x.sub(FIRST).div(BAY)).clamp(0, BAYS - 1), side: N = step(0, P.z), mine: N = this.table.element(bay.mul(2).add(side).toInt()), lamp: N = vec3(bay.add(0.5).mul(BAY).add(FIRST), Y0 + LEVEL + 0.72, mix(float(-1), float(1), side).mul(FACE + 1)), to: N = lamp.sub(P), d: N = max(length(to), 0.12);
    const face: N = max(dot(n, to.div(d)), 0), corner: N = smoothstep(0, 0.5, float(BAY / 2 - 0.05).sub(abs(P.x.sub(lamp.x)))).mul(0.35).add(0.65);
    return colour.mul(mine.xyz).mul(face.mul(0.95).add(0.2).div(d.mul(d).mul(0.55).add(0.55))).mul(corner).mul(1.3).add(own.mul(mine.w.mul(0.98).add(0.02)));
  }
}
