// What stands about in the carousel yard and isn't out of the kit, drawn and solid out of the same numbers (where.ts): the cords of bulbs from the mast to the houses, the booth with the crank and the
// bell, the wall of pinwheels, the light. For the worker: no pictures, no `document`.
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { boards } from '../riverside/crossing';
import { knob, loose } from './animals';
import { ARCHES, BOOTH, CORDS, FENCES, ROUND, SPARES, WHEELS, Y } from './where';

const RED: Paint = { scan: 'wood-dark', tint: [2, .34, .22], grime: .4, wet: .5 }, CREAM: Paint = { scan: 'plain', tint: [.8, .66, .43], wet: .3, grime: .4 }, DARK: Paint = { scan: 'wood-dark', tint: [.8, .5, .34], grime: .5, wet: .3 }, BRASS: Paint = { scan: 'plain', tint: [.78, .5, .14], metal: .9, wet: .8 }, CANE: Paint = { scan: 'plain', tint: [.46, .3, .12], grime: .4, wet: .1 }, INK: Paint = { scan: 'plain', tint: [.02, .014, .012] };
const WARM = [1, .6, .26] as const, dye = (r: number, g: number, b: number): Paint => ({ scan: 'plain', tint: [r, g, b], wet: .3, glow: .05 }), COLOURS = [dye(.78, .05, .03), dye(.9, .5, .03), dye(.02, .3, .42), dye(.75, .7, .6), dye(.05, .4, .16), dye(.7, .13, .32)];
function cords(s: Shape): void {
  const top: V3 = [ROUND.x, Y + ROUND.high + .62, ROUND.z]; for (const [k, [x, y, z]] of CORDS.entries()) {
    const l = Math.hypot(x - top[0], z - top[2]), on = (t: number): V3 => [top[0] + (x - top[0]) * t, top[1] + (y - top[1]) * t - Math.sin(t * Math.PI) * l * .045, top[2] + (z - top[2]) * t]; s.tube(Array.from({ length: 13 }, (_, i) => on(i / 12)), .012, INK, 4); s.tube([on(.999), on(1)], .06, DARK, 6, true);
    // (none over the roof itself: there they would hang into it)
    const from = (ROUND.eave + .2) / l * .55, n = Math.round(l * (1 - from) / .62); for (let i = 0; i < n; i++) { const [px, py, pz] = on(from + (1 - from) * (i + .5) / n); s.tube([[px, py, pz], [px, py - .07, pz]], .014, INK, 4); knob(s, [px, py - .11, pz], .05, .9); }
    for (const t of [.62, .92]) { const [px, py, pz] = on(t); s.lamp({ at: [px, py - .5, pz], colour: WARM, power: 30, reach: 12, kind: 'lamp' }); }
  }
}
function booth(s: Shape): void {
  s.at([BOOTH.x, Y, BOOTH.z], BOOTH.turn, () => { // a counter, two posts and a small striped roof; the wheel with its crank on the right, the bell over it
    s.box([-.9, 0, -.25], [.9, .92, .25], RED, { bevel: .02 }); s.box([-.98, .92, -.32], [.98, .98, .34], DARK, { bevel: .015 }); for (const [a, b] of [[-.8, -.1], [.1, .8]] as const) for (const [p, q] of [[[a, .16], [b, .16]], [[b, .16], [b, .8]], [[b, .8], [a, .8]], [[a, .8], [a, .16]]] as const) s.tube([[p[0]!, p[1]!, .256], [q[0]!, q[1]!, .256]], .012, BRASS, 5);
    for (const x of [-.86, .86]) s.tube([[x, .98, -.22], [x, 2.5, -.22]], .035, BRASS, 8); for (let i = 0; i < 8; i++) { const a = -1.1 + i * .275, b = a + .275, p = i % 2 ? CREAM : RED; s.quad([a, 2.42, .55], [b, 2.42, .55], [b, 2.78, -.3], [a, 2.78, -.3], p); s.quad([b, 2.42, .55], [a, 2.42, .55], [a, 2.78, -.3], [b, 2.78, -.3], p); s.quad([a, 2.26, .56], [b, 2.26, .56], [b, 2.43, .56], [a, 2.43, .56], p); s.quad([b, 2.26, .555], [a, 2.26, .555], [a, 2.43, .555], [b, 2.43, .555], p); knob(s, [a + .137, 2.24, .57], .035); }
    s.tube(Array.from({ length: 17 }, (_, i): V3 => [1.12 + Math.cos(i / 8 * Math.PI) * .32, .95 + Math.sin(i / 8 * Math.PI) * .32, 0]), .024, BRASS, 6); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; s.tube([[1.12 - Math.cos(a) * .32, .95 - Math.sin(a) * .32, 0], [1.12 + Math.cos(a) * .32, .95 + Math.sin(a) * .32, 0]], .014, BRASS, 5); } s.tube([[1.12 + .3, 1.06, 0], [1.42, 1.06, .16]], .02, DARK, 6, true); s.tube([[1.12, 0, -.06], [1.12, .95, -.06]], .05, DARK, 8);
    s.tube([[-.62, 2.4, .1], [-.62, 2.16, .1]], .008, INK, 4); s.tube([[-.62, 2.16, .1], [-.62, 2.1, .1], [-.62, 2, .1], [-.62, 1.95, .1]], .1, BRASS, 12, true); for (let i = 0; i < 4; i++) s.box([-.5 + i * .16, .98, .02], [-.38 + i * .16, 1.02 + .05 * hash2(i, 5), .16], COLOURS[i]!); s.lamp({ at: [0, 2.05, .7], colour: WARM, power: 18, reach: 6, kind: 'lamp' });
  });
}
const spots = (): { u: number; y: number; k: number }[] => Array.from({ length: WHEELS.across * WHEELS.up }, (_, k) => ({ k, u: -WHEELS.long / 2 + (k % WHEELS.across + .5 + (Math.floor(k / WHEELS.across) % 2 ? .22 : -.22)) * WHEELS.long / WHEELS.across, y: .62 + Math.floor(k / WHEELS.across) * .52 }));
function frame(s: Shape): void {
  s.at([WHEELS.x, Y, WHEELS.z], WHEELS.turn, () => { const L = WHEELS.long / 2 + .12; for (const u of [-L, 0, L]) s.tube([[u, 0, 0], [u, WHEELS.high, 0]], .035, CANE, 7); for (let j = 0; j < WHEELS.up; j++) s.tube([[-L - .1, .62 + j * .52, 0], [L + .1, .62 + j * .52, 0]], .022, CANE, 6); s.tube([[-L - .15, WHEELS.high, 0], [L + .15, WHEELS.high, 0]], .035, CANE, 7); for (const u of [-1.3, 1.3]) s.lamp({ at: [u, 2.3, 1.1], colour: WARM, power: 46, reach: 7, kind: 'lamp' }); });
}
/** the pinwheels: four folded sails each, and every one turns as the wind has it */
export function pinwheels(phone = false): { shape: Shape; at(s: number, m: THREE.Matrix4): void }[] {
  const t = WHEELS.turn * Math.PI / 180, spin = new THREE.Matrix4(), look = new THREE.Matrix4().makeRotationY(t); return spots().filter(({ k }) => !phone || k % 2 === 0).map(({ u, y, k }) => {
    const s = new Shape(), r = .2, a = COLOURS[k % 6]!, b = COLOURS[(k * 5 + 3) % 6]!; for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2, p = (rr: number, f: number, z: number): V3 => [Math.cos(q + f) * rr, Math.sin(q + f) * rr, z], A = p(r, 0, 0), B = p(r * 1.12, .78, .005), C = p(r * .5, .72, .07), O: V3 = [0, 0, .03]; for (const [x, w, v, paint] of [[O, A, B, a], [O, B, C, b]] as const) for (const [d, e, f, n] of [[x, w, v, 1], [x, v, w, -1]] as const) s.tri(s.point(d, [0, 0, n], d[0], d[1], paint), s.point(e, [0, 0, n], e[0], e[1], paint), s.point(f, [0, 0, n], f[0], f[1], paint)); } knob(s, [0, 0, .05], .022, .2);
    const x = WHEELS.x + Math.cos(t) * u, z = WHEELS.z - Math.sin(t) * u, own = 1.6 + 2.6 * hash2(k, 31); return { shape: s, at: (secs: number, m: THREE.Matrix4) => { m.makeTranslation(x + Math.sin(t) * .05, Y + y, z + Math.cos(t) * .05).multiply(look).multiply(spin.makeRotationZ(-secs * own - 1.4 * Math.sin(secs * .45 + u * .8))); } };
  });
}
/** the three that wait, each on two trestles, under a lamp on a wire */
function spares(s: Shape): void {
  for (const [k, [x, z, turn]] of SPARES.entries()) s.at([x, Y, z], turn, () => { for (const v of [-.42, .4]) { s.box([-.34, .5, v - .05], [.34, .58, v + .05], DARK, { bevel: .012 }); for (const u of [-.27, .27]) s.box([u - .03, 0, v - .04], [u + .03, .5, v + .04], DARK); } s.at([0, -.03, 0], 0, () => loose(s, k)); });
  const wire = Array.from({ length: 9 }, (_, i): V3 => { const t = i / 8; return [54.7 - 5.7 * t, Y + 5 - .5 * Math.sin(t * Math.PI), -59.3 + 15 * t]; }); s.tube(wire, .012, INK, 4); for (const t of [.25, .5, .75]) { const [x, y, z] = wire[t * 8]!; s.tube([[x, y, z], [x, y - .5, z]], .01, INK, 4); s.tube([[x, y - .5, z], [x, y - .56, z], [x, y - .7, z]], .16, BRASS, 10, true); knob(s, [x, y - .74, z], .07, 1); s.lamp({ at: [x, y - 1, z], colour: WARM, power: 40, reach: 11, kind: 'lamp' }); }
}
function arches(s: Shape): void {
  for (const [[ax, az], [bx, bz], animal] of ARCHES) s.at([(ax + bx) / 2, Y, (az + bz) / 2], Math.atan2(az - bz, bx - ax) * 180 / Math.PI, () => {
    const h = Math.hypot(bx - ax, bz - az) / 2, on = (t: number): V3 => [-h * Math.cos(t * Math.PI), 3.12 + 2.05 * Math.sin(t * Math.PI), 0];
    for (const x of [-h, h]) { s.box([x - .07, 0, -.07], [x + .07, 3.2, .07], RED, { bevel: .015 }); s.tube([[x, 3.2, 0], [x, 3.27, 0], [x, 3.36, 0], [x, 3.4, 0]], .09, BRASS, 10, true); }
    s.box([-h, 2.94, -.09], [h, 3.12, .09], RED, { bevel: .02 }); for (const z of [-.1, .1]) for (const y of [2.97, 3.09]) s.tube([[-h, y, z], [h, y, z]], .012, BRASS, 5);
    s.tube(Array.from({ length: 21 }, (_, i) => on(i / 20)), .035, BRASS, 7); const n = Math.round(h * 5.2); for (let i = 0; i < n; i++) { const [x, y] = on((i + .5) / n); for (const z of [-.07, .07]) knob(s, [x, y, z], .05, .9); }
    s.tube([[0, 3.12, 0], [0, 3.8, 0]], .03, BRASS, 8); s.at([0, 3.16, 0], 90, () => { loose(s, animal); }); for (const z of [-1, 1]) s.lamp({ at: [0, 4.4, z * 1.1], colour: WARM, power: 24, reach: 9, kind: 'lamp' });
  });
}
/** under the roof it is bright, and round it a ring of light lies on the paving */
function lights(s: Shape): void { for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; s.lamp({ at: [ROUND.x + Math.sin(a) * 4.3, Y + 2.95, ROUND.z + Math.cos(a) * 4.3], colour: WARM, power: 22, reach: 10, kind: 'lamp' }); } }
export function drawnThings(b: Block): void { const s = b.walls; cords(s); booth(s); frame(s); lights(s); spares(s); arches(s); const r = dice(97); for (const f of FENCES) boards(s, f, r); }

const turned = (x: number, z: number, turn: number, u: number, v: number, hx: number, hz: number, high: number): Solid => { const t = turn * Math.PI / 180; return { tone: 'wall', x: x + u * Math.cos(t) + v * Math.sin(t), y: Y + high / 2, z: z - u * Math.sin(t) + v * Math.cos(t), hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; };
const along = (ax: number, az: number, bx: number, bz: number, thick: number, high: number): Solid => turned((ax + bx) / 2, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI, 0, 0, Math.hypot(bx - ax, bz - az) / 2 + .05, thick, high);
export const also = (): Solid[] => [
  // (the drum stands still for him, though it turns)
  ...[0, 45].map((t) => turned(ROUND.x, ROUND.z, t, 0, 0, ROUND.hub * .92, ROUND.hub * .92, 4)), turned(BOOTH.x, BOOTH.z, BOOTH.turn, 0, 0, 1, .34, 1), turned(BOOTH.x, BOOTH.z, BOOTH.turn, 1.12, 0, .34, .12, 1.3), turned(WHEELS.x, WHEELS.z, WHEELS.turn, 0, 0, WHEELS.long / 2 + .2, .12, WHEELS.high), ...SPARES.map(([x, z, t]) => turned(x, z, t, 0, .05, .3, .85, 1.5)), ...FENCES.map(([[ax, az], [bx, bz]]) => along(ax, az, bx, bz, .06, 2.7)),
];
