// What one sees over the rail: the old chimney of the burial ovens, 10 m away, where people live today, and the roofs of the homes that hang under the street.
// The city's plain pieces stay under all of it and stay solid; this only lies round them. In the city's own directions, from AT on, and not in the hollow's.
import { hash2 } from '../../core/rng';
import { P, type Paint, type Shape, type V3 } from '../../look/hall/paints';
import { window } from '../../look/parts/parts';

/** the chimney (d.stack1): its middle, half its width, its top; and how far down it is dressed */
const STACK = { x: -11, z: 45, half: 2.5, top: 12, foot: -21 } as const;
const BRICK: Paint = { scan: 'tile-brown', tint: [0.95, 0.62, 0.5], grime: 0.7, wet: 0 }, RUST: Paint = { scan: 'metal-flaking', tint: [0.7, 0.46, 0.34], grime: 0.6, wet: 0 }, WARM = [1, 0.62, 0.3] as const;
const TINS: readonly Paint[] = [[0.62, 0.72, 0.74], [0.85, 0.5, 0.38], [0.5, 0.62, 0.52]].map(([r, g, b]) => ({ scan: 'roof-tin', tint: [r!, g!, b!], grime: 0.6, wet: 0.1 })), WASH: readonly Paint[] = [[0.5, 0.08, 0.05], [0.62, 0.55, 0.42], [0.08, 0.2, 0.3], [0.6, 0.36, 0.08], [0.16, 0.34, 0.27]].map(([r, g, b]) => ({ scan: 'plain', tint: [r!, g!, b!], wet: 0 }));

/** washing on a line from a to b */
function line(s: Shape, a: V3, b: V3, seed: number): void {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.8 * t * (1 - t), a[2] + (b[2] - a[2]) * t], long = Math.hypot(b[0] - a[0], b[2] - a[2]); s.tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.012, P.black, 4);
  for (let u = 0.25, i = 0; u < long - 0.8; i++) { const w = 0.45 + hash2(seed, i) * 0.5, h = 0.5 + hash2(seed, i + 20) * 0.7, p = at(u / long), q = at((u + w) / long), paint = WASH[Math.floor(hash2(seed, i + 40) * WASH.length)]!, lo = (v: V3): V3 => [v[0], v[1] - h, v[2]]; s.quad(lo(p), lo(q), q, p, paint); s.quad(lo(q), lo(p), p, q, paint); u += w + 0.08 + hash2(seed, i + 60) * 0.5; }
}
/** One side of the chimney, front at z = 0: a window here and there, no two rows alike, a balcony of iron under some of them, rungs all the way up */
function side(s: Shape, seed: number): void {
  const r = (k: number): number => hash2(seed + 800, k), h = STACK.half;
  for (let y = STACK.foot + 1.2, i = 0; y < STACK.top - 3; y += 3.3, i++) for (const k of [-1, 1]) {
    if (r(i * 4 + k) < 0.24) continue; const x = k * 1.15 + (r(i * 4 + k + 100) - 0.5) * 0.4, wide = 0.95 + r(i * 4 + k + 200) * 0.45, tall = 1.15 + r(i * 4 + k + 300) * 0.35, lit = r(i * 4 + k + 400) < 0.62 ? 0.55 + r(i * 4 + k + 500) * 0.45 : 0.04;
    // (the pane lies behind its frame, and the frame before the bricks)
    s.at([x, y + 0.5, 0.2], 0, () => { window(s, { at: [-wide / 2, 0], wide, tall, lit, room: 3 + ((i + k) % 4), tint: [[0.9, 0.42, 0.3], [0.4, 0.75, 0.7], [0.95, 0.7, 0.35]][(i + k + 1) % 3] as [number, number, number], cage: r(i * 4 + k + 600) < 0.3 }); s.box([-wide / 2 - 0.1, tall, -0.2], [wide / 2 + 0.1, tall + 0.1, 0.32], TINS[(i + k + 1) % 3]!, { skip: 'z' }); });
  }
  for (const [y, k] of [[-3.6, 1], [3, -1]] as const) { // where they step outside, and hang their things
    const a = k > 0 ? -0.1 : -h + 0.1, b = k > 0 ? h - 0.1 : 0.1; s.box([a, y, 0], [b, y + 0.08, 1.05], RUST, { skip: 'z' }); s.tube([[a, y + 1, 0.05], [a, y + 1, 1], [b, y + 1, 1], [b, y + 1, 0.05]], 0.025, RUST, 5); for (let x = a; x <= b + 0.01; x += (b - a) / 6) s.tube([[x, y + 0.05, 1], [x, y + 1, 1]], 0.012, RUST, 4);
    line(s, [a, y + 2.5, 0.75], [b, y + 2.35, 0.75], seed * 7 + k); s.box([a + 0.2, y + 0.08, 0.2], [a + 0.75, y + 0.5, 0.7], P.planks, { bevel: 0.02 });
  }
  for (let y = STACK.foot; y < STACK.top; y += 0.45) s.tube([[-0.2, y, 0], [-0.2, y, 0.17], [0.2, y, 0.17], [0.2, y, 0]], 0.014, RUST, 4);
  s.tube([[h - 0.25, STACK.foot, 0.1], [h - 0.25, STACK.top - 1.5, 0.1]], 0.07, RUST, 7); s.lamp({ at: [-1.1, 5.9, 1.5], colour: WARM, power: 20, reach: 8, kind: 'lamp' }); s.lamp({ at: [1.1, -0.7, 1.6], colour: WARM, power: 24, reach: 9, kind: 'lamp' });
}
function chimney(s: Shape): void {
  const { x, z, half: h, top, foot } = STACK, out = h + 0.4; /* (the city draws its own a hand or two outside its measure: a shell nearer than that is hidden in it) */ s.box([x - out, foot, z - out], [x + out, top + 0.03, z + out], BRICK, { bevel: 0.04, skip: 'y' });
  for (let y = foot + 1; y < top; y += 3.3) s.box([x - out - 0.05, y - 0.07, z - out - 0.05], [x + out + 0.05, y + 0.07, z + out + 0.05], RUST, { bevel: 0.015 }); s.box([x - out - 0.22, top - 0.55, z - out - 0.22], [x + out + 0.22, top + 0.1, z + out + 0.22], BRICK, { bevel: 0.05 });
  // to the street, and up along the gorge
  s.at([x - out, 0, z], -90, () => side(s, 1)); s.at([x, 0, z - out], 180, () => side(s, 2));
}
/** the homes under the rail (d.terwaa.*.6): middle, top, half their size, how they are turned */
const HOMES = [[5.66, -1.7, 9.1, 3.4, -124.1], [7.51, -3, 6.37, 1.3, -124.1], [3.81, -3, 11.83, 1.3, -124.1], [0.75, -1.7, 15.57, 3.4, -127.1], [2.75, -1.7, 12.93, 1.31, -127.1], [-1.24, -3, 18.2, 1.31, -127.1], [-3.79, -3, 22.43, 3.4, -129.4], [-1.68, -1.7, 19.86, 1.35, -129.4], [-5.89, -1.7, 25, 1.35, -129.4], [-6.63, -1.7, 26.39, 1.38, -131.8], [-11.08, -1.7, 31.38, 1.38, -131.8], [-14.15, -3, 35.24, 3.4, -133.6], [-11.84, -1.7, 32.82, 1.38, -133.6], [-16.45, -3, 37.66, 1.38, -133.6]] as const;
function roofs(s: Shape): void {
  for (const [i, [x, top, z, wide, turn]] of HOMES.entries()) s.at([x, top, z], turn, () => {
    const r = (k: number): number => hash2(i + 850, k), w = wide / 2 + 0.18, d = 2.25, tin = TINS[Math.floor(r(1) * 3)]!, a = 0.12, b = 0.34 + r(2) * 0.2; s.quad([-w, a, d], [w, a, d], [w, b, -d], [-w, b, -d], tin); for (const [q0, q1] of [[-w, -w], [w, w]] as const) { s.quad([q0, -0.02, -d], [q0, -0.02, d], [q1, a, d], [q1, b, -d], tin); s.quad([q0, -0.02, d], [q0, -0.02, -d], [q1, b, -d], [q1, a, d], tin); }
    s.quad([-w, -0.02, d], [w, -0.02, d], [w, a, d], [-w, a, d], tin); s.quad([w, -0.02, -d], [-w, -0.02, -d], [-w, b, -d], [w, b, -d], tin);
    // stones and planks that hold the tin, a stove pipe, a tank or a box of herbs
    for (let k = 0; k < 2 + wide; k++) { const u = (r(k + 10) - 0.5) * w * 1.7, v = (r(k + 20) - 0.5) * 3.8, y = a + ((d - v) / (2 * d)) * (b - a); s.box([u - 0.1, y - 0.03, v - 0.13], [u + 0.12, y + 0.13, v + 0.1], P.cast, { bevel: 0.03 }); }
    s.tube([[w - 0.4, 0.1, -1.2], [w - 0.4, 1.15 + r(3) * 0.5, -1.2]], 0.075, RUST, 7, true); s.box([w - 0.58, 1.2 + r(3) * 0.5, -1.38], [w - 0.22, 1.24 + r(3) * 0.5, -1.02], RUST);
    s.tube([[-w + 0.12, 0.1, 0.9], [-w + 0.12, 1.9, 0.9], [-w + 0.5, 2, 0.9]], 0.025, P.iron, 5); s.tube([[-w + 0.5, 1.98, 0.9], [-w + 0.5, 1.86, 0.9]], 0.16, TINS[1]!, 8, true); s.tube([[-w + 0.5, 1.86, 0.9], [-w + 0.5, 1.76, 0.9]], 0.05, { scan: 'plain', tint: [1, 0.66, 0.32], glow: 0.9 }, 7, true); s.lamp({ at: [-w + 0.5, 1.6, 0.9], colour: WARM, power: wide > 2 ? 26 : 18, reach: 7.5, kind: 'lamp' });
    if (wide > 2) { s.box([-w + 0.35, 0.3, -1.5], [-w + 1.35, 1.25, -0.6], r(4) < 0.5 ? P.teal : RUST, { bevel: 0.04 }); s.box([-w + 0.3, 1.25, -1.55], [-w + 1.4, 1.31, -0.55], P.black); for (const v of [-1.75, 1.75]) s.tube([[v > 0 ? w - 0.1 : -w + 0.1, 0.1, 1.7], [v > 0 ? w - 0.1 : -w + 0.1, 1.95, 1.7]], 0.03, P.iron, 5); line(s, [-w + 0.1, 1.9, 1.7], [w - 0.1, 1.85, 1.7], 860 + i); }
    else if (r(5) < 0.6) { s.box([-0.4, 0.2, 0.4], [0.4, 0.5, 0.8], P.planks, { bevel: 0.02 }); for (let k = 0; k < 6; k++) s.box([-0.36 + k * 0.12, 0.5, 0.45 + r(k + 30) * 0.12], [-0.28 + k * 0.12, 0.62 + r(k + 40) * 0.16, 0.6 + r(k + 50) * 0.12], { scan: 'plain', tint: [0.09, 0.2, 0.06], wet: 0 }, { bevel: 0.03 }); }
  });
}
/** a window seen from 40 m and more: a lit pane, its cross and its sill, no room behind it */
const PANES: readonly Paint[] = [[0.8, 0.36, 0.1], [0.62, 0.32, 0.12], [0.75, 0.25, 0.06], [0.2, 0.42, 0.4]].map(([r, g, b]) => ({ scan: 'plain', tint: [r!, g!, b!], glow: 0.1, wet: 0 })), BLIND: Paint = { scan: 'plain', tint: [0.05, 0.055, 0.07], wet: 0 };
function pane(s: Shape, x: number, y: number, w: number, h: number, k: number): void {
  const paint = k < 0.36 ? PANES[k < 0.13 ? 0 : k < 0.24 ? 1 : k < 0.33 ? 2 : 3]! : BLIND; s.quad([x - w, y, 0.06], [x + w, y, 0.06], [x + w, y + h, 0.06], [x - w, y + h, 0.06], paint); if (paint === BLIND) return;
  s.box([x - 0.05, y, 0.06], [x + 0.05, y + h, 0.12], BLIND, { skip: 'yYz' }); s.box([x - w, y + h * 0.64, 0.06], [x + w, y + h * 0.64 + 0.09, 0.12], BLIND, { skip: 'xXz' }); s.box([x - w - 0.15, y - 0.14, 0], [x + w + 0.15, y, 0.4], P.cast, { skip: 'z' });
}
/** the two legs of the viaduct (line.W1.leg*), 40 m off, and the Lantern's side to the street (lantern.0 to 3, houses 12 to 17), 87 m off */
function far(s: Shape): void {
  for (const [i, z] of [6.9, -8.3].entries()) for (const [k, turn] of [-90, 0].entries()) s.at([24, 0, z], turn, () => { for (let y = -12, n = 0; y < 41; y += 3.4, n++) { const h = (y < 4.7 ? 5.404 : y < 22.7 ? 5.162 : 4.9) / 2 + 0.06; s.at([0, y, h], 0, () => { for (const u of [-1.15, 1.15]) pane(s, u, 0.6, 0.6, 1.5, hash2(i * 2 + k + 900, n * 2 + (u > 0 ? 1 : 0))); if (n % 3 === 1) s.box([-h, -0.1, 0], [h, 0.12, 0.3], RUST, { skip: 'z' }); }); } });
  for (let i = 12; i < 18; i++) { const turn = -84.375 - 11.25 * (i - 15), a = (turn * Math.PI) / 180, R = 48.9 + 2.3; s.at([119 + 2.2 + Math.sin(a) * R, 0, 4 + Math.cos(a) * R], turn, () => { for (let y = -14, n = 0; y < 47; y += 3.3, n++) for (let u = 0; u < 4; u++) pane(s, (u - 1.5) * 2.35 + (hash2(i + 920, n * 4 + u) - 0.5) * 0.4, y, 0.62, 1.55, hash2(i + 940, n * 4 + u) * 1.15); }); }
}
export function across(s: Shape): void { chimney(s); roofs(s); far(s); }
