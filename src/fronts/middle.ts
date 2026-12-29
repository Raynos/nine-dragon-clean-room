// A cell's fronts as one sees them from some 40 m on, as one mesh: walls, glass with a room behind it (its material reckons it, src/look/parts/middle.ts), and what stands out of the walls as plain boxes:
// balconies, cages, hoods, coolers, awnings, boards, pipes, washing, each with its shade on the wall. A piece of a mesh is named by what it is made of (`IS`); the material reads all else from twelve bytes at each corner.
//
//   const m = new Middle(at); m.bay(front, bay, rgb, phone); …; m.done()
import type { Plain } from '../look/far/cells';
import { dice } from '../look/stand/street';
import { ROOMS } from '../look/parts/panes';
import { SELLS, signShape, type Trade } from '../look/doors/fronts';
import { SIGNS } from '../look/signs';
import { hash, ofTower, washOf } from './plain';
import { household, leafWidth } from './households';
import { inCity, type Bay, type Behind, type Front, type Home, type Hung } from './form';

/** what a corner's first byte says. `wall`: by is its colour, last byte its shade; tone is the wall's kind, how far along its window a corner lies, that window's number, and the wall's own. `glass`: at is where on the pane, last byte its light; by is its size in fortieths of a metre, its room (and 16 if somebody is in it), and its lamp's colour times 8 with its curtain.
 *  All others: at is where on the face, last byte the light that reaches it, by its colour; tone begins with the face's size */
export const IS = { wall: 0, glass: 1, part: 2, bars: 3, stripes: 4, ribs: 5, glows: 6, top: 7 } as const;
/** a rolled-down shutter: the three colours of the near one (src/look/doors/fronts.ts, shutter), as light, thrown by its dice */
const SHUTTERS: readonly (readonly [number, number, number])[] = [[0.069, 0.088, 0.092], [0.082, 0.061, 0.052], [0.055, 0.073, 0.064]];
/** the colours of the lamps in the rooms: two warm ones, a tube, a shrine, a screen */
export const LAMPS = [[1, .43, .12], [1, .56, .22], [.62, .86, 1], [1, .24, .12], [.5, 1, .74], /* the two of the windows in the rock (rock.ts; pages/city/look.ts) */ [1, .6, .31], [1, .83, .62]] as const;
/** what lights up on a board from near: the ground of each trade's real sign, or its tubes, as light. From afar a board has its trade's own colour; between the two it goes over (src/look/parts/middle.ts). The first is for a strip that isn't there from near */
const TRADES = Object.keys(SELLS) as Trade[];
export const SIGN_LIGHT: readonly (readonly [number, number, number])[] = [[.01, .01, .01], ...TRADES.map((t) => { const q = SIGNS.find((s) => s.id === SELLS[t].word)!, hex = (q.style === 'neon' ? undefined : q.bg) ?? q.fg; return [1, 3, 5].map((i) => { const c = (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2; /* (what the board's own material gives back at the light it has there, over the .75 times 4 of this one) */ return c * (c * .6 + .4) * .24 * (q.style === 'neon' ? .4 : 1); }) as [number, number, number]; })];
type RGB = readonly [number, number, number]; type P3 = readonly [number, number, number];
const GAY: readonly RGB[] = [[.3, .08, .06], [.08, .2, .17], [.09, .14, .24], [.3, .22, .1], [.34, .33, .3]], /* washing is pale, as it is from near (src/look/green/washing.ts) */ LINEN: readonly RGB[] = [[.42, .33, .31], [.45, .43, .4], [.24, .28, .34], [.38, .25, .22], [.4, .36, .28]], CLOTH: readonly RGB[] = [[.24, .07, .05], [.07, .15, .13], [.08, .12, .2], [.26, .2, .1], [.32, .31, .28], [.16, .16, .17]];
const TIN: RGB = [.24, .26, .25], IRON: RGB = [.085, .07, .06], SLAB: RGB = [.24, .23, .21], COOLER: RGB = [.42, .42, .38], GLASS_ROOM: Record<Home, number> = { living: ROOMS.living, kitchen: ROOMS.kitchen, bedroom: ROOMS.bedroom, workshop: ROOMS.workshop, corridor: ROOMS.corridor, mahjong: ROOMS.mahjong };
const pick = <T>(l: readonly T[], seed: number): T => l[Math.min(l.length - 1, Math.floor(hash(seed) * l.length))]!, byte = (v: number): number => Math.max(0, Math.min(255, Math.round(v * 255))), root = (c: RGB): [number, number, number] => [byte(Math.sqrt(c[0])), byte(Math.sqrt(c[1])), byte(Math.sqrt(c[2]))];
/** a pane's own number for the shader, out of its bay's: as the mesh keeps it, in two bytes */
export const seedOf = (seed: number): number => { const v = (seed & 255) * .00392 + ((seed >> 8) & 255) * .618 + .37; return v - Math.floor(v); };
export const lampOf = (hue: readonly number[]): number => (hue[2]! > .9 ? 2 : hue[1]! > .9 ? 4 : hue[1]! < .3 ? 3 : hue[1]! < .6 ? 0 : 1);

/** a thing on a wall: its middle, its length, height and width (m), its turn about the upright (radians), its colour 0xrrggbb, and its number */
export type Stuck = readonly [x: number, y: number, z: number, l: number, h: number, w: number, yaw: number, tint: number, no: number];

export class Middle {
  private readonly pos: number[] = []; private readonly nrm: number[] = []; private readonly tone: number[] = []; private readonly put: number[] = []; private readonly by: number[] = []; private readonly index: number[] = []; private f!: Front;
  /** `bars`: the same for what one looks through, which has a material of its own (src/look/parts/middle.ts) */
  constructor(private readonly at: P3, readonly bars: Middle | null = new Middle(at, null)) {}
  get length(): number { return this.index.length; }
  /** what is smaller than a dot or two from 60 m on (sills, sides, undersides, shades, rods) goes into a list of its own, which `done` puts after the other: far off it is not drawn */
  private readonly little: number[] = []; private small = false; get smalls(): number { return this.little.length; }
  private tiny(draw: () => void): void { const was = this.small; this.small = true; try { draw(); } finally { this.small = was; } }

  /** four corners of the front (from the lower left, against the clock as one sees it), with what each says */
  private quad(c: readonly P3[], is: number, tone: readonly (readonly number[])[], last: readonly number[], by: readonly number[]): void {
    if (is === IS.bars && this.bars) { this.bars.f = this.f; this.bars.small = this.small; this.bars.quad(c, is, tone, last, by); return; }
    const [a, b, , d] = c as [P3, P3, P3, P3], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!], l = Math.hypot(...n) || 1, t = this.f.turn * Math.PI / 180, cs = Math.cos(t), sn = Math.sin(t), k = this.pos.length / 3;
    const nx = n[0]! / l, ny = n[1]! / l, nz = n[2]! / l; c.forEach((q, i) => {
      const [x, y, z] = inCity(this.f, q); this.pos.push(x - this.at[0], y - this.at[1], z - this.at[2]); this.nrm.push(Math.round((nx * cs + nz * sn) * 127), Math.round(ny * 127), Math.round((-nx * sn + nz * cs) * 127), 0); this.tone.push(...tone[i % tone.length]!);
      this.put.push(is, i === 1 || i === 2 ? 255 : 0, i > 1 ? 255 : 0, last[i % last.length]!); this.by.push(by[0]!, by[1]!, by[2]!, by[3] ?? 0);
    });
    (this.small ? this.little : this.index).push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  private face(c: readonly P3[], is: number, colour: RGB, light: readonly number[], wide: number, high: number, seed = 0, /** what glows: which of SIGN_LIGHT it is from near, plus 1, and how much of its width that sign takes */ near: readonly [which: number, share: number] = [0, 1]): void { this.quad(c, is, [[Math.min(255, Math.round(wide * 40)), Math.min(255, Math.round(high * 40)), seed & 255, byte(near[1])]], light.map(byte), [...root(colour), near[0]]); }
  /** a box on the wall: its front, its sides, its top in the sky's light and its underside in the dark; its back is the wall's */
  private box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, colour: RGB, o: { front?: number; under?: boolean; top?: boolean; sides?: boolean; seed?: number; /** its front shows from afar */ big?: boolean } = {}): void {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, s = o.seed ?? 0, was = this.small; if (!o.big) this.small = true; this.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], o.front ?? IS.part, colour, [.72, .72, 1, 1], w, h, s); this.small = true;
    if (o.sides !== false) { this.face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], IS.part, colour, [.7, .4, .5, .8], d, h, s); this.face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], IS.part, colour, [.4, .7, .8, .5], d, h, s); }
    if (o.top !== false) this.face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], IS.part, colour, [1, 1, .75, .75], w, d, s); if (o.under !== false) this.face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], IS.part, colour, [.2, .2, .45, .45], w, d, s);
    this.small = was;
  }
  /** the wall's own piece, darker towards what throws a shade on it: `top` and `foot` are what is left of its light, `spill` what its lit window throws on it (0 to 1: the last byte of `by`) */
  private wall(b: Bay, rgb: RGB, x0: number, y0: number, x1: number, y1: number, z: number, top: number, foot: number, spill = 0): void {
    if (this.f.before) return; const { no = 0, forward = true, as = 0 } = b.dice ?? {}, t = [x0, x1].map((x) => { const u = Math.max(0, Math.min(1, (x - b.x) / b.wide)); return [as, byte(forward ? u : 1 - u), no, this.f.seed & 255]; }) as [number[], number[]];
    const was = this.small; this.small ||= z > 0; this.quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], IS.wall, [t[0], t[1], t[1], t[0]], [foot, foot, top, top].map(byte), [...root(rgb), byte(spill)]); this.small = was;
  }
  /** a pane and the room behind it */
  private pane(x: number, y: number, wide: number, high: number, z: number, room: number, lit: number, hue: number, curtain: number, somebody: boolean, seed: number): void {
    this.quad([[x, y, z], [x + wide, y, z], [x + wide, y + high, z], [x, y + high, z]], IS.glass, [[seed & 255, (seed >> 8) & 255, 0, 0]], [byte(lit)], [Math.min(255, Math.round(wide * 40)), Math.min(255, Math.round(high * 40)), room + (somebody ? 16 : 0), hue * 8 + Math.round(Math.min(1, Math.max(0, curtain)) * 7)]);
  }
  private window(x: number, y: number, wide: number, high: number, z: number, q: Behind, seed: number): void { this.pane(x, y, wide, high, z, GLASS_ROOM[q.home], q.lit && .25 + .75 * q.lit, lampOf(q.hue), q.curtain, !!q.somebody, seed); }

  /** one bay with its wall, its hole and what hangs on it. `rgb`: the colour its designer gave the house, 0xrrggbb */
  bay(f: Front, b: Bay, rgb: number, phone: boolean): void {
    this.f = f; const h = b.hole, wash: RGB = b.dice ? washOf(b.dice.house, f.at[1] + b.y, rgb, ofTower(f.at[0], f.at[1] + b.y, f.at[2])) : [.2, .17, .13], dye = pick(GAY, b.seed * 7 + 61), q = b.fill, x0 = b.x, x1 = b.x + b.wide, y0 = b.y, y1 = b.y + b.high; this.wall(b, wash, x0, y0, x1, y1, 0, 1, 1, q.is === 'shop' ? 1 : q.is === 'window' || q.is === 'balcony' ? q.behind.lit * (b.walk ? 1 : .8) * (q.behind.hue[0] < .9 ? .4 : 1) : q.is === 'door' ? q.lit : q.is === 'shutter' ? .5 : 0);
    // (every other piece of wall is a shade over this one)
    if (h) {
      const x = b.x + h.x, y = b.y + h.y, w = h.wide, t = h.high, mid = x + w / 2, o = f.before;
      if (o) for (const [l, r] of [[x - .1, x], [x + w, x + w + .1]] as const) this.box(l, y, 0, r, y + t + .08, o, TIN, { under: false }); if (o) this.box(x, y + t, 0, x + w, y + t + .08, o, TIN, { sides: false });
      const home = household(b);
      if (q.is === 'window' || q.is === 'balcony') this.window(x, y, w, t, .02, q.behind, b.seed);
      if (home) {
        // Combine the same screen with the original glass. The opaque
        // rectangle replaces the narrow top face of the distant sill.
        const l = mid + home.left, r = mid + home.right, low = y + home.foot, top = y + home.top;
        this.face([[l, low, .045], [r, low, .045], [r, top, .045], [l, top, .045]],
          IS.part, home.paint, [.65, .65, .9, .9], r - l, top - low, home.flat);
      }
      if (q.is === 'window') {
        this.box(x - .1, y - .1, 0, x + w + .1, y, .16, SLAB, { sides: false, under: false, top: !home });
        if (q.kind === 'shutters') { const e = home ? leafWidth(b) : Math.min(w * .46, (b.wide - w) / 2 - .04); if (e > .1) for (const p of [x - e - .02, x + w + .02]) this.face([[p, y - .03, .05], [p + e, y - .03, .05], [p + e, y + t + .03, .05], [p, y + t + .03, .05]], IS.ribs, home?.paint ?? dye, [.8, .8, 1, 1], e, t, b.seed); }
      } else if (q.is === 'balcony') {
        const l = b.x + b.wide * .06, r = b.x + b.wide * .94, o = .95, foot = y - .04, top = y + 1; this.box(l, foot - .14, 0, r, foot, o, SLAB, { big: true }); const low = Math.max(b.shadeFrom ?? 0, foot - 1.3);
        if (low < foot - .14) this.wall(b, wash, l - .05, low, r + .05, foot - .14, .008, .3, 1);
        if (q.rail === 'wall') { const c: RGB = hash(b.seed + 89) < .5 ? [wash[0] * 1.15, wash[1] * 1.15, wash[2] * 1.15] : dye; this.box(l, foot, o - .08, r, top, o, c, { under: false, sides: false, top: !home, seed: b.seed, big: true }); for (const e of [l, r]) this.face([[e, foot, 0], [e, foot, o], [e, top, o], [e, top, 0]], IS.part, c, [.4, .7, .85, .6], o, 1); }
        else { this.face([[l, foot, o], [r, foot, o], [r, top, o], [l, top, o]], IS.bars, IRON, [1, 1, 1, 1], r - l, 1); for (const e of [l, r]) this.face([[e, foot, 0], [e, foot, o], [e, top, o], [e, top, 0]], IS.bars, IRON, [.6, 1, 1, .6], o, 1); this.box(l, top - .02, o - .05, r, top + .03, o + .01, IRON, { sides: false, under: false, top: !home }); }
        if (!home && hash(b.seed + 7) < .4 && !phone) { const c = l + (r - l) * (.12 + .5 * hash(b.seed + 8)); this.box(c, foot, .2, c + .5, foot + .7 + .5 * hash(b.seed + 9), .7, pick([[.16, .1, .06], [.05, .11, .04], [.2, .2, .2]] as RGB[], b.seed + 10), { under: false }); }
      } else if (q.is === 'shutter') {
        const up = (q.up ?? 0) * t; this.face([[x, y + up, .02], [x + w, y + up, .02], [x + w, y + t, .02], [x, y + t, .02]], IS.ribs, SHUTTERS[Math.floor(dice(b.seed * 5 + 3)() * SHUTTERS.length)]!, [.75, .75, .5, .5], w, t - up, b.seed); if (up > .1) this.pane(x, y, w, up, .015, ROOMS.workshop, .5, 0, 0, false, b.seed);
      } else if (q.is === 'door') {
        if (q.home || q.to) this.pane(x, y, w, t, .02, q.home ? GLASS_ROOM[q.home] : ROOMS.corridor, .8, 1, 0, false, b.seed); else this.face([[x, y, .02], [x + w, y, .02], [x + w, y + t, .02], [x, y + t, .02]], IS.ribs, pick([[.06, .16, .12], [.2, .07, .04], [.12, .11, .1]] as RGB[], b.seed + 3), [.8, .8, .55, .55], w, t, b.seed);
        this.box(x - .16, y + t + .5, 0, x + w + .16, y + t + .58, .6, TIN); if (q.lit > 0) this.face([[mid - .16, y + t + .14, .16], [mid + .16, y + t + .14, .16], [mid + .16, y + t + .34, .16], [mid - .16, y + t + .34, .16]], IS.glows, [1, .66, .34], [.7], .32, .2);
      } else if (q.is === 'shop') {
        const s = SELLS[q.trade], cool = s.light[2] > .9; this.pane(x, y, w, t, .02, s.room, 1, cool ? 2 : hash(b.seed + 4) < .5 ? 0 : 1, 0, hash(b.seed + 5) < .6, b.seed); this.box(x + w * .03, y, .02, x + w * .72, y + .92, b.insetCounter ? .055 : .3, [.2, .12, .07], { under: false }); if (hash(b.seed + 6) < .7) this.face([[x, y + t - .12, .06], [x + w, y + t - .12, .06], [x + w, y + t - .06, .06], [x, y + t - .06, .06]], IS.glows, s.colour, [.9], w, .06, 0, [1, 1]);
      }
    } else if (q.is === 'box') {
      const w = b.wide * .44, c = b.x + b.wide / 2, t = b.y + b.high * .8, skin: RGB = q.tin ? TIN : [wash[0] * .9, wash[1] * .9, wash[2] * .9]; this.box(c - w, b.y + .1, 0, c + w, t, q.out, skin, { front: q.tin ? IS.ribs : IS.part, seed: b.seed, big: true }); this.window(c - w + .1, b.y + .95, 2 * w - .2, t - b.y - 1.15, q.out + .02, q.behind, b.seed); this.wall(b, wash, c - w, Math.max(0, b.y - 1), c + w, b.y + .1, .008, .35, 1);
    }
    for (const it of b.hung) this.hung(b, it, wash, dye, phone);
  }
  /** A room that a tenant built on to a house, or a balcony closed in: a parapet of tin or plaster, a band of glass over it in every storey, a lid. Both long sides have it: one never sees the one in the wall */
  block([x, y, z, l, h, w, yaw, tint, no]: Stuck): void {
    const long = l >= w, wide = long ? l : w, deep = long ? w : l, foot = y - h / 2, base = [16, 8, 0].map((n) => (((tint >> n) & 255) / 255) ** 2), mean = base[0]! * .3 + base[1]! * .55 + base[2]! * .15;
    const skin = [.93, 1, 1.08].map((v, i) => (base[i]! * .3 + mean * v * .5 + .05) * .62) as unknown as RGB, tin = hash(no + 3) < .4, rows = Math.max(1, Math.round(h / 2.9)), high = h / rows, home = hash(no + 5) < .35 ? .15 : .6;
    for (const half of [0, 1, 2, 3]) {
      const end = half > 1, a = yaw + (long === end ? Math.PI / 2 : 0) + (half % 2 ? Math.PI : 0), W = end ? deep : wide, D = end ? wide : deep, cs = Math.cos(a), sn = Math.sin(a);
      this.f = { id: '', at: [x + sn * D / 2 - cs * W / 2, foot, z + cs * D / 2 + sn * W / 2], turn: a * 180 / Math.PI, wide: W, high: h, deep: D, seed: no, street: false, free: 0, reach: 3, bays: [] };
      this.face([[0, 0, 0], [W, 0, 0], [W, h, 0], [0, h, 0]], IS.part, skin, [.7, .7, 1, 1], W, h, no); if (half === 0) { this.face([[0, h, 0], [W, h, 0], [W, h, -D], [0, h, -D]], IS.part, TIN, [1], W, D); this.tiny(() => { this.face([[0, 0, -D], [W, 0, -D], [W, 0, 0], [0, 0, 0]], IS.part, skin, [.2], W, D); }); }
      if (W < 1.1 || high < 1.9) continue; const cols = Math.max(1, Math.round(W / 1.7)), one = (W - .24) / cols;
      for (let r = 0; r < rows; r++) {
        const low = r * high, sill = low + Math.min(1.05, high * .38), top = low + high - .32; if (tin && !end) this.tiny(() => { this.face([[0, low, .02], [W, low, .02], [W, sill - .06, .02], [0, sill - .06, .02]], IS.ribs, TIN, [.6, .6, .85, .85], W, sill - low, no); });
        for (let c = 0; c < cols; c++) { const s = no * 13 + r * 57 + c * 7 + half * 131, lit = hash(s) < home ? .45 + .5 * hash(s + 1) : 0; this.pane(.12 + c * one + .04, sill, one - .08, top - sill, .03, ROOMS.living, lit, hash(s + 2) < .08 ? 2 : hash(s + 2) < .5 ? 0 : 1, hash(s + 3), lit > 0 && hash(s + 4) < .25, s); }
      }
    }
  }
  private hung(b: Bay, it: Hung, wash: RGB, dye: RGB, phone: boolean): void {
    const c = b.x + b.wide / 2 + it.x, l = c - it.wide / 2, r = c + it.wide / 2, y = b.y + it.y, t = y + it.high, o = it.out, s = it.seed, under = (z: number, deep: number, dark: number): void => { const foot = Math.max(0, z - deep); if (z - foot > .1) this.wall(b, wash, Math.max(b.x, l - .06), foot, Math.min(b.x + b.wide, r + .06), z, .008, dark, 1); };
    switch (it.is) {
      case 'cage': this.face([[l, y, o], [r, y, o], [r, t, o], [l, t, o]], IS.bars, IRON, [.8, .8, 1, 1], it.wide, it.high, 1); this.tiny(() => { for (const e of [l, r]) this.face([[e, y, 0], [e, y, o], [e, t, o], [e, t, 0]], IS.bars, IRON, [.5, .8, 1, .7], o, it.high, 1); }); this.box(l, y - .05, 0, r, y, o, IRON, { sides: false, top: false }); this.box(l - .03, t, 0, r + .03, t + .04, o + .05, TIN, { sides: false, under: false }); if (hash(s + 21) < .45 && !phone) this.box(l + .1, y, .04, l + .1 + it.wide * .5, y + .3, o - .04, pick([[.05, .12, .04], [.3, .1, .06], [.3, .28, .22]] as RGB[], s + 22), { under: false }); under(y - .05, .7, .45); break;
      case 'hood': { const c2: RGB = hash(s + 31) < .5 ? TIN : [dye[0] * .7, dye[1] * .7, dye[2] * .7]; this.tiny(() => { this.slope(l, r, t, y, .02, o, c2, IS.ribs, .07); }); this.wall(b, wash, Math.max(b.x, l), y - .02, Math.min(b.x + b.wide, r), t, .006, .5, .3); break; }
      // (the light of the shop below falls on its underside)
      case 'awning': this.slope(l, r, t, y, .04, o, pick(CLOTH, s + 41), hash(s + 42) < .5 ? IS.stripes : IS.part, .22, b.fill.is === 'shop' || (b.fill.is === 'window' && b.fill.behind.lit > 0)); break;
      case 'airbox': if (phone) break; this.box(l, y, .06, r, t, o, COOLER, { front: IS.ribs, seed: s }); under(y, .9, .5); break;
      case 'pipe': if (phone) break; this.box(l, y, 0, r, t, .12, hash(s + 51) < .4 ? [.16, .075, .045] : [.13, .13, .125], { under: false, top: false }); break;
      case 'board': { this.box(l, y, 0, r, t, .12, it.lit ? [.2, .07, .035] : [.1, .075, .055], { big: true }); if (it.lit && it.high > .2) { const w = it.wide * .34; this.face([[c - w, y + it.high * .22, .135], [c + w, y + it.high * .22, .135], [c + w, t - it.high * .22, .135], [c - w, t - it.high * .22, .135]], IS.glows, SELLS[it.trade ?? 'tea'].colour, [.75], w * 2, it.high * .56, s, [TRADES.indexOf(it.trade ?? 'tea') + 2, Math.min(1, Math.min(it.wide - .3, (it.high - .14) * signShape(SELLS[it.trade ?? 'tea'].word)) / (w * 2))]); } break; }
      case 'washing': { this.box(l, t - .03, o * .72, r, t, o * .72 + .03, IRON, { sides: false, under: false }); let x = l + .06; for (let i = 0; x < r - .3 && i < (phone ? 3 : 7); i++) { const w = .28 + .3 * hash(s + 60 + i), d = .45 + .5 * hash(s + 70 + i); if (x + w > r) break; if (hash(s + 80 + i) < .8) this.face([[x, t - d, o * .72 + .01], [x + w, t - d, o * .74 + .06], [x + w, t - .02, o * .72 + .01], [x, t - .02, o * .72 + .01]], IS.part, pick(LINEN, s + 90 + i), [.8, .9, 1, 1], w, d, s + i); x += w + .06; } break; }
    }
  }
  /** a sheet that slopes down from the wall, dark from below, with a lip or a valance at its edge */
  private slope(l: number, r: number, top: number, foot: number, z: number, o: number, colour: RGB, is: number, lip: number, lit = false): void {
    const w = r - l, d = Math.hypot(o - z, top - foot); this.face([[l, foot, o], [r, foot, o], [r, top, z], [l, top, z]], is, colour, [1, 1, .8, .8], w, d); this.face([[l, top - .015, z], [r, top - .015, z], [r, foot - .015, o], [l, foot - .015, o]], lit ? IS.glows : IS.part, lit ? [.5 + colour[0] * .5, .3 + colour[1] * .3, .12 + colour[2] * .2] : colour, lit ? [.16, .16, .07, .07] : [.22, .22, .4, .4], w, d); this.face([[l, foot - lip, o], [r, foot - lip, o], [r, foot, o], [l, foot, o]], is, colour, [.75, .75, .95, .95], w, lip);
  }
  /** the faces of the boxes that are no wall with bays: tops, undersides. `rgb`: their houses' colour */
  rest(pos: ArrayLike<number>, nrm: ArrayLike<number>, tone: ArrayLike<number>, index: ArrayLike<number>, rgb: (corner: number) => number): void {
    const had = new Map<number, number>(); for (let i = 0; i < index.length; i++) {
      const v = index[i]!; let k = had.get(v); if (k === undefined) { k = this.pos.length / 3; had.set(v, k); const c = rgb(v); this.pos.push(pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!); this.nrm.push(nrm[v * 4]!, nrm[v * 4 + 1]!, nrm[v * 4 + 2]!, 0); this.tone.push(tone[v * 4]! & 127, 0, 0, tone[v * 4 + 3]!); this.put.push(IS.top, 0, 0, nrm[v * 4 + 1]! < -90 ? 90 : 255); this.by.push((c >> 16) & 255, (c >> 8) & 255, c & 255, 0); } this.index.push(k);
    }
  }
  /** one triangle, for a material that has to be there before the first cell */
  seed(): Plain { this.rest([0, 0, 0, .01, 0, 0, 0, 0, .01], [0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0, 0], new Uint8Array(12), [0, 1, 2], () => 0); return this.done(); }
  done(): Plain {
    const a = (name: string, array: Float32Array | Int8Array | Uint8Array, size: number) => ({ name, array, size, normalized: size === 4 });
    return { attrs: [a('position', new Float32Array(this.pos), 3), a('normal', new Int8Array(this.nrm), 4), a('tone', new Uint8Array(this.tone), 4), a('aPut', new Uint8Array(this.put), 4), a('aBy', new Uint8Array(this.by), 4)], index: new Uint32Array([...this.index, ...this.little]) } as Plain;
  }
}
