// Mission 3, its second place: the foot of the old stair, in the rock under the theatre, and the gate across it (missions/m01-m05.md, M3, 5). The gate
// is the plane z 0; the stair comes down from +z. Behind it lies the dark city, which nobody can walk into yet: it is there to be looked at through
// the slit. show('lamp', 'on' | 'off'): two short, one long, a gap, far down there.
import * as THREE from 'three/webgpu';
import type { BuildPlace } from '../../../pages/one/types';
import { block, steps } from '../../kit/grey';
import { Shape, type Paint } from '../../look/parts/shape';
import { sign } from '../../look/terrace/signs';

export const GATE = { wide: 2.1, high: 3.1, /** the stair: its foot, and its steps */ foot: 4.6, n: 22, rise: 0.17, run: 0.34, /** the slit, and the lamp one sees through it */ slit: { x: 0.35, y: 1.5 }, lamp: { x: 2.3, y: -14.4, z: -61.4 } } as const;
export const downTo = (z: number): number => (z <= GATE.foot ? 0 : Math.ceil((z - GATE.foot) / GATE.run - 1e-6) * GATE.rise);
const ROCK: Paint = { scan: 'rock-dark', tint: [0.72, 0.72, 0.76], wet: 0.5, grime: 0.5 }, STONE: Paint = { scan: 'concrete-stained', tint: [0.72, 0.7, 0.66], wet: 0.5, grime: 0.7 }, STEEL: Paint = { scan: 'metal-green', tint: [0.42, 0.46, 0.44], wet: 0.4, grime: 0.8 }, BAND: Paint = { scan: 'metal-flaking', tint: [0.5, 0.5, 0.52], grime: 0.7 };
/** two short, one long, a gap (s) */
export const BLINKS = [[0, 0.28], [0.62, 0.9], [1.24, 2.3]] as const, ROUND = 4.4;
export const lit = (t: number): boolean => { const s = ((t % ROUND) + ROUND) % ROUND; return BLINKS.some(([a, b]) => s >= a && s < b); };

/** a house nobody lives in any more, its front to +z, its foot at 0: windows without a light, sills, a gutter, a pipe */
function dark(s: Shape, wide: number, high: number, seed: number): void {
  const skin: Paint = ([{ scan: 'plaster-mossy', tint: [0.5, 0.52, 0.5] }, { scan: 'concrete-stained', tint: [0.5, 0.5, 0.52] }, { scan: 'tile-worn', tint: [0.42, 0.46, 0.48] }] as Paint[])[seed % 3], w = wide / 2, paint: Paint = { ...skin, wet: 0.7, grime: 0.9 }, hole: Paint = { scan: 'plain', tint: [0.012, 0.014, 0.018], wet: 0 };
  s.box([-w, 0, -6], [w, high, 0], paint, { bevel: 0.03, skip: 'y' });
  for (let y = 1, row = 0; y < high - 1.6; y += 2.7, row++) for (let i = 0; i < 4; i++) { const x = -w + 1 + i * ((wide - 2) / 3), k = (seed * 7 + row * 5 + i * 3) % 6; s.box([x - 0.5, y, -0.02], [x + 0.5, y + 1.25, 0.012], hole); s.box([x - 0.58, y - 0.1, 0], [x + 0.58, y - 0.02, 0.16], paint, { bevel: 0.015 }); s.box([x - 0.025, y, 0], [x + 0.025, y + 1.25, 0.05], STEEL); if (k < 2) s.box([x - 0.62, y + 1.35, 0], [x + 0.62, y + 1.4, 0.7], { scan: 'roof-tin', tint: [0.4, 0.42, 0.45], wet: 1, grime: 0.9 }); else if (k === 2) { s.box([x - 0.75, y - 0.12, 0], [x + 0.75, y - 0.05, 0.8], paint); for (let b = 0; b < 7; b++) s.box([x - 0.74 + b * 0.24, y - 0.05, 0.76], [x - 0.71 + b * 0.24, y + 0.85, 0.79], BAND); s.box([x - 0.75, y + 0.85, 0.75], [x + 0.75, y + 0.9, 0.8], BAND); } }
  s.tube([[w - 0.3, 0, 0.09], [w - 0.3, high, 0.09]], 0.05, BAND, 6); s.box([-w - 0.1, high - 0.1, -6], [w + 0.1, high + 0.06, 0.28], { scan: 'roof-tin', tint: [0.42, 0.44, 0.48], wet: 1, grime: 0.8 }, { bevel: 0.03 });
}
export function halo(): THREE.Mesh {
  const N = 64, px = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const d = Math.min(1, Math.hypot((i % N) - 31.5, Math.floor(i / N) - 31.5) / 31.5), v = 255 * (1 - d) ** 4; px.set([v, v * 0.7, v * 0.36, 255], i * 4); }
  const t = new THREE.DataTexture(px, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5), new THREE.MeshBasicNodeMaterial({ map: t, color: new THREE.Color(2.2, 2.2, 2.2), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); m.visible = false; return m;
}
export function draw(s = new Shape()): Shape {
  const { wide: w, high: h, foot, n, rise, run, slit } = GATE, far = foot + n * run;
  // the floor and the stair in the rock
  s.box([-w, -0.4, 0], [w, 0, foot], STONE, { skip: 'yxX' }); for (let i = 0; i < n; i++) s.box([-w, rise * i - 0.3, foot + i * run], [w, rise * (i + 1), foot + (i + 1) * run + 0.02], STONE, { bevel: 0.015, skip: 'yxXZ' });
  for (const a of [-1, 1]) { let z = -0.2; for (let i = 0; z < far; i++) { const long = 1 + ((i * 7 + (a > 0 ? 3 : 0)) % 5) * 0.22, out = ((i * 5 + (a > 0 ? 2 : 0)) % 4) * 0.055; s.box([a < 0 ? -w - 0.6 : w - out, -0.5, z], [a < 0 ? -w + out : w + 0.6, h + n * rise + 0.6, z + long], ROCK, { bevel: 0.05, shift: i * 0.7 }); z += long; } }
  s.box([-w - 0.6, h, -0.2], [w + 0.6, h + 0.6, foot], ROCK, { bevel: 0.04 }); for (let i = 0; i < n; i += 2) s.box([-w - 0.6, h + rise * i, foot + i * run], [w + 0.6, h + rise * i + 0.7, foot + (i + 2) * run], ROCK, { bevel: 0.05, shift: i * 0.4 });
  s.tube([[w - 0.16, 0.95, foot - 0.3], [w - 0.16, 0.95, foot], [w - 0.16, 0.95 + n * rise, far]], 0.026, { scan: 'plain', tint: [0.42, 0.28, 0.12], metal: 0.9, wet: 0.6 }, 8, true);
  // up there the theatre's hall begins: a wall, a lamp, and no sky
  { const y = n * rise; s.box([-w - 0.6, y - 0.4, far], [w + 0.6, y, far + 2.6], STONE); s.box([-w - 0.6, y - 0.4, far + 2.2], [w + 0.6, y + h + 0.8, far + 2.6], { scan: 'plaster-pink', tint: [0.5, 0.26, 0.2], grime: 0.6 }); s.box([-w - 0.6, y + h, far - 0.4], [w + 0.6, y + h + 0.7, far + 2.6], ROCK); for (const a of [-1, 1]) s.box([a < 0 ? -w - 0.6 : w, y - 0.4, far - 0.6], [a < 0 ? -w : w + 0.6, y + h + 0.7, far + 2.6], ROCK, { shift: a }); s.lamp({ at: [0, y + 2.3, far + 1.2], colour: [1, 0.64, 0.36], power: 18, reach: 10, kind: 'lamp' }); }
  // the wall of steel, with a slit at the height of the eyes
  const x0 = slit.x - 0.16, x1 = slit.x + 0.16, y0 = slit.y - 0.022, y1 = slit.y + 0.022, slab = (a: number, b: number, c: number, d: number): void => s.box([a, c, -0.09], [b, d, 0], STEEL, { bevel: 0.004 });
  slab(-w, x0, 0, h); slab(x1, w, 0, h); slab(x0, x1, 0, y0); slab(x0, x1, y1, h);
  for (const x of [-w + 0.06, -0.7, 0.72, w - 0.06]) { s.box([x - 0.06, 0, 0], [x + 0.06, h, 0.035], BAND, { bevel: 0.01 }); for (let y = 0.14; y < h; y += 0.24) s.box([x - 0.02, y - 0.02, 0.035], [x + 0.02, y + 0.02, 0.052], BAND, { bevel: 0.009 }); }
  for (const y of [0.08, 2.3, h - 0.08]) s.box([-w, y - 0.07, 0], [w, y + 0.07, 0.03], BAND, { bevel: 0.01 });
  // rubbed bright by everybody who has touched it for luck: the same steel, only clean and polished, most of all in the middle
  { const RINGS = 7, SIDES = 28, cx = -0.08, cy = 1.22, rows: number[][] = []; for (let r = 0; r <= RINGS; r++) { const k = r / RINGS, b = 1 - k * k, row: number[] = []; for (let i = 0; i < SIDES; i++) { const a = (i / SIDES) * Math.PI * 2, far = k * (0.2 + 0.022 * Math.sin(a * 3 + 1) + 0.014 * Math.sin(a * 7)), x = Math.cos(a) * far, y = Math.sin(a) * far * 1.35; row.push(s.point([cx + x, cy + y, 0.004 - 0.003 * k], [0, 0, 1], x, y, { ...STEEL, tint: [0.42 + 1.15 * b, 0.46 + 0.95 * b, 0.44 + 0.95 * b], wet: 0.4 + 0.6 * b, grime: 0.8 * (1 - b) })); } rows.push(row); }
    for (let r = 0; r < RINGS; r++) for (let i = 0; i < SIDES; i++) { const j = (i + 1) % SIDES, a = rows[r]!, b = rows[r + 1]!; s.tri(a[i]!, b[i]!, b[j]!); s.tri(a[i]!, b[j]!, a[j]!); } }
  // one bulb in a cage
  s.box([-1.1, h - 0.14, 1.5], [-0.98, h, 1.62], BAND); s.box([-1.075, h - 0.26, 1.525], [-1.005, h - 0.15, 1.595], { scan: 'plain', tint: [1, 0.68, 0.36], glow: 0.9 }, { bevel: 0.02 }); s.lamp({ at: [-1.04, h - 0.4, 1.56], colour: [1, 0.62, 0.33], power: 14, reach: 11, kind: 'lamp' }); s.lamp({ at: [0, h + 1.4, foot + 4.4], colour: [1, 0.66, 0.4], power: 15, reach: 10, kind: 'lamp' });
  // and a second one, nearer the stair, for whoever stands before the steel and talks
  s.box([0.98, h - 0.14, 2.7], [1.1, h, 2.82], BAND); s.box([1.005, h - 0.26, 2.725], [1.075, h - 0.15, 2.795], { scan: 'plain', tint: [1, 0.72, 0.42], glow: 0.9 }, { bevel: 0.02 }); s.lamp({ at: [1, h - 0.42, 2.76], colour: [1, 0.68, 0.4], power: 20, reach: 11, kind: 'lamp' });
  // behind it: a street without a light, roof below roof, to the water
  for (const a of [-1, 1]) for (let i = 0; i < 7; i++) {
    const z = -4 - i * 8.6, y = -1.5 - i * 3.6, W = 8.2, x = a * (3.1 + (i % 3) * 0.5), H = 7 + ((i * 3 + (a > 0 ? 1 : 0)) % 4) * 1.7;
    s.at([x, y - 5, z], a < 0 ? 90 : -90, () => dark(s, W, H, 40 + i * 2 + (a > 0 ? 1 : 0)));
  }
  for (let i = 0; i < 44; i++) s.box([-3.4, -3 - i * 0.62, -2 - (i + 1) * 1.45], [3.4, -1.6 - i * 0.62, -2 - i * 1.45], { scan: 'paving-slabs', tint: [0.4, 0.42, 0.46], wet: 1, grime: 0.8 }, { skip: 'yxX' });
  // the last house, across the end of the street, down at the water: the lamp hangs before it
  s.at([3.7, -31, -62], 0, () => dark(s, 7, 19.5, 57));
  // (no lamp burns down there. But the cloud over a city of neon is never quite dark, and it is this that lies on the walls)
  for (const [y, z] of [[5, -9], [-2, -24], [-9, -39], [-15, -53]] as const) s.lamp({ at: [0, y, z], colour: [0.42, 0.55, 0.9], power: 11, reach: 17, kind: 'lamp' });
  s.box([-60, -31, -140], [60, -30, -58], { scan: 'plain', tint: [0.012, 0.016, 0.022], wet: 1 });
  return s;
}
export const gate: BuildPlace = () => {
  const s = draw(), { wide: w, high: h, foot, n, rise, run, lamp } = GATE, far = foot + n * run, state = { lamp: false, from: 0, now: 0 };
  const glow = new Shape(); glow.box([-0.3, -0.38, -0.2], [0.3, 0.38, 0.2], { scan: 'plain', tint: [1, 0.74, 0.4], glow: 1 }, { bevel: 0.05 });
  // (wet air round it: a soft round of light, as big as four men, that is gone with it)
  const round = halo(); round.position.set(lamp.x, lamp.y, lamp.z + 0.5);
  return {
    things: [round, sign('moved', [-1.37, 1.95, 0.045])], look: { shapes: { gate: s }, movers: [{ shape: glow, at(now: number, m: THREE.Matrix4) { state.now = now; if ((round.visible = state.lamp && lit(now - state.from))) m.makeTranslation(lamp.x, lamp.y, lamp.z); else m.makeTranslation(0, -4000, 0); } }] }, lamps: s.lamps, lights: { clock: 20.2, rain: 0.6 },
    solids: [{ x: -w - 0.3, y: 4, z: far / 2, hx: 0.3, hy: 5, hz: far / 2 }, { x: w + 0.3, y: 4, z: far / 2, hx: 0.3, hy: 5, hz: far / 2 }, { x: 0, y: h + 0.3, z: foot / 2, hx: w, hy: 0.3, hz: foot / 2 }, ...Array.from({ length: n / 2 }, (_, i) => ({ x: 0, y: h + rise * i * 2 + 0.35, z: foot + (i * 2 + 1) * run, hx: w + 0.6, hy: 0.35, hz: run })), { x: 0, y: n * rise + h + 0.35, z: far + 1.1, hx: w + 0.6, hy: 0.35, hz: 1.5 }, { x: 0, y: n * rise + h / 2, z: far + 2.4, hx: w + 0.6, hy: h / 2 + 0.6, hz: 0.2 }, { x: 0, y: h / 2, z: -0.05, hx: w, hy: h / 2, hz: 0.05 }, { x: 0, y: -0.2, z: foot / 2, hx: w, hy: 0.2, hz: foot / 2 }],
    ground: { solids: [block(-w, w, -1, 0, -0.1, foot, 'floor'), ...steps(0, 0, foot, 'z', n, rise, run, w), block(-w, w, n * rise - 1, n * rise, far, far + 2, 'floor'), block(-w, w, -1, 9, -0.6, 0), block(-w - 0.5, -w, -1, 9, -0.6, far + 2), block(w, w + 0.5, -1, 9, -0.6, far + 2), block(-w, w, n * rise, 9, far + 1.5, far + 2), block(-w, w, h, h + 0.6, 0, foot)] },
    marks: { start: { at: { x: 0.3, y: 18 * rise + 0.05, z: foot + 17.5 * run }, facing: Math.PI }, foot: { at: { x: 0.72, y: 0.05, z: 2.75 }, facing: Math.PI }, slit: { at: { x: GATE.slit.x, y: 0.05, z: 0.55 }, facing: Math.PI }, up: { at: { x: 0, y: 12 * rise, z: foot + 11.5 * run }, facing: 0 } },
    box: { min: { x: -w, y: -1, z: 0 }, max: { x: w, y: n * rise + 2, z: far + 1.5 } },
    states: { show(name, how) { if (name !== 'lamp') return false; if (how === 'on' && !state.lamp) state.from = state.now + 0.8; state.lamp = how === 'on'; return true; } },
  };
};
