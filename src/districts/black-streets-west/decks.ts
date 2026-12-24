// What only the west bank's street has: the decks and the bridge on their posts, coloured glass lamps along the edge and low over the water, the hall over the river where they play, the pipes one climbs
// to the street above, a board with work on it. Drawn, and what is solid of it. City metres.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { lanterns } from '../../look/doors/fronts';
import { papers } from '../black-streets/street';
import { ABOVE, BRIDGE, DECK, LANE, WATER, Y, turnAt, west } from './where';

type RGB = readonly [number, number, number];
const RAD = Math.PI / 180, WOOD: Paint = { scan: 'wood-planks', tint: [1.2, 1, .8], wet: .6, grime: .6 }, BEAM: Paint = { scan: 'wood-dark', tint: [.9, .72, .56], wet: .4, grime: .8 }, IRON: Paint = { scan: 'metal-flaking', tint: [1.1, .6, .46], wet: .8, grime: .5 }, GREEN: Paint = { scan: 'metal-green', tint: [.6, .62, .5], wet: .7, grime: .6 };
const RED: Paint = { scan: 'wood-dark', tint: [2.1, .34, .2], wet: .5, grime: .4 }, GOLD: Paint = { scan: 'plaster-pink', tint: [1.5, .95, .3], wet: .7, grime: .4 }, TIN: Paint = { scan: 'roof-tin', tint: [.62, .5, .44], wet: .8, grime: .7 };
/** the street's colours: glass lamps over the water, one after the other */
export const GLASS: readonly RGB[] = [[.12, .9, .72], [1, .26, .42], [1, .62, .2], [.24, .55, 1], [1, .2, .16]];
const p = (n: number, along: number, out: number, y = Y): V3 => { const [x, z] = west(n, along, out); return [x, y, z]; };
const turned = (deg: number) => ({ x: 0, y: Math.sin(deg * RAD / 2), z: 0, w: Math.cos(deg * RAD / 2) });
/** a box in an arch's frame: hx along the street, hz across it */
const box = (tone: 'wall' | 'floor', n: number, along: number, out: number, y0: number, y1: number, hx: number, hz: number): Solid => { const [x, z] = west(n, along, out); return { tone, x, y: (y0 + y1) / 2, z, hx, hy: (y1 - y0) / 2, hz, rot: turned(turnAt(n)) }; };

/** the glass lamps: on the decks' posts, and low over the water, at the ends of ropes. Each lies in the river as a streak of light (look.ts) */
export const POSTS: readonly (readonly [n: number, along: number, out: number])[] = [[5, 2.6, 6.2], [6, 1.2, 6.2], [7, .6, 6.2], [8, 1.6, 6.2], [9, .1, 6.2], [10, -1.6, 6.2], [10, 3.9, 6.2], [13, -2.2, 7.6], [14, 5, 8.1]];
export const LOW: readonly { at: V3; hue: RGB }[] = ([[5, 5, 7.4], [6, 5, 8.6], [7, 4, 7.3], [8, 3.4, 8.9], [9, 4.4, 7.6], [10, 2, 8.8], [11, 1.4, 7.4], [12, 4.4, 8.2], [13, 2.4, 9.6], [13, 8, 9.5], [14, 3.2, 9.7]] as const).map(([n, a, o], i) => ({ at: p(n, a, o, 13.9 + (i % 3) * .5), hue: GLASS[(i * 2 + 1) % GLASS.length]! }));
export const GLOWS: readonly { at: V3; hue: RGB }[] = [...LOW, ...POSTS.map(([n, a, o], i) => ({ at: p(n, a, o + .5, Y + 2.6), hue: GLASS[i % GLASS.length]! }))];

function glass(s: Shape, [x, y, z]: V3, hue: RGB, r = .15): void {
  s.tube([[x, y - r, z], [x, y + r, z]], r * .82, { scan: 'plain', tint: hue, glow: .9 }, 10, true); for (const k of [-1, 1]) s.tube([[x, y + k * r - .015, z], [x, y + k * r + .015, z]], r * .92, IRON, 10, true);
}
function lights(s: Shape): void {
  POSTS.forEach(([n, a, o], i) => {
    const foot = p(n, a, o), top = p(n, a, o, Y + 3.3), arm = p(n, a, o + .5, Y + 3.2), hue = GLASS[i % GLASS.length]!, hang = p(n, a, o + .5, Y + 2.6), inn = p(n, a, o - .7, Y + 2.7), other = GLASS[(i + 2) % GLASS.length]!;
    s.tube([foot, top], .06, BEAM, 7); s.tube([p(n, a, o - .7, Y + 3.1), arm], .03, IRON, 5); s.tube([arm, hang], .008, IRON, 3); s.tube([p(n, a, o - .7, Y + 3.1), inn], .008, IRON, 3); glass(s, hang, hue); glass(s, inn, other);
    s.lamp({ at: hang, colour: hue, power: 34, reach: 9, kind: 'lamp' }); s.lamp({ at: inn, colour: other, power: 26, reach: 7.5, kind: 'lamp' });
  });
  for (const { at, hue } of LOW) { const [x, y, z] = at; s.tube([[x, y + .15, z], [x + .1, Y - .5, z]], .008, IRON, 3); glass(s, at, hue, .19); s.lamp({ at, colour: hue, power: 30, reach: 8, kind: 'lamp' }); }
}
/** boards from the lane's edge out, on beams, on posts that stand in the river */
function boards(s: Shape, n: number, a0: number, a1: number, out0: number, out1: number, posts = true): void {
  const N = Math.max(1, Math.round((a1 - a0) / .21));
  for (let k = 0; k < N; k++) { const u = a0 + (a1 - a0) * k / N, v = a0 + (a1 - a0) * (k + 1) / N - .012, h = Y + ((k * 7 + n * 3) % 5) * .0025, tone = .8 + ((k * 11 + n * 5) % 7) * .06, w: Paint = { ...WOOD, tint: [1.2 * tone, 1 * tone, .8 * tone] }; s.quad(p(n, v, out0, h), p(n, u, out0, h), p(n, u, out1, h), p(n, v, out1, h), { ...w, turn: true }, { normal: [0, 1, 0] }); }
  s.quad(p(n, a0, out0, Y - .07), p(n, a1, out0, Y - .07), p(n, a1, out1, Y - .07), p(n, a0, out1, Y - .07), BEAM, { normal: [0, -1, 0] });
  for (const o of [out0 + .5, (out0 + out1) / 2, out1 - .25]) s.tube([p(n, a0, o, Y - .2), p(n, a1, o, Y - .2)], .13, BEAM, 6, true);
  if (posts) for (const a of [a0 + .6, a1 - .6]) { s.tube([p(n, a, out1 - .4, Y - .15), p(n, a, out1 - .4, WATER - 1.5)], .14, BEAM, 8); s.tube([p(n, a, out1 - .5, Y - .25), p(n, a, out0 - .1, Y - 3.4)], .09, BEAM, 6); s.tube([p(n, a, out1 - .4, Y - 2.9), p(n, a, out1 - .4, Y - 2.7)], .19, IRON, 8, true); }
}
/** The decks lie arch by arch as straight fields. Where the bank bends there is a wedge between two of them: the fields reach over it, one a hair under the other */
const FIELDS: readonly (readonly [n: number, a0: number, a1: number, out: number])[] = [[5, -1.2, 7.7, DECK], [6, -.3, 7.6, DECK], [7, -.5, 7.1, DECK], [8, -.6, 7.1, DECK], [9, -.6, 6.9, DECK], [10, -.4, 5.9, DECK]];
/** The hall over the river: from its first to its last pillar, along and out; its eaves */
export const HALL_AT = { n: 13, a: [.4, 9.8], out: [2.7, 8.2], eave: Y + 3.5 } as const;
function hall(s: Shape): void {
  const { n, a: [a0, a1], out: [o0, o1], eave } = HALL_AT, mid = (a0 + a1) / 2, ridge = eave + 1.5, m = (o0 + o1) / 2, over = .8;
  for (const a of [a0, mid, a1]) for (const o of [o0, o1]) { const [x, , z] = p(n, a, o); s.at([x, Y, z], turnAt(n), () => { s.box([-.15, 0, -.15], [.15, eave - Y, .15], RED, { bevel: .03 }); s.box([-.24, 0, -.24], [.24, .3, .24], { scan: 'concrete-stained', tint: [.8, .8, .8], grime: .8 }, { bevel: .03 }); s.box([-.2, eave - Y - .55, -.2], [.2, eave - Y - .45, .2], GOLD); }); }
  for (const o of [o0, o1]) s.tube([p(n, a0 - over, o, eave), p(n, a1 + over, o, eave)], .12, RED, 6, true); for (const a of [a0, mid, a1]) { s.tube([p(n, a, o0 - over, eave + .1), p(n, a, o1 + over, eave + .1)], .1, RED, 6, true); s.tube([p(n, a, m, eave), p(n, a, m, ridge)], .08, RED, 6); }
  // two slopes of tin on battens, seen from under as well
  for (const [o, k] of [[o0 - over, 0], [o1 + over, 1]] as const) { const L = p(n, a0 - over, o, eave - .1), R = p(n, a1 + over, o, eave - .1), A = p(n, a0 - over, m, ridge), B = p(n, a1 + over, m, ridge); if (k) { s.quad(R, L, A, B, TIN); s.quad(L, R, B, A, BEAM); } else { s.quad(L, R, B, A, TIN); s.quad(R, L, A, B, BEAM); } }
  s.tube([p(n, a0 - over, m, ridge + .03), p(n, a1 + over, m, ridge + .03)], .14, GOLD, 8, true);
  for (const o of [o0, o1]) lanterns(s, p(n, a0, o, eave - .15), p(n, a1, o, eave - .15), { seed: 310 + Math.round(o), count: 7 });
  for (const a of [2.2, 5.1, 8]) { const at = p(n, a, m, eave - .7); s.tube([p(n, a, m, ridge), at], .01, IRON, 4); s.tube([[at[0], at[1] - .02, at[2]], [at[0], at[1] + .16, at[2]]], .3, GREEN, 14, true); s.tube([[at[0], at[1] - .07, at[2]], [at[0], at[1] - .02, at[2]]], .09, { scan: 'plain', tint: [1, .72, .4], glow: 1 }, 10, true); s.lamp({ at: [at[0], at[1] - .15, at[2]], colour: [1, .66, .36], power: 40, reach: 8, kind: 'lamp' }); }
}
/** The tables in the hall, and who sits at them (look.ts puts the things on them): along, out */
export const TABLES: readonly (readonly [along: number, out: number])[] = [[2.2, 5.4], [5.1, 6.4], [8, 5.2]];

/** Pipes from the river up to the street above, in the corner by the upper end wall: old valves and flanges on them, wide enough to stand on. along, out, and how high its top is */
export const STEPS: readonly (readonly [along: number, out: number, top: number])[] = [[1.5, 3.4, 1.55], [1.1, 1.9, 3.1], [1.5, 3.4, 4.65], [1.1, 1.9, 6.2]], PIPES = 5;
function pipes(s: Shape): void {
  const n = PIPES; for (const [a, o, r, k] of [[.32, 1.6, .22, 0], [.68, 2.35, .32, 1], [.95, 3.1, .24, 0], [1.15, 3.65, .1, 1], [.5, 1.95, .1, 1]] as const) { s.tube([p(n, a, o, WATER - 1), p(n, a, o, 47)], r, k ? GREEN : IRON, 10); for (let y = Y + .4; y < 46; y += 4.3) s.tube([p(n, a, o, y), p(n, a, o, y + .16)], r * 1.3, IRON, 10, true); }
  for (const [a, o, top] of STEPS) { const [x, , z] = p(n, a, o); s.at([x, Y + top, z], turnAt(n), () => { s.box([-.62, -.09, -.55], [.62, 0, .55], IRON, { bevel: .02 }); for (const k of [-.45, .45]) s.box([k - .04, -.5, -.45], [k + .04, -.09, .5], IRON); for (let i = -2; i <= 2; i++) s.box([-.56, 0, i * .2 - .015], [.56, .012, i * .2 + .015], GREEN); }); }
}
/** where work hangs out, on the decks before the stairwell */
export const BOARD = { n: 10, along: 2, out: 1.5 } as const;
export function draws(b: Block): void {
  const s = b.walls; for (const [n, a0, a1, out] of FIELDS) boards(s, n, a0, a1, LANE - .02, out);
  boards(s, 12, 3.7, 7.6, LANE - .02, 7.4); boards(s, 13, -.4, 7.6, LANE - .02, 8.6); boards(s, 14, -.2, 6.3, LANE - .02, 8.6);
  { // the bridge: boards across, two trusses under it, and lamps at its ends
    const { z0, z1, east } = BRIDGE, [w] = west(9, 2.2, DECK), N = Math.round((east - w) / .24); for (let k = 0; k < N; k++) { const x0 = w + (east - w) * k / N, x1 = w + (east - w) * (k + 1) / N - .014, h = Y + (k % 4) * .003, t = .82 + ((k * 5) % 6) * .06; s.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], { ...WOOD, tint: [1.2 * t, t, .8 * t] }, { normal: [0, 1, 0] }); }
    s.quad([w, Y - .06, z0], [east, Y - .06, z0], [east, Y - .06, z1], [w, Y - .06, z1], BEAM, { normal: [0, -1, 0] });
    for (const z of [z0 + .15, z1 - .15]) { s.tube([[w, Y - .18, z], [east, Y - .18, z]], .13, BEAM, 6, true); s.tube([[w, Y - 2.4, z], [w + 2.4, Y - 1.1, z], [east - 2.4, Y - 1.1, z], [east, Y - 2.4, z]], .09, IRON, 6); for (const x of [w + 2.4, (w + east) / 2, east - 2.4]) s.tube([[x, Y - 1.1, z], [x, Y - .2, z]], .05, IRON, 5); }
  }
  lights(s); hall(s); pipes(s); { const { n, along, out } = BOARD, [x, , z] = p(n, along, out); s.at([x, Y - .02, z], turnAt(n) - 90, () => { papers(s); }); }
}
/** what of it is solid, besides the floors (plan.ts) */
export function also(): Solid[] {
  const { n, a: [a0, a1], out: [o0, o1] } = HALL_AT, { n: bn, along, out } = BOARD, [bx, bz] = west(bn, along, out);
  return [
    ...[a0, (a0 + a1) / 2, a1].flatMap((a) => [o0, o1].map((o) => box('wall', n, a, o, Y, Y + 3.5, .2, .2))), ...TABLES.map(([a, o]) => box('wall', n, a, o, Y, Y + .82, .55, .55)),
    ...STEPS.map(([a, o, top]) => box('wall', PIPES, a, o, Y + top - .09, Y + top, .62, .55)), box('wall', PIPES, .62, 2.35, Y, ABOVE + 12, .22, 1),
    { tone: 'wall', x: bx, y: Y + 1, z: bz, hx: .74, hy: 1, hz: .1, rot: turned(turnAt(bn) + 90) },
  ];
}
