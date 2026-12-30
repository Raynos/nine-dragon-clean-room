// The clinic tower itself, out of the loaded city (tower.json, made by tools/zone/wards.py): its slabs, stairs, walls and the homes between them, clothed.
// They are solid already. The fronts at the street are in front.ts.
import { hash2 } from '../../core/rng';
import type { Turned } from '../../look/light/boxes';
import { ROOMS } from '../../look/parts/panes';
import { balcony, cooler, pipes, wallWith, window, type Hole } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { P } from '../../look/hall/paints';
import { line, posts, risen } from '../ring-rail';
import { L, W } from './paint';
import { HALF, RAD, STEP, floorOf, on, turnOf } from './where';
import tower from './tower.json';

type Row = readonly [x: number, y: number, z: number, long: number, high: number, wide: number, turn: number];
/** what a front reaches up to over its own floor: homes begin their windows there */ export const TOP = 10.2;
/** which bay a point is in, and which turn: 0 to 23 is the topmost one that is whole, less is below it */
export function bayOf(x: number, y: number, z: number): number { const b = Math.floor((((Math.atan2(z, x) / RAD) % 360) + 360) % 360 / 15); return b + 24 * Math.round((y - floorOf(b)) / 23); }

/** white where the clinics are, and every home in a paint of its own */
const WORN: Paint = { scan: 'plain', tint: [0.72, 0.71, 0.52], wet: 0.15, grime: 0.35 };
const HOMES: readonly Paint[] = [{ ...P.pink, tint: [2, 1.5, 1.35], grime: 0.3 }, { ...P.teal, tint: [1.7, 2, 1.8], grime: 0.3 }, { ...P.plaster, tint: [2, 1.75, 1.2], grime: 0.3 }, { ...P.plaster, tint: [1.9, 2, 1.9], grime: 0.25 }, { ...P.pink, tint: [2, 1.9, 1.1], grime: 0.3 }, { ...P.plaster, tint: [1.2, 1.7, 2], grime: 0.3 }];
function homes(s: Shape, light: Turned[]): void {
  const rooms = [ROOMS.living, ROOMS.bedroom, ROOMS.kitchen, ROOMS.workshop];
  for (const [i, row] of (tower.homes as unknown as Row[]).entries()) {
    const [x, y, z, l, h, w, turn] = row, r = Math.hypot(x, z), low = y - h / 2, paint = HOMES[i % HOMES.length]!, k = (n: number): number => hash2(i + 90, n); light.push({ x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, yaw: turn * RAD });
    // (its long side lies along the ring; +z looks out of the tower, so its front is on the other side)
    s.at([x, low, z], turn + 180, () => {
      s.box([-l / 2, 0, -w / 2], [l / 2, h, w / 2 - 0.02], paint, { skip: 'Z', top: W.high }); s.box([-l / 2 - 0.08, h, -w / 2 - 0.08], [l / 2 + 0.08, h + 0.12, w / 2 + 0.12], W.under);
      if (r > 24 && r < 27) { s.quad([-l / 2, 0, w / 2 - 0.01], [l / 2, 0, w / 2 - 0.01], [l / 2, h, w / 2 - 0.01], [-l / 2, h, w / 2 - 0.01], paint); return; }
      const rim = r > 27, bay = bayOf(x, low, z), from = rim ? 0.4 : TOP - (low - floorOf(bay)), holes: { hole: Hole; n: number }[] = [], far = !rim && (bay > 13 || bay < -13), rows = Math.floor((h - Math.max(0, from) - 0.3) / 3);
      for (let q = 0; q < rows; q++) for (const side of rim ? [-2.3, 0, 2.3] : [-1.1, 1.1]) { const n = q * 3 + side, half = 0.55 + k(n + 5) * 0.25, y0 = Math.max(0, from) + q * 3 + 0.85; if (k(n + 9) < 0.92) holes.push({ hole: [side - half, y0, side + half, y0 + 1.4], n }); }
      s.at([0, 0, w / 2], 0, () => {
        wallWith(s, [-l / 2, 0, l / 2, h], holes.map((q) => q.hole), rim ? W.wall : paint, 0.2);
        for (const { hole: [a, b, c, d], n } of holes) {
          window(s, { at: [a, b], wide: c - a, tall: d - b, lit: k(n + 20) < (rim ? 0.55 : 0.74) ? 0.5 + k(n + 21) * 0.4 : 0, room: rooms[Math.floor(k(n + 22) * 4)]!, panes: far ? 2 : undefined, tint: [1.9, 1.85, 1.7] });
          if (!rim && k(n + 30) < 0.4) s.at([(a + c) / 2, b - 0.75, 0.01], 0, () => balcony(s, { wide: c - a + 0.6, out: 0.7, kind: k(n + 31) < 0.5 ? 'cage' : 'rail', plants: far ? 0 : 1 + Math.floor(k(n + 32) * 2), seed: i * 7 + Math.round(n) })); else if (!rim && k(n + 33) < 0.35) s.at([(a + c) / 2, b - 0.8, 0], 0, () => cooler(s));
        }
        if (!rim && h > 6) s.at([l / 2 - 0.35, 0, 0], 0, () => pipes(s, { from: Math.max(0, from), to: h, count: 2, radius: 0.045 }));
      });
    });
  }
}
/** Under the street some bays have no home at all, only a black hole eleven metres high, and whoever arrives looks straight into six of them: a wall with windows there, too */
const HOMED = new Set((tower.homes as unknown as Row[]).filter(([x, , z]) => Math.hypot(x, z) < 24).flatMap(([x, y, z, , h]) => { const b = bayOf(x, y - h / 2, z); return y + h / 2 - floorOf(b) > TOP + 6 ? [b] : []; }));
export const HOLES: readonly number[] = Array.from({ length: 24 }, (_, i) => i - 24).filter((b) => !HOMED.has(b));
function fills(s: Shape): void {
  const rooms = [ROOMS.living, ROOMS.bedroom, ROOMS.kitchen, ROOMS.corridor], high = 21.9 - TOP, w = HALF + 0.1;
  for (const [i, bay] of HOLES.entries()) s.at(on(bay, 0, TOP, -0.4), turnOf(bay), () => {
    const k = (n: number): number => hash2(bay + 500, n), holes = [0, 1, 2].flatMap((q) => [-1.2, 1.2].map((x, j) => ({ n: q * 2 + j, hole: [x - 0.62, 0.8 + q * 3.4, x + 0.62, 2.35 + q * 3.4] as Hole }))); wallWith(s, [-w, 0, w, high], holes.map((h) => h.hole), HOMES[(i * 5 + 1) % HOMES.length]!, 0.2);
    for (const { n, hole: [a, b, c, d] } of holes) { window(s, { at: [a, b], wide: c - a, tall: d - b, lit: k(n) < 0.7 ? 0.55 + k(n + 9) * 0.35 : 0, room: rooms[Math.floor(k(n + 20) * 4)]!, panes: 2, tint: [1.9, 1.85, 1.7] }); if (k(n + 30) < 0.3) s.at([(a + c) / 2, b - 0.8, 0], 0, () => cooler(s)); }
    if (i % 2) s.lamp({ at: [0, 4.2, 1.8], colour: L.home, power: 10, reach: 8, kind: 'lamp' });
  });
}
export function walls(s: Shape, light: Turned[]): void {
  for (const q of tower.boxes as unknown as (readonly number[])[]) {
    const [x, y, z, l, h, w, turn] = q as unknown as Row, arch = (q as unknown as { 7?: readonly [number, number, number] })[7], r = Math.hypot(x, z), slab = Math.abs(w - 10.85) < 0.05, step = Math.abs(w - 4.15) < 0.01, fin = Math.abs(w - 6.54) < 0.02, ring = r > 28 && Math.abs(l - 7.92) < 0.05;
    const paint: Paint = slab ? W.under : step ? W.step : fin ? W.wall : ring ? W.high : l < 1.2 && r > 27 ? W.iron : W.under;
    s.at([x, y, z], turn, () => {
      if (arch) { const [half, tall] = arch, n = 10, foot = tall - half * 0.55, at = (k: number): V3 => { const a = Math.PI * (k / n); return [-Math.cos(a) * half, -h / 2 + foot + Math.sin(a) * half * 0.55, 0]; };
        s.box([-l / 2, -h / 2, -w / 2], [-half, h / 2, w / 2], paint); s.box([half, -h / 2, -w / 2], [l / 2, h / 2, w / 2], paint);
        for (let k = 0; k < n; k++) { const [a, b] = at(k), [c, d] = at(k + 1); for (const [side, e] of [[1, w / 2], [-1, -w / 2]] as const) { const p: V3[] = [[a, b, e], [c, d, e], [c, h / 2, e], [a, h / 2, e]]; if (side > 0) s.quad(p[0]!, p[1]!, p[2]!, p[3]!, paint, { u0: a }); else s.quad(p[1]!, p[0]!, p[3]!, p[2]!, paint, { u0: a }); } s.quad([a, b, -w / 2], [c, d, -w / 2], [c, d, w / 2], [a, b, w / 2], W.jade); }
        return; }
      // The outer faces of the ring stay on the city. Keep the tiled lining
      // clear of both surfaces, including the centimetre rounding of tower.json.
      if (ring) {
        s.box([-l / 2 + .025, -h / 2 + .01, -w / 2 - .035], [l / 2 - .025, h / 2 - .01, w / 2 - .075], paint);
        return;
      }
      s.box([-l / 2, -h / 2, -w / 2], [l / 2, h / 2, w / 2], paint, { top: slab ? W.walk : undefined, bevel: slab || step ? 0.02 : h > 1 ? 0.03 : 0 });
      // the slab's edge at the hollow: a band of jade tiles, and a gutter pipe under it
      if (slab) { const e = -w / 2; s.box([-l / 2 + 0.02, -h / 2 + 0.06, e - 0.03], [l / 2 - 0.02, h / 2 - 0.02, e], W.jade, { skip: 'Z' }); s.tube([[-l / 2, -h / 2 - 0.1, e + 0.3], [l / 2, -h / 2 - 0.1, e + 0.3]], 0.06, W.iron, 6); }
    });
    if (slab || fin || ring) light.push({ x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, yaw: turn * RAD });
  }
  for (const [x, y, z, l, h, w, turn] of tower.steps as unknown as Row[]) s.at([x, y, z], turn, () => { s.box([-l / 2, -h / 2, -w / 2], [l / 2, h / 2, w / 2], W.step, { bevel: 0.015 }); /* (its edge was painted once: worn through where they tread) */ if (l < 0.5) for (let i = 0, z = -w / 2 + 0.02; z < w / 2 - 0.05; i++) { const n = hash2(Math.round(x * 90 + y * 700), i), end = Math.min(w / 2 - 0.02, z + 0.35 + n * 1.1); s.box([-l / 2 - 0.004, h / 2 - 0.045, z], [-l / 2 + 0.05 + n * 0.035, h / 2 + 0.004, end], WORN); z = end + (n > 0.45 ? 0.12 : 0.02); } });
}
/** The porch between the great arch and the covered way to the bridge: the city's floor ends in the open there, 30 m up. A wall with a barred window on each
 *  side, and a roof. Metres from the tower's middle: [x0, x1, y0, y1, z0, z1]. Solid as they stand here */
const PORCH = { y: 6.74, high: 3.68, z0: 28.5, z1: 32.1, sill: 1.35, head: 2.55, from: 29.15, to: 30.35 } as const, SIDES = [[-6.8, -6.64], [-1.16, -1.0]] as const;
/** where the outer wall stood the floor has a slit of .2 m */
const SILL = [-6.64, -1.16, 6.5, 6.79, 29.25, 29.95] as const;
export const porchSolids: readonly (readonly [number, number, number, number, number, number])[] = [...SIDES.map(([a, b]) => [a, b, PORCH.y - 0.4, PORCH.y + PORCH.high, PORCH.z0, PORCH.z1] as const), [-6.9, -0.9, PORCH.y + PORCH.high, PORCH.y + PORCH.high + 0.16, PORCH.z0, PORCH.z1], [...SILL]];
export function porch(s: Shape): void {
  const { y, high, z0, z1, sill, head, from, to } = PORCH;
  for (const [a, b] of SIDES) {
    s.box([a, y - 0.4, z0], [b, y + 1.2, z1], W.jade); s.box([a - 0.01, y + 1.2, z0], [b + 0.01, y + 1.26, z1], W.line); s.box([a, y + 1.26, z0], [b, y + sill, z1], W.tile); s.box([a, y + sill, z0], [b, y + head, from], W.tile); s.box([a, y + sill, to], [b, y + head, z1], W.tile); s.box([a, y + head, z0], [b, y + high, z1], W.tile);
    const m = (a + b) / 2; for (const h of [sill, head]) s.box([a - 0.03, y + h - 0.03, from - 0.03], [b + 0.03, y + h + 0.03, to + 0.03], W.iron); for (let i = 1; i < 7; i++) { const z = from + ((to - from) * i) / 7; s.tube([[m, y + sill, z], [m, y + head, z]], 0.014, W.iron, 6); }
  }
  s.box([-6.9, y + high, z0], [-0.9, y + high + 0.16, z1], W.high); s.box([SILL[0], SILL[2], SILL[4]], [SILL[1], SILL[3], SILL[5]], W.step, { bevel: 0.015 });
  s.box([-4.0, y + high - 0.3, 28.9], [-3.8, y + high, 29.1], W.frame, { bevel: 0.02 }); s.box([-3.98, y + high - 0.36, 28.92], [-3.82, y + high - 0.3, 29.08], { scan: 'plain', tint: L.home, glow: 0.7 }); s.lamp({ at: [-3.9, y + high - 0.7, 28.4], colour: L.home, power: 9, reach: 7, kind: 'lamp' });
}
/** The rail along the hollow, bay by bay: chrome over a pane of wire, a wooden rail for the hand of whoever walks badly. Solid: `rails` */
export const RAIL = { x0: -3.55, x1: 0.8, z: 4.33, high: 1.12 } as const;
export function rail(s: Shape, bay: number, far = false): void {
  const { x0, x1, z, high } = RAIL; s.at(on(bay, 0, 0, 0), turnOf(bay), () => {
    for (const x of posts(x0, x1, 1.45)) s.box([x - 0.03, -0.02, z - 0.03], [x + 0.03, high + risen(x), z + 0.03], W.frame, { bevel: 0.01 });
    s.tube(line(x0, x1, high + 0.03, z), 0.034, W.chrome, far ? 5 : 8); s.tube(line(x0, x1, 0.12, z), 0.02, W.frame, 5); if (far) { s.tube(line(x0, x1, 0.6, z), 0.015, W.frame, 4); return; }
    s.tube(line(x0, x1, 0.865, z - 0.1), 0.036, W.wood, 6, true); for (let k = 1; k < 29; k++) { const x = x0 + (k * (x1 - x0)) / 29; s.tube([[x, 0.12 + risen(x), z], [x, high + risen(x), z]], 0.008, W.frame, 4); }
    // up the steps: a rail on each side, for one hand each
    for (const [zz, a] of [[3.35, -0.55], [0.45, 0.35]] as const) { const b = a + 1.55; s.tube([[a, 0, zz], [a, 0.92, zz], [b, 0.92 + STEP, zz], [b, STEP, zz]], 0.024, W.chrome, 7); }
  });
}
export const clothe = (s: Shape, light: Turned[]): void => { walls(s, light); homes(s, light); fills(s); };
