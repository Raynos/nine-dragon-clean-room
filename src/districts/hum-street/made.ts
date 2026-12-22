// What the electricians of Hum Street work at, sell and have hanging over their heads. Everything is drawn with its front to +z.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { BARE, BLACK, BRASS, CHINA, DARK, ENAMEL, INOX, PLANK, PLASTICS, RUB, STEEL, WOOD, WORN_INOX, ball, between, can, dyed, p, painted, pick, plain, plastic, turned, wire, worn, type Dice, type RGB } from '../../look/things/make';
import { wheel } from '../../look/things/work';

export const RUST: Paint = p('metal-flaking', [.62, .42, .32], { wet: .3, grime: .8 }), IRON: Paint = p('metal-flaking', [.46, .48, .5], { wet: .35, grime: .8 }), GREEN: Paint = painted([.12, .2, .16], { grime: .7 }), GREY: Paint = painted([.2, .22, .22], { grime: .6 });
export const YELLOW: Paint = p('concrete-plain', [2, 1.35, .16], { grime: .55, wet: .3 }), RUBBER: Paint = plain([.022, .022, .025], { wet: .35 }), COPPER: Paint = plain([.62, .24, .09], { metal: 1, wet: .6 });
export const WARM: RGB = [1, .72, .42], COLD: RGB = [.72, .92, 1], LIVE: RGB = [1, .06, .03];
const GLASS = (c: RGB, glow: number): Paint => plain(c, { wet: 1, glow }), CASES: readonly RGB[] = [[.3, .12, .05], [.42, .36, .24], [.08, .2, .2], [.36, .05, .04], [.16, .09, .05], [.1, .16, .28]];

/** a small red lamp on whatever is live: a cage of two hoops on a foot. It throws no light of its own; `lit` ones do */
export function live(s: Shape, at: V3, lit = false): void {
  can(s, at, .035, .03, IRON, 8); ball(s, [at[0], at[1] + .065, at[2]], .034, GLASS(LIVE, .85), 8); if (lit) s.lamp({ at: [at[0], at[1] + .1, at[2] + .12], colour: LIVE, power: 5, reach: 3.2, kind: 'sign' });
  for (const k of [0, 1]) s.tube(Array.from({ length: 7 }, (_, i): V3 => { const a = Math.PI * i / 6; return [at[0] + (k ? 0 : Math.cos(a) * .045), at[1] + .02 + Math.sin(a) * .09, at[2] + (k ? Math.cos(a) * .045 : 0)]; }), .004, IRON, 4);
}
/** An enamel shade on its cord, `drop` below `at`. `lit` 0: dark */
export function workLamp(s: Shape, at: V3, drop: number, o: { colour?: RGB; power?: number; reach?: number; q?: number; shade?: Paint } = {}): void {
  const q = o.q ?? .2, y = at[1] - drop, c = o.colour ?? WARM; wire(s, at, [at[0], y + q * .85, at[2]], 0, .006, BLACK, 1); turned(s, [at[0], y, at[2]], [[q, 0], [q * .92, q * .2], [q * .42, q * .52], [q * .3, q * .85], [0, q * .92]], o.shade ?? GREEN, 14); turned(s, [at[0], y, at[2]], [[q * .3, q * .5], [q * .9, q * .16], [q * .98, 0]], ENAMEL, 12);
  ball(s, [at[0], y + q * .12, at[2]], q * .3, GLASS([c[0], c[1] * .95, c[2] * .85], .95), 8); if (o.power !== 0) s.lamp({ at: [at[0], y - .12, at[2]], colour: c, power: o.power ?? 34, reach: o.reach ?? 7, kind: 'lamp' });
}
/** a tube light in its trough, `long` along x, that shines down */
export function trough(s: Shape, at: V3, long: number, power = 26, colour: RGB = COLD): void {
  const [x, y, z] = at; s.box([x - long / 2, y, z - .07], [x + long / 2, y + .05, z + .07], GREY); s.tube([[x - long / 2 + .05, y - .02, z], [x + long / 2 - .05, y - .02, z]], .018, GLASS(colour, .9), 6); if (power) s.lamp({ at: [x, y - .16, z], colour, power, reach: 7, kind: 'lamp' });
}

// ---- what lies on the benches and stands on the shelves: all round the middle of its foot
export function radio(s: Shape, r: Dice, on = r() < .3): void {
  const w = between(r, .15, .24), h = w * between(r, 1.15, 1.45), d = between(r, .09, .13), c = r() < .55 ? WOOD : dyed(pick(r, CASES), { wet: .5, grime: .4 }), z = d;
  s.box([-w, 0, -d], [w, h, d], c, { bevel: .02 }); s.box([-w * .86, h * .42, z], [w * .86, h * .9, z + .004], dyed([.34, .27, .16], { grime: .6 })); for (let i = 0; i < 5; i++) s.box([-w * .8, h * (.48 + i * .08), z + .004], [w * .8, h * (.495 + i * .08), z + .01], c, { skip: 'xXyYz' });
  s.box([-w * .8, h * .22, z], [w * .8, h * .36, z + .006], on ? GLASS([1, .62, .2], .5) : plain([.3, .26, .16], { wet: .9 })); s.box([-w * .8 + r() * w * 1.4, h * .22, z + .006], [-w * .8 + r() * w * 1.4 + .006, h * .36, z + .009], plain([.6, .04, .02])); for (const k of [-1, 0, 1]) can2(s, [k * w * .6, h * .11, z], .022, .025, k ? BRASS : BLACK);
}
/** a knob or a dial: a short cylinder that looks at +z */
export function can2(s: Shape, at: V3, q: number, deep: number, paint: Paint, face: Paint = paint): void { wheel(s, [at[0], at[1], at[2] + deep / 2], q, deep, paint, face, 12); }
/** a round meter with its needle */
export function dial(s: Shape, at: V3, q: number, needle: number, on = false): void {
  can2(s, at, q, .05, BLACK, BLACK); can2(s, [at[0], at[1], at[2] + .05], q * .84, .004, BRASS, on ? GLASS([1, .86, .6], .28) : CHINA); const a = Math.PI * (.85 - .7 * needle), c = Math.cos(a), t = Math.sin(a), z = at[2] + .058; s.tube([[at[0] - c * q * .15, at[1] - q * .3 - t * q * .15, z], [at[0] + c * q * .7, at[1] - q * .3 + t * q * .7, z]], .005, plain([.5, .03, .02]), 4);
}
/** a house meter: a dark case, a glass front, the wheel and the figures behind it */
export function houseMeter(s: Shape, at: V3, r: Dice): void {
  const [x, y, z] = at; s.box([x - .11, y, z], [x + .11, y + .3, z + .09], dyed([.05, .055, .06], { wet: .5 }), { bevel: .015 }); s.box([x - .08, y + .1, z + .09], [x + .08, y + .26, z + .1], plain([.5, .48, .4], { wet: 1 })); s.box([x - .055, y + .2, z + .1], [x + .055, y + .235, z + .103], BLACK); s.box([x - .06, y + .15, z + .1], [x + .06, y + .158, z + .104], WORN_INOX); can2(s, [x, y + .05, z + .085], .018, .02, r() < .3 ? GLASS(LIVE, .7) : BRASS);
}
/** the head of a fan that looks at +z: ring, hub and blades, or with `bare` the blades alone. `bent` is the one everybody hears */
export function fanHead(s: Shape, at: V3, q: number, o: { blades?: number; paint?: Paint; turn?: number; bent?: boolean; bare?: boolean } = {}): void {
  const [x, y, z] = at, n = o.blades ?? 4, c = o.paint ?? painted([.1, .22, .2]); if (!o.bare) { for (const [rr, dz, t] of [[q, .05, .008], [q, -.05, .006], [q * .55, .075, .004]] as const) s.tube(Array.from({ length: 21 }, (_, i): V3 => [x + Math.cos(i / 20 * 6.2832) * rr, y + Math.sin(i / 20 * 6.2832) * rr, z + dz]), t, INOX, 4); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; s.tube([[x + Math.cos(a) * .04, y + Math.sin(a) * .04, z + .085], [x + Math.cos(a) * q, y + Math.sin(a) * q, z + .05]], .003, INOX, 3); } can2(s, [x, y, z - .2], q * .28, .17, c); }
  blades(s, [x, y, z], q * .9, n, c, o.turn ?? 0, o.bent);
}
export function blades(s: Shape, [x, y, z]: V3, q: number, n: number, paint: Paint, turn = 0, bent = false): void {
  can2(s, [x, y, z - .02], q * .2, .05, paint, BRASS); for (let i = 0; i < n; i++) { const a = turn + i / n * 6.2832, on = (l: number, w: number, dz: number): V3 => [x + Math.cos(a) * l - Math.sin(a) * w, y + Math.sin(a) * l + Math.cos(a) * w, z + dz], b = bent && !i ? .07 : 0; const A = on(q * .15, -q * .1, -.02), B = on(q * .95, -q * .3, -.03 + b), C = on(q, q * .22, .03 + b), D = on(q * .2, q * .12, .02); s.quad(A, B, C, D, paint); s.quad(D, C, B, A, paint); }
}
/** a bulb of any size, its cap up. `glow` 0: a dead one */
export function bulb(s: Shape, at: V3, q: number, glow: number, colour: RGB = [1, .74, .4]): void { const [x, y, z] = at; turned(s, [x, y, z], [[0, 0], [q * .7, q * .25], [q, q], [q * .8, q * 1.6], [q * .42, q * 2.2]], glow ? GLASS(colour, glow) : plain([.4, .4, .38], { wet: 1 }), 9); turned(s, [x, y + q * 2.2, z], [[q * .42, 0], [q * .42, q * .8], [0, q * .85]], BRASS, 8); }
/** a table lamp under a shade of cloth or glass */
export function tableLamp(s: Shape, r: Dice, on: boolean, colour: RGB): void {
  const h = between(r, .28, .46), q = between(r, .11, .17), foot = pick(r, [BRASS, CHINA, dyed([.05, .16, .13], { wet: .8 }), dyed([.3, .04, .03], { wet: .8 })]); turned(s, [0, 0, 0], [[.075, 0], [.07, .02], [.022, .04], [.045, h * .35], [.02, h * .62], [.012, h]], foot, 10); turned(s, [0, h * .78, 0], [[q, 0], [q * .55, q * 1.15]], on ? GLASS(colour, .5) : dyed(colour.map((v) => v * .5) as unknown as RGB, { grime: .5 }), 12);
}
/** an electric motor on its feet, its shaft to +x; with `open` one sees the copper */
export function motor(s: Shape, r: Dice, q: number, open = r() < .5): void {
  const long = q * 2.3, c = pick(r, [GREEN, GREY, painted([.08, .16, .26]), RUST]), y = q * 1.12, ring = (x0: number, x1: number, a: number, paint: Paint): void => { const n = 14; for (let i = 0; i < n; i++) { const t = i / n * 6.2832, u = (i + 1) / n * 6.2832; s.quad([x0, y + Math.sin(u) * a, Math.cos(u) * a], [x0, y + Math.sin(t) * a, Math.cos(t) * a], [x1, y + Math.sin(t) * a, Math.cos(t) * a], [x1, y + Math.sin(u) * a, Math.cos(u) * a], paint); } }, face = (x: number, a: number, paint: Paint): void => s.at([x, y, 0], 90, () => can2(s, [0, 0, -.01], a, .012, paint));
  ring(-long / 2, long / 2, q, c); for (let i = 1; i < 6; i++) ring(-long / 2 + long * i / 6 - .008, -long / 2 + long * i / 6 + .008, q * 1.08, c); face(long / 2, q, c); s.at([-long / 2, y, 0], 180, () => s.at([0, 0, 0], 90, () => can2(s, [0, 0, -.01], q, .012, c))); if (open) { face(long / 2 + .012, q * .86, COPPER); face(long / 2 + .02, q * .5, BLACK); }
  s.tube([[long / 2, y, 0], [long / 2 + q * .7, y, 0]], q * .14, INOX, 8, true); s.box([-long * .4, 0, -q * .9], [long * .4, q * .22, q * .9], c, { bevel: .01 }); s.box([-q * .3, y + q * .9, -q * .3], [q * .3, y + q * 1.3, q * .3], c, { bevel: .01 });
}
/** wire in a ring, lying, or with `up` hanging before a wall */
export function coil(s: Shape, at: V3, q: number, paint: Paint, up = false, n = 3): void { for (let j = 0; j < n; j++) { const a = q * (1 - j * .1), e = j * q * .16; s.tube(Array.from({ length: 15 }, (_, i): V3 => { const t = i / 14 * 6.2832; return up ? [at[0] + Math.cos(t) * a, at[1] + Math.sin(t) * a * 1.12, at[2] + e * .6] : [at[0] + Math.cos(t) * a, at[1] + e + q * .1, at[2] + Math.sin(t) * a]; }), q * .1, paint, 5); } }
/** a television with its tube, on or dead */
export function set(s: Shape, r: Dice, w: number, on: boolean): void {
  const h = w * .8, d = w * .7, c = r() < .5 ? WOOD : dyed(pick(r, CASES), { wet: .5, grime: .4 }), z = d / 2; s.box([-w / 2, .03, -d / 2], [w / 2, h, z], c, { bevel: .02 }); for (const k of [-1, 1]) s.box([k * w * .36 - .02, 0, -d * .3], [k * w * .36 + .02, .03, d * .3], BLACK); s.box([-w * .44, h * .16, z], [w * .24, h * .92, z + .012], BLACK, { bevel: .008 });
  const X = w * .3, Y = h * .33, cx = -w * .1, cy = h * .54, k = between(r, .7, 1.1), a = on ? GLASS([.5 * k, .74 * k, 1 * k], .42) : plain([.02, .035, .035], { wet: 1 }), m = s.point([cx, cy, z + .05], [0, 0, 1], 0, 0, a), rim = Array.from({ length: 12 }, (_, i) => { const t = i / 12 * 6.2832, f = 1 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))) ** .8; return s.point([cx + Math.cos(t) * X * f, cy + Math.sin(t) * Y * f, z + .014], [Math.cos(t) * .5, Math.sin(t) * .5, .7], 0, 0, a); }); for (let i = 0; i < 12; i++) s.tri(m, rim[i]!, rim[(i + 1) % 12]!);
  for (const [j, q] of [[0, .035], [1, .028]] as const) can2(s, [w * .36, h * (.8 - j * .16), z], q * w * 2, .02, j ? BLACK : INOX); for (let i = 0; i < 4; i++) s.box([w * .28, h * (.24 + i * .06), z], [w * .44, h * (.26 + i * .06), z + .004], BLACK, { skip: 'xXyYz' }); if (r() < .4) for (const q of [-1, 1]) s.tube([[0, h, 0], [q * w * .4, h + w * .55, -.03]], .004, INOX, 3);
}
export function battery(s: Shape, r: Dice): void { const c = pick(r, [BLACK, dyed([.05, .1, .08], { wet: .4 }), dyed([.2, .05, .04], { wet: .4 })]); s.box([-.15, 0, -.09], [.15, .2, .09], c, { bevel: .01 }); s.box([-.14, .2, -.08], [.14, .215, .08], dyed([.12, .11, .1])); for (const k of [-1, 1]) can(s, [k * .1, .215, .04], .016, .035, k > 0 ? plain([.45, .05, .03]) : INOX, 7); }
export function flatIron(s: Shape, r: Dice): void { const c = pick(r, PLASTICS); s.sweep([[-.055, 0], [.055, 0], [.045, .035], [-.045, .035]], [[-.12, 0, 0], [.07, 0, 0]], INOX, { ends: true }); s.box([-.11, .035, -.04], [.07, .06, .04], dyed(c, { wet: .6 }), { bevel: .015 }); s.tube([[-.09, .06, 0], [-.07, .13, 0], [.03, .13, 0], [.05, .06, 0]], .013, BLACK, 6); }
/** A stoneware insulator, brown or white, `h` high */
export function insulator(s: Shape, at: V3, h: number, white = false): void { const q = h * .24, line: [number, number][] = [[q * .6, 0]]; for (let i = 0; i < 4; i++) line.push([q * 1.3, h * (.1 + i * .22)], [q * .7, h * (.2 + i * .22)]); line.push([q * .5, h], [0, h]); turned(s, at, line, white ? CHINA : dyed([.2, .07, .035], { wet: 1, grime: .3 }), 10); }
/** what lies about where somebody is at work: an iron on its rest, a roll of solder, pliers, valves, and a thing with its back off */
export function work(s: Shape, r: Dice, w: number, y: number, z: number): void {
  s.at([-w * .3, y, z], 10, () => { s.box([-.16, 0, -.1], [.16, .035, .1], painted([.16, .18, .17]), { bevel: .006 }); for (let i = 0; i < 5; i++) { const x = -.12 + i * .06; if (i % 2) can(s, [x, .035, -.03], .016, .075, plain([.55, .4, .22], { wet: 1, glow: i === 1 ? .35 : 0 }), 8); else s.box([x - .018, .035, .01], [x + .018, .07, .06], pick(r, [COPPER, BLACK, BRASS])); } for (let i = 0; i < 4; i++) wire(s, [-.13 + i * .07, .04, .07], [-.05 + i * .06, .04, -.07], -.06, .003, plain(pick(r, PLASTICS)), 4); });
  s.at([w * .06, y, z + .06], -25, () => { can(s, [0, 0, 0], .045, .012, DARK, 10); s.tube([[0, .05, 0], [.17, .1, 0]], .009, INOX, 6, true); s.tube([[.17, .1, 0], [.3, .135, 0]], .014, WOOD, 6, true); wire(s, [.3, .135, 0], [.42, 0, .1], .02, .004); s.box([-.03, .012, -.01], [-.01, .06, .01], DARK); s.box([.02, .012, -.01], [.04, .07, .01], DARK); });
  for (let i = 0; i < 5; i++) s.at([between(r, -w * .1, w * .42), y, z + between(r, -.12, .16)], r() * 360, () => { const k = r(); if (k < .4) { for (const q of [-1, 1]) s.tube([[-.1, .012, q * .028], [0, .012, 0], [.05, .012, -q * .01]], .009, plastic(PLASTICS[0]!), 5, true); } else if (k < .7) { s.tube([[-.09, .014, 0], [0, .014, 0]], .014, plastic(pick(r, PLASTICS)), 6, true); s.tube([[0, .014, 0], [.1, .014, 0]], .004, INOX, 4, true); } else coil(s, [0, 0, 0], .05, INOX, false, 2); });
}
/** a board of switches behind an open front: slate, copper knives, white fuses, dials over them and red lamps, `w` wide and `h` high */
export function switchboard(s: Shape, r: Dice, w: number, h: number, rows = 3): void {
  s.box([-w / 2, .1, -.32], [w / 2, h, -.02], GREY, { bevel: .015 }); s.box([-w / 2 + .05, .5, -.02], [w / 2 - .05, h - .06, .005], dyed([.045, .05, .055], { wet: .5, grime: .4 })); s.box([-w / 2 - .02, 0, -.34], [w / 2 + .02, .1, .02], DARK);
  const n = Math.max(2, Math.round(w / .3)), gap = (w - .16) / n, top = h - .28; for (let i = 0; i < n; i++) { const x = -w / 2 + .08 + (i + .5) * gap; if (i % 2 === 0 || n < 4) dial(s, [x, top, .005], .095, r(), r() < .6); else { live(s, [x - .05, top, .04]); can2(s, [x + .05, top + .05, .005], .024, .02, r() < .5 ? GLASS([.2, 1, .45], .7) : GLASS(LIVE, .8)); }
    for (let j = 0; j < rows; j++) { const y = .72 + j * (top - .95) / rows, up = r() < .75; for (const k of [-1, 1]) { s.box([x + k * .045 - .014, y, .005], [x + k * .045 + .014, y + .05, .04], COPPER); s.box([x + k * .045 - .014, y + .2, .005], [x + k * .045 + .014, y + .25, .04], COPPER); s.tube([[x + k * .045, y + .03, .03], [x + k * .045, y + (up ? .23 : .13), up ? .03 : .17]], .009, COPPER, 5, true); } const hy = y + (up ? .23 : .13), hz = up ? .045 : .185; s.tube([[x - .07, hy, hz], [x + .07, hy, hz]], .013, BLACK, 6, true); s.box([x - .03, y - .1, .005], [x + .03, y - .03, .05], CHINA, { bevel: .008 }); } }
  for (const x of [-w * .3, w * .3]) s.box([x - .1, .2, -.02], [x + .1, .4, -.012], DARK);
}
/** a transformer behind a yellow line: ribbed tank, three insulators, copper out of the top */
export function transformer(s: Shape, seed: number): void {
  const w = .42, d = .28; s.box([-w, .12, -d], [w, 1.05, d], GREEN, { bevel: .02 }); for (let i = 0; i < 9; i++) for (const k of [-1, 1]) s.box([-w + .05 + i * .093, .2, k > 0 ? d : -d - .09], [-w + .07 + i * .093, .95, k > 0 ? d + .09 : -d], GREEN, { skip: k > 0 ? 'z' : 'Z' }); s.box([-w - .03, 1.05, -d - .03], [w + .03, 1.1, d + .03], IRON, { bevel: .01 }); for (const x of [-w * .8, w * .8]) s.box([x - .05, 0, -d], [x + .05, .12, d], IRON);
  for (let i = 0; i < 3; i++) { const x = -.26 + i * .26; insulator(s, [x, 1.1, 0], .3, seed % 2 === 0); wire(s, [x, 1.4, 0], [x * 1.6, 2.7, -.1], .02, .016, RUBBER, 5); } dial(s, [.2, .74, d + .09], .07, .7); live(s, [-w * .8, 1.1, d * .5], true);
}
/** the tread plates over a row that is live, with a yellow line on both sides: from the origin along +x */
export function liveRow(floor: Shape, s: Shape, long: number, wide = .42): void {
  const n = Math.round(long / 1.05), step = long / n; for (let i = 0; i < n; i++) { const x = i * step, k = .8 + (i * 7 % 5) * .08; floor.quad([x + .012, .014, wide / 2], [x + step - .012, .014, wide / 2], [x + step - .012, .014, -wide / 2], [x + .012, .014, -wide / 2], p('metal-sheet', [k, k, k * 1.04], { wet: .6, grime: .7 })); if (i % 3 === 1) for (const e of [.05, step - .05]) for (const z of [-wide / 2 + .05, wide / 2 - .05]) can(s, [x + e, .014, z], .014, .006, BRASS, 6); }
  for (const z of [-1, 1]) for (let i = 0; i < n * 2; i++) { const x = i * step / 2, worn2 = (i * 13 + (z > 0 ? 5 : 0)) % 7; if (worn2 === 3) continue; floor.quad([x + (worn2 === 1 ? .12 : 0), .016, z * (wide / 2 + .1) + .045], [x + step / 2, .016, z * (wide / 2 + .1) + .045], [x + step / 2, .016, z * (wide / 2 + .1) - .045], [x + (worn2 === 1 ? .12 : 0), .016, z * (wide / 2 + .1) - .045], YELLOW); }
}
/** the drop side: steel posts, two pipes and a kick plate, with a sheet of tin here and there; along +x */
export function edgeRail(s: Shape, long: number, seed: number): void {
  const n = Math.max(1, Math.round(long / 1.5)), step = long / n; for (let i = 0; i <= n; i++) { s.box([i * step - .03, -.3, -.03], [i * step + .03, 1.12, .03], IRON); s.box([i * step - .07, -.02, -.07], [i * step + .07, .012, .07], IRON); } for (const [y, q] of [[1.1, .028], [.62, .02]] as const) s.tube([[0, y, 0], [long, y, 0]], q, y > 1 ? RUST : IRON, 7, true); s.box([0, .02, -.01], [long, .16, .012], RUST);
  for (let i = 0; i < n; i++) if ((i * 5 + seed) % 7 < 2) s.box([i * step + .04, .18, -.018], [(i + 1) * step - .04, 1.04, -.004], p('roof-tin', [.9, .8 + (i % 3) * .12, .75], { grime: .9, wet: .3 }), { skip: 'xX' });
}
export { BARE, BLACK, BRASS, CHINA, DARK, ENAMEL, INOX, PLANK, RUB, STEEL, WOOD, WORN_INOX, between, can, dyed, p, painted, pick, plain, plastic, turned, wire, worn };
