// Mission 18: the inside of the New Tower, drawn and solid, in a small place of its own. A round house, hollow and open to the sky, and every door in it alike:
// pale stone, dark bronze, ivory glass, a line of light under each door, slippers, an umbrella, a bottle of soy milk. No neon, no dirt: nobody lives here.
//
// What gives light of its own stands in two shapes with a material each (`Lit`), so that all of it can go out at once, or from the top floor down.
import * as THREE from 'three/webgpu';
import type { Tone } from '../../core/place';
import type { Solid } from '../../core/place';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { Set4 } from '../../look/hall/build';
import type { Lit } from '../roof/lit';
import { DOOR, HOME, on, RAD, RING, doorAt } from './where';

const STONE: Paint = { scan: 'paving-granite', tint: [1.02, 0.99, 0.93], wet: 0.45, grime: 0.12 }, STRIP: Paint = { scan: 'paving-granite', tint: [0.24, 0.28, 0.36], wet: 0.6, grime: 0.06 }, WALL: Paint = { scan: 'concrete-plain', tint: [1.18, 1.12, 1], wet: 0.12, grime: 0.05 }, LOW: Paint = { scan: 'wood-dark', tint: [1.05, 0.78, 0.58], wet: 0.4, grime: 0.12 };
const BRONZE: Paint = { scan: 'plain', tint: [0.27, 0.19, 0.11], metal: 0.85, wet: 0.45, grime: 0.3 }, JADE: Paint = { scan: 'plain', tint: [0.03, 0.066, 0.056], wet: 0.35, grime: 0.3 }, BRASS: Paint = { scan: 'plain', tint: [0.5, 0.31, 0.11], metal: 0.9, wet: 0.6, grime: 0.15 }, LEAF: Paint = { scan: 'wood-dark', tint: [1.5, 1.05, 0.75], wet: 0.5, grime: 0.08 }, SOFFIT: Paint = { scan: 'concrete-plain', tint: [0.66, 0.62, 0.55], wet: 0.05, grime: 0.1 };
const FELT: Paint = { scan: 'plain', tint: [0.2, 0.07, 0.05], wet: 0.05 }, SOLE: Paint = { scan: 'plain', tint: [0.5, 0.42, 0.3], wet: 0.1 }, MILK: Paint = { scan: 'plain', tint: [0.74, 0.7, 0.6], wet: 0.75 }, CAP: Paint = { scan: 'plain', tint: [0.06, 0.22, 0.12], wet: 0.5 }, OILED: Paint = { scan: 'plain', tint: [0.3, 0.05, 0.03], wet: 0.55 };
const LINEN: Paint = { scan: 'plain', tint: [0.62, 0.6, 0.55], wet: 0.02 }, COVER: Paint = { scan: 'plain', tint: [0.12, 0.2, 0.25], wet: 0.03 }, PAPER: Paint = { scan: 'plain', tint: [0.78, 0.74, 0.62], wet: 0.02 }, LABEL: Paint = { scan: 'plain', tint: [0.85, 0.82, 0.7], wet: 0.1 }, PIPE: Paint = { scan: 'plain', tint: [0.72, 0.7, 0.64], wet: 0.5, metal: 0.1 }, GREY: Paint = { scan: 'plain', tint: [0.2, 0.21, 0.22], wet: 0.35 };
/** what shines: the slits under the doors and the lamps; and the frosted glass */
const HOT: Paint = { scan: 'plain', tint: [1, 0.66, 0.34], glow: 1 }, WARM = [1, 0.66, 0.36] as const;

export interface Bay { /** a light under it */ lit?: boolean; /** nobody hangs a leaf in it: it is there by itself (`leaf`), and opens */ open?: boolean; /** what stands beside it */ things?: boolean; /** a wedge lies by it */ wedge?: boolean }
const SEG = 3;
/** m: so short are the pieces of the wall for the light */
const SHORT = 0.3;
export class Round extends Set4 {
  /** the slits and lamps; the glass */ readonly hot = new Shape(); readonly glass = new Shape();
  /** drawn from the wall's foot at that angle, +z out through the wall, y from the floor `up` */
  private bay(deg: number, up: number, draw: () => void): void { const at: V3 = [...on(deg, RING.wall, up)] as unknown as V3, turn = 90 - deg; this.shape.at(at, turn, () => this.hot.at(at, turn, () => this.glass.at(at, turn, draw))); }
  /** a solid box in the same frame */
  solid(deg: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Tone = 'wall', more: Partial<Solid> & { of?: string } = {}, clear = false): void {
    const a = deg * RAD, yaw = Math.PI / 2 - a, x = (x0 + x1) / 2, r = RING.wall + (z0 + z1) / 2, s: Solid = { x: Math.cos(a) * r + Math.sin(a) * x, y: (y0 + y1) / 2, z: Math.sin(a) * r - Math.cos(a) * x, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, tone, ...more };
    this.solids.push(s); if (!clear) this.light.push({ x: s.x, y: s.y, z: s.z, hx: s.hx, hy: s.hy, hz: s.hz, yaw });
  }
  private arc(from: number, to: number, each: (mid: number, half: number) => void): void { const n = Math.max(1, Math.round((to - from) / SEG)); for (let i = 0; i < n; i++) each(from + ((i + 0.5) * (to - from)) / n, ((to - from) / n / 2) * RAD); }
  private flat(a: number, b: number, r0: number, r1: number, y: number, by: Paint, up: boolean): void { const p = on(a, r1, y), q = on(b, r1, y), s = on(b, r0, y), t = on(a, r0, y), uv = ([x, , z]: V3): readonly [number, number] => [x, -z]; if (up) this.shape.quad(t, s, q, p, by, { uv: [t, s, q, p].map(uv), normal: [0, 1, 0] }); else this.shape.quad(p, q, s, t, by, { uv: [p, q, s, t].map(uv), normal: [0, -1, 0] }); }

  /** the landing's floor, its rail and what hangs over it, from one angle to the other. `y`: its floor; `bare`: a floor one only sees */
  walk(from: number, to: number, y = 0, bare = false, /** no rail here: one steps off */ gap = false): void {
    this.arc(from, to, (mid, half) => {
      const a = mid - half / RAD, b = mid + half / RAD, { rail, wall } = RING, w = Math.tan(half) * wall + 0.01, v = Math.tan(half) * rail + 0.004;
      this.flat(a, b, rail - 0.14, wall - 0.55, y, STONE, true); this.flat(a, b, wall - 0.55, wall - 0.49, y + 0.002, BRASS, true); this.flat(a, b, wall - 0.49, wall, y, STRIP, true); this.flat(a, b, rail - 0.14, wall, y - 0.32, SOFFIT, false);
      this.bay(mid, y, () => { const z = rail - wall; this.shape.box([-v, -0.34, z - 0.16], [v, 0.09, z - 0.1], BRONZE, { skip: 'xX' }); if (gap) return;
        // (the rail: a broad hand's rest on thin bars, all the way round)
        this.shape.box([-v, 1.04, z - 0.09], [v, 1.11, z + 0.05], BRONZE, { bevel: bare ? 0 : 0.014 }); this.shape.box([-v, 0.13, z - 0.04], [v, 0.17, z], JADE, { skip: 'xX' }); const n = bare ? 2 : 9; for (let i = 0; i < n; i++) { const x = -v + ((i + 0.5) * 2 * v) / n, k = i === (n >> 1) ? 0.028 : 0.011; this.shape.box([x - k, 0.0, z - 0.02 - k], [x + k, 1.05, z - 0.02 + k], i === (n >> 1) ? BRONZE : JADE, { skip: 'yY' }); } });
      if (!bare) { this.solid(mid, -w, w, y - 0.32, y, rail - wall - 0.14, 0.05, 'floor'); if (!gap) this.solid(mid, -v, v, y, y + 1.08, rail - wall - 0.16, rail - wall + 0.05, 'wall', {}, true); }
    });
  }
  /** the wall between two doors, or a stretch without one */
  wall(from: number, to: number, y = 0, bare = false): void {
    this.arc(from, to, (mid, half) => { const w = Math.tan(half) * RING.wall + 0.004; this.bay(mid, y, () => { this.shape.box([-w, 0, 0], [w, 0.95, 0.06], LOW, { skip: 'xXyz' }); this.shape.box([-w, 0, -0.03], [w, 0.95, 0], LOW, { skip: 'xXyZ' }); this.shape.box([-w, 0.95, -0.045], [w, 1, 0], BRONZE, { skip: 'xXZ' }); this.shape.box([-w, 1, 0], [w, RING.high, RING.thick], WALL, { skip: 'xXyY' }); }); if (!bare) { this.solid(mid, -w, w, y, y + RING.high, 0, RING.thick, 'wall', {}, true); this.shades(mid, w, y, y + RING.high); } });
  }
  /** The wall as the light has it. It knows upright boxes only (src/look/light/boxes.ts): a turned wall is steps to it, and their corners stood out into the lamps' light and
   *  drew long streaks on it. So it is cut short here, and every piece stands so far back that its corner ends in the wall's face */
  private shades(deg: number, w: number, y0: number, y1: number): void {
    const a = deg * RAD, yaw = Math.PI / 2 - a, n = Math.max(1, Math.ceil((2 * w) / SHORT)), h = w / n, r = RING.wall + RING.thick / 2 + h * Math.abs(Math.sin(2 * a)); for (let i = 0; i < n; i++) { const x = -w + (2 * i + 1) * h; this.light.push({ x: Math.cos(a) * r + Math.sin(a) * x, y: (y0 + y1) / 2, z: Math.sin(a) * r - Math.cos(a) * x, hx: h, hy: (y1 - y0) / 2, hz: RING.thick / 2, yaw }); }
  }
  /** a door and what belongs to it. Its leaf is part of the wall unless it opens */
  door(n: number, y = 0, o: Bay = {}, bare = false): void {
    const deg = doorAt(n), w = DOOR.wide / 2, f = w + 0.07, half = Math.atan(f / RING.wall) / RAD, next = DOOR.step / 2, pane = 1.05, lit = o.lit ?? true; this.wall(deg - next, deg - half, y, bare); this.wall(deg + half, deg + next, y, bare);
    this.bay(deg, y, () => { const s = this.shape;
      s.box([-f, DOOR.high, 0], [f, RING.high, RING.thick], WALL, { skip: 'xXY' }); for (const e of [-1, 1]) s.box([Math.min(e * w, e * f), 0, -0.05], [Math.max(e * w, e * f), DOOR.high + 0.07, RING.thick], BRONZE, { bevel: bare ? 0 : 0.01, skip: 'y' }); s.box([-w, DOOR.high, -0.05], [w, DOOR.high + 0.07, RING.thick], BRONZE); s.box([-w, 0, -0.02], [w, 0.012, RING.thick], BRASS, { skip: 'y' });
      if (!o.open) { this.leafIn(s); if (lit) this.hot.quad([w - 0.02, 0.014, -0.004], [-w + 0.02, 0.014, -0.004], [-w + 0.02, 0.04, -0.004], [w - 0.02, 0.04, -0.004], HOT); }
      // (the frosted window beside it, and the lamp over it)
      const x = -(f + 0.42), at = (dx: number, dy: number): V3 => [x - pane / 2 + dx, 1.12 + dy, -0.012]; if (lit) this.glass.quad(at(0, 0).map((v, i) => (i === 0 ? v + pane : v)) as unknown as V3, at(0, 0), at(0, 1.1), at(pane, 1.1), HOT); else s.quad(at(pane, 0), at(0, 0), at(0, 1.1), at(pane, 1.1), { ...JADE, wet: 0.9 });
      for (const k of [0, 0.5, 1]) s.box([x - pane / 2 + k * pane - 0.022, 1.08, -0.035], [x - pane / 2 + k * pane + 0.022, 2.26, 0.0], BRONZE, { skip: 'Z' }); for (const h of [1.08, 1.84, 2.22]) s.box([x - pane / 2 - 0.02, h, -0.035], [x + pane / 2 + 0.02, h + 0.04, 0], BRONZE, { skip: 'Z' });
      s.tube([[0, 2.42, -0.02], [0, 2.42, -0.16]], 0.018, BRONZE, 6); if (lit) this.hot.box([-0.055, 2.3, -0.215], [0.055, 2.54, -0.105], HOT); else s.box([-0.06, 2.29, -0.22], [0.06, 2.55, -0.1], PAPER); s.box([-0.075, 2.54, -0.235], [0.075, 2.57, -0.085], BRONZE);
      if (bare) return; if (lit) s.lamp({ at: [0, 2.35, -0.45], colour: WARM, power: 13, reach: 5.2, kind: 'lamp' });
      if (o.things ?? true) { // the same slippers, the same umbrella, the same bottle of soy milk
        for (const k of [0, 1]) { const a = f + 0.16 + k * 0.13; s.box([a - 0.05, 0.004, -0.34], [a + 0.05, 0.024, -0.08], SOLE, { bevel: 0.008 }); s.box([a - 0.052, 0.024, -0.2], [a + 0.052, 0.07, -0.08], FELT, { bevel: 0.02 }); }
        s.tube([[f + 0.52, 0.01, -0.1], [f + 0.5, 0.86, -0.03]], 0.034, OILED, 8, true); s.tube([[f + 0.5, 0.86, -0.03], [f + 0.497, 0.98, -0.022]], 0.013, LEAF, 6, true); s.at([f + 0.76, 0, -0.17], 0, () => bottle(s));
      }
      if (o.wedge) s.at([w - 0.12, 0, -0.2], 25, () => s.quad([-0.045, 0.05, 0.09], [0.045, 0.05, 0.09], [0.045, 0.006, -0.09], [-0.045, 0.006, -0.09], { ...LOW, tint: [1.9, 1.5, 1.05] })); });
    if (!bare) { for (const e of [-1, 1]) this.solid(deg, Math.min(e * w, e * f), Math.max(e * w, e * f), y, y + DOOR.high, 0, RING.thick, 'wall', {}, true); this.solid(deg, -w, w, y + DOOR.high, y + RING.high, 0, RING.thick, 'wall', {}, true); this.solid(deg, -w, w, y, y + DOOR.high, 0.02, 0.1, 'wall', { of: leafName(n) } as never, true); this.shades(deg, f, y, y + RING.high); }
  }
  /** a shut leaf where the shape stands now: two panels, a brass plate for a name that nobody has written on it, and a handle */
  private leafIn(s: Shape): void { const w = DOOR.wide / 2, h = DOOR.high; s.box([-w, 0.045, 0.02], [w, h, 0.07], LEAF, { skip: 'yYxXZ' }); for (const [a, b] of [[0.16, 0.92], [1.06, 1.94]]) { s.box([-w + 0.12, a, 0.008], [w - 0.12, b, 0.02], { ...LEAF, tint: [1.2, 0.82, 0.58] }, { bevel: 0.01, skip: 'Z' }); } s.box([-0.11, 1.56, 0], [0.11, 1.62, 0.009], BRASS, { skip: 'Z' }); s.tube([[-w + 0.08, 0.98, 0.02], [-w + 0.08, 0.98, -0.045], [-w + 0.2, 0.98, -0.045]], 0.011, BRASS, 6, true); }

  /** what is behind a door that opens: they are all the same */
  home(n: number, y = 0): void {
    const deg = doorAt(n), { hx, z0, z1, high, bed, table, sill, picture, slippers, pipe } = HOME; this.bay(deg, y, () => { const s = this.shape, T = 0.1, w = DOOR.wide / 2 + 0.07;
      s.box([-hx, -0.06, 0.02], [hx, 0, z1], { scan: 'wood-planks', tint: [1.15, 0.98, 0.8], wet: 0.25, grime: 0.06 }, { skip: 'xXzZy' }); s.box([-hx, high, z0], [hx, high + 0.1, z1], WALL, { skip: 'xXzZY' });
      for (const e of [-1, 1]) s.box([Math.min(e * hx, e * (hx + T)), 0, z0], [Math.max(e * hx, e * (hx + T)), high, z1], WALL, { skip: 'yYzZ' }); s.box([-hx, 0, z1], [hx, high, z1 + T], WALL, { skip: 'xXyYZ' });
      s.box([-hx, 0, z0], [-w, high, z0 + 0.03], WALL, { skip: 'xyYz' }); s.box([w, 0, z0], [hx, high, z0 + 0.03], WALL, { skip: 'XyYz' }); s.box([-w, DOOR.high, z0], [w, high, z0 + 0.03], WALL, { skip: 'yYxXz' });
      // the window at the far end, of the same frosted glass as all the others, and its sill
      s.box([-0.85, 0.9, z1 - 0.26], [0.85, sill.y, z1], LEAF, { bevel: 0.01 }); this.glass.quad([0.75, 1.02, z1 - 0.012], [-0.75, 1.02, z1 - 0.012], [-0.75, 2.05, z1 - 0.012], [0.75, 2.05, z1 - 0.012], HOT); for (const x of [-0.78, -0.02, 0.74]) s.box([x, 0.98, z1 - 0.05], [x + 0.04, 2.1, z1], BRONZE); s.box([-0.8, 2.06, z1 - 0.05], [0.8, 2.12, z1], BRONZE);
      // a made bed: a cover, no blanket
      s.box([bed.x - bed.hx, 0.12, bed.z - bed.hz], [bed.x + bed.hx, 0.38, bed.z + bed.hz], LEAF, { bevel: 0.015 }); s.box([bed.x - bed.hx + 0.02, 0.38, bed.z - bed.hz + 0.02], [bed.x + bed.hx - 0.02, 0.52, bed.z + bed.hz - 0.02], LINEN, { bevel: 0.05 }); s.box([bed.x - bed.hx + 0.005, 0.44, bed.z - bed.hz + 0.005], [bed.x + bed.hx - 0.005, 0.545, bed.z + 0.42], COVER, { bevel: 0.03 }); s.box([bed.x - 0.3, 0.51, bed.z + 0.5], [bed.x + 0.3, 0.64, bed.z + 0.86], { ...LINEN, tint: [0.7, 0.67, 0.6] }, { bevel: 0.055 }); s.box([bed.x - bed.hx, 0.12, bed.z + bed.hz], [bed.x + bed.hx, 0.95, bed.z + bed.hz + 0.045], LEAF, { bevel: 0.015 });
      // a table and a stool, and its bowl (`knock.ts` has the one that is filled)
      s.box([table.x - 0.42, table.h - 0.035, table.z - 0.35], [table.x + 0.42, table.h, table.z + 0.35], LEAF, { bevel: 0.012 }); for (const a of [-0.37, 0.37]) for (const b of [-0.3, 0.3]) s.box([table.x + a - 0.022, 0, table.z + b - 0.022], [table.x + a + 0.022, table.h - 0.03, table.z + b + 0.022], LEAF); s.tube([[table.x - 0.1, 0.42, table.z + 0.68], [table.x - 0.1, 0.45, table.z + 0.68]], 0.16, LEAF, 18, true); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.7; s.tube([[table.x - 0.1 + Math.cos(a) * 0.15, 0, table.z + 0.68 + Math.sin(a) * 0.15], [table.x - 0.1 + Math.cos(a) * 0.11, 0.43, table.z + 0.68 + Math.sin(a) * 0.11]], 0.014, LEAF, 6); }
      // slippers with the label still on
      for (const k of [0, 1]) s.at([slippers.x + k * 0.13, 0, slippers.z], 4 + k * 3, () => { s.box([-0.05, 0.004, -0.13], [0.05, 0.024, 0.13], SOLE, { bevel: 0.008 }); s.box([-0.052, 0.024, 0], [0.052, 0.07, 0.13], FELT, { bevel: 0.02 }); }); s.box([slippers.x + 0.11, 0.072, slippers.z + 0.03], [slippers.x + 0.17, 0.075, slippers.z + 0.11], LABEL);
      // the heating pipe beside the door, floor to ceiling, and the grey box on the sill
      for (const k of [0, 0.13]) s.tube([[pipe.x + k, 0, pipe.z], [pipe.x + k, high, pipe.z]], 0.032, PIPE, 12); for (const h of [0.3, 2.3]) s.box([pipe.x - 0.05, h, pipe.z - 0.12], [pipe.x + 0.18, h + 0.04, pipe.z + 0.02], PIPE);
      s.box([sill.x - 0.13, sill.y, sill.z - 0.09], [sill.x + 0.13, sill.y + 0.15, sill.z + 0.07], GREY, { bevel: 0.012 }); s.box([sill.x - 0.1, sill.y + 0.03, sill.z - 0.094], [sill.x + 0.02, sill.y + 0.12, sill.z - 0.09], { ...GREY, tint: [0.07, 0.07, 0.075] });
      // a child's drawing of a sun: a round with eleven rays that are not equally long, in red crayon
      const px = picture.x + 0.012, sun = (a: number, r: number): V3 => [px, picture.y + Math.sin(a) * r, picture.z - Math.cos(a) * r], red: Paint = { scan: 'plain', tint: [0.72, 0.12, 0.04], wet: 0.05 }; s.box([px, picture.y - 0.17, picture.z - 0.13], [px + 0.006, picture.y + 0.17, picture.z + 0.13], PAPER); s.tube(Array.from({ length: 19 }, (_, i) => sun(i * Math.PI / 9, 0.056 + 0.006 * Math.sin(i * 2.4))), 0.0035, red, 4); for (let i = 0; i < 11; i++) { const a = i * Math.PI * 2 / 11 + 0.05 * Math.sin(i * 5); s.tube([sun(a, 0.075), sun(a + 0.04, 0.1 + 0.022 * Math.abs(Math.sin(i * 1.9)))], 0.0035, red, 4); }
      s.lamp({ at: [0.1, 2.2, 2.6], colour: WARM, power: 16, reach: 5, kind: 'lamp' }); this.hot.tube([[0.1, 2.36, 2.6], [0.1, 2.5, 2.6]], 0.09, HOT, 14, true); s.tube([[0.1, 2.5, 2.6], [0.1, high, 2.6]], 0.008, BRONZE, 5); });
    const T = 0.12; this.solid(deg, -hx, hx, y - 0.3, y, 0.05, z1 + T, 'floor'); for (const e of [-1, 1]) this.solid(deg, Math.min(e * hx, e * (hx + T)), Math.max(e * hx, e * (hx + T)), y, y + high, z0, z1); this.solid(deg, -hx, hx, y, y + high, z1 - 0.02, z1 + T); this.solid(deg, -hx, hx, y + high, y + high + T, z0, z1);
    this.solid(deg, bed.x - bed.hx, bed.x + bed.hx, y, y + 0.55, bed.z - bed.hz, bed.z + bed.hz, 'wall', {}, true); this.solid(deg, table.x - 0.42, table.x + 0.42, y, y + table.h, table.z - 0.35, table.z + 0.35, 'wall', {}, true); this.solid(deg, table.x - 0.24, table.x + 0.06, y, y + 0.45, table.z + 0.54, table.z + 0.82, 'wall', {}, true);
  }
  /** two grilles that shut the landing off, where the drawing of it goes on */
  grilles(y = 0): void { for (const deg of [RING.from, RING.to]) { const z = RING.rail - RING.wall; this.bay(deg, y, () => { for (let i = 0; i <= 11; i++) this.shape.box([-0.012, 0.05, z + (i * -z) / 11 - 0.012], [0.012, 2.5, z + (i * -z) / 11 + 0.012], BRONZE, { skip: 'yY' }); for (const h of [0.05, 1.1, 2.46]) this.shape.box([-0.02, h, z], [0.02, h + 0.05, 0], BRONZE); }); this.solid(deg, -0.06, 0.06, y, y + RING.high, z - 0.1, 0.05, 'wall', {}, true); } }
  /** the other floors, all the way round, which one sees over the rail: `lit` says which of them have a light */
  far(floors: readonly { y: number; lit: boolean }[], skip: (deg: number, y: number) => boolean = () => false): void {
    for (const { y, lit } of floors) for (let n = 1; n <= 360 / DOOR.step; n++) { const deg = doorAt(n) % 360; if (skip(deg, y)) continue; this.walk(deg - DOOR.step / 2, deg + DOOR.step / 2, y, true); this.door(n, y, { lit }, true); }
  }
}
export const leafName = (n: number): string => `m18-leaf-${n}`;
/** a bottle of soy milk, on its foot at the shape's middle */
export function bottle(s: Shape): void { s.tube([[0, 0, 0], [0, 0.13, 0]], 0.034, MILK, 14, true); s.tube([[0, 0.13, 0], [0, 0.175, 0]], 0.024, MILK, 12, true); s.tube([[0, 0.175, 0], [0, 0.2, 0]], 0.017, MILK, 12, true); s.tube([[0, 0.198, 0], [0, 0.212, 0]], 0.02, CAP, 12, true); }
/** A leaf that opens, for the doors with a home behind them: its hinge is on the side of +x, and it goes in */
export function leaf(n: number, y = 0): THREE.Group {
  const deg = doorAt(n), a = deg * RAD, w = DOOR.wide, g = new THREE.Group(), turn = new THREE.Group(), wood = new THREE.MeshStandardNodeMaterial({ color: 0x4a2c1a, roughness: 0.42 }), dark = new THREE.MeshStandardNodeMaterial({ color: 0x3a2114, roughness: 0.5 }), brass = new THREE.MeshStandardNodeMaterial({ color: 0x9a7638, roughness: 0.35, metalness: 0.9 });
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, h: number, z: number): void => { const o = new THREE.Mesh(geo, m); o.position.set(x, h, z); o.castShadow = o.receiveShadow = true; turn.add(o); }; put(new THREE.BoxGeometry(w - 0.01, DOOR.high - 0.05, 0.05), wood, -w / 2, DOOR.high / 2 + 0.02, 0.045); for (const [m, h] of [[0.54, 0.76], [1.5, 0.88]]) for (const z of [0.018, 0.072]) put(new THREE.BoxGeometry(w - 0.24, h!, 0.012), dark, -w / 2, m!, z); put(new THREE.BoxGeometry(0.22, 0.06, 0.012), brass, -w / 2, 1.59, 0.01); for (const z of [-0.03, 0.12]) put(new THREE.CylinderGeometry(0.011, 0.011, 0.13, 8).rotateZ(Math.PI / 2), brass, -w + 0.13, 0.98, z);
  turn.position.set(w / 2, 0, 0); g.add(turn); g.position.set(Math.cos(a) * RING.wall, y, Math.sin(a) * RING.wall); g.rotation.y = Math.PI / 2 - a; g.name = leafName(n); return g;
}
/** so far it stands open, 0 to 1 */
export const opens = (g: THREE.Object3D, k: number): void => { g.children[0]!.rotation.y = k * 1.75; };
