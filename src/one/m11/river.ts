// Behind the gate, for the eleventh mission: a short tunnel with one pump left on its rollers, the black road along the riverside with the queue on it, and the
// pump pit at its end, where fourteen men sit on a hatch. A place of its own till The Riverside has it.
//
// Metres, y up. He comes from +z and looks to -z. The queue sits on his left, the flood doors are on his right.
import * as THREE from 'three/webgpu';
import type { BuildPlace, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { LampView } from '../../drains/flame';
import type { AirPlan } from '../../drains/air';
import { dice } from '../../look/stand/street';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { signs } from './signs';

export const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const mark = (x: number, y: number, z: number, facing = Math.PI): Mark => ({ at: V(x, y, z), facing });
export const RIVER = {
  /** half the road's width, how high it is; the tunnel's mouth, its far end, half its width */ hx: 7, high: 6.5, mouth: 14, start: 27, tunnel: 2.6,
  /** the pit: half its width, its two ends, its floor. Round it runs a ledge */ pit: { hx: 6, z0: -29, z1: -15, floor: -3 }, back: -31, ledge: 8,
  hatch: V(0, -3, -22), /** half the hatch */ lid: 0.8, grate: V(2.6, 0, 1), /** the lamp that Zhen rolled to him */ lamp: V(0.8, 0, 19.2),
  au: V(-4.4, 0, 5), kit: V(-3.5, 0, 5.5), /** the door they have sat before */ door: 5, /** where the first row sits, and how far apart they are */ rows: { z: 3, step: 0.95, n: 17, x: [-6.2, -5.2, -4.2, -3.2] },
  /** he hangs the lamp up here before he drops in */ hook: V(1.2, 1.7, -14.7),
} as const;
export const LAMP = 'the lamp he carries', FANS = 'the dead fans', LID = 'the hatch';
/** mouths under this height have no good air */
export const BATH = -0.7;
/** how the flame is blown: out of the pit, up the road and away through the tunnel; and out of the kerb. `open`: the hatch is */
export const riverAir = (open: boolean): AirPlan => ({
  pockets: open ? [] : [{ min: V(-6, -3.2, -29), max: V(6, 0.4, -15), along: 'y', a: 0.3, b: -2.2, worst: 0.92 }],
  draught: [V(3, 1, -15), V(3, 1, -2), V(1, 1, 11), V(0, 1, 27)], vents: [{ at: V(RIVER.grate.x, 0.8, RIVER.grate.z), x: -1, z: 0, reach: 1.7 }],
});

export const river: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(1107), { hx, high, mouth, start, tunnel: t, pit, back, ledge } = RIVER, COLD = [0.62, 0.8, 1] as const;
  const ROCK: Paint = { ...P.stone, tint: [0.3, 0.32, 0.33] }, ROAD: Paint = { ...P.wetPaving, tint: [0.33, 0.35, 0.37] }, IRON: Paint = { ...P.iron, tint: [0.2, 0.21, 0.23] }, STEEL: Paint = { scan: 'metal-sheet', tint: [0.3, 0.32, 0.35], wet: 0.4, grime: 0.7 };
  const BRIGHT: Paint = { scan: 'metal-sheet', tint: [0.75, 0.77, 0.8], wet: 0.5, grime: 0 }, CLEAN: Paint = { ...P.paving, tint: [0.72, 0.72, 0.69], grime: 0 }, WHITE: Paint = { scan: 'plain', tint: [0.8, 0.8, 0.76], wet: 0 }, WATER: Paint = { scan: 'plain', tint: [0.01, 0.016, 0.018], wet: 1 }, BLACK: Paint = { ...P.dark, tint: [0.09, 0.09, 0.09] };
  // the tunnel with the rollers, a pump still on them, and the steel door that somebody left open in a hurry
  s.floor(-t - 0.5, t + 0.5, 0, mouth, start + 0.5, STEEL); s.box(-t, t, 4, 4.5, mouth, start, ROCK); s.box(-t, t, 0, 4, start, start + 0.5, IRON);
  for (const k of [-1, 1]) s.box(Math.min(k * t, k * (t + 0.5)), Math.max(k * t, k * (t + 0.5)), 0, 4.5, mouth, start, ROCK);
  for (let z = mouth + 0.5; z < start; z += 0.45) shape.tube([[-2.2, 0.09, z], [-0.7, 0.09, z]], 0.06, IRON, 8, true);
  s.box(-2.2, -0.7, 0.16, 1.5, 17.2, 19.4, { ...P.iron, tint: [0.12, 0.26, 0.2] }, { bevel: 0.06 }); shape.tube([[-1.45, 1.5, 18.3], [-1.45, 2, 18.3]], 0.24, IRON, 14, true); shape.tube([[-1.45, 1, 17.2], [-1.45, 1, 16.7]], 0.2, IRON, 14, true);
  s.box(t - 0.16, t, 0, 3.4, mouth + 0.1, mouth + 2.6, STEEL, { bevel: 0.03 });
  // the road, the rock over it, and the wall the tunnel comes through
  s.floor(-hx - 5.5, hx + 0.5, 0, pit.z1, mouth, ROAD, 0.5, { wet: true }); s.box(-hx - 5.5, hx + 0.5, high, high + 0.5, back, mouth, ROCK);
  for (const [a, b] of [[-hx - 0.5, -t], [t, hx + 0.5]]) s.box(a, b, 0, high, mouth, mouth + 0.5, ROCK); s.box(-t, t, 4, high, mouth, mouth + 0.5, ROCK);
  // left: the foundry that is shut since last night, open to the road: an anvil, moulds, and a hammer as big as a car
  s.box(-hx - 5.5, -hx - 5, 0, high, 7.4, mouth, ROCK); s.box(-hx - 5, -hx, 0, high, mouth, mouth + 0.5, ROCK); s.box(-hx - 5, -hx, 0, high, 7, 7.5, ROCK); s.box(-hx - 0.4, -hx, 4.2, high, 7.5, mouth, ROCK);
  s.box(-11.6, -9.4, 0, 0.7, 10, 12.4, IRON, { bevel: 0.05 }); s.box(-11.4, -9.6, 2.2, 4.4, 10.2, 12.2, STEEL, { bevel: 0.08 }); for (const z of [10.1, 12.3]) shape.box([-10.7, 0.7, z - 0.12], [-10.3, high, z + 0.12], IRON); s.box(-8.6, -8, 0, 0.75, 9, 9.9, IRON, { bevel: 0.06 }); for (const z of [7.9, 8.5]) s.box(-11.8, -10.9, 0, 0.5, z - 0.22, z + 0.22, IRON);
  // the wall behind the queue, and in it the door TO THE LIFT: ten metres of new road with an arrow on it, and then bare rock
  const d = RIVER.door; s.box(-hx - 0.5, -hx, 0, high, d + 1.1, 7.5, ROCK); s.box(-hx - 0.5, -hx, 0, high, pit.z1 + 1, d - 1.1, ROCK); s.box(-hx - 0.5, -hx, 2.7, high, d - 1.1, d + 1.1, ROCK);
  s.box(-hx - 5, -hx - 0.5, 0, 2.9, d + 1.1, d + 1.4, WHITE); s.box(-hx - 5, -hx - 0.5, 0, 2.9, d - 1.4, d - 1.1, WHITE); s.box(-hx - 5, -hx - 0.5, 2.7, 3, d - 1.1, d + 1.1, WHITE); s.box(-hx - 5.5, -hx - 5, 0, 3, d - 1.4, d + 1.4, ROCK);
  shape.box([-hx - 3.6, 0, d - 0.1], [-hx - 1.2, 0.015, d + 0.1], WHITE); for (let i = 0; i < 6; i++) shape.box([-hx - 3.6 - i * 0.12, 0, d - 0.55 + i * 0.09], [-hx - 3.48 - i * 0.12, 0.015, d + 0.55 - i * 0.09], WHITE);
  // right: flood doors all along the quay, and the nearest scraped bright where shoulders and tools have been at it
  s.box(hx, hx + 0.5, 0, high, pit.z1 + 1, mouth, STEEL); for (let z = -12; z < mouth - 1; z += 4.3) { shape.box([hx - 0.14, 0, z], [hx, high, z + 0.3], IRON, { bevel: 0.02 }); for (const y of [0.4, 2.3, 4.2]) shape.box([hx - 0.08, y, z], [hx, y + 0.12, z + 4.3], IRON); }
  for (let i = 0; i < 26; i++) { const z = 9.2 + r() * 3.2, y = 1.15 + r() * 0.45; shape.box([hx - 0.012, y, z], [hx, y + 0.012 + r() * 0.03, z + 0.15 + r() * 0.5], BRIGHT); }
  // the kerb with the grating in it
  const g = RIVER.grate; shape.box([g.x - 0.45, 0, g.z - 0.35], [g.x + 0.45, 0.012, g.z + 0.35], BLACK); for (let i = 0; i < 8; i++) shape.box([g.x - 0.42 + i * 0.115, 0.012, g.z - 0.35], [g.x - 0.38 + i * 0.115, 0.04, g.z + 0.35], IRON);
  // what they sit on, and what stands beside it: cases, bags, a birdcage
  const { rows } = RIVER; for (let i = 0; i < rows.n; i++) for (const x of rows.x) {
    const z = rows.z - i * rows.step, c = 0.12 + r() * 0.2, hue = r(), paint: Paint = { scan: 'plain', tint: [c * (0.6 + hue), c * 0.8, c * (1.4 - hue)], wet: 0.05 }; s.box(x - 0.27, x + 0.27, 0, 0.42, z - 0.36, z - 0.02, paint, { bevel: 0.03 });
    if (r() < 0.6) shape.box([x + 0.32, 0, z - 0.3], [x + 0.55, 0.3 + r() * 0.3, z], { ...paint, tint: [0.2 * r() + 0.05, 0.09, 0.07] }, { bevel: 0.05 });
  }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; shape.tube([[-2.2 + Math.cos(a) * 0.16, 0.02, 7 + Math.sin(a) * 0.16], [-2.2 + Math.cos(a) * 0.16, 0.34, 7 + Math.sin(a) * 0.16], [-2.2, 0.46, 7]], 0.006, P.brass, 5); } shape.tube([[-2.2, 0, 7], [-2.2, 0.025, 7]], 0.18, P.brass, 16, true);
  // the pit: a ledge all round, steps along the east side, eleven clean squares where the pumps stood, and the hatch
  const { floor } = pit; s.box(-ledge, ledge, floor - 0.5, 0, pit.z1, pit.z1 + 1, ROCK, { tone: 'floor' }); s.box(-ledge, -pit.hx, floor - 0.5, 0, back, pit.z1, ROCK, { tone: 'floor' }); s.box(pit.hx, ledge, floor - 0.5, 0, back, pit.z1, ROCK, { tone: 'floor' }); s.box(-pit.hx, pit.hx, floor - 0.5, 0, back, pit.z0, ROCK, { tone: 'floor' });
  for (const k of [-1, 1]) { s.box(Math.min(k * ledge, k * (ledge + 0.5)), Math.max(k * ledge, k * (ledge + 0.5)), 0, high, back, pit.z1 + 1, ROCK); s.box(Math.min(k * hx, k * ledge), Math.max(k * hx, k * ledge), 0, high, pit.z1 + 1, pit.z1 + 1.5, ROCK); } s.box(-ledge, ledge, 0, high, back - 0.5, back, ROCK);
  s.floor(-pit.hx, pit.hx, floor, pit.z0, pit.z1, { ...ROCK, wet: 0.9 }, 0.5, { wet: true }); s.stair(4.5, pit.hx, 0, pit.z1, -1, 10, -0.3, 0.42, ROCK, 0.3);
  const fans: THREE.Object3D[] = [], blade = new THREE.MeshStandardNodeMaterial({ color: 0x3c4348, roughness: 0.5, metalness: 0.7 });
  for (let i = 0; i < 11; i++) {
    const [x, z] = i < 5 ? [-4.8, -17 - i * 2.5] : i < 8 ? [-2.3 + (i - 5) * 2.3, -27.8] : [3.6 - (i - 8) * 2.4, -16.4], wet = i % 3 === 1; shape.box([x - 0.7, floor, z - 0.6], [x + 0.7, floor + 0.012, z + 0.6], CLEAN); if (wet) shape.tube([[x, floor + 0.012, z], [x, floor + 0.02, z]], 0.85, WATER, 24, true);
    shape.tube([[x + 0.5, floor, z - 0.45], [x + 0.5, floor + 0.5, z - 0.45], [x + 0.8, floor + 0.8, z - 0.45]], 0.09, IRON, 10); const fan = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.34, 0.015).translate(0, 0.2, 0), blade); b.rotation.z = (k * Math.PI) / 2; fan.add(b); }
    fan.position.set(x - 0.35, floor + 0.55, z - 0.4); shape.tube([[x - 0.35, floor + 0.55, z - 0.5], [x - 0.35, floor + 0.55, z - 0.42]], 0.42, IRON, 20); shape.box([x - 0.5, floor, z - 0.52], [x - 0.2, floor + 0.14, z - 0.36], IRON); fans.push(fan);
  }
  const all = new THREE.Group(); all.name = FANS; all.add(...fans);
  const h = RIVER.hatch, k = RIVER.lid; for (const [a, b, c, e] of [[-k - 0.14, k + 0.14, -k - 0.14, -k], [-k - 0.14, k + 0.14, k, k + 0.14], [-k - 0.14, -k, -k, k], [k, k + 0.14, -k, k]]) shape.box([h.x + a, floor, h.z + c], [h.x + b, floor + 0.07, h.z + e], IRON); shape.box([h.x - k, floor, h.z - k], [h.x + k, floor + 0.008, h.z + k], BLACK);
  const lid = new THREE.Group(), plate = new THREE.Mesh(new THREE.BoxGeometry(2 * k, 0.05, 2 * k).translate(0, 0.045, k), new THREE.MeshStandardNodeMaterial({ color: 0x565b5e, roughness: 0.55, metalness: 0.75 })); plate.castShadow = true; lid.add(plate);
  for (const x of [-0.3, 0.3]) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.014, 6, 14), blade); o.position.set(x, 0.1, 2 * k - 0.2); lid.add(o); } lid.name = LID; lid.position.set(h.x, floor, h.z - k);
  // the men in the pit have three small cold lamps; nobody else has any
  for (const [x, z] of [[-5.7, -20.5], [3.2, -28.7], [5.7, -24]]) s.lamp([x, -1.3, z], COLD, 8, 8);
  // his own is there, dark, from the first picture on
  const view = new LampView(); view.group.name = LAMP; view.group.userData.view = view;
  return {
    look: { shapes: { all: shape }, wet: s.wet },
    ground: { solids: s.solids, anchors: [V(-7.6, 2.7, -19), V(-7.6, 2.7, -25.5), V(-2.4, 2.7, -30.6), V(3.4, 2.7, -30.6), V(7.6, 2.7, -26)].map((a, i) => ({ id: `pit-${i}`, ...a, land: V(Math.max(-7, Math.min(7, a.x)), 0, Math.max(-30, a.z)) })) },
    solids: s.light, lamps: shape.lamps, things: [all, lid, view.group, ...signs()], lights: { clock: 23.5, open: 0, faces: 0.5 },
    marks: { start: mark(0, 0, 22.4), queue: mark(-3.6, 0, 7.6), rim: mark(1.2, 0, -14.5), hatch: mark(0, -3, -20.2) }, /* (it reaches under the pit's floor, or no foot finds that) */ box: { min: V(-ledge, floor - 0.6, back), max: V(ledge, 2, start) },
  };
};
